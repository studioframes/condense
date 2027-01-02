'use strict';

const crypto = require('crypto');
const { minify: terserMinify } = require('terser');
const esbuild = require('esbuild');
const CleanCSS = require('clean-css');
const lightningcss = require('lightningcss');
const minifyHtml = require('@minify-html/node');
const { Parser } = require('htmlparser2');
const { optimize: optimizeSvg } = require('svgo');
const yaml = require('js-yaml');

const NON_JS_SCRIPT_TYPES = new Set([
  'application/json',
  'application/ld+json',
  'importmap',
  'speculationrules',
  'text/template',
  'text/x-template',
  'text/html',
]);

/**
 * Replaces elements carrying `data-condense-ignore` with collision-proof
 * placeholder tokens so the HTML minifier leaves their original markup intact
 * and untrusted HTML cannot spoof comment markers.
 */
function extractIgnoredRegions(htmlString) {
  let prefix = `__CONDENSE_IGNORE_${crypto.randomBytes(12).toString('hex')}_`;
  while (htmlString.includes(prefix)) {
    prefix = `__CONDENSE_IGNORE_${crypto.randomBytes(12).toString('hex')}_`;
  }

  const regions = new Map();
  let output = '';
  let lastIndex = 0;
  let ignoreDepth = 0;
  let regionStart = 0;

  const parser = new Parser(
    {
      onopentag(_name, attributes) {
        const hasIgnore =
          attributes && Object.prototype.hasOwnProperty.call(attributes, 'data-condense-ignore');

        if (ignoreDepth === 0 && hasIgnore) {
          output += htmlString.substring(lastIndex, parser.startIndex);
          regionStart = parser.startIndex;
          ignoreDepth = 1;
        } else if (ignoreDepth > 0) {
          ignoreDepth++;
        }
      },
      onclosetag() {
        if (ignoreDepth > 0) {
          ignoreDepth--;
          if (ignoreDepth === 0) {
            const endOfTagIndex = parser.endIndex + 1;
            const token = `${prefix}${regions.size}__`;
            regions.set(token, htmlString.substring(regionStart, endOfTagIndex));
            output += token;
            lastIndex = endOfTagIndex;
          }
        }
      },
    },
    { lowerCaseTags: false, lowerCaseAttributeNames: true }
  );

  parser.write(htmlString);
  parser.end();

  if (ignoreDepth > 0) {
    const token = `${prefix}${regions.size}__`;
    regions.set(token, htmlString.substring(regionStart));
    output += token;
  } else {
    output += htmlString.substring(lastIndex);
  }

  return { html: output, regions };
}

function restoreIgnoredRegions(htmlString, regions) {
  let result = htmlString;
  for (const [token, original] of regions.entries()) {
    result = result.replace(token, () => original);
  }
  return result;
}

/**
 * Minifies CSS using Rust-powered Lightning CSS (faster & tighter output than
 * clean-css for standard CSS). Falls back gracefully on syntax errors only when
 * `allowFallback` is true.
 */
function minifyCssString(cssString, isExtreme, isBalanced) {
  const result = lightningcss.transform({
    filename: 'inline.css',
    code: Buffer.from(cssString, 'utf8'),
    minify: true,
    errorRecovery: !isExtreme && !isBalanced,
  });
  return result.code.toString('utf8');
}

function isJavaScriptType(typeAttr) {
  if (!typeAttr) return true;
  const normalized = typeAttr.split(';')[0].trim().toLowerCase();
  if (!normalized || normalized === 'module') return true;
  if (NON_JS_SCRIPT_TYPES.has(normalized)) return false;
  return (
    normalized === 'text/javascript' ||
    normalized === 'application/javascript' ||
    normalized === 'text/ecmascript' ||
    normalized === 'application/ecmascript' ||
    normalized.endsWith('+javascript')
  );
}

/**
 * Minifies inline `<script>` and `<style>` blocks safely using esbuild and
 * Lightning CSS prior to structural HTML minification.
 *
 * Doing this outside `@minify-html/node` avoids a known upstream inline JS bug
 * where single-line `//` comments can eat subsequent code when newlines collapse,
 * while remaining much faster than `html-minifier-terser`.
 */
