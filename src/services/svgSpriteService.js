'use strict';

const { optimize: optimizeSvg } = require('svgo');

const SAFE_VIEWBOX_RE = /^-?\d+(?:\.\d+)?[\s,]+-?\d+(?:\.\d+)?[\s,]+(?:\d+(?:\.\d+)?)[\s,]+(?:\d+(?:\.\d+)?)$/;

/**
 * Parses viewBox or width/height attributes from an SVG string and validates format.
 */
function extractViewBox(svgString) {
  const viewBoxMatch = svgString.match(/viewBox=["']([^"']+)["']/i);
  if (viewBoxMatch) {
    const candidate = viewBoxMatch[1].trim();
    if (SAFE_VIEWBOX_RE.test(candidate)) {
      return candidate.replace(/[\s,]+/g, ' ');
    }
  }

  const widthMatch = svgString.match(/width=["'](\d+(?:\.\d+)?)(?:px)?["']/i);
  const heightMatch = svgString.match(/height=["'](\d+(?:\.\d+)?)(?:px)?["']/i);

  if (widthMatch && heightMatch) {
    return `0 0 ${widthMatch[1]} ${heightMatch[1]}`;
  }

  return '0 0 24 24'; // Default fallback viewBox
}

/**
 * Removes XML declarations, DOCTYPE blocks, and comments in linear time without
 * backtracking regex loops.
 */
function stripPrologueAndComments(svgString) {
  let result = '';
  let cursor = 0;
  const len = svgString.length;

  while (cursor < len) {
    const lt = svgString.indexOf('<', cursor);
    if (lt === -1) {
      result += svgString.slice(cursor);
      break;
    }

    result += svgString.slice(cursor, lt);

    if (svgString.startsWith('<!--', lt)) {
      const end = svgString.indexOf('-->', lt + 4);
      if (end === -1) break;
      cursor = end + 3;
      continue;
    }

    if (svgString.startsWith('<?', lt)) {
      const end = svgString.indexOf('?>', lt + 2);
      if (end === -1) break;
      cursor = end + 2;
      continue;
    }

    if (svgString.slice(lt, lt + 9).toUpperCase() === '<!DOCTYPE') {
      // Handle optional internal subset [...]
      let pos = lt + 9;
      let bracketDepth = 0;
      while (pos < len) {
        const ch = svgString[pos];
        if (ch === '[') bracketDepth++;
        else if (ch === ']' && bracketDepth > 0) bracketDepth--;
        else if (ch === '>' && bracketDepth === 0) {
          pos++;
          break;
        }
        pos++;
      }
      cursor = pos;
      continue;
    }

    result += '<';
    cursor = lt + 1;
  }

  return result;
}

/**
 * Extracts the inner XML content from an SVG string (between <svg...> and </svg>)
 */
function extractInnerSvg(svgString) {
  const cleaned = stripPrologueAndComments(svgString);
  const startMatch = cleaned.match(/<svg\b[^>]*>/i);
  if (!startMatch) return '';

  const startIndex = startMatch.index + startMatch[0].length;
  const endIndex = cleaned.toLowerCase().lastIndexOf('</svg>');

  if (endIndex === -1 || endIndex <= startIndex) return '';

  return cleaned.substring(startIndex, endIndex).trim();
}

function sanitizeIdentifier(raw, fallback) {
  const cleaned = String(raw ?? '').replace(/[^a-zA-Z0-9_-]/g, '-');
  return cleaned || fallback;
}

/**
 * In-memory SVG spritesheet packer.
 * Packs multiple SVG files into a single optimized SVG <defs><symbol> sprite.
 *
 * @param {Array<{ id: string, svg: string|Buffer }>|Object<string, string|Buffer>} items - SVGs to pack
 * @param {Object} options - { method: 'quality'|'balanced'|'extreme', prefix: string }
 * @returns {Promise<{ buffer: Buffer, outMime: string, symbolIds: string[], stats: Object }>}
 */
async function packSvgSprites(items, options = {}) {
  const method = options.method || 'balanced';
  const prefix = sanitizeIdentifier(options.prefix || 'icon-', 'icon-');

  // Normalize input into an array of { id, content }
  const normalizedList = [];
  if (Array.isArray(items)) {
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      if (!item || typeof item !== 'object') continue;
      const id = item.id || `${prefix}${i + 1}`;
      const content = Buffer.isBuffer(item.svg)
        ? item.svg.toString('utf8')
        : String(item.svg || item.content || '');
      normalizedList.push({ id, content, origLen: Buffer.byteLength(content) });
    }
  } else if (items && typeof items === 'object') {
    for (const [key, val] of Object.entries(items)) {
      const id = key.startsWith(prefix) ? key : `${prefix}${key}`;
      const content = Buffer.isBuffer(val) ? val.toString('utf8') : String(val);
      normalizedList.push({ id, content, origLen: Buffer.byteLength(content) });
    }
  }

  if (normalizedList.length === 0) {
    throw new Error('No SVG items provided for spritesheet packing');
  }

  let totalOriginalSize = 0;
  const symbols = [];
  const symbolIds = [];

  for (let i = 0; i < normalizedList.length; i++) {
    const item = normalizedList[i];
    totalOriginalSize += item.origLen;

    // Optimize individual SVG first (SVGO v4 removes scripts and entity expansion attacks)
    const optimized = optimizeSvg(item.content, {
      multipass: method === 'extreme' || method === 'balanced',
      plugins: [
        {
          name: 'preset-default',
          params: {
            overrides: {
              cleanupIds: false,
            },
          },
        },
        { name: 'removeScripts' },
      ],
    });
    const optimizedSvg = optimized.data;

    const viewBox = extractViewBox(optimizedSvg);
    const innerContent = extractInnerSvg(optimizedSvg);

    const cleanId = sanitizeIdentifier(item.id, `${prefix}${i + 1}`);
    symbolIds.push(cleanId);

    symbols.push(`<symbol id="${cleanId}" viewBox="${viewBox}">${innerContent}</symbol>`);
  }

  // Construct complete spritesheet
  const spritesheetSvg = [
    '<svg xmlns="http://www.w3.org/2000/svg" style="display:none;">',
    '<defs>',
    symbols.join('\n'),
    '</defs>',
    '</svg>',
  ].join('\n');

  // Final pass minification without stripping symbols or IDs
  const finalOptimized = optimizeSvg(spritesheetSvg, {
    multipass: true,
    plugins: [
      {
        name: 'preset-default',
        params: {
          overrides: {
            cleanupIds: false,
            collapseGroups: false,
            removeUselessDefs: false,
            removeHiddenElems: false,
          },
        },
      },
      { name: 'removeScripts' },
    ],
    js2svg: {
      indent: method === 'quality' ? 2 : 0,
      pretty: method === 'quality',
    },
  });

  const outBuffer = Buffer.from(finalOptimized.data, 'utf8');
  const packedSize = outBuffer.length;
  const savings = totalOriginalSize > 0
    ? Number((((totalOriginalSize - packedSize) / totalOriginalSize) * 100).toFixed(1))
    : 0;

  return {
    buffer: outBuffer,
    outMime: 'image/svg+xml',
    symbolIds,
    stats: {
      count: normalizedList.length,
      originalSize: totalOriginalSize,
      packedSize,
      savings,
    },
  };
}

module.exports = {
  packSvgSprites,
};
