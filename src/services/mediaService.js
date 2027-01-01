'use strict';

const ffmpegStatic = require('ffmpeg-static');
const { spawn } = require('child_process');
const { Readable, PassThrough } = require('stream');
const crypto = require('crypto');
const os = require('os');
const path = require('path');
const fs = require('fs');

const DEFAULT_TIMEOUT_MS = 30000;
const MAX_TIMEOUT_MS = 120000;
const MAX_STDERR_BYTES = 16 * 1024;

function parseVideoDimension(value, name) {
  if (typeof value === 'number') {
    if (Number.isInteger(value) && value > 0 && value <= 16384) {
      return value;
    }
  } else if (typeof value === 'string' && /^\d+$/.test(value)) {
    const parsed = Number(value);
    if (Number.isInteger(parsed) && parsed > 0 && parsed <= 16384) {
      return parsed;
    }
  }

  throw new TypeError(`${name} must be an integer between 1 and 16384`);
}

function parseVideoFps(value) {
  if (
    (typeof value === 'number' || typeof value === 'string') &&
    (typeof value === 'number' || /^\d+(?:\.\d+)?$/.test(value))
  ) {
    const parsed = Number(value);
    if (Number.isFinite(parsed) && parsed > 0 && parsed <= 240) {
      return parsed;
    }
  }

  throw new TypeError('fps must be a number greater than 0 and at most 240');
}

function resolveTimeoutMs(value) {
  if (typeof value === 'number' && Number.isFinite(value) && value > 0) {
    return Math.min(Math.floor(value), MAX_TIMEOUT_MS);
  }
  return DEFAULT_TIMEOUT_MS;
}

function createPrivateTempFile() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'condense-media-'));
  const filePath = path.join(dir, `${crypto.randomUUID()}.mp4`);
  let cleaned = false;
  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    fs.rm(dir, { recursive: true, force: true }, () => {});
  };
  return { filePath, cleanup };
}

function killProcessSafely(proc) {
  if (!proc || proc.killed) return;
  try {
    proc.kill('SIGTERM');
    const forceTimer = setTimeout(() => {
      try {
        proc.kill('SIGKILL');
      } catch {
        // Process already exited
      }
    }, 1000);
    if (typeof forceTimer.unref === 'function') forceTimer.unref();
  } catch {
    // Process already exited
  }
}

function drainStderr(stderrStream) {
  if (!stderrStream) return () => '';
  let buffered = '';
  stderrStream.on('data', (chunk) => {
    if (buffered.length < MAX_STDERR_BYTES) {
      buffered += chunk.toString('utf8').slice(0, MAX_STDERR_BYTES - buffered.length);
    }
  });
  stderrStream.on('error', () => {});
  return () => buffered.trim();
}

/**
 * Extracts the first frame of a video as a WebP image thumbnail.
 */
async function extractVideoThumbnail(buffer, options = {}) {
  if (!ffmpegStatic) {
    throw new Error('FFmpeg binary is not available on this platform');
  }

  const timeoutMs = resolveTimeoutMs(options.timeoutMs);

  return new Promise((resolve, reject) => {
    const inputStream = Readable.from(buffer);
    const args = ['-protocol_whitelist', 'pipe,fd', '-i', 'pipe:0', '-vframes', '1'];

    if (options.width || options.height) {
      const w = options.width ? parseVideoDimension(options.width, 'width') : -1;
      const h = options.height ? parseVideoDimension(options.height, 'height') : -1;
      args.push('-vf', `scale=${w}:${h}`);
    }

    args.push('-f', 'image2', '-c:v', 'webp', 'pipe:1');

    const ffmpegProcess = spawn(ffmpegStatic, args);
    const outChunks = [];
    let settled = false;
    drainStderr(ffmpegProcess.stderr);

    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      killProcessSafely(ffmpegProcess);
      inputStream.destroy();
      reject(new Error(`FFmpeg thumbnail extraction timed out after ${timeoutMs}ms`));
    }, timeoutMs);
    if (typeof timer.unref === 'function') timer.unref();

    const finish = (fn) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      fn();
    };

    ffmpegProcess.stdout.on('data', (chunk) => outChunks.push(chunk));
    ffmpegProcess.stdout.on('error', () => {});
    ffmpegProcess.stdin.on('error', () => {
      // Ignore EPIPE when FFmpeg exits before consuming all input
    });
    inputStream.on('error', (err) => {
      killProcessSafely(ffmpegProcess);
      finish(() => reject(err));
    });
    ffmpegProcess.on('error', (err) => finish(() => reject(err)));
    ffmpegProcess.on('close', (code) => {
      if (code === 0) {
        finish(() => resolve({ buffer: Buffer.concat(outChunks), outMime: 'image/webp' }));
      } else {
        finish(() => reject(new Error(`FFmpeg thumbnail extraction exited with code ${code}`)));
      }
    });

    inputStream.pipe(ffmpegProcess.stdin);
  });
}

