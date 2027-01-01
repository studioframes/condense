# Configuration Guide

Condense reads configuration from environment variables, programmatic options, and built-in presets.

## Environment Variables

| Variable | Default | Description |
| :--- | :--- | :--- |
| `PORT` | `3000` | Port for the standalone HTTP server launched by the CLI. |
| `CONDENSE_CACHE` | `false` | Set to `'true'` to enable the in-memory LRU cache. |
| `CONDENSE_CACHE_MAX_ENTRIES` | `500` | Maximum number of cached items when caching is enabled. |
| `CONDENSE_CACHE_MAX_SIZE` | `52428800` (50 MB) | Maximum total buffered size of cached items in bytes. |
| `NODE_ENV` | unset | When set to `'development'`, unexpected `5xx` responses include error messages; otherwise a generic `Internal Server Error` is returned. |

## Built-In Optimization Presets

The following built-in presets are registered in `src/services/presetService.js`:

- **`web-hero`**: `balanced`, `width: 1920`, `fit: 'inside'`, `targetFormat: 'webp'`, `keepMetadata: false`.
- **`avatar`**: `extreme`, `width: 256`, `height: 256`, `fit: 'cover'`, `cropStrategy: 'attention'`, `targetFormat: 'webp'`.
- **`thumbnail`**: `balanced`, `width: 320`, `height: 180`, `fit: 'cover'`, `targetFormat: 'webp'`.
- **`podcast-audio`**: `balanced`, `normalizeAudio: true`, `loudnorm: true`.
- **`production-bundle`**: `extreme`, `mangleTokens: true`, `dropConsole: true`.
- **`email-safe`**: `quality`, `keepMetadata: true`.
- **`lossless-archive`**: `quality`, `keepFormat: true`.
- **`wasm-micro`**: `extreme`.

### Registering Custom Presets

```javascript
const { registerPreset, listPresets } = require('@studioframes/condense');

registerPreset('my-custom-recipe', {
  description: 'Custom balanced WebP preset',
  category: 'image',
  method: 'balanced',
  options: {
    targetFormat: 'webp',
    width: 1200,
    fit: 'inside',
  },
});

console.log(Object.keys(listPresets()));
```

## Request-Level Options (`POST /optimize`)

When using the HTTP API, query/body parameters are strictly allowlisted:

- `method`: `'quality'`, `'balanced'`, or `'extreme'`
- `preset`: Named preset (e.g. `'web-hero'`, `'avatar'`, `'lossless-archive'`)
- `perceptual`: `'true'` to run adaptive SSIM binary search for images
- `targetSSIM`: Number between `0` and `1` (default: `0.96`)
- `width`, `height`, `fit`, `gravity` / `cropStrategy`: Image/video dimensions and cropping
- `keepMetadata`: `'true'` to retain image metadata (e.g., attribution/licensing/EXIF)
- `keepFormat`: `'true'` to avoid converting GIFs to WebP
- `targetFormat`: Target image format (`'webp'`, `'avif'`, `'jpeg'`, `'png'`)
- `responsive`: `'true'` to generate a responsive matrix (`widths` accepts up to 12 positive integers from `1` to `10000`)
- `faststart`: `'true'` to enable progressive MP4 streaming (uses a private temp directory cleaned up after streaming)
- `thumbnail`: `'true'` to extract the first frame of a video as a **WebP** thumbnail
- `normalizeAudio`: `'true'` to apply EBU R128 loudness normalization
