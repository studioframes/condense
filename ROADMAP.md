# Condense Roadmap

This document outlines the evolution of Condense from v1.0 through future milestones.

### Delivered in v1.0.0

- **Pillar 1 — Next-Gen Intelligence & Perceptual Compression**
  - Perceptual SSIM & PSNR binary-search quality tuning (`optimizePerceptualImage`)
  - Automated Responsive Image Matrix generation with multi-breakpoint AVIF/WebP output and `<picture>` markup helpers (`generateResponsiveMatrix`)
  - Cross-Document Token Mangling across HTML, CSS, and JS (`mangleTokens`)
- **Pillar 2 — Enterprise Binary & Asset Processors**
  - In-Memory SVG Spritesheet Packer (`packSvgSprites`)
  - In-Memory ZIP & Archive recursive optimizer with pure RAM decompression/repacking (`optimizeZip`)
  - SFNT & WOFF Font Table Stripper for TTF/OTF binaries (`optimizeFont`)
  - In-Memory PDF minification and stream optimization (`optimizePdf`)
- **Pillar 3 — Developer Platform & Enterprise Telemetry**
  - Fluent Chainable Pipeline API (`createPipeline`)
  - Multi-Threaded Worker Pool leveraging `worker_threads` (`WorkerPool`, `getWorkerPool`)
  - Production Preset Engine with built-in recipes and custom registration (`presetService`)
  - Real-Time Bandwidth, Financial ROI, and Carbon Reduction Telemetry (`telemetryService`)
- **Core Engine & Platform**
  - In-memory Buffer & Stream processing (zero temporary disk writes by default)
  - Full support for raster/vector images, audio/video streams, TypeScript/TSX, markup/styles, and WebAssembly
  - Three standardized optimization tiers: `quality`, `balanced`, and `extreme`
  - LRU caching, Express middleware, and standalone CLI

### Delivered in v1.0.7

- Migrated HTML and CSS minification to Rust-powered `@minify-html/node` and `lightningcss` (keeping `clean-css` for LESS/SCSS fallback and `esbuild` for inline scripts) and removed `html-minifier-terser`
- Hardened FFmpeg, ZIP, PDF, SFNT font, WASM, SVG sprite, image, worker pool, pipeline, HTTP, and CLI boundaries with strict validation, timeouts, and zero `npm audit` advisories
- Expanded the `demo/` benchmark suite to 25 supported asset types with updated timings in `demo/README.md` and `README.md`
- Added `ETHICS.md` and aligned documentation, examples, CI/publish workflows, and issue/PR templates

## v1.1.0 (Q1 2027)

### Media & Binary Enhancements
- Hardware acceleration detection for FFmpeg transcoding where supported
- Fine-grained animated WebP frame deduplication and lossless frame tuning
- Extended WOFF2 brotli compression pipeline

### Developer Experience
- Official GitHub Action for CI/CD asset compression
- Plugin interface for custom pipeline steps
- VS Code and JetBrains IDE extensions for one-click asset condensation

## v1.2.0 (Q2 2027)

### Enterprise Scaling & Observability
- OpenTelemetry exporter for telemetry metrics
- S3/GCS direct stream connector for cloud-native asset ingestion
- Docker container images with FFmpeg and native bindings optimized for Alpine / distroless

## v2.0+ Considerations

- Alternative runtime certifications (Bun, Deno, Cloudflare Workers via pure WASM builds)
- Distributed worker cluster orchestration for terabyte-scale asset optimization queues
- Chainable stream transform plugins and custom third-party format modules

## Community & Contribution

### Opportunities for Contributors

- Format-specific optimization improvements
- Platform-specific binary distribution
- Documentation translations
- Example applications in different frameworks
- Performance optimization proposals

### Governance

- Maintain Apache 2.0 licensing
- Transparent decision-making via issues
- Regular community feedback sessions
- Release schedule published quarterly

See [SECURITY.md](./SECURITY.md) for detailed security update information.

## Feedback & Discussion

Have ideas for the roadmap? Open an issue on GitHub or review [CONTRIBUTING.md](./CONTRIBUTING.md) for details on proposing features.