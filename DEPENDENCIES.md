# Dependencies

This document summarizes the direct dependencies used by Condense and the role each one plays in the project.

## Runtime dependencies

| Dependency | Purpose in Condense |
| --- | --- |
| `@minify-html/node` | Fast, Rust-powered HTML minification (replaces `html-minifier-terser`). |
| `clean-css` | Minifies LESS and SCSS preprocessor inputs where Lightning CSS cannot parse preprocessor syntax directly. |
| `esbuild` | Transpiles and minifies TypeScript, JSX, TSX, and inline HTML `<script>` blocks. |
| `express` | Provides the HTTP server and middleware layer for the API and upload routes. |
| `fflate` | Fast, pure in-memory ZIP archive decompression and high-ratio DEFLATE recompression. |
| `ffmpeg-static` | Supplies the FFmpeg binary used by the media pipeline for video and audio processing. |
| `htmlparser2` | Parses HTML so Condense can protect `data-condense-ignore` subtrees and extract inline `<script>`/`<style>` blocks safely. |
| `js-yaml` | Parses and serializes YAML content for text optimization and config handling. |
| `lightningcss` | Fast, Rust-powered CSS minifier used for `text/css` and inline HTML `<style>` blocks. |
| `lru-cache` | Implements optional in-memory caching for frequently optimized assets. |
| `multer` | Handles multipart file uploads for the optimization API with strict size limits. |
| `sharp` | Performs image decoding, encoding, resizing, format conversion, and metadata handling. |
| `svgo` | Optimizes SVG assets and removes executable scripts/handlers (v4+). |
| `terser` | Minifies standalone JavaScript files with full compression and mangling passes. |

## Security overrides

The root `package.json` pins the following transitive packages used by `svgo` to patched releases to resolve upstream selector and DOM traversal advisories:

- `css-select`: `^7.0.0`
- `css-what`: `^8.1.0`
- `domutils`: `^4.1.2`

## Development dependencies

| Dependency | Purpose in Condense |
| --- | --- |
| `@types/express` | Adds TypeScript definitions for Express APIs used by the project. |
| `@types/node` | Provides Node.js type definitions for development and editor tooling. |
| `eslint` | Enforces coding standards and catches common issues during development. |
| `prettier` | Formats source files consistently across the repository. |

## Notes

- `@minify-html/node` is invoked with `minify_js: false` while inline `<script>` blocks are minified by `esbuild` to avoid an upstream inline comment-collapsing bug.
- `html-minifier-terser` was removed due to unpatched upstream security advisories.
- Run `npm audit` after any dependency change to verify zero known advisories remain.
