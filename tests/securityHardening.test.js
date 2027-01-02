'use strict';

const test = require('node:test');
const assert = require('node:assert');
const fflate = require('fflate');
const { optimizeText } = require('../src/services/textService');
const { generatePictureHtml, optimizePerceptualImage } = require('../src/services/imageService');
const { optimizeFont } = require('../src/services/fontService');
const { optimizeWasm } = require('../src/services/wasmService');
const { optimizeZip } = require('../src/services/archiveService');
const { getPreset, registerPreset, listPresets } = require('../src/services/presetService');
const { createCacheKey } = require('../src/services/cacheService');
const telemetry = require('../src/services/telemetryService');
const { createPipeline } = require('../src/services/pipelineService');
const { packSvgSprites } = require('../src/services/svgSpriteService');
const { calculateSSIM, calculatePSNR } = require('../src/services/ssimService');
const { mangleTokens } = require('../src/services/tokenManglingService');
const { WorkerPool } = require('../src/services/workerPool');
const { Readable } = require('stream');

test('security - HTML inline JS minification preserves code after single-line comments', async () => {
  const html = Buffer.from(`<!DOCTYPE html>
<html>
  <head><style>body { color: #ffffff; }</style></head>
  <body>
    <script>
      // single line comment that must not swallow following code
      function greet(name) {
        const msg = "hi " + name;
        return msg;
      }
      window.__greet = greet;
    </script>
    <p>  Hello   World  </p>
  </body>
</html>`);

  const res = await optimizeText(html, 'text/html', 'extreme');
  const out = res.buffer.toString('utf8');
  assert.ok(out.includes('window.__greet'), 'Code after // comment must remain intact');
  assert.ok(!out.includes('// single line comment'), 'Single-line comment should be stripped');
  assert.ok(out.includes('color:#fff'), 'Inline CSS should be minified');
});

test('security - HTML data-condense-ignore resists comment marker spoofing', async () => {
  const html = Buffer.from(
    '<div data-condense-ignore><p><!-- htmlmin:ignore -->   keep   me   </p></div><p>   collapse   me   </p>'
  );
  const res = await optimizeText(html, 'text/html', 'extreme');
  const out = res.buffer.toString('utf8');
  assert.ok(out.includes('   keep   me   '), 'Ignored block must remain verbatim even with spoofed marker');
  assert.ok(!out.includes('   collapse   me   '), 'Outside content must still be minified');
});

test('security - SVG optimization via svgo v4 removes namespace-prefixed script links', async () => {
  const svg = Buffer.from(
    '<svg xmlns="http://www.w3.org/2000/svg" xmlns:svg="http://www.w3.org/2000/svg"><script>alert(1)</script><svg:a href="javascript:alert(2)"><rect width="10" height="10"/></svg:a></svg>'
  );
  const res = await optimizeText(svg, 'image/svg+xml', 'extreme');
  const out = res.buffer.toString('utf8');
  assert.ok(!out.includes('<script'), 'Script element must be removed');
  assert.ok(!out.includes('javascript:'), 'javascript: URL must be removed');
});

test('security - text/css uses lightningcss and text/x-scss remains compatible', async () => {
  const cssRes = await optimizeText(
    Buffer.from('body { color: #ffffff; margin: 0px 0px 0px 0px; }'),
    'text/css',
    'extreme'
  );
  assert.strictEqual(cssRes.buffer.toString('utf8'), 'body{color:#fff;margin:0}');

  const scssRes = await optimizeText(
    Buffer.from('$c: #fff; .box { color: $c; padding: 0; }'),
    'text/x-scss',
    'balanced'
  );
  assert.ok(scssRes.buffer.toString('utf8').includes('.box'));
});

test('security - Less/SCSS fallback strips block comments in linear time', async () => {
  const repeated = 'a/*x*/'.repeat(5000);
  const scss = `/* removed block comment */ $c: red; ${repeated} broken {`;
  const res = await optimizeText(Buffer.from(scss), 'text/x-scss', 'balanced');
  const out = res.buffer.toString('utf8');
  assert.ok(!out.includes('removed block comment'), 'Block comments should be removed');
  assert.ok(!out.includes('/*'), 'Matched block comment markers should be removed');
});

test('security - generatePictureHtml escapes dynamic attributes', () => {
  const html = generatePictureHtml(
    {
      original: { width: 100, height: 100, size: 10, mimeType: 'image/png' },
      variants: [{ mimeType: 'image/png', width: 100, buffer: Buffer.from('abc') }],
    },
    {
      alt: '"><script>alert(1)</script>',
      className: 'hero" onmouseover="alert(2)',
      sizes: '100vw" onerror="alert(3)',
      loading: 'lazy" data-x="1',
    }
  );
  assert.ok(!html.includes('<script>'), 'Raw script tag must be escaped');
  assert.ok(!html.includes('onmouseover="alert'), 'Attribute breakout must be escaped');
  assert.ok(html.includes('&lt;script&gt;'), 'Escaped markup should appear in attribute');
});

test('security - optimizePerceptualImage rejects disallowed targetFormat', async () => {
  await assert.rejects(
    () => optimizePerceptualImage(Buffer.from('x'), 'image/png', { targetFormat: 'svg+xml' }),
    /Unsupported target format/
  );
});

