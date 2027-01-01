## Description

<!-- Provide a summary of the change, problem solved, or the target issue being addressed. -->

Fixes # (issue)

## Type of Change

- [ ] Bug fix (non-breaking change which fixes an issue)
- [ ] New feature (non-breaking change which adds functionality)
- [ ] Breaking change (fix or feature that would cause existing functionality to not work as expected)
- [ ] Code Refactor / Performance Improvement

## Integration Verification

Because this package is published as an npm package, please confirm you have verified your changes against the following:

- [ ] Tested via the standalone CLI (`npx @studioframes/condense optimize ...` or `npm start`)
- [ ] Tested as an Express middleware import (`condenseApp`)
- [ ] Tested programmatically (e.g., `createPipeline`, `optimizeImage`, `optimizePerceptualImage`, `optimizeZip`, `optimizeFont`, `optimizePdf`, `optimizeWasm`, `packSvgSprites`, `optimizeText`, `optimizeMediaStream`, `optimizeEsbuild`)
- [ ] Passed `npm test`, `npm run lint`, and `npm audit --audit-level=moderate`

## Architecture Checklist

- [ ] My changes write zero temporary files to local storage by default (strictly RAM-only; except MP4 `faststart`, which uses a private `mkdtemp` file with guaranteed cleanup).
- [ ] No Express dependencies are required inside the `src/services` logic.
- [ ] Preserves stateless in-memory buffer/stream architectures.
- [ ] If dealing with HTML/CSS/JS, the `data-condense-ignore` / `/* condense-ignore */` rules are correctly preserved.
