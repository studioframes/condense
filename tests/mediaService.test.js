const test = require('node:test');
const { optimizeMediaStream } = require('../src/services/mediaService');
const { assert } = require('./helpers');

test('mediaService - optimizeMediaStream returns stream object', (_t) => {
  const testBuffer = Buffer.from([0xff, 0xfb, 0x10, 0x00]);
  const result = optimizeMediaStream(testBuffer, 'audio/mpeg', 'quality');

  assert(result.stream, 'Should return stream object');
  assert(typeof result.stream.pipe === 'function', 'Stream should have pipe method');
  assert(result.outMime === 'audio/mpeg', 'Should return audio/mpeg mime');

  // Drain error events to prevent uncaught exceptions after test ends
  result.stream.on('error', () => {});
});

test('mediaService - optimizeMediaStream with video mime', (_t) => {
  const testBuffer = Buffer.from([0x00, 0x00, 0x00, 0x20]);
  const result = optimizeMediaStream(testBuffer, 'video/mp4', 'quality');

  assert(result.stream, 'Should return stream');
  assert(result.outMime === 'video/mp4', 'Should return video/mp4 mime');

  result.stream.on('error', () => {});
});

test('mediaService - optimizeMediaStream handles quality mode', (_t) => {
  const testBuffer = Buffer.from([0xff, 0xfb, 0x10, 0x00]);
  const result = optimizeMediaStream(testBuffer, 'audio/mpeg', 'quality');

  assert(result.stream, 'Quality mode should work');

  result.stream.on('error', () => {});
});

test('mediaService - optimizeMediaStream handles extreme mode', (_t) => {
  const testBuffer = Buffer.from([0xff, 0xfb, 0x10, 0x00]);
  const result = optimizeMediaStream(testBuffer, 'audio/mpeg', 'extreme');

  assert(result.stream, 'Extreme mode should work');

  result.stream.on('error', () => {});
});

test('mediaService - rejects FFmpeg filter parameter injection', (_t) => {
  const testBuffer = Buffer.from([0x00, 0x00, 0x00, 0x20]);

  assert.throws(
    () => optimizeMediaStream(testBuffer, 'video/mp4', 'quality', {
      width: '640:drawtext=textfile=/tmp/secret',
    }),
    /width must be an integer/
  );

  assert.throws(
    () => optimizeMediaStream(testBuffer, 'video/mp4', 'quality', {
      fps: '30,drawtext=textfile=/tmp/secret',
    }),
    /fps must be a number/
  );
});

test('mediaService - optimizeMediaStream error handling', (_t) => {
  return new Promise((resolve) => {
    const testBuffer = Buffer.from([0xff, 0xfb, 0x10, 0x00]);
    const result = optimizeMediaStream(testBuffer, 'audio/mpeg', 'quality');

    result.stream.on('error', (err) => {
      assert(err.message.includes('FFmpeg'), 'Error should mention FFmpeg');
      resolve();
    });

    setTimeout(resolve, 2000);
  });
});

test('mediaService - blocks external protocols in HLS playlists', () => {
  const playlist = Buffer.from([
    '#EXTM3U',
    '#EXT-X-MEDIA-SEQUENCE:0',
    '#EXT-X-TARGETDURATION:10',
    'http://127.0.0.1:1/segment.ts',
    '#EXT-X-ENDLIST',
  ].join('\n'));

  const result = optimizeMediaStream(playlist, 'video/mp4', 'quality');

  return new Promise((resolve) => {
    result.stream.once('error', resolve);
    result.stream.resume();
  }).then((err) => {
    assert(err.message.includes('FFmpeg'), 'HLS protocol access should be rejected');
  });
});
