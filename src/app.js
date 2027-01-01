'use strict';

const express = require('express');
const os = require('os');
const optimizeController = require('./controllers/optimizeController');
const upload = require('./middleware/upload');
const telemetry = require('./services/telemetryService');
const { listPresets } = require('./services/presetService');

const app = express();

// Hide framework fingerprint header
app.disable('x-powered-by');

// Baseline defensive HTTP headers
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  next();
});

// Body parsers for JSON and URL-encoded bodies
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: false, limit: '50mb' }));

// Strict Timeout Middleware (30 seconds)
app.use((req, res, next) => {
  const TIMEOUT_MS = 30000;
  let timedOut = false;

  const handleTimeout = (message, status) => {
    if (timedOut || res.headersSent) return;
    timedOut = true;
    const err = new Error(message);
    err.status = status;
    next(err);
  };

  req.setTimeout(TIMEOUT_MS, () => {
    handleTimeout('Request Timeout: Upload took too long.', 408);
  });
  res.setTimeout(TIMEOUT_MS, () => {
    handleTimeout('Response Timeout: Processing took too long.', 503);
  });
  next();
});

// Health metrics
app.get('/health', (_req, res) => {
  const memoryUsage = process.memoryUsage();
  res.json({
    status: 'UP',
    uptime: process.uptime(),
    memory: {
      rss: memoryUsage.rss,
      heapTotal: memoryUsage.heapTotal,
      heapUsed: memoryUsage.heapUsed,
      external: memoryUsage.external,
    },
    cpuLoad: os.loadavg(),
    platform: os.platform(),
    arch: os.arch(),
  });
});

// Telemetry & ROI Metrics (local, in-memory only)
app.get('/metrics', (_req, res) => {
  res.json(telemetry.getMetrics());
});

app.get('/telemetry', (_req, res) => {
  res.json(telemetry.getMetrics());
});

// Presets Registry
app.get('/presets', (_req, res) => {
  res.json(listPresets());
});

// Coordinated Token Mangling Endpoint
app.post('/mangle', optimizeController.handleMangleTokens);

// SVG Spritesheet Packing Endpoint
app.post('/sprites', optimizeController.handleSvgSprites);

// Primary Optimization Endpoint
app.post('/optimize', upload.single('file'), optimizeController.optimizeFile);

// Global Error Handler
app.use((err, _req, res, _next) => {
  if (err && err.code === 'LIMIT_FILE_SIZE') {
    return res.status(413).json({ error: 'File too large. Maximum size is 50MB.' });
  }
  if (err && err.name === 'MulterError') {
    return res.status(400).json({ error: 'Invalid file upload request.' });
  }
  if (!res.headersSent) {
    const rawStatus = err && Number.isInteger(err.status) ? err.status : 500;
    const status = rawStatus >= 400 && rawStatus <= 599 ? rawStatus : 500;
    const isClientError = status < 500;
    const message = isClientError
      ? (err && err.message) || 'Bad Request'
      : process.env.NODE_ENV === 'development'
        ? (err && err.message) || 'Internal Server Error'
        : 'Internal Server Error';
    res.status(status).json({ error: message });
  } else {
    res.end();
  }
});

module.exports = app;
