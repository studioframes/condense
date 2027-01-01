# Condense Benchmark and Demonstration Suite

This directory contains the standardized benchmarking suite used to demonstrate and validate the multi-format optimization capabilities of the Condense engine. It tests 25 representative assets spanning every major supported category—raster and vector images, code and markup, style preprocessors, structured data, audio/video streams, WebAssembly, ZIP archives, SFNT fonts, and PDF documents—across all three optimization modes: `quality`, `balanced`, and `extreme`.

## Directory Structure

```text
demo/
├── original/   # Unoptimized source assets (25 files)
├── quality/    # High-fidelity optimization preserving structure and visual quality
├── balanced/   # Balanced footprint compression prioritizing runtime safety and weight reduction
└── extreme/    # Maximum compression targeting minimum storage and transfer payloads
```

## Performance Metrics Comparison

Measured directly through Condense's in-memory optimization services on **Node.js v22.24.0 (4-core x64 Linux CPU)** after the `@minify-html/node`, `lightningcss`, and `svgo` v4 migration. Timings reflect the median of 3 warm runs for fast text/binary processors and a single pass for heavy media, image, and archive encoders (`Q` = quality, `B` = balanced, `E` = extreme).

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

## Core Pipeline Insights

- **Rust-Powered Markup & CSS Engines:** `styles.css` now minifies via `lightningcss` in **0.07–0.13 ms** (down from 3–22 ms historically) and `index.html` minifies via `@minify-html/node` (with `esbuild` for inline scripts) in **~1.7–2.1 ms** with tighter byte output (`-36.8%` vs `-35.9%`).
- **Format Conversions:** By default, animated GIFs (`anim.gif`) transcode to animated WebP, uncompressed WAV audio (`tone.wav`) transcodes to MP3, and JPEGs (`photo.jpg`) convert to WebP in `extreme` mode.
- **Tiered Binary Stripping:** `module.wasm` demonstrates progressive custom-section pruning (`name`/`producers` in `quality`, plus `metadata.*` in `balanced`, and all custom sections in `extreme`). `font.ttf` strips discardable SFNT tables (`DSIG`, `hdmx`, `LTSH`, `PCLT`, `meta`) in under 0.2 ms.
- **Small Pre-Compressed Video:** `demo.mp4` is already compact at 30.9 KB; re-encoding with `quality` or `balanced` presets slightly increases container overhead, whereas `extreme` reduces it by 16.2%.
- **Recursive Archive Optimization:** `bundle.zip` bundles `index.html`, `styles.css`, `app.js`, `data.json`, `demo.svg`, and `demo.png` (pre-packed at DEFLATE level 1) and optimizes every asset in memory before repacking at maximum DEFLATE ratio.

## Synthetic Sample Notes

The added binary samples (`module.wasm`, `font.ttf`, `document.pdf`, `tone.wav`, `audio.mp3`, `anim.gif`, `photo.jpg`, `graphic.webp`, `banner.avif`, `bundle.zip`) are self-contained fixtures generated locally from repository assets and standard binary specs for reproducible, copyright-free benchmarking. Actual savings vary with real-world input entropy, compression level, and hardware.