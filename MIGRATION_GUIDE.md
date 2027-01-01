# Condense Migration Guide

This guide summarizes the changes developers should expect when upgrading Condense between releases. For a complete history of changes, see [CHANGELOG.md](./CHANGELOG.md).

## Security support and upgrade priority

Before planning a migration, use the latest supported release. According to [SECURITY.md](./SECURITY.md), the recommended target for upgrades is the latest stable release. View [SECURITY.md](./SECURITY.md) for more info.

## Upgrading from 1.0.6 to 1.0.7

No breaking changes were made to public SDK function signatures or CLI commands, and existing `data-condense-ignore` / `/* condense-ignore */` directives continue to work. Review the items below if your workload relies on permissive inputs, large media streams, or custom error handling.

### Engine & Dependency Changes
- **HTML & CSS engines replaced**: Removed `html-minifier-terser` due to unpatched upstream advisories. HTML now uses `@minify-html/node` (`minify_js: false`, `minify_css: false`) with `esbuild` for inline `<script>` blocks, and CSS/inline `<style>` blocks now use `lightningcss` (keeping `clean-css` as a fallback for LESS/SCSS).
- **SVG security**: `svgo` `v4.1.0` now runs with `removeScripts` enabled across SVG optimization and spritesheet packing, backed by `overrides` for `css-select`, `css-what`, and `domutils`.
- **Ethics & privacy docs**: Added [ETHICS.md](./ETHICS.md) documenting local-only in-memory telemetry and heuristic ROI/CO₂ estimates.

### Stricter Limits & Behavioral Changes
- **Media (FFmpeg)**: Restricted with `-protocol_whitelist pipe,fd`, a 30s default timeout (120s max), capped `stderr` draining, and strict numeric validation for video `width`/`height` (`1..16384` integers) and `fps` (`>0..240`).
- **Archives (ZIP)**: Rejects unsafe entry paths (`..`, null bytes, absolute paths, prototype keys) and enforces bounds of `10,000` entries and `256 MB` uncompressed (verified against actual decompressed byte counts).
- **PDF & Binary Parsers**: Enforces `16 MB` per-stream / `64 MB` total `zlib.inflateSync` limits in `optimizePdf`, plus strict bounds validation on SFNT font directories and WebAssembly LEB128/section lengths.
- **Images**: `generateResponsiveMatrix` deduplicates and caps widths to at most 12 integers in `1..10000`. `optimizePerceptualImage` restricts `targetFormat` to `webp`, `avif`, `jpeg`, `jpg`, or `png` and enforces a 40 MP ceiling. `generatePictureHtml` now HTML-escapes dynamic attribute values.
- **Pipeline & Worker Pool**: `pipeline.stream()` caps buffered input at `50 MB` by default (`maxStreamBytes` option). `WorkerPool` caps queued tasks at `500`, rejects active tasks when a worker crashes, and cleans up pending work on `destroy()`.
- **HTTP Server**: Disables `X-Powered-By`, sets `X-Content-Type-Options: nosniff` and `Referrer-Policy: no-referrer`, uses `extended: false` URL-encoded parsing, allowlists request option keys, sanitizes `X-Condense-Symbols` headers, and hides raw `5xx` error details outside development.
- **CLI**: Skips symlinks with cycle tracking, confines outputs inside `-o` (`outputDir`), rejects invalid flag values, sets `process.exitCode = 1` on failures, and handles `SIGINT`/`SIGTERM` shutdown.

## Upgrading from 0.3.x to 1.0.x

### Key Highlights
- **100% Backward-Compatible SDK**: All existing function signatures (`optimizeImage`, `optimizeText`, `optimizeMediaStream`, `optimizeEsbuild`, `optimizeWasm`, `condenseApp`) continue to work seamlessly.
- **New Fluent Pipeline API**: You can now chain optimization steps with `createPipeline()`.
- **Perceptual Compression (`optimizePerceptualImage`)**: You can now target specific SSIM quality levels (e.g. `targetSSIM: 0.95`).
- **New Binary Processors**: Added native in-memory optimizers for ZIP archives (`optimizeZip`), SVG Spritesheets (`packSvgSprites`), Fonts (`optimizeFont`), and PDFs (`optimizePdf`).
- **Multi-Threaded Worker Pool**: Use `WorkerPool` or `getWorkerPool()` for CPU-intensive background batch processing across worker threads.

### Example: Adopting the Fluent Pipeline

```javascript
// Before (v0.3.x):
const { optimizeImage } = require('@studioframes/condense');
const { buffer } = await optimizeImage(rawImage, 'image/jpeg', 'balanced');

// In v1.0.x (Fluent Pipeline with Presets):
const { createPipeline } = require('@studioframes/condense');
const { buffer: resultBuffer, outMime, stats } = await createPipeline()
  .preset('web-hero')
  .process(rawImage, 'image/jpeg');
```

### Example: Upgrading Image Optimization with Perceptual SSIM Tuning

```javascript
const { optimizePerceptualImage } = require('@studioframes/condense');

const { buffer, quality, ssim } = await optimizePerceptualImage(rawImage, 'image/jpeg', {
  targetSSIM: 0.95,
  targetFormat: 'webp',
});
console.log(`Optimized to WebP at quality ${quality} with SSIM ${ssim}`);
```

## 0.2.x to 0.3.x

### CLI changes

- The CLI is now centered around the `optimize` subcommand.
- Use `--method` (or `-m`) to choose `quality`, `balanced`, or `extreme`.
- Use `-o` to specify an output directory.

Example:

```bash
npx @studioframes/condense optimize ./src -o ./dist -m balanced
```

### New behavior and format support

- Added support for `.ts`, `.jsx`, `.tsx`, `.xml`, `.yaml`, `.yml`, `.graphql`, `.gql`, `.less`, and `.scss`.
- Added a new `balanced` optimization mode between `quality` and `extreme`.
- Added optional LRU caching, enabled with `CONDENSE_CACHE=true`.

### Compatibility notes

- Markdown (`.md`) minification is no longer supported.
- Existing ignore directives remain supported:
  - HTML: `data-condense-ignore`
  - Code: `/* condense-ignore */`

## 0.1.x to 0.2.x

- Existing integrations should continue to work without code changes.
- New optional query parameters are available for image resizing and media handling, including `width`, `height`, `fit`, `thumbnail`, and `faststart`.
- Added support for AVIF, SVG, GIF, and enhanced media processing.
- The media pipeline now uses the FFmpeg CLI directly instead of the previous wrapper dependency.

## General upgrade checklist

1. Upgrade the package to the latest version.
2. Re-test your core workflows with representative assets.
3. Verify any CLI commands and output paths.
4. Check whether your assets use unsupported formats or directives.
5. If you rely on caching, enable it explicitly with `CONDENSE_CACHE=true`.

## If you need help

- Review [CHANGELOG.md](./CHANGELOG.md) for the full release history.
- Consult the docs under [docs/](./docs/) for usage, CLI, and API examples.