test('security - optimizeFont rejects truncated table directory and out-of-bounds offset', () => {
  const badDir = Buffer.alloc(12);
  badDir.writeUInt32BE(0x00010000, 0); // TTF magic
  badDir.writeUInt16BE(50, 4); // Claims 50 tables in a 12-byte buffer
  assert.throws(() => optimizeFont(badDir), /table directory exceeds buffer length/);

  const badOffset = Buffer.alloc(28);
  badOffset.writeUInt32BE(0x00010000, 0);
  badOffset.writeUInt16BE(1, 4);
  badOffset.write('cmap', 12, 4, 'ascii');
  badOffset.writeUInt32BE(0, 16);
  badOffset.writeUInt32BE(100, 20); // Offset past end
  badOffset.writeUInt32BE(20, 24);
  assert.throws(() => optimizeFont(badOffset), /extends past end of buffer/);
});

test('security - optimizeWasm rejects truncated header, oversized LEB128, and bad section size', () => {
  assert.throws(() => optimizeWasm(Buffer.from([0x00, 0x61, 0x73, 0x6d])), /truncated header/);

  const badLeb = Buffer.from([0x00, 0x61, 0x73, 0x6d, 0x01, 0x00, 0x00, 0x00, 0x01, 0x80, 0x80, 0x80, 0x80, 0x80, 0x01]);
  assert.throws(() => optimizeWasm(badLeb), /LEB128/);

  const badSize = Buffer.from([0x00, 0x61, 0x73, 0x6d, 0x01, 0x00, 0x00, 0x00, 0x01, 0x50, 0x00]);
  assert.throws(() => optimizeWasm(badSize), /extends past end of buffer/);
});

test('security - optimizeZip rejects traversal entry paths', async () => {
  const maliciousZip = fflate.zipSync({
    '../evil.txt': new Uint8Array(Buffer.from('nope')),
  });
  await assert.rejects(() => optimizeZip(maliciousZip), /unsafe entry path/);
});

test('security - presetService blocks prototype pollution keys', () => {
  assert.strictEqual(getPreset('constructor'), null);
  assert.strictEqual(getPreset('__proto__'), null);
  assert.strictEqual(getPreset('toString'), null);
  assert.throws(() => registerPreset('__proto__', { method: 'extreme' }), /Invalid preset name/);
  assert.strictEqual(Object.getPrototypeOf(listPresets()), null);
});

test('security - cacheService generates deterministic keys and handles circular options', () => {
  const buf = Buffer.from('hello');
  const k1 = createCacheKey(buf, 'text/plain', 'quality', { a: 1, b: 2 });
  const k2 = createCacheKey(buf, 'text/plain', 'quality', { b: 2, a: 1 });
  assert.strictEqual(k1, k2);

  const circular = { a: 1 };
  circular.self = circular;
  const k3 = createCacheKey(buf, 'text/plain', 'quality', circular);
  assert.strictEqual(typeof k3, 'string');
  assert.strictEqual(k3.length, 64);

  // Boundary collision check
  const c1 = createCacheKey(Buffer.from('ab'), 'text/html', 'quality', {});
  const c2 = createCacheKey(Buffer.from('a'), 'btext/html', 'quality', {});
  assert.notStrictEqual(c1, c2);
});

test('security - telemetryService protects reserved event fields', () => {
  telemetry.reset();
  telemetry.record('text', 100, 50, 10, {
    category: 'spoofed',
    bytesIn: 999999,
    timestamp: 0,
    customTag: 'ok',
  });
  const ev = telemetry.getMetrics().recentEvents[0];
  assert.strictEqual(ev.category, 'text');
  assert.strictEqual(ev.bytesIn, 100);
  assert.ok(ev.timestamp > 0);
  assert.strictEqual(ev.customTag, 'ok');
});

test('security - pipelineService stream enforces maxStreamBytes limit', async () => {
  const transform = createPipeline({ maxStreamBytes: 10 }).stream('text/css');
  await assert.rejects(async () => {
    const src = Readable.from([Buffer.from('123456'), Buffer.from('789012')]);
    await new Promise((resolve, reject) => {
      const out = src.pipe(transform);
      out.on('error', reject);
      out.on('end', resolve);
      out.resume();
    });
  }, /exceeds maximum buffered size/);
});

test('security - svgSpriteService sanitizes viewBox and identifiers', async () => {
  const res = await packSvgSprites([
    {
      id: 'bad"id\r\n<x>',
      svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24&quot; onclick=&quot;alert(1)"><circle cx="12" cy="12" r="5"/></svg>',
    },
  ]);
  assert.ok(!res.symbolIds[0].includes('\n') && !res.symbolIds[0].includes('"'));
  const xml = res.buffer.toString('utf8');
  assert.ok(!xml.includes('onclick'), 'Injected attribute in viewBox must be rejected');
});

test('security - ssimService validates buffer lengths', () => {
  assert.throws(() => calculateSSIM(Buffer.alloc(4), Buffer.alloc(4), { width: 4, height: 4, channels: 3 }));
  assert.throws(() => calculatePSNR(Buffer.alloc(4), Buffer.alloc(6)));
});

test('security - tokenManglingService honors preservePatterns', () => {
  const res = mangleTokens(
    {
      html: '<div class="keep-me mangle-me"></div>',
      css: '.keep-me{color:red}.mangle-me{color:blue}',
    },
    { preservePatterns: [/^keep-/] }
  );
  assert.ok(res.html.toString('utf8').includes('keep-me'));
  assert.ok(!res.html.toString('utf8').includes('mangle-me'));
});

test('security - WorkerPool destroy clears queue without hanging', async () => {
  const pool = new WorkerPool(1);
  pool.destroy();
  const res = await pool.runTask({
    type: 'text',
    buffer: Buffer.from('body { color: #ffffff; }'),
    mimeType: 'text/css',
    method: 'extreme',
  });
  assert.strictEqual(res.buffer.toString('utf8'), 'body{color:#fff}');
});