/**
 * Optimizes an audio or video stream completely in memory, with support for
 * EBU R128 loudness normalization, smart encoding presets, and animated conversions.
 */
function optimizeMediaStream(buffer, mimeType, method = 'quality', options = {}) {
  if (!ffmpegStatic) {
    throw new Error('FFmpeg binary is not available on this platform');
  }

  const isExtreme = method === 'extreme';
  const isBalanced = method === 'balanced';
  const isVideo = mimeType.startsWith('video/');
  const isAudio = mimeType.startsWith('audio/');
  const timeoutMs = resolveTimeoutMs(options.timeoutMs);

  // Create in-memory readable stream
  const inputStream = Readable.from(buffer);
  const outputStream = new PassThrough();

  let outMime = mimeType;
  const args = ['-protocol_whitelist', 'pipe,fd', '-i', 'pipe:0'];
  let tempHandle = null;

  if (isVideo) {
    outMime = 'video/mp4';
    args.push('-f', 'mp4');
    args.push('-c:v', 'libx264');

    if (options.faststart) {
      // For standard MP4 faststart (moov atom at start), FFmpeg requires disk seeking.
      // Use a private mkdtemp directory and cryptographic filename with guaranteed cleanup.
      args.push('-movflags', 'faststart');
      tempHandle = createPrivateTempFile();
    } else {
      // Critical for streaming MP4 out of memory: frag_keyframe + empty_moov
      args.push('-movflags', 'frag_keyframe+empty_moov');
    }

    // Video filters (scaling, FPS limit)
    const videoFilters = [];
    if (options.width || options.height) {
      const w = options.width ? parseVideoDimension(options.width, 'width') : -1;
      const h = options.height ? parseVideoDimension(options.height, 'height') : -1;
      videoFilters.push(`scale=${w}:${h}`);
    } else if (isExtreme) {
      videoFilters.push('scale=480:-2'); // Keep divisible by 2 for H.264
    } else if (isBalanced && !options.width) {
      videoFilters.push('scale=720:-2');
    }

    if (options.fps) {
      videoFilters.push(`fps=${parseVideoFps(options.fps)}`);
    }

    if (videoFilters.length > 0) {
      args.push('-vf', videoFilters.join(','));
    }

    // Audio filters (normalization)
    const audioFilters = [];
    if (options.normalizeAudio || options.loudnorm) {
      audioFilters.push('loudnorm=I=-16:TP=-1.5:LRA=11');
    }
    if (audioFilters.length > 0) {
      args.push('-af', audioFilters.join(','));
    }

    // Compression quality
    if (isExtreme) {
      args.push('-crf', '30');
      args.push('-b:a', '64k');
      args.push('-ac', '1'); // Mono
    } else if (isBalanced) {
      args.push('-crf', '26');
      args.push('-b:a', '96k');
      args.push('-ac', '2'); // Stereo
    } else {
      args.push('-crf', '23');
      args.push('-b:a', '128k');
      args.push('-ac', '2'); // Stereo
    }
  } else if (isAudio) {
    outMime = 'audio/mpeg'; // Standard MP3 output
    args.push('-f', 'mp3');

    // EBU R128 Loudness Normalization for audio podcasts / speech
    const audioFilters = [];
    if (options.normalizeAudio || options.loudnorm) {
      audioFilters.push('loudnorm=I=-16:TP=-1.5:LRA=11');
    }
    if (audioFilters.length > 0) {
      args.push('-af', audioFilters.join(','));
    }

    if (isExtreme) {
      args.push('-b:a', '64k');
      args.push('-ac', '1');
    } else if (isBalanced) {
      args.push('-b:a', '96k');
      args.push('-ac', '2');
    } else {
      args.push('-b:a', '128k');
      args.push('-ac', '2');
    }
  }

  if (tempHandle) {
    args.push('-y', tempHandle.filePath);
  } else {
    args.push('pipe:1');
  }

  // Spawn FFmpeg process
  const ffmpegProcess = spawn(ffmpegStatic, args);
  let finished = false;
  let stdoutEnded = false;
  let readStream = null;
  drainStderr(ffmpegProcess.stderr);

  const cleanup = () => {
    clearTimeout(timer);
    if (tempHandle) tempHandle.cleanup();
  };

  const timer = setTimeout(() => {
    if (finished) return;
    finished = true;
    killProcessSafely(ffmpegProcess);
    inputStream.destroy();
    if (readStream) readStream.destroy();
    cleanup();
    outputStream.emit('error', new Error(`FFmpeg processing timed out after ${timeoutMs}ms`));
  }, timeoutMs);
  if (typeof timer.unref === 'function') timer.unref();

  if (ffmpegProcess.stdout) {
    ffmpegProcess.stdout.on('end', () => {
      stdoutEnded = true;
    });
  }

  // If consumer destroys the stream before stdout completes, terminate FFmpeg & clean up temp files
  outputStream.on('close', () => {
    if (!finished && !stdoutEnded && !outputStream.readableEnded) {
      finished = true;
      killProcessSafely(ffmpegProcess);
      inputStream.destroy();
      if (readStream) readStream.destroy();
      cleanup();
    }
  });

  // Prevent unhandled EPIPE when FFmpeg exits before stdin drains
  ffmpegProcess.stdin.on('error', () => {});
  ffmpegProcess.stdout.on('error', () => {});
  inputStream.on('error', (err) => {
    if (finished) return;
    finished = true;
    killProcessSafely(ffmpegProcess);
    cleanup();
    outputStream.emit('error', new Error(`Media input stream failed: ${err.message}`));
  });

  // Attach error handlers
  ffmpegProcess.on('error', (err) => {
    if (finished) return;
    finished = true;
    cleanup();
    outputStream.emit('error', new Error(`FFmpeg processing failed: ${err.message}`));
  });

  // Handle process completion / exit code
  ffmpegProcess.on('close', (code) => {
    if (finished) return;
    if (code !== 0 && code !== null) {
      finished = true;
      cleanup();
      outputStream.emit('error', new Error(`FFmpeg exited with code ${code}`));
    } else if (tempHandle) {
      readStream = fs.createReadStream(tempHandle.filePath);
      readStream.on('end', () => {
        finished = true;
        cleanup();
      });
      readStream.on('error', (err) => {
        finished = true;
        cleanup();
        outputStream.emit('error', err);
      });
      readStream.pipe(outputStream);
    } else {
      finished = true;
      clearTimeout(timer);
    }
  });

  // Pipe input to FFmpeg stdin
  inputStream.pipe(ffmpegProcess.stdin);

  if (!tempHandle) {
    ffmpegProcess.stdout.pipe(outputStream);
  }

  return { stream: outputStream, outMime };
}

module.exports = {
  optimizeMediaStream,
  extractVideoThumbnail,
};
