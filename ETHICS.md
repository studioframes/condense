# Ethics, Privacy & Responsible Use

`@studioframes/condense` is built to make web media and code leaner, faster, and more efficient. This document sets out our ethical commitments and guidelines for responsible use.

## 1. Privacy by Default

- **Zero External Telemetry:** The built-in `telemetry` service stores aggregate counts and byte totals **strictly in local process memory**. It never phones home, never records uploaded file contents, and never transmits analytics to Studio Frames or third parties.
- **Optional Local Caching:** Caching is disabled by default (`CONDENSE_CACHE` defaults to `false`). When enabled, cached assets remain in local process memory within bounded LRU limits.
- **Minimal Temporary Storage:** Processing happens in memory using Buffers and Streams. The sole exception is MP4 `faststart`, which uses a private per-request temporary directory cleaned up automatically when the stream completes, fails, or disconnects.

## 2. Metadata, Attribution & Content Rights

- By default, image optimization strips embedded metadata (EXIF, GPS, ICC/XMP) to reduce file size and help prevent accidental location/device leaks.
- **Respect Provenance & Licensing:** If you process licensed photography, editorial media, or works requiring copyright/attribution metadata, pass `keepMetadata: true` so rights-management and creator attribution fields are preserved.
- Only optimize assets you own or are legally authorized to process and redistribute.

## 3. Accessibility & Integrity

- Always provide meaningful alternative text (`alt`) when using `generatePictureHtml` or responsive image matrices; Condense safely escapes attribute values to prevent markup injection.
- Optimization should never silently corrupt user-facing functionality. Use `data-condense-ignore` (HTML) or `/* condense-ignore */` (JS/CSS/TS/LESS/SCSS) for sections that must remain verbatim, and verify outputs with automated tests before shipping.

## 4. Transparent Environmental & Cost Estimates

- The `roi.estimatedCostSavingsUSD` and `roi.estimatedCo2SavedGrams` fields returned by `telemetry.getMetrics()` are **rough heuristic estimates** based on fixed assumptions (`$0.08 / GB` CDN egress and `0.2 g CO₂ / MB` transferred).
- They are intended for directional tracking only and must not be presented as audited carbon accounting or guaranteed billing reductions.

## 5. Security & Responsible Disclosure

- Do not use Condense to intentionally craft, distribute, or process malicious payloads, deceptive content, or denial-of-service archives.
- Report security issues privately as described in [SECURITY.md](./SECURITY.md).
- Report community conduct concerns privately as described in [CODE_OF_CONDUCT.md](./CODE_OF_CONDUCT.md).
