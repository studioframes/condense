/**
 * Example: Using Condense as a Programmatic SDK
 * Demonstrates fluent pipelines, perceptual image compression, SVG sprites, and local telemetry
 */

const {
  createPipeline,
  optimizePerceptualImage,
  packSvgSprites,
  telemetry,
} = require('../src/index');

async function exampleFluentPipeline() {
  console.log('1. Fluent Pipeline Example');

  const sampleHtml = '<html><body>  <h1>  Hello Condense  </h1>  </body></html>';
  const pipeline = createPipeline();

  const result = await pipeline.process(Buffer.from(sampleHtml), 'text/html');
  console.log(`  Minified HTML: ${result.buffer.toString('utf8')}`);
}

async function examplePerceptualOptimization() {
  console.log('\n2. Perceptual SSIM Image Optimization');

  // 1x1 dummy PNG buffer for demonstration
  const png1x1 = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
    'base64'
  );

  const result = await optimizePerceptualImage(png1x1, 'image/png', {
    targetSSIM: 0.95,
    targetFormat: 'webp',
  });

  console.log(`  Target SSIM: 0.95 | Achieved SSIM: ${result.ssim.toFixed(4)} | Quality: ${result.quality}`);
}

async function exampleSvgSpritesheet() {
  console.log('\n3. SVG Spritesheet Packing');

  const svgs = [
    { id: 'icon-home', content: '<svg viewBox="0 0 24 24"><path d="M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z"/></svg>' },
    { id: 'icon-user', content: '<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/></svg>' },
  ];

  const sheet = await packSvgSprites(svgs);
  const svgText = sheet.buffer.toString('utf8');
  console.log(`  Symbols (${sheet.symbolIds.length}): ${sheet.symbolIds.join(', ')}`);
  console.log(`  Generated Spritesheet: ${svgText.substring(0, 70)}...`);
}

async function exampleTelemetry() {
  console.log('\n4. Telemetry and ROI Metrics (Local In-Memory Estimates)');

  telemetry.record('image', 1024 * 1024, 256 * 1024);
  const metrics = telemetry.getMetrics();

  console.log(`  Total Files Processed: ${metrics.totalFiles}`);
  console.log(`  Total Bytes Saved: ${metrics.totalBytesSaved}`);
  console.log(`  Est. Cost Savings: $${metrics.roi.estimatedCostSavingsUSD}`);
  console.log(`  Est. Carbon Reduction: ${metrics.roi.estimatedCo2SavedGrams} gCO2`);
}

async function main() {
  console.log('--- Condense SDK Showcase ---\n');
  await exampleFluentPipeline();
  await examplePerceptualOptimization();
  await exampleSvgSpritesheet();
  await exampleTelemetry();
  console.log('\nSDK Examples finished successfully.');
}

if (require.main === module) {
  main().catch((err) => {
    console.error(err);
    process.exitCode = 1;
  });
}

module.exports = {
  exampleFluentPipeline,
  examplePerceptualOptimization,
  exampleSvgSpritesheet,
  exampleTelemetry,
};