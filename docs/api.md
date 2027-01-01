# API Reference

Condense provides four integration surfaces:
1. **Programmatic SDK & Fluent Pipelines** for in-process Node.js usage.
2. **Worker Pool** for offloading tasks to background `worker_threads`.
3. **HTTP Server & Express App** for microservice or middleware integration.
4. **CLI** for local file and directory optimization.

---

## 1. Programmatic SDK Exports

```javascript
const condense = require('@studioframes/condense');
const {
  createPipeline,
  CondensePipeline,
  WorkerPool,
  getWorkerPool,
  optimizeImage,
  optimizePerceptualImage,
  generateResponsiveMatrix,
  generatePictureHtml,
  optimizeText,
  optimizeMediaStream,
  extractVideoThumbnail,
  optimizeEsbuild,
  optimizeWasm,
  optimizeZip,
  optimizeFont,
  optimizePdf,
  packSvgSprites,
  mangleTokens,
  calculateSSIM,
  calculatePSNR,
  presets,
  registerPreset,
  getPreset,
  listPresets,
  telemetry,
  condenseApp,
} = condense;
```

---

### Fluent Pipeline: `createPipeline(options)`
Constructs a chainable processing pipeline. Calling `condense(options)` is equivalent to `createPipeline(options)`.

**Methods:**
- `.preset(presetName, overrides?)`: Applies a built-in or custom preset.
- `.method(mode)`: `'quality'`, `'balanced'`, or `'extreme'`.
- `.resize(resizeOptions)`: Merges `{ width, height, fit, gravity }`.
- `.convert(targetFormat)`: Sets target image format (`'webp'`, `'avif'`, `'jpeg'`, `'png'`).
- `.perceptual({ targetSSIM })`: Enables adaptive SSIM optimization (`0`–`1`, default `0.96`).
- `.image(opts)` / `.text(opts)` / `.wasm(opts)` / `.archive(opts)`: Merges category options.
- `.process(inputBuffer, mimeOrPath)`: Returns `Promise<{ buffer, outMime, stats }>`.
- `.stream(mimeOrExt)`: Returns a Node.js `Transform` stream (bounded at `50 MB` by default; override via `maxStreamBytes`).

```javascript
const { buffer, outMime, stats } = await createPipeline()
  .preset('web-hero')
  .process(rawImage, 'image/jpeg');
```

---

### Perceptual Image Optimizer: `optimizePerceptualImage(buffer, mimeType, options)`
Optimizes an image via binary search against an SSIM target.

**Options:**
- `targetSSIM` (number, default: `0.96`): Clamped to `0`–`1`.
- `minQuality` (number, default: `20`), `maxQuality` (number, default: `95`).
- `targetFormat` (`'webp' | 'avif' | 'jpeg' | 'jpg' | 'png'`).

**Returns:** `Promise<{ buffer, outMime, quality, ssim, savingsPercent }>`

---

### Responsive Matrix: `generateResponsiveMatrix(buffer, mimeType, options)`
Generates multi-resolution variants across requested breakpoints and formats.

**Options:**
- `widths` (number[], default: `[320, 640, 1024, 1920]`): Up to 12 unique integers (`1`–`10000`).
- `formats` (string[], default: `['avif', 'webp', 'jpeg']`).
- `method` (`'quality' | 'balanced' | 'extreme'`, default: `'balanced'`).
- `fit`, `cropStrategy` / `gravity`.

**Returns:** `Promise<{ original: { width, height, size, mimeType }, variants: Array<{ format, mimeType, width, height, size, buffer, descriptor }> }>`

Pass the result to `generatePictureHtml(matrixResult, { alt, className, sizes, loading })` to obtain safe, attribute-escaped `<picture>` HTML.

---

### In-Memory SVG Sprites: `packSvgSprites(items, options)`
Packs an array (`[{ id, svg | content }]`) or object map (`{ name: svgStringOrBuffer }`) into a sanitized `<svg><defs><symbol>` spritesheet using SVGO v4 with `removeScripts`.

**Options:** `{ method?: 'quality' | 'balanced' | 'extreme', prefix?: string }`

**Returns:** `Promise<{ buffer, outMime, symbolIds, stats }>`

---

### In-Memory ZIP Optimizer: `optimizeZip(zipBuffer, options)`
Decompresses, optimizes supported internal entries, and repacks the ZIP in memory while enforcing entry count and actual uncompressed byte limits.

**Options:** `{ method?, maxEntries?, maxUncompressedBytes? }`

**Returns:** `Promise<{ buffer, outMime, stats }>`

---

### Font Table Stripper: `optimizeFont(fontBuffer, options)`
Strips discardable SFNT metadata tables (`DSIG`, `VDMX`, `LTSH`, `hdmx`, `PCLT`, `meta`, `feat`) from TrueType/OpenType binaries with strict table bounds validation.

**Options:** `{ method?, stripTables?: string[] }`

**Returns:** `{ buffer, outMime, stats }`

---

### PDF Optimizer: `optimizePdf(pdfBuffer, options)`
Strips comments outside binary stream payloads and removes XMP metadata packets in `balanced`/`extreme` modes while scanning FlateDecode streams within strict decompression caps.

**Options:** `{ method? }`

**Returns:** `{ buffer, outMime, stats }`

---

### Cross-Document Token Mangling: `mangleTokens({ html, css, js }, options)`
Coordinately shortens class names and element IDs across HTML, CSS, and JS strings or buffers.

**Options:** `{ preservePatterns?: RegExp[], reservedTokens?: string[] }`

**Returns:** `{ html: Buffer|null, css: Buffer|null, js: Buffer|null, tokenMap: { classes, ids }, stats }`

---

## 2. Multi-Threaded Worker Pool

```javascript
const { getWorkerPool } = require('@studioframes/condense');

const pool = getWorkerPool();
const result = await pool.runTask({
  type: 'text',
  buffer: Buffer.from('body { color: #ffffff; }'),
  mimeType: 'text/css',
  method: 'extreme',
});
```

Supported task `type` values: `'image'`, `'perceptual-image'`, `'text'`, `'esbuild'`, `'wasm'`, `'archive'`. Call `pool.destroy()` to terminate workers and reject pending tasks cleanly.

---

## 3. HTTP Endpoints

### `POST /optimize`
Accepts a multipart file upload (`file` field, max 50 MB). Supports `method`, `preset`, `perceptual`, `targetSSIM`, `width`, `height`, `fps`, `fit`, `gravity`, `cropStrategy`, `keepMetadata`, `keepFormat`, `targetFormat`, `responsive`, `widths`, `alt`, `faststart`, `thumbnail`, and `normalizeAudio`.

### `POST /mangle`
Accepts JSON `{ html?, css?, js?, options? }` and returns mangled strings, `tokenMap`, and `stats`.

### `POST /sprites`
Accepts JSON `{ items, options? }` and returns the packed `image/svg+xml` buffer with a sanitized `X-Condense-Symbols` header.

### `GET /health`
Returns process status, uptime, memory usage, CPU load, platform, and arch.

### `GET /metrics` & `GET /telemetry`
Returns local in-memory `telemetry.getMetrics()` statistics.

### `GET /presets`
Returns all registered built-in and custom presets.