async function minifyInlineAssets(htmlString, isExtreme, isBalanced) {
  const blocks = [];
  let activeTag = null;
  let contentStart = -1;
  let skipBlock = false;
  let scriptType = '';

  const parser = new Parser(
    {
      onopentag(name, attributes) {
        const lower = name.toLowerCase();
        if (lower === 'script' || lower === 'style') {
          activeTag = lower;
          contentStart = parser.endIndex + 1;
          const hasSrc =
            attributes && Object.prototype.hasOwnProperty.call(attributes, 'src') && attributes.src !== '';
          scriptType = attributes && attributes.type ? String(attributes.type) : '';
          skipBlock = lower === 'script' ? hasSrc || !isJavaScriptType(scriptType) : false;
        }
      },
      onclosetag(name) {
        const lower = name.toLowerCase();
        if (activeTag === lower && contentStart !== -1) {
          const contentEnd = parser.startIndex;
          if (!skipBlock && contentEnd > contentStart) {
            blocks.push({
              tag: lower,
              start: contentStart,
              end: contentEnd,
              raw: htmlString.slice(contentStart, contentEnd),
              type: scriptType,
            });
          }
          activeTag = null;
          contentStart = -1;
          skipBlock = false;
          scriptType = '';
        }
      },
    },
    { lowerCaseTags: false, lowerCaseAttributeNames: true }
  );

  parser.write(htmlString);
  parser.end();

  if (blocks.length === 0) return htmlString;

  let output = '';
  let cursor = 0;

  for (const block of blocks) {
    output += htmlString.slice(cursor, block.start);
    let replacement = block.raw;

    try {
      if (block.tag === 'style') {
        const minified = minifyCssString(block.raw, isExtreme, isBalanced);
        if (minified.length <= block.raw.length) {
          replacement = minified;
        }
      } else if (block.tag === 'script') {
        const trimmed = block.raw.trim();
        if (trimmed.length > 0 && !trimmed.includes('/* condense-ignore */')) {
          const transformed = await esbuild.transform(block.raw, {
            loader: 'js',
            target: 'es2020',
            minifyWhitespace: true,
            minifySyntax: true,
            minifyIdentifiers: isExtreme,
          });
          // Guard against closing </script> sequences inside minified output
          const safeCode = transformed.code
            .trim()
            .replace(/<\/script/gi, '<\\/script');
          if (safeCode.length <= block.raw.length) {
            replacement = safeCode;
          }
        }
      }
    } catch {
      // Preserve original inline block if parsing fails on unusual template syntax
      replacement = block.raw;
    }

    output += replacement;
    cursor = block.end;
  }

  output += htmlString.slice(cursor);
  return output;
}

/**
 * Strips XML comments safely in linear time without backtracking regexes.
 */
function stripXmlComments(xmlString) {
  let result = xmlString;
  let previous;
  do {
    previous = result;
    let temp = '';
    let i = 0;
    while (i < result.length) {
      const start = result.indexOf('<!--', i);
      if (start === -1) {
        temp += result.slice(i);
        break;
      }
      temp += result.slice(i, start);
      const end = result.indexOf('-->', start + 4);
      if (end === -1) {
        temp += result.slice(start);
        break;
      }
      i = end + 3;
    }
    result = temp;
  } while (result !== previous);
  return result;
}

/**
 * Strips CSS-style block comments safely in linear time.
 */
function stripBlockComments(source) {
  let output = '';
  let cursor = 0;
  while (cursor < source.length) {
    const start = source.indexOf('/*', cursor);
    if (start === -1) {
      output += source.slice(cursor);
      break;
    }
    output += source.slice(cursor, start);
    const end = source.indexOf('*/', start + 2);
    if (end === -1) {
      output += source.slice(start);
      break;
    }
    cursor = end + 2;
  }
  return output;
}

function getCleanCssOptions(isExtreme, isBalanced) {
  if (isExtreme) {
    return { level: 2 };
  }
  if (isBalanced) {
    return { level: { 1: { all: true }, 2: { restructureRules: true } } };
  }
  return { level: 1 };
}

