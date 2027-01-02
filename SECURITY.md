# Security Policy

## Supported Versions

We actively monitor and patch vulnerabilities in `@studioframes/condense`. Please ensure you are running the latest stable release to receive security updates.

| Version | Status | Supported | Notes |
| --- | --- | --- | --- |
| **1.0.x** | **Active** | ✅ | Current stable major release. |
| **0.3.x** | **Maintenance** | ✅ | Critical security fixes only. Upgrading to 1.x is recommended. |
| **0.2.x** | **Deprecated** | ❌ | End of life. |
| **0.1.x** | **Deprecated** | ❌ | End of life. |

> [!CAUTION]
> **v1.0.6** contains security vulnerabilities that have been fixed in [**v1.0.7**](./CHANGELOG.md#v107-2027-01-01).<br>
> **v1.0.5** contains a security vulnerability that has been fixed in [**v1.0.6**](./CHANGELOG.md#v106-2026-11-13).<br>
> **v1.0.4** contains a **critical** security vulnerability that has been fixed in [**v1.0.5**](./CHANGELOG.md#v105-2026-10-17).<br>
> **v1.0.1** contains a security vulnerability that has been fixed in [**v1.0.2**](./CHANGELOG.md#v102-2026-09-06).<br>
> **v1.0.0** contains security vulnerabilities that have been fixed in [**v1.0.1**](./CHANGELOG.md#v101-2026-08-30).<br>
> **v0.3.0** and **v0.3.1** contain security vulnerabilities that have been fixed in [**v0.3.2**](./CHANGELOG.md#v032-2026-06-27).

## Security Safeguards

`@studioframes/condense` applies the following runtime and supply-chain protections:

- **Input & Resource Limits:** Uploads are bounded at 50 MB, pipeline streams enforce a 50 MB buffering limit by default, ZIP extraction validates both entry counts and actual decompressed byte totals (blocking traversal and prototype-pollution entry names), PDF stream inspection enforces `zlib` output limits, and font/WASM parsers strictly bounds-check offsets, lengths, and LEB128 integers.
- **Process Safety & Cleanup:** Media operations via `ffmpeg` execute in child processes with explicit execution timeouts (30 s default, capped at 120 s), drained `stderr` buffers, `stdin` error handling, early-disconnect termination, and private `mkdtemp` directories for MP4 `faststart` output that are removed on completion or failure.
- **Markup & Header Safety:** HTML minification uses `@minify-html/node` with random placeholder protection for `data-condense-ignore` subtrees, safe inline JS/CSS minification via `esbuild` and `lightningcss`, and HTML-attribute escaping for generated `<picture>` markup. SVG processing uses `svgo` v4 with `removeScripts`, and HTTP response headers strip control characters.
- **Safe HTTP Defaults:** The Express app disables `X-Powered-By`, sets `X-Content-Type-Options: nosniff` and `Referrer-Policy: no-referrer`, uses allowlisted preset option merging, validates numeric `targetSSIM` bounds, and hides internal details on unexpected `5xx` errors outside development mode.

> [!NOTE]
> `ffmpeg` runs as a child process with timeout and protocol allowlist protections (`-protocol_whitelist pipe,fd`), **not** an OS-level container or syscall sandbox. When processing untrusted media in multi-tenant production environments, run Condense inside an isolated container with restricted memory, CPU, and network access.

## Supply Chain Security

- **Automated Vulnerability Scanning:** Pull requests and regular checks use GitHub Dependabot and `npm audit` to detect and remediate known advisories.
- **Lockfile Pinning:** `package-lock.json` pins exact dependency versions and integrity hashes for reproducible installs (`npm ci`).
- **Patched Transitive Overrides:** `package.json` explicitly overrides `css-select`, `css-what`, and `domutils` to patched releases until upstream `svgo` updates its ranges.

## Reporting a Vulnerability

**Please do not open public GitHub issues for security vulnerabilities.** If you discover a security flaw, backdoor, or dependency risk within this package:

1. **Submit a Private Security Advisory:** Open the **Security** tab of this repository on GitHub, select **Advisories**, and click **Report a vulnerability** (private draft advisory).
2. **Provide Details:** Include a description of the vulnerability, reproduction steps or a minimal proof-of-concept, and the expected impact.
3. **Timeline:** We aim to acknowledge reports within 48 hours and coordinate a patch and responsible disclosure once fixed.

Thank you for helping keep the open-source ecosystem safe.
