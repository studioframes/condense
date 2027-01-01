# Local Telemetry & ROI Tracking Guide

Optimizing assets reduces transfer size, latency, and infrastructure costs.

Condense includes an optional, strictly local, in-memory **Telemetry & ROI Service** exported as `telemetry` from `@studioframes/condense`. It tracks aggregate byte counts and processing times inside the current process only—**no data is ever transmitted externally or written to disk.**

> [!NOTE]
> Cost and carbon numbers returned under `roi` are **heuristic estimates** based on fixed reference constants (`$0.08 / GB` CDN egress and `0.2 g CO₂ / MB` transferred), not audited billing or carbon-accounting measurements.

---

## 1. Metrics Returned by `telemetry.getMetrics()`

- **`uptimeSeconds`**: Seconds since initialization or the last `reset()`.
- **`totalRequests`** / **`totalFiles`**: Total recorded optimization events.
- **`totalBytesIn`** / **`totalBytesOut`** / **`totalBytesSaved`**: Aggregate byte counters.
- **`overallReductionPercent`**: Percentage reduction across all recorded bytes.
- **`throughputMBps`**: Aggregate input throughput in MB/s.
- **`roi`**:
  - `estimatedBandwidthSavedGB`: Saved gigabytes (3 decimal places).
  - `estimatedCostSavingsUSD`: Estimated egress cost savings (`GB * $0.08`).
  - `estimatedCo2SavedGrams`: Estimated emissions avoided (`MB * 0.2 g`).
- **`categories`**: Per-category breakdown (`image`, `media`, `text`, `esbuild`, `wasm`, `archive`, `font`, `pdf`), each containing `{ filesProcessed, bytesIn, bytesOut, bytesSaved, reductionPercent, avgDurationMs }`.
- **`recentEvents`**: The last 10 recorded events (up to 50 retained internally).

---

## 2. Programmatic Usage

### Recording Events

```javascript
const { telemetry } = require('@studioframes/condense');

// telemetry.record(category, bytesIn, bytesOut, durationMs?, metadata?)
telemetry.record('image', 2048000, 512000, 42);
```

Reserved core event fields (`timestamp`, `category`, `bytesIn`, `bytesOut`, `savedBytes`, `durationMs`) cannot be overwritten by custom `metadata`.

### Querying Metrics

```javascript
const { telemetry } = require('@studioframes/condense');

const metrics = telemetry.getMetrics();

console.log(`Files Processed: ${metrics.totalFiles}`);
console.log(`Bytes Saved: ${metrics.totalBytesSaved}`);
console.log(`Overall Reduction: ${metrics.overallReductionPercent}%`);
console.log(`Est. Cost Savings: $${metrics.roi.estimatedCostSavingsUSD}`);
console.log(`Est. CO2 Avoided: ${metrics.roi.estimatedCo2SavedGrams} g`);
```

### Resetting Metrics

```javascript
telemetry.reset();
```

---

## 3. HTTP Endpoints

When mounted as an Express app or run via the CLI server, both `GET /metrics` and `GET /telemetry` return `telemetry.getMetrics()` as JSON.
