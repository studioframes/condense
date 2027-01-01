'use strict';

const { LRUCache } = require('lru-cache');
const crypto = require('crypto');

const parsedMaxEntries = parseInt(process.env.CONDENSE_CACHE_MAX_ENTRIES, 10);
const parsedMaxSize = parseInt(process.env.CONDENSE_CACHE_MAX_SIZE, 10);

const cache = new LRUCache({
  max: Number.isInteger(parsedMaxEntries) && parsedMaxEntries > 0 ? parsedMaxEntries : 500,
  maxSize: Number.isInteger(parsedMaxSize) && parsedMaxSize > 0 ? parsedMaxSize : 50 * 1024 * 1024,
  sizeCalculation: (value) => value.buffer.length,
});

function isEnabled() {
  return process.env.CONDENSE_CACHE === 'true';
}

function stableStringify(value, seen = new WeakSet()) {
  if (value === null || value === undefined) return String(value);
  if (typeof value !== 'object') return JSON.stringify(value);
  if (seen.has(value)) return '"[Circular]"';
  seen.add(value);
  if (Array.isArray(value)) {
    return `[${value.map((item) => stableStringify(item, seen)).join(',')}]`;
  }
  const keys = Object.keys(value).sort();
  return `{${keys.map((k) => `${JSON.stringify(k)}:${stableStringify(value[k], seen)}`).join(',')}}`;
}

function createCacheKey(buffer, mimeType, method, options) {
  const hash = crypto.createHash('sha256');
  const buf = Buffer.isBuffer(buffer) ? buffer : Buffer.from(buffer);
  hash.update(String(buf.length));
  hash.update('\0');
  hash.update(buf);
  hash.update('\0');
  hash.update(String(mimeType || ''));
  hash.update('\0');
  hash.update(String(method || ''));
  hash.update('\0');
  hash.update(stableStringify(options || {}));
  return hash.digest('hex');
}

function getCached(key) {
  if (!isEnabled()) {
    return undefined;
  }
  return cache.get(key);
}

function setCached(key, result) {
  if (!isEnabled()) {
    return;
  }
  if (result && result.buffer) {
    cache.set(key, result);
  }
}

module.exports = { isEnabled, createCacheKey, getCached, setCached };
