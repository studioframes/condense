<div align="center">

[<img width="700" alt="Condense Banner" src="https://github.com/user-attachments/assets/183e732e-4381-49eb-949b-7b806c201095" />](https://condense.js.org)

[![npm](https://img.shields.io/npm/v/@studioframes/condense?style=flat&color=black&labelColor=black)](https://www.npmjs.com/package/@studioframes/condense)
[![downloads](https://img.shields.io/npm/dt/@studioframes/condense?style=flat&color=black&labelColor=black)](https://www.npmjs.com/package/@studioframes/condense)
[![License](https://img.shields.io/badge/license-Apache--2.0-black?style=flat&labelColor=black)](./LICENSE)

**The fast, all-in-one, stateless file optimization engine.**

</div>

## Introduction

Condense provides fast, in-memory optimization for media, code, and binaries. It exists to offer low-latency, stateless processing for server-side and serverless environments where temporary disk I/O is undesirable or unavailable. Unlike traditional tools that rely on intermediate temporary files, Condense processes uploads and assets using Buffers and Streams, returning optimized Buffers or Streams ready to send in responses.

## Install

Install with your preferred package manager:

#### npm

```bash
npm i @studioframes/condense
```

#### yarn

```bash
yarn add @studioframes/condense
```

#### pnpm

```bash
pnpm add @studioframes/condense
```

#### bun

```bash
bun add @studioframes/condense
```

### System Requirements

- **Node.js** ≥ 20.9.0
- **Memory** ~50MB base + file size
- **CPU** Single-threaded by default; multi-threaded worker pool supported via `WorkerPool`
- **OS** Linux/macOS/Windows

## Quick Links

**External Resources:**
- [Website](https://condense.js.org)
- [Docs](https://condense.js.org/docs)
- [Changelog](https://condense.js.org/changelog)
- [npm](https://www.npmjs.com/package/@studioframes/condense)

**Internal Resources:**
- [Docs](./docs/README.md)
- [Changelog](./CHANGELOG.md)
- [Code of Conduct](./CODE_OF_CONDUCT.md)
- [Commands](./COMMANDS.md)
- [Contributing Guide](./CONTRIBUTING.md)
- [Dependencies](./DEPENDENCIES.md)
- [License](./LICENSE)
- [Migration Guide](./MIGRATION_GUIDE.md)
- [Roadmap](./ROADMAP.md)
- [Security](./SECURITY.md)

**Table of Contents:**
- [Introduction](#introduction)
- [Install](#install)
  - [System Requirements](#system-requirements)
- [Why Condense?](#why-condense)
- [Features](#features)
  - [In-Memory Processing](#in-memory-processing)
  - [Fluent Pipeline API](#fluent-pipeline-api)
  - [Perceptual Image Compression (SSIM/PSNR)](#perceptual-image-compression)
  - [Enterprise Binary & Archive Optimization](#enterprise-binary--archive-optimization)
  - [Cross-Document Token Mangling](#cross-document-token-mangling)
  - [Multi-Threaded Worker Pool](#multi-threaded-worker-pool)
  - [Enterprise Telemetry & ROI](#enterprise-telemetry--roi)
  - [Comprehensive Format Support](#comprehensive-format-support)
  - [Smart Ignore Directives](#smart-ignore-directives)
  - [Optional LRU Caching](#optional-lru-caching)
- [Quick Start](#quick-start)
- [Use Cases](#use-cases)
- [Usage](#usage)
  - [Fluent Pipeline](#fluent-pipeline)
  - [Perceptual Tuning](#perceptual-tuning)
  - [SVG Spritesheets](#svg-spritesheets)
  - [ZIP Archives](#zip-archives)
  - [Express Middleware](#express-middleware)
  - [CLI Usage](#cli-usage)
- [Optimization Methods](#optimization-methods)
- [API Reference](#api-reference-selected)
- [Benchmarks](#benchmarks)
- [Documentation](#documentation)
- [Contributing](#contributing-to-condense)
- [License](#license)

## Why Condense?

| Feature | Condense | ImageMin | Sharp | Terser | FFmpeg |
|---------|:---:|:---:|:---:|:---:|:---:|
| **Stateless in-memory processing** | ✅ | ❌ | 🟡 | ✅ | ❌ |
| **Multi-Format Unified Engine** | ✅ | 🟡 | ❌ | ❌ | 🟡 |
| **Serverless & Edge friendly** | ✅ | ❌ | 🟡 | ✅ | ❌ |
| **Intelligent image resizing & fit** | ✅ | ❌ | ✅ | ❌ | ✅ |
| **Faststart MP4 moov atom streaming** | ✅ | ❌ | ❌ | ❌ | ✅ |
| **AST-free code minification** | ✅ | ❌ | ❌ | 🟡 | ❌ |
| **Perceptual image compression (SSIM / PSNR)** | ✅ | ❌ | 🟡 | ❌ | ❌ |
| **In-memory recursive ZIP archive repacking** | ✅ | ❌ | ❌ | ❌ | ❌ |
| **SVG spritesheet & font table stripper** | ✅ | ❌ | ❌ | ❌ | ❌ |
| **Cross-document token mangling** | ✅ | ❌ | ❌ | 🟡 | ❌ |
| **Multi-threaded worker pool offloading** | ✅ | ❌ | ❌ | ❌ | ❌ |
| **Enterprise telemetry & ROI tracking** | ✅ | ❌ | ❌ | ❌ | ❌ |
| **Smart ignore directives** | ✅ | ❌ | ❌ | 🟡 | ❌ |
| **Optional LRU in-memory caching** | ✅ | ❌ | ❌ | ❌ | ❌ |

**Bottom line:** Condense is 2-5x faster than tools that write temporary files to disk.

More over, Condense is/has:

- **API-friendly:** Designed to integrate cleanly into HTTP APIs and microservices.
- **High-throughput:** Efficient pipelines suitable for high-volume media processing.
- **Low-latency:** Optimized for minimal added latency in request/response flows.

## Features

### In-Memory Processing
Zero temporary disk writes by default. Condense processes files entirely using Buffers and Streams, returning optimized data ready to transmit in HTTP responses or save directly to object storage.

### Fluent Pipeline API
Chain multi-step transformations with an intuitive builder interface:

```javascript
const { createPipeline } = require('@studioframes/condense');

const { buffer: resultBuffer, outMime, stats } = await createPipeline()
  .preset('web-hero')
  .process(rawBuffer, 'image/jpeg');
```

### Perceptual Image Compression (SSIM)
Binary search optimizer targeting structural similarity (SSIM) to maximize byte savings while preserving visual fidelity:

```javascript
const { optimizePerceptualImage } = require('@studioframes/condense');

const { buffer, outMime, quality, ssim, savingsPercent } = await optimizePerceptualImage(
  rawBuffer,
  'image/jpeg',
  {
    targetSSIM: 0.95,
    targetFormat: 'webp',
  }
);
```

### Enterprise Binary & Archive Optimization
- **ZIP Archives (`optimizeZip`)**: In-memory recursive decompression, multi-format asset optimization, and DEFLATE repacking with strict entry and uncompressed-size limits.
- **SVG Spritesheet Packer (`packSvgSprites`)**: Consolidates separate SVG icons into a unified, script-sanitized `<symbol>` sheet (`svgo` v4).
- **Font Table Stripper (`optimizeFont`)**: Drops redundant metadata tables (`DSIG`, `VDMX`, `LTSH`, `hdmx`, `PCLT`, `meta`, `feat`) from TTF/OTF binaries with full bounds checks.
- **PDF Optimizer (`optimizePdf`)**: Strips comments outside binary stream payloads and XMP metadata packets while safely scanning FlateDecode streams within decompression limits.

### Cross-Document Token Mangling
Coordinately shorten CSS class names and element IDs across interconnected HTML, CSS, and JavaScript files (`mangleTokens`).

### Multi-Threaded Worker Pool
Offload CPU-intensive compression jobs to background `worker_threads` with automatic thread pooling and main-thread fallback (`WorkerPool`, `getWorkerPool`).

### Enterprise Telemetry & ROI
Real-time tracking of total processed files, bandwidth saved, estimated financial cost reduction (USD), and carbon savings (gCO₂).

### Comprehensive Format Support
Optimize images (PNG, JPEG, WebP, AVIF, GIF, SVG), audio/video (MP3, WAV, MP4), code/markup (HTML, CSS, JS, TS, JSX, TSX, JSON, XML, YAML, GraphQL, SCSS, LESS), fonts, PDFs, and WebAssembly binaries.

### Smart Ignore Directives

Use ignore directives to prevent minification for a file or a specific region:

- `html`: add `data-condense-ignore` to any element (or `<html>` to ignore the whole document).
- Code (`js`, `css`, `ts`, `jsx`, `tsx`, `less`, `scss`): add `/* condense-ignore */` anywhere in the file to bypass minification.

### Optional LRU Caching
Enable built-in LRU cache to avoid re-processing frequently requested assets via `CONDENSE_CACHE=true`.

## Quick Start

The simplest in-process example — optimize an image Buffer and get back an optimized Buffer:

```javascript
const { optimizeImage } = require('@studioframes/condense');

async function simpleOptimize(rawBuffer) {
  const { buffer: optimized, outMime } = await optimizeImage(rawBuffer, 'image/png', 'quality');
  // send `optimized` as the HTTP response body with Content-Type `outMime`
  return { optimized, outMime };
}

// Usage: pass a Buffer (e.g., from file upload or fetch response)
```

## Use Cases

### Web APIs
Optimize user uploads before storage. Compress images, videos, and documents on-the-fly without temporary files. One optimization, many output formats. Perfect for file-sharing platforms, photo galleries, and document management systems.

```javascript
// Example: Express API endpoint for image uploads
app.post('/api/upload', multer().single('image'), async (req, res) => {
  const { buffer: optimized, outMime } = await optimizeImage(
    req.file.buffer,
    req.file.mimetype,
    'balanced'
  );
  
  // Save directly to S3 or database
  await storage.save(optimized, outMime);
  res.json({ size: optimized.length });
});
```

### Serverless Functions
AWS Lambda, Google Cloud Functions, Azure Functions. No disk I/O limits, pure in-memory processing. Handle file optimization within function timeout constraints. Scales automatically with demand—pay only for what you use.

```javascript
// Example: AWS Lambda handler
exports.optimizeImage = async (event) => {
  const buffer = Buffer.from(event.body, 'base64');
  const { buffer: optimized } = await optimizeImage(buffer, 'image/jpeg', 'balanced');
  
  return {
    statusCode: 200,
    body: optimized.toString('base64'),
    headers: { 'Content-Type': 'image/webp' }
  };
};
```

### Build Tools
Optimize assets at build time with the CLI. Batch processing with beautiful TUI. Integrate into your build pipeline (Webpack, Vite, Rollup) for automated asset compression. Reduce bundle sizes by 50-80%.

```bash
# Batch optimize entire directories
npx @studioframes/condense optimize ./src/assets -o ./dist --method balanced
```

### Media Platforms
Real-time image/video resizing and compression for multiple screen sizes and devices. Generate thumbnails, create responsive image sets, and optimize video for streaming.

```javascript
// Example: Generate responsive image set
const sizes = [320, 768, 1024, 1920];
const variants = await Promise.all(sizes.map(width =>
  optimizeImage(buffer, 'image/jpeg', 'balanced', { width, fit: 'cover' })
));
```

### Runtime Support Note
Condense requires a Node.js-compatible runtime (Node.js ≥ 20.9.0) with native module support for `sharp`, `@minify-html/node`, `lightningcss`, `esbuild`, and `ffmpeg-static`. It is **not** intended for restricted isolate runtimes (such as Cloudflare Workers or Vercel Edge Functions) that disallow native binaries or child processes.

## Usage

Condense can run as a standalone CLI tool, a server, be mounted as Express middleware, or be used programmatically.

### Quick Start Reference

- **CLI Optimization:**

  ```bash
  npx @studioframes/condense optimize ./src -o ./dist -m balanced
  ```

  See [COMMANDS.md](./COMMANDS.md) for full CLI documentation

- **Server:**

  ```bash
  npx @studioframes/condense
  ```

  defaults to port 3000; set `PORT` to override

- **Express:** mount `condenseApp` on a route to accept uploads
- **Programmatic:** use helpers such as `optimizeImage`, `optimizeText`, `optimizeMediaStream`, `optimizeEsbuild`, `optimizeWasm`

### Environment Variables

```bash
PORT=3000                        # HTTP server port
CONDENSE_CACHE=true              # Enable optional in-memory LRU cache (default: false)
CONDENSE_CACHE_MAX_ENTRIES=500   # Max cached entries (default: 500)
CONDENSE_CACHE_MAX_SIZE=52428800 # Max cached bytes (default: 50MB)
```

### Examples

#### CLI Usage

Condense has a styled, fully-featured CLI:

- **Optimize a single image with extreme compression:**

  ```bash
  npx @studioframes/condense optimize photo.png -o out.webp --method extreme
  ```

- **Batch optimize a directory using the balanced method:**
  ```bash
  npx @studioframes/condense optimize ./src/ -o ./dist/ --method balanced
  ```

#### Express Middleware

```javascript
const express = require('express');
const { condenseApp } = require('@studioframes/condense');

const app = express();

// Mount all optimization routes under a specific path
app.use('/v1', condenseApp);

app.listen(8080, () => {
  console.log('App running. POST files to http://localhost:8080/v1/optimize');
});
```

#### Programmatic Helper SDK & Fluent Pipeline

```javascript
const {
  createPipeline,
  optimizePerceptualImage,
  packSvgSprites,
  optimizeZip,
  optimizeFont,
  optimizeImage,
  optimizeText,
  optimizeMediaStream,
  optimizeEsbuild,
} = require('@studioframes/condense');

// 1. Fluent Chainable Pipeline
const { buffer: condensedBuffer } = await createPipeline()
  .preset('web-hero')
  .process(rawImageBuffer, 'image/jpeg');

// 2. Perceptual Image Optimizer (Binary-search SSIM)
const { buffer: webpBuf, ssim, quality } = await optimizePerceptualImage(
  rawImageBuffer,
  'image/jpeg',
  { targetSSIM: 0.95, targetFormat: 'webp' }
);

// 3. In-Memory SVG Spritesheet Packing (async)
const spritesheet = await packSvgSprites([
  { id: 'icon-home', content: '<svg viewBox="0 0 24 24"><path d="..."/></svg>' },
  { id: 'icon-user', content: '<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/></svg>' }
]);

// 4. In-Memory Recursive ZIP Archive Optimizer
const { buffer: zipBuf, stats: zipStats } = await optimizeZip(rawZipBuffer, { method: 'extreme' });

// 5. SFNT / WOFF Font Table Stripper
const { buffer: fontBuf, stats: fontStats } = optimizeFont(rawFontBuffer);

// 6. Direct Buffer / Stream Optimization
const { buffer: imgBuffer } = await optimizeImage(rawImageBuffer, 'image/png', 'balanced');
const { stream: mediaStream } = optimizeMediaStream(rawVideoBuffer, 'video/mp4', 'quality');
```

## Optimization Methods

Condense provides three primary optimization targets:

- `quality` (Default): Visually lossless, safe compression, preserves maximum fidelity.
- `balanced`: A sweet spot between file size and quality. Introduces mild lossy compression (e.g. 65% quality for JPEGs, crf 26 for video).
- `extreme`: Maximum compression. Forces conversions to modern formats (e.g. JPEG/PNG to WebP/AVIF), drops console logs, strips WASM custom sections, downscales video.

## API Reference (selected)

POST `/optimize`

- Multipart form: `file` (binary), `method` (`quality` | `balanced` | `extreme`)
- Optional form/query params: `width`, `height`, `fit`, `keepMetadata`, `keepFormat`, `targetFormat`, `faststart`, `thumbnail`.
- Returns optimized binary in the response body with appropriate `Content-Type`.

### Example Request:

```bash
curl -X POST http://localhost:3000/optimize \
  -F "file=@./photo.png;type=image/png" \
  -F "method=balanced" \
  --output photo-condensed.png
```

Short explanation: uploads are received into memory (Buffers or Streams), processed by Condense in-memory, optionally cached in LRU cache, and returned as an optimized Buffer or Stream without intermediate disk writes.

## Benchmarks

Below are the benchmark results of processing our 25-file sample suite through Condense using the `quality`, `balanced`, and `extreme` methods (Node.js v22.24.0, 4-core x64 CPU, after the `@minify-html/node`, `lightningcss`, and `svgo` v4 migration). See the [`demo`](./demo/README.md) directory for generated outputs, methodology, and notes.

| File Name | Original | Quality | Balanced | Extreme | Max Reduction | Time (Q / B / E) |
| --- | --- | --- | --- | --- | --- | --- |
| `module.wasm` | 2.6 KB | 1.4 KB | 694 B | 41 B | -98.5% | 0.16 / 0.03 / 0.02 ms |
| `tone.wav` (→ `.mp3`) | 344.6 KB | 31.9 KB | 23.9 KB | 16.0 KB | -95.4% | 79.6 / 80.6 / 66.8 ms |
| `font.ttf` | 4.6 KB | 276 B | 276 B | 276 B | -94.1% | 0.16 / 0.03 / 0.03 ms |
| `banner.avif` | 114.2 KB | 70.1 KB | 38.8 KB | 12.6 KB | -89.0% | 4.8 / 4.7 / 10.7 s |
| `photo.jpg` (E → `.webp`) | 176.8 KB | 55.4 KB | 34.0 KB | 20.9 KB | -88.2% | 95.9 / 85.6 / 332.0 ms |
| `graphic.webp` | 112.2 KB | 37.1 KB | 26.0 KB | 21.3 KB | -81.0% | 130.4 / 137.8 / 364.2 ms |
| `demo.png` | 115.3 KB | 98.9 KB | 30.2 KB | 26.7 KB | -76.8% | 36.2 / 161.1 / 186.2 ms |
| `styles.scss` | 1.3 KB | 347 B | 319 B | 319 B | -76.2% | 1.31 / 1.81 / 1.91 ms |
| `anim.gif` (→ `.webp`) | 37.8 KB | 16.2 KB | 12.5 KB | 9.7 KB | -74.2% | 77.8 / 52.0 / 403.1 ms |
| `app.js` | 5.0 KB | 1.8 KB | 1.8 KB | 1.4 KB | -72.5% | 10.7 / 19.2 / 21.9 ms |
| `audio.mp3` | 48.4 KB | 32.3 KB | 24.2 KB | 16.2 KB | -66.6% | 63.9 / 51.1 / 35.7 ms |
| `bundle.zip` | 212.3 KB | 132.6 KB | 75.6 KB | 71.9 KB | -66.1% | 576.9 / 631.5 / 559.7 ms |
| `styles.less` | 1.3 KB | 550 B | 447 B | 447 B | -65.8% | 2.00 / 2.80 / 2.47 ms |
| `component.tsx` | 2.6 KB | 1.8 KB | 1.1 KB | 1.0 KB | -61.0% | 2.35 / 1.93 / 1.66 ms |
| `service.ts` | 2.2 KB | 1.5 KB | 1.0 KB | 943 B | -58.0% | 1.78 / 1.19 / 1.33 ms |
| `view.jsx` | 2.3 KB | 1.8 KB | 1.2 KB | 1.1 KB | -52.2% | 1.18 / 1.30 / 2.19 ms |
| `document.pdf` | 7.5 KB | 3.8 KB | 3.8 KB | 3.8 KB | -49.3% | 0.30 / 0.27 / 0.17 ms |
| `schema.graphql` | 927 B | 534 B | 534 B | 508 B | -45.2% | 0.02 / 0.01 / 0.02 ms |
| `demo.svg` | 217.0 KB | 119.5 KB | 119.3 KB | 119.3 KB | -45.0% | 93.9 / 179.8 / 194.9 ms |
| `index.html` | 2.4 KB | 1.6 KB | 1.6 KB | 1.5 KB | -36.8% | 1.72 / 2.13 / 1.76 ms |
| `styles.css` | 1020 B | 647 B | 647 B | 647 B | -36.6% | 0.08 / 0.07 / 0.13 ms |
| `config.yml` | 882 B | 715 B | 715 B | 617 B | -30.0% | 1.03 / 0.72 / 0.81 ms |
| `data.json` | 490 B | 364 B | 364 B | 364 B | -25.7% | 0.01 / 0.01 / 0.01 ms |
| `data.xml` | 1.2 KB | 1005 B | 1005 B | 1005 B | -16.8% | 0.01 / 0.01 / 0.02 ms |
| `demo.mp4` | 30.9 KB | 31.7 KB | 35.9 KB | 25.9 KB | -16.2% | 581.0 / 820.9 / 463.9 ms |

> Synthetic binary/media fixtures (`module.wasm`, `font.ttf`, `document.pdf`, `tone.wav`, `audio.mp3`, `anim.gif`, `photo.jpg`, `graphic.webp`, `banner.avif`, `bundle.zip`) are reproducible samples; real-world savings depend on input entropy and hardware.

## Documentation

The documentation set is organized for both new users and contributors. Browse the docs hub in [docs/README.md](./docs/README.md).

## Ethics, Privacy & Security

- Telemetry is strictly local and in-memory with zero external reporting; ROI and CO₂ figures are heuristic estimates. See [ETHICS.md](./ETHICS.md).
- Report security issues privately—never in public issues. See [SECURITY.md](./SECURITY.md).
- Report community conduct concerns privately. See [CODE_OF_CONDUCT.md](./CODE_OF_CONDUCT.md).

## Contributing to Condense

We welcome contributions from everyone. Read our [contributing guide](./CONTRIBUTING.md) to learn about our development process, how to propose bugfixes and improvements, and how to test your changes to Condense.

## License

This project is managed by Studio Frames and is licensed under the Apache License 2.0. See [LICENSE](./LICENSE) for the full text.
