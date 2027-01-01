# Changelog

# v1.x

## v1.0.7 (2027-01-01)

### Added

- [`cb9f7f9`](https://github.com/studioframes/condense/commit/cb9f7f9) Added `ETHICS.md` documenting local-only telemetry, heuristic ROI/CO₂ disclosures, privacy guarantees, and acceptable-use boundaries.
- [`cb9f7f9`](https://github.com/studioframes/condense/commit/cb9f7f9) Added `tests/securityHardening.test.js` covering ignore-marker spoofing, inline script integrity, attribute escaping, malformed binaries, archive traversal, PDF limits, and HTTP/CLI guards.

### Changed

- [`cb9f7f9`](https://github.com/studioframes/condense/commit/cb9f7f9) Migrated HTML minification from `html-minifier-terser` to `@minify-html/node` (`minify_js: false`, `minify_css: false`) paired with `esbuild` for inline `<script>` blocks and `lightningcss` for CSS/inline `<style>` blocks, retaining `clean-css` for LESS/SCSS fallback.
- [`cb9f7f9`](https://github.com/studioframes/condense/commit/cb9f7f9) Updated `README.md`, `DEPENDENCIES.md`, `SECURITY.md`, `CODE_OF_CONDUCT.md`, `AGENTS.md`, and `docs/` (`api.md`, `configuration.md`, `telemetry.md`) to match actual SDK exports, runtime limits, private reporting channels, and CLI behavior.

### Removed

- [`cb9f7f9`](https://github.com/studioframes/condense/commit/cb9f7f9) Removed `html-minifier-terser` due to unpatched upstream security advisories.

### Fixes & Security

- [`0bf3a22`](https://github.com/studioframes/condense/commit/0bf3a22) FFmpeg External Protocol Restriction (`mediaService`): Restricted FFmpeg invocations to `-protocol_whitelist pipe,fd` so crafted uploaded media cannot trigger external network or filesystem protocol access.
- [`9c3a622`](https://github.com/studioframes/condense/commit/9c3a622) SVG Sprite Script Sanitization (`svgSpriteService`): Enabled SVGO `removeScripts` when optimizing and packing spritesheets to strip executable scripts and unsafe script handlers.
- [`d72720f`](https://github.com/studioframes/condense/commit/d72720f) FFmpeg Filter Injection Mitigation (`mediaService`): Added strict numeric validation for video `width`/`height` (`1..16384` integers) and `fps` (`>0..240`) before building `-vf` filter strings.
- [`01231ec`](https://github.com/studioframes/condense/commit/01231ec) ZIP Decompression Amplification Guard (`archiveService`): Enforced bounded entry count (`10,000`) and uncompressed byte limits (`256 MB`) during in-memory extraction to prevent archive bomb DoS.
- [`fdd5605`](https://github.com/studioframes/condense/commit/fdd5605) Token Mangling Performance Fix (`tokenManglingService`): Replaced repeated full-document scans per discovered token with single-pass CSS regex and quoted-JS string replacers.
- [`b69916c`](https://github.com/studioframes/condense/commit/b69916c) Responsive Image Matrix Width Bounds (`imageService`, `optimizeController`): Deduplicated and capped custom width lists to at most 12 integer values within `1..10000` to prevent excessive image processing.
- [`cb9f7f9`](https://github.com/studioframes/condense/commit/cb9f7f9) HTML Ignore-Marker & Inline Script Safety (`textService`): Replaced comment-based ignore markers with per-call random placeholders via `htmlparser2` and delegated inline `<script>` minification to `esbuild` with `</script` escaping to avoid `@minify-html/node` collapsing `//` comments.
- [`cb9f7f9`](https://github.com/studioframes/condense/commit/cb9f7f9) Responsive `<picture>` Attribute Escaping (`imageService`): Escaped dynamic `alt`, `className`, `sizes`, `loading`, and MIME attributes with `escapeHtmlAttr` and restricted perceptual target formats to an allowlist.
- [`cb9f7f9`](https://github.com/studioframes/condense/commit/cb9f7f9) FFmpeg Process Leak & Temp File Hardening (`mediaService`): Added 30s default timeouts (120s max), capped `stderr` draining, `stdin` error handling, early consumer-abort termination, and private `mkdtemp` UUID temp files for MP4 `faststart`.
- [`cb9f7f9`](https://github.com/studioframes/condense/commit/cb9f7f9) Font SFNT Bounds & Underflow Checks (`fontService`): Validated table directory offsets/lengths against buffer size, guarded zero-table `rangeShift` underflow, and sorted tags deterministically in ASCII order.
- [`cb9f7f9`](https://github.com/studioframes/condense/commit/cb9f7f9) WebAssembly LEB128 & Section Validation (`wasmService`): Added 8-byte header validation, max 5-byte unsigned LEB128 decoding, and bounds checks on section sizes and custom-section names to prevent truncated reads or infinite backward loops.
- [`cb9f7f9`](https://github.com/studioframes/condense/commit/cb9f7f9) Archive Path Traversal & Spoofed Size Checks (`archiveService`): Rejected traversal, null-byte, absolute, and prototype-key entry names, verified actual decompressed byte totals, and repacked entries using a null-prototype map.
- [`cb9f7f9`](https://github.com/studioframes/condense/commit/cb9f7f9) PDF Inflation Bomb & Stream Safety (`pdfService`): Enforced `maxOutputLength` caps (`16 MB` per stream, `64 MB` total) on `zlib.inflateSync` and skipped line-based comment stripping inside binary stream payloads.
- [`cb9f7f9`](https://github.com/studioframes/condense/commit/cb9f7f9) SVG Sprite Parser & Header Sanitization (`svgSpriteService`, `optimizeController`): Replaced repeated stripping loops with a linear-time parser, validated `viewBox` strictly, sanitized identifiers, and stripped control characters from `X-Condense-Symbols` headers.
- [`cb9f7f9`](https://github.com/studioframes/condense/commit/cb9f7f9) Prototype-Key & Option Allowlist Guards (`presetService`, `optimizeController`): Blocked unsafe prototype keys (`__proto__`, `constructor`, `prototype`), used null-prototype objects in `listPresets()`, and allowlisted request option keys instead of spreading raw inputs.
- [`cb9f7f9`](https://github.com/studioframes/condense/commit/cb9f7f9) Worker Pool Crash & Queue Bounds (`workerPool`): Tracked active tasks per worker to reject pending promises on crash, deduplicated `error`/`exit` events via `WeakSet`, capped queued jobs at `500`, and cleaned up pending work on `destroy()`.
- [`cb9f7f9`](https://github.com/studioframes/condense/commit/cb9f7f9) Pipeline Stream Cap, Cache Hashing & Telemetry Guards (`pipelineService`, `cacheService`, `telemetryService`): Added a `50 MB` default stream buffer cap, deterministic delimiter-safe cache keys, and reserved-field protection for telemetry entries.
- [`cb9f7f9`](https://github.com/studioframes/condense/commit/cb9f7f9) HTTP Security Defaults & Error Masking (`app.js`): Disabled `X-Powered-By`, added `X-Content-Type-Options: nosniff` and `Referrer-Policy: no-referrer`, switched to `extended: false`, deduplicated timeout callbacks, and masked `5xx` details outside development.
- [`cb9f7f9`](https://github.com/studioframes/condense/commit/cb9f7f9) CLI Symlink Guard, Confinement & Exit Codes (`bin/cli.js`): Skipped symlinks with visited-directory cycle tracking, confined outputs within `outputDir`, validated flag values, set `process.exitCode = 1` on errors, and added `SIGINT`/`SIGTERM` shutdown.
- [`cb9f7f9`](https://github.com/studioframes/condense/commit/cb9f7f9) Transitive SVG Selector/DOM Advisories (`package.json`): Added patched overrides for `css-select`, `css-what`, and `domutils` alongside `svgo` `v4.1.0` to eliminate remaining `npm audit` findings.

### Dependencies

- [`f842567`](https://github.com/studioframes/condense/commit/f842567) Update `sharp` from `0.35.5` to `0.35.6`
- [`3355e27`](https://github.com/studioframes/condense/commit/3355e27) Update `lru-cache` from `11.5.3` to `11.6.6`
- [`e041c2e`](https://github.com/studioframes/condense/commit/e041c2e) Update `qs` from `6.17.1` to `6.17.2`
- [`cb9f7f9`](https://github.com/studioframes/condense/commit/cb9f7f9) Add `@minify-html/node` (`^0.18.1`)
- [`cb9f7f9`](https://github.com/studioframes/condense/commit/cb9f7f9) Add `lightningcss` (`^1.33.0`)
- [`cb9f7f9`](https://github.com/studioframes/condense/commit/cb9f7f9) Remove `html-minifier-terser` (`^8.0.0`)
- [`cb9f7f9`](https://github.com/studioframes/condense/commit/cb9f7f9) Update `js-yaml` from `5.5.0` to `5.6.2`
- [`cb9f7f9`](https://github.com/studioframes/condense/commit/cb9f7f9) Update `lru-cache` from `11.6.6` to `11.6.9`
- [`cb9f7f9`](https://github.com/studioframes/condense/commit/cb9f7f9) Update `terser` from `5.51.2` to `5.51.4`
- [`cb9f7f9`](https://github.com/studioframes/condense/commit/cb9f7f9) Add security overrides for `css-select` (`^7.0.0`), `css-what` (`^8.1.0`), and `domutils` (`^4.1.2`)

### DevDependencies

- [`cb9f7f9`](https://github.com/studioframes/condense/commit/cb9f7f9) Update `@types/node` from `26.6.6` to `26.6.12`
- [`cb9f7f9`](https://github.com/studioframes/condense/commit/cb9f7f9) Update `eslint` from `9.35.9` to `10.17.0`
- [`cb9f7f9`](https://github.com/studioframes/condense/commit/cb9f7f9) Update `prettier` from `3.10.1` to `3.10.3`

## v1.0.6 (2026-11-13)

### Fixes & Security

- [`86bf481`](https://github.com/studioframes/condense/commit/86bf481) Updated `multer` to resolve a Denial of Service via a pending asynchronous fileFilter after request teardown.

### Dependencies

- [`86bf481`](https://github.com/studioframes/condense/commit/86bf481) Update `multer` from `2.4.0` to `2.5.0`

### DevDependencies

- [`86bf481`](https://github.com/studioframes/condense/commit/86bf481) Update `@types/node` from `26.6.5` to `26.6.6`
- [`86bf481`](https://github.com/studioframes/condense/commit/86bf481) Update `eslint` from `10.13.0` to `9.35.9`
- [`86bf481`](https://github.com/studioframes/condense/commit/86bf481) Update `prettier` from `3.9.10` to `3.10.1`

## v1.0.5 (2026-10-17)

### Fixes & Security

- [`7304168`](https://github.com/studioframes/condense/commit/7304168) Updated `express` and transitive dependency `proxy-addr` to resolve a critical IP spoofing vulnerability via IPv4-mapped IPv6 trust subnets.

### Dependencies

- [`7304168`](https://github.com/studioframes/condense/commit/7304168) Update `js-yaml` from `5.4.2` to `5.5.0`
- [`7304168`](https://github.com/studioframes/condense/commit/7304168) Update `express` from `5.2.1` to `5.3.0`
- [`7304168`](https://github.com/studioframes/condense/commit/7304168) Update `lru-cache` from `11.5.2` to `11.5.3`

### DevDependencies

- [`7304168`](https://github.com/studioframes/condense/commit/7304168) Update `@types/node` from `26.5.1` to `26.6.5`
- [`7304168`](https://github.com/studioframes/condense/commit/7304168) Update `eslint` from `10.10.0` to `10.13.0`
- [`7304168`](https://github.com/studioframes/condense/commit/7304168) Update `prettier` from `3.9.6` to `3.9.10`

## v1.0.4 (2026-09-17)

### Dependencies

- [`3248814`](https://github.com/studioframes/condense/commit/3248814) Update `js-yaml` from `5.4.1` to `5.4.2`
- [`fd466e0`](https://github.com/studioframes/condense/commit/fd466e0) Update `multer` from `2.3.0` to `2.4.0`

### DevDependencies

- [`4de1e3c`](https://github.com/studioframes/condense/commit/4de1e3c) Update `@types/node` from `26.5.0` to `26.5.1`

## v1.0.3 (2026-09-11)

### DevDependencies

- [`f3b6085`](https://github.com/studioframes/condense/commit/f3b6085) Update `@types/node` from `26.4.0` to `26.5.0`
- [`4e4afa5`](https://github.com/studioframes/condense/commit/4e4afa5) Update `eslint` from `10.9.0` to `10.10.0`

## v1.0.2 (2026-09-06)

### Dependencies

- [`b91b98a`](https://github.com/studioframes/condense/commit/b91b98a) Update `sharp` from `0.35.3` to `0.35.4`
- [`a97f65d`](https://github.com/studioframes/condense/commit/a97f65d) Update `terser` from `5.50.0` to `5.51.2`
- [`bbb199e`](https://github.com/studioframes/condense/commit/bbb199e) Update `js-yaml` from `5.4.0` to `5.4.1`
- [`be3a9a6`](https://github.com/studioframes/condense/commit/be3a9a6) Update `multer` from `2.2.0` to `2.3.0`
- [`76f9742`](https://github.com/studioframes/condense/commit/76f9742) Update `qs` from `6.15.3` to `6.16.0`

### DevDependencies

- [`2324d3f`](https://github.com/studioframes/condense/commit/2324d3f) Update `@types/node` from `26.3.0` to `26.4.0`

## v1.0.1 (2026-08-30)

### Fixes & Security

- [`39bd252`](https://github.com/studioframes/condense/commit/39bd252) PDF Stream Scanning ReDoS Mitigation (`pdfService`): Replaced polynomial backtracking regular expression (`stream...endstream`) on uncontrolled binary stream data with an $O(N)$ linear-time index scanner (`findPdfStreams`) to eliminate Denial of Service risks on malicious or malformed streams (CodeQL #12).
- [`39bd252`](https://github.com/studioframes/condense/commit/39bd252) PDF XMP Packet Parser ReDoS Mitigation (`pdfService`): Replaced regular expression extraction of XML metadata packets (`<?xpacket ... ?>`) with a non-backtracking linear scanner (`stripXmpPackets`) preventing polynomial execution on adversarial repeated prefixes (CodeQL #11).
- [`e59b3d3`](https://github.com/studioframes/condense/commit/e59b3d3) SVG Inner Markup Comment Sanitization (`svgSpriteService`): Implemented recursive iterative sanitization loop when stripping XML declarations, DOCTYPEs, and comments (`<!-- ... -->`) to resolve incomplete multi-character sanitization and prevent nested comment element injection (CodeQL #13).

### Dependencies

- [`88722ca`](https://github.com/studioframes/condense/commit/88722ca) Update `js-yaml` from `5.3.0` to `5.4.0`
- [`264a3e3`](https://github.com/studioframes/condense/commit/264a3e3) Update `svgo` from `4.0.2` to `4.1.0`

### DevDependencies

- [`1002531`](https://github.com/studioframes/condense/commit/1002531) Update `@types/node` from `26.2.0` to `26.3.0`

## v1.0.0 (2026-08-26)

### Added

- [`bcd7182`](https://github.com/studioframes/condense/commit/bcd7182) Perceptual Image Compression (`optimizePerceptualImage`): Binary search quality tuner guided by Structural Similarity Index (SSIM) and Peak Signal-to-Noise Ratio (PSNR) metrics to maximize file size reduction while mathematically preserving perceptual fidelity above target thresholds.
- [`bcd7182`](https://github.com/studioframes/condense/commit/bcd7182) Responsive Image Matrix (`generateResponsiveMatrix`): Multi-breakpoint responsive image set generator outputting WebP and AVIF variants along with optimized HTML5 `<picture>` markup.
- [`bcd7182`](https://github.com/studioframes/condense/commit/bcd7182) Cross-Document Token Mangling (`mangleTokens`): Coordinated shortening of HTML class names and IDs across interconnected HTML, CSS, and JS files to save network payload size while maintaining selector integrity.
- [`bcd7182`](https://github.com/studioframes/condense/commit/bcd7182) In-Memory SVG Spritesheet Packing (`packSvgSprites`): Bundles individual SVG icons into clean, consolidated `<svg><defs><symbol>` spritesheets with preserved `viewBox` coordinates.
- [`bcd7182`](https://github.com/studioframes/condense/commit/bcd7182) In-Memory ZIP / Archive Optimizer (`optimizeZip`): Pure in-memory ZIP decompression, parallel recursive asset optimization (images, code, fonts, binaries), and repacking with maximum DEFLATE compression using `fflate`.
- [`bcd7182`](https://github.com/studioframes/condense/commit/bcd7182) SFNT & WOFF Font Table Stripper (`optimizeFont`): Strips non-essential metadata tables (`DSIG`, `hdmx`, `LTSH`, `PCLT`) from OpenType/TrueType binaries with automatic table directory recalculation.
- [`bcd7182`](https://github.com/studioframes/condense/commit/bcd7182) In-Memory PDF Optimizer (`optimizePdf`): In-memory PDF minification stripping comments, XML metadata packets, and recompresses text/stream objects.
- [`bcd7182`](https://github.com/studioframes/condense/commit/bcd7182) Fluent Chainable Pipeline API (`createPipeline`): Builder pattern API (`.preset()`, `.resize()`, `.perceptual()`, `.toBuffer()`, `.toStream()`) for composing multi-step optimization flows.
- [`bcd7182`](https://github.com/studioframes/condense/commit/bcd7182) Multi-Threaded Worker Pool (`WorkerPool`, `getWorkerPool`): Background thread pool leveraging Node.js `worker_threads` for non-blocking parallel optimization with seamless fallback for single-threaded environments.
- [`bcd7182`](https://github.com/studioframes/condense/commit/bcd7182) Preset Engine (`presetService`): Built-in production presets (`web-hero`, `avatar-thumbnail`, `production-bundle`, `ultra-archive`, `email-safe`, `social-share`) with custom preset registration support.
- [`bcd7182`](https://github.com/studioframes/condense/commit/bcd7182) Enterprise Telemetry & ROI Tracking (`telemetryService`): Real-time tracking of processed files, bytes saved, estimated financial cost savings ($USD), and carbon reduction ($\text{gCO}_2$).

### Changed

- [`bcd7182`](https://github.com/studioframes/condense/commit/bcd7182) Promoted all public APIs to stable Semantic Versioning 1.0.0.
- [`bcd7182`](https://github.com/studioframes/condense/commit/bcd7182) Decoupled and expanded the public SDK entry point (`src/index.js`) and TypeScript declarations.
- [`bcd7182`](https://github.com/studioframes/condense/commit/bcd7182) Updated documentation, examples, and CLI commands for all new capabilities.

# v0.x

## v0.3.20 (2026-11-13)

### Dependencies

- [`a4276f7`](https://github.com/studioframes/condense/commit/a4276f7) Update `js-yaml` from `5.4.2` to `5.5.0`
- [`a4276f7`](https://github.com/studioframes/condense/commit/a4276f7) Update `multer` from `2.4.0` to `2.5.0`
- [`a4276f7`](https://github.com/studioframes/condense/commit/a4276f7) Update `sharp` from `0.35.4` to `0.35.5`
- [`a4276f7`](https://github.com/studioframes/condense/commit/a4276f7) Update `lru-cache` from `11.5.2` to `11.5.3`
- [`a4276f7`](https://github.com/studioframes/condense/commit/a4276f7) Update `express` from `5.2.1` to `5.3.0`

### DevDependencies

- [`a4276f7`](https://github.com/studioframes/condense/commit/a4276f7) Update `@types/node` from `26.5.1` to `26.6.6`
- [`a4276f7`](https://github.com/studioframes/condense/commit/a4276f7) Update `eslint` from `10.10.0` to `9.35.5`
- [`a4276f7`](https://github.com/studioframes/condense/commit/a4276f7) Update `prettier` from `3.9.6` to `3.10.1`

## v0.3.19 (2026-09-17)

### Dependencies

- [`7069848`](https://github.com/studioframes/condense/commit/7069848) Update `js-yaml` from `5.4.0` to `5.4.2`
- [`7069848`](https://github.com/studioframes/condense/commit/7069848) Update `multer` from `2.2.0` to `2.4.0`
- [`7069848`](https://github.com/studioframes/condense/commit/7069848) Update `sharp` from `0.35.3` to `0.35.4`
- [`7069848`](https://github.com/studioframes/condense/commit/7069848) Update `terser` from `5.50.0` to `5.51.2`

### DevDependencies

- [`7069848`](https://github.com/studioframes/condense/commit/7069848) Update `@types/node` from `26.3.0` to `26.5.1`
- [`7069848`](https://github.com/studioframes/condense/commit/7069848) Update `eslint` from `10.9.0` to `10.10.0`

## v0.3.18 (2026-08-30)

### Dependencies

- [`f7e5a93`](https://github.com/studioframes/condense/commit/f7e5a93) Update `js-yaml` from `5.3.0` to `5.4.0`
- [`f7e5a93`](https://github.com/studioframes/condense/commit/f7e5a93) Update `svgo` from `4.0.2` to `4.1.0`

### DevDependencies

- [`f7e5a93`](https://github.com/studioframes/condense/commit/f7e5a93) Update `@types/node` from `26.2.0` to `26.3.0`

## v0.3.17 (2026-08-26)

### DevDependencies

- [`2ca7d6e`](https://github.com/studioframes/condense/commit/56c5fd4) Update `eslint` from `10.8.1` to `10.9.0`

## v0.3.16 (2026-08-21)

### Dependencies

- [`56c5fd4`](https://github.com/studioframes/condense/commit/56c5fd4) Update `terser` from `0.49.2` to `0.50.0`
- [`1b3e6b3`](https://github.com/studioframes/condense/commit/1b3e6b3) Update `js-yaml` from `5.2.3` to `5.3.0`

## v0.3.15 (2026-08-14)

### Dependencies

- [`f9164e3`](https://github.com/studioframes/condense/commit/f9164e3) Update `esbuild` from `0.28.1` to `0.28.2`

## v0.3.14 (2026-08-11)

### Dependencies

- [`e0545ca`](https://github.com/studioframes/condense/commit/e0545ca) Update `terser` from `5.49.1` to `5.49.2`

### DevDependencies

- [`d4bc664`](https://github.com/studioframes/condense/commit/d4bc664) Update `eslint` from `10.8.0` to `10.8.1`
- [`2c8e067`](https://github.com/studioframes/condense/commit/2c8e067) Update `@types/node` from `26.1.2` to `26.1.1`

## v0.3.13 (2026-08-07)

### Dependencies

- [`a2a1f16`](https://github.com/studioframes/condense/commit/a2a1f16) Update `terser` from `5.49.0` to `5.49.1`

## v0.3.12 (2026-08-04)

### Dependencies

- [`6fdffd3`](https://github.com/studioframes/condense/commit/6fdffd3) Update `js-yaml` from `5.2.2` to `5.2.3`

## v0.3.11 (2026-08-03)

### Changed

- [`e30de1a`](https://github.com/studioframes/condense/commit/e30de1a) Fix the GitHub Actions CI workflow so it executes the repository’s real verification steps (`npm test`, `npm run lint`, and `npm run build`) instead of only installing dependencies.
- [`e30de1a`](https://github.com/studioframes/condense/commit/e30de1a) Correct the package build script quoting in `package.json` so the build command remains shell-safe and CI-runnable.
- [`e30de1a`](https://github.com/studioframes/condense/commit/e30de1a) Clean up related production-facing formatting and request handling code paths to keep the runtime and lint pipeline consistent.

## v0.3.10 (2026-08-01)

### Removed

- [`c813179`](https://github.com/studioframes/condense/commit/c813179) Remove old Condense ASCII logo from CLI.
- [`c813179`](https://github.com/studioframes/condense/commit/c813179) Remove `eslint.config.js` from published package.

## v0.3.9 (2026-07-29)

### DevDependencies

- [`1c23021`](https://github.com/studioframes/condense/commit/1c23021) Update `eslint` from `10.7.0` to `10.8.0`
- [`28b0f54`](https://github.com/studioframes/condense/commit/28b0f54) Update `@types/node` from `26.1.1` to `26.1.2`

## v0.3.8 (2026-07-24)

### Dependencies

- [`88c8d90`](https://github.com/studioframes/condense/commit/88c8d90) Update `js-yaml` from `5.2.1` to `5.2.2`

## v0.3.7 (2026-07-22)

### DevDependencies

- [`5a5c98c`](https://github.com/studioframes/condense/commit/5a5c98c) Update `prettier` from `3.9.5` to `3.9.6`

## v0.3.6 (2026-07-18)

### Dependencies

- [`1538d90`](https://github.com/studioframes/condense/commit/1538d90) Update `svgo` from `4.0.1` to `4.0.2`

## v0.3.5 (2026-07-11)

### Dependencies

- [`b12b0b5`](https://github.com/studioframes/condense/commit/b12b0b5) Update `lru-cache` from `11.5.1` to `11.5.2`
- [`cb7750e`](https://github.com/studioframes/condense/commit/cb7750e) Update `terser` from `3.9.4` to `3.9.5`

### DevDependencies

- [`6144350`](https://github.com/studioframes/condense/commit/6144350) Update `@types/node` from `26.1.0` to `26.1.1`
- [`2925a8d`](https://github.com/studioframes/condense/commit/2925a8d) Update `prettier` from `3.9.4` to `3.9.5`

## v0.3.4 (2026-07-03)

### Dependencies

- [`b0e4f15`](https://github.com/studioframes/condense/commit/b0e4f15) Update `js-yaml` from `5.2.0` to `5.2.1`
- [`ab1b8d7`](https://github.com/studioframes/condense/commit/ab1b8d7) Update `sharp` from `0.35.2` to `0.35.3`

### DevDependencies

- [`851447c`](https://github.com/studioframes/condense/commit/851447c) Update `@types/node` from `26.0.1` to `26.1.0`

## v0.3.3 (2026-07-01)

### Dependencies

- [`1401e02`](https://github.com/studioframes/condense/commit/1401e02) Update `js-yaml` from `5.1.0` to `5.2.0`

### DevDependencies

- [`eecbde1`](https://github.com/studioframes/condense/commit/eecbde1) Update `prettier` from `3.8.4` to `3.9.4`
- [`a9c3e61`](https://github.com/studioframes/condense/commit/a9c3e61) Update `eslint` from `10.5.0` to `10.6.0`

## v0.3.2 (2026-06-27)

### Security

- [`c12e1ff`](https://github.com/studioframes/condense/commit/c12e1ff) Fix polynomial regular expression vulnerability (ReDoS) in XML text optimization pipeline
- [`c12e1ff`](https://github.com/studioframes/condense/commit/c12e1ff) Fix incomplete multi-character sanitization vulnerability by using index-based comment stripping to prevent HTML injection

## v0.3.1 (2026-06-26)

### Removed

- [`095d527`](https://github.com/studioframes/condense/commit/095d527) Remove `demo` directory from published package
- [`095d527`](https://github.com/studioframes/condense/commit/095d527) Remove `COMMANDS.md` file from published package

## v0.3.0 (2026-06-26)

### Added

- [`f2b203a`](https://github.com/studioframes/condense/commit/f2b203a) Add `balanced` optimization preset across images, media, text, and code
- [`f2b203a`](https://github.com/studioframes/condense/commit/f2b203a) Add TypeScript and React minification support (`.ts`, `.jsx`, `.tsx`) via `esbuild`
- [`f2b203a`](https://github.com/studioframes/condense/commit/f2b203a) Add optimization support for `.xml`, `.yaml`, `.yml`, `.graphql`, `.gql`, `.less`, and `.scss` text formats
- [`f2b203a`](https://github.com/studioframes/condense/commit/f2b203a) Add optional in-memory LRU cache backed by `lru-cache` (enabled via `CONDENSE_CACHE=true`)
- [`f2b203a`](https://github.com/studioframes/condense/commit/f2b203a) Add standalone CLI `optimize` subcommand featuring terminal UI, batch directory processing, and `-o` output flag

### Removed

- [`f2b203a`](https://github.com/studioframes/condense/commit/f2b203a) Remove Markdown (`.md`) minification support

### Dependencies

- [`f2b203a`](https://github.com/studioframes/condense/commit/f2b203a) Add `esbuild` dependency for TypeScript and React processing
- [`f2b203a`](https://github.com/studioframes/condense/commit/f2b203a) Add `js-yaml` dependency for YAML handling
- [`f2b203a`](https://github.com/studioframes/condense/commit/f2b203a) Add `lru-cache` dependency for asset caching

### DevDependencies

- [`f2b203a`](https://github.com/studioframes/condense/commit/f2b203a) Update `@types/node` from `26.0.0` to `26.0.1`

## v0.2.2 (2026-06-22)

### Dependencies

- [`6e4c578`](https://github.com/studioframes/condense/commit/6e4c578) Update `sharp` from `0.35.1` to `0.35.2`

## v0.2.1 (2026-06-20)

### DevDependencies

- [`91e2ad9`](https://github.com/studioframes/condense/commit/91e2ad9) Update `@types/node` from `25.8.3` to `26.0.0`
- [`c3a6ddb`](https://github.com/studioframes/condense/commit/c3a6ddb) Update `eslint` from `8.57.1` to `10.5.0`

## v0.2.0 (2026-06-18)

### Added

- [`b2799d7`](https://github.com/studioframes/condense/commit/b2799d7) Add native `.avif` image optimization and `.svg` vector minification via `svgo`
- [`b2799d7`](https://github.com/studioframes/condense/commit/b2799d7) Add dynamic image resizing support using `width`, `height`, and `fit` parameters
- [`b2799d7`](https://github.com/studioframes/condense/commit/b2799d7) Add automatic GIF buffer conversion and optimization to animated WebP outputs
- [`b2799d7`](https://github.com/studioframes/condense/commit/b2799d7) Add WebP keyframe thumbnail extraction for MP4/video files using `?thumbnail=true`
- [`b2799d7`](https://github.com/studioframes/condense/commit/b2799d7) Add MP4 faststart capability to relocate the `moov` atom header via `?faststart=true`
- [`b2799d7`](https://github.com/studioframes/condense/commit/b2799d7) Add `/health` diagnostic endpoint for CPU workload, memory limits, and runtime statuses

### Dependencies

- [`b2799d7`](https://github.com/studioframes/condense/commit/b2799d7) Update `terser` from `5.31.1` to `5.48.0`

## v0.1.6 (2026-06-17)

### Changed

- [`410fecf`](https://github.com/studioframes/condense/commit/410fecf) Standardize `package.json` license format to strict SPDX compliance (`Apache-2.0`)
- [`410fecf`](https://github.com/studioframes/condense/commit/410fecf) Escape `test` script directory glob matching for cross-platform execution

## v0.1.5 (2026-06-15)

### Dependencies

- [`f36c9e4`](https://github.com/studioframes/condense/commit/f36c9e4) Update `multer` from `2.1.1` to `2.2.0`

## v0.1.4 (2026-06-14)

### Changed

- [`7434318`](https://github.com/studioframes/condense/commit/7434318) Refactor `optimizeMediaStream()` to execute FFmpeg directly via Node `child_process.spawn`

### Removed

- [`7434318`](https://github.com/studioframes/condense/commit/7434318) Remove deprecated `fluent-ffmpeg` dependency
- [`7434318`](https://github.com/studioframes/condense/commit/7434318) Remove `ffprobe-static` dependency

## v0.1.3 (2026-06-12)

### Dependencies

- [`a464791`](https://github.com/studioframes/condense/commit/a464791) Update `sharp` from `0.35.0` to `0.35.1`

## v0.1.2 (2026-06-11)

### Added

- [`26da91c`](https://github.com/studioframes/condense/commit/26da91c) Add explicit Node.js engine constraint (`>=20.9.0`) to `package.json`

### Dependencies

- [`d55a998`](https://github.com/studioframes/condense/commit/d55a998) Update `sharp` from `0.34.5` to `0.35.0`

## v0.1.1 (2026-06-09)

### Dependencies

- [`2c2e103`](https://github.com/studioframes/condense/commit/2c2e103) Update `htmlparser2` from `9.1.0` to `12.0.0`
- [`651b89b`](https://github.com/studioframes/condense/commit/651b89b) Update `express` from `4.22.2` to `5.2.1`
- [`46f4859`](https://github.com/studioframes/condense/commit/46f4859) Update `sharp` from `0.33.5` to `0.34.5`

## v0.1.0 (2026-06-08)

### Added

- [`eb00ab3`](https://github.com/studioframes/condense/commit/eb00ab3) Initial release of `@studioframes/condense`
- [`eb00ab3`](https://github.com/studioframes/condense/commit/eb00ab3) Implement stateless, zero-disk I/O architecture using native Buffers and Streams
- [`eb00ab3`](https://github.com/studioframes/condense/commit/eb00ab3) Add multi-format optimization support for HTML, CSS, JS, JSON, JPEG, PNG, WebP, MP4, MP3, and WAV
- [`eb00ab3`](https://github.com/studioframes/condense/commit/eb00ab3) Add deployment support for standalone CLI microservices, Express router middleware, and programmatic SDK
- [`eb00ab3`](https://github.com/studioframes/condense/commit/eb00ab3) Add `data-condense-ignore` attribute and `/* condense-ignore */` inline comment directive support