async function optimizeText(buffer, mimeType, method) {
  const input = buffer.toString('utf8');
  let output = input;
  const isExtreme = method === 'extreme';
  const isBalanced = method === 'balanced';

  try {
    // --- HTML ---
    if (mimeType === 'text/html') {
      // 1. Extract `data-condense-ignore` subtrees into collision-proof placeholders
      const { html: withoutIgnored, regions } = extractIgnoredRegions(input);

      // 2. Minify inline <script> and <style> safely via esbuild + Lightning CSS
      const withMinifiedInline = await minifyInlineAssets(withoutIgnored, isExtreme, isBalanced);

      // 3. Configure Rust-powered HTML minifier (disabling built-in JS minifier
      //    so inline // comments cannot corrupt following statements)
      const htmlOptions = isExtreme
        ? {
            minify_js: false,
            minify_css: false,
            keep_comments: false,
            keep_closing_tags: false,
            keep_html_and_head_opening_tags: false,
            allow_removing_spaces_between_attributes: true,
            minify_doctype: true,
            remove_processing_instructions: true,
          }
        : isBalanced
          ? {
              minify_js: false,
              minify_css: false,
              keep_comments: false,
              keep_closing_tags: true,
              keep_html_and_head_opening_tags: true,
              allow_removing_spaces_between_attributes: false,
              minify_doctype: true,
            }
          : {
              minify_js: false,
              minify_css: false,
              keep_comments: false,
              keep_closing_tags: true,
              keep_html_and_head_opening_tags: true,
              allow_removing_spaces_between_attributes: false,
              minify_doctype: true,
            };

      const minifiedBuffer = minifyHtml.minify(Buffer.from(withMinifiedInline, 'utf8'), htmlOptions);

      // 4. Restore ignored subtrees verbatim
      output = restoreIgnoredRegions(minifiedBuffer.toString('utf8'), regions);
    } else if (mimeType === 'application/javascript' || mimeType === 'text/javascript') {
      // --- JavaScript ---
      if (input.includes('/* condense-ignore */')) {
        return { buffer, outMime: mimeType };
      }

      let options;
      if (isExtreme) {
        options = { compress: { passes: 2 }, mangle: { toplevel: true } };
      } else if (isBalanced) {
        options = { compress: { passes: 1, dead_code: true }, mangle: true };
      } else {
        options = { compress: true, mangle: true };
      }

      const result = await terserMinify(input, options);
      output = typeof result.code === 'string' ? result.code : input;
    } else if (mimeType === 'text/css') {
      // --- CSS (Lightning CSS: faster and tighter than clean-css) ---
      if (input.includes('/* condense-ignore */')) {
        return { buffer, outMime: mimeType };
      }

      output = minifyCssString(input, isExtreme, isBalanced);
    } else if (mimeType === 'application/json') {
      // --- JSON ---
      const parsed = JSON.parse(input);
      output = JSON.stringify(parsed);
    } else if (mimeType === 'image/svg+xml') {
      // --- SVG (SVGO v4 with entity expansion & removeScripts protections) ---
      const svgOptions = isExtreme || isBalanced
        ? {
            multipass: true,
            plugins: [
              { name: 'preset-default' },
              { name: 'removeScripts' },
            ],
            js2svg: { indent: 0, pretty: false },
          }
        : {
            multipass: false,
            plugins: [
              { name: 'preset-default' },
              { name: 'removeScripts' },
            ],
            js2svg: { indent: 2, pretty: true },
          };
      const result = optimizeSvg(input, svgOptions);
      output = result.data;
    } else if (mimeType === 'application/xml' || mimeType === 'text/xml') {
      // --- XML ---
      output = stripXmlComments(output);
      // Collapse whitespace between tags
      output = output.replace(/>\s+</g, '><');
      if (isExtreme) {
        output = output.trim().replace(/\s+/g, ' ');
      }
    } else if (mimeType === 'text/yaml' || mimeType === 'application/x-yaml') {
      // --- YAML ---
      const parsed = yaml.load(input);
      if (isExtreme) {
        output = yaml.dump(parsed, { flowLevel: 0, lineWidth: -1 });
      } else {
        output = yaml.dump(parsed, { lineWidth: -1 });
      }
    } else if (mimeType === 'text/less' || mimeType === 'text/x-scss') {
      // --- Less / SCSS (clean-css handles preprocessor syntax without crashing) ---
      if (input.includes('/* condense-ignore */')) {
        return { buffer, outMime: mimeType };
      }

      const result = new CleanCSS(getCleanCssOptions(isExtreme, isBalanced)).minify(input);
      if (result.errors.length === 0 && (result.styles.length > 0 || input.trim().length === 0)) {
        output = result.styles;
      } else {
        // Fallback: preserve preprocessor declarations instead of silently dropping rules
        output = stripBlockComments(input)
          .replace(/(^|\s)\/\/[^\n]*/g, '$1')
          .replace(/\s+/g, ' ')
          .trim();
      }
    } else if (mimeType === 'application/graphql') {
      // --- GraphQL ---
      output = input.replace(/#[^\n]*/g, '');
      output = output.replace(/\s+/g, ' ').trim();
      if (isExtreme) {
        output = output.replace(/\s*([{}():,])\s*/g, '$1');
      }
    }

    return { buffer: Buffer.from(output, 'utf8'), outMime: mimeType };
  } catch (error) {
    throw new Error(`Text/Code optimization failed: ${error.message}`);
  }
}

module.exports = { optimizeText };
