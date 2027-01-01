'use strict';

const { Worker, isMainThread, parentPort } = require('worker_threads');
const os = require('os');

const DEFAULT_MAX_QUEUE_SIZE = 500;

/**
 * Worker thread execution handler (when running inside worker thread)
 */
if (!isMainThread && parentPort) {
  const { optimizeImage, optimizePerceptualImage } = require('./imageService');
  const { optimizeText } = require('./textService');
  const { optimizeEsbuild } = require('./esbuildService');
  const { optimizeWasm } = require('./wasmService');
  const { optimizeZip } = require('./archiveService');

  parentPort.on('message', async (task) => {
    const { taskId, type, buffer, mimeType, method, options, ext } = task;
    try {
      let result;
      const buf = Buffer.from(buffer);

      if (type === 'image') {
        result = await optimizeImage(buf, mimeType, method, options);
      } else if (type === 'perceptual-image') {
        result = await optimizePerceptualImage(buf, mimeType, options);
      } else if (type === 'text') {
        result = await optimizeText(buf, mimeType, method);
      } else if (type === 'esbuild') {
        result = await optimizeEsbuild(buf, ext, method);
      } else if (type === 'wasm') {
        result = optimizeWasm(buf, method);
      } else if (type === 'archive') {
        result = await optimizeZip(buf, options);
      } else {
        throw new Error(`Unknown task type: ${type}`);
      }

      parentPort.postMessage({ taskId, success: true, result });
    } catch (err) {
      parentPort.postMessage({ taskId, success: false, error: err.message });
    }
  });
}

/**
 * WorkerPool manages a pool of background worker threads.
 */
class WorkerPool {
  constructor(poolSize = Math.max(1, Math.min(4, os.cpus().length)), maxQueueSize = DEFAULT_MAX_QUEUE_SIZE) {
    this.poolSize = Math.max(1, Number(poolSize) || 1);
    this.maxQueueSize = Math.max(1, Number(maxQueueSize) || DEFAULT_MAX_QUEUE_SIZE);
    this.workers = [];
    this.freeWorkers = [];
    this.queue = [];
    this.taskIdCounter = 0;
    this.pendingTasks = new Map();
    this.activeTaskByWorker = new Map();
    this.deadWorkers = new WeakSet();
    this.isDestroyed = false;

    if (isMainThread) {
      this._initWorkers();
    }
  }

  _spawnWorker() {
    const worker = new Worker(__filename);
    worker.unref(); // Don't hold open process
    worker.on('message', (msg) => this._onWorkerMessage(worker, msg));
    worker.on('error', (err) => this._handleWorkerFailure(worker, err));
    worker.on('exit', (code) => {
      this._handleWorkerFailure(worker, new Error(`Worker exited unexpectedly with code ${code}`));
    });
    this.workers.push(worker);
    this.freeWorkers.push(worker);
    return worker;
  }

  _initWorkers() {
    for (let i = 0; i < this.poolSize; i++) {
      try {
        this._spawnWorker();
      } catch {
        // Fallback for restricted environments
      }
    }
  }

  _onWorkerMessage(worker, msg) {
    worker.unref();
    const { taskId, success, result, error } = msg;
    this.activeTaskByWorker.delete(worker);

    const pending = this.pendingTasks.get(taskId);
    if (pending) {
      this.pendingTasks.delete(taskId);
      if (success) {
        if (result && result.buffer) {
          result.buffer = Buffer.from(result.buffer);
        }
        pending.resolve(result);
      } else {
        pending.reject(new Error(error));
      }
    }

    if (!this.isDestroyed && !this.deadWorkers.has(worker)) {
      this.freeWorkers.push(worker);
      this._processNext();
    }
  }

  _handleWorkerFailure(worker, err) {
    if (this.deadWorkers.has(worker)) return;
    this.deadWorkers.add(worker);

    const idx = this.workers.indexOf(worker);
    if (idx !== -1) {
      this.workers.splice(idx, 1);
    }
    const freeIdx = this.freeWorkers.indexOf(worker);
    if (freeIdx !== -1) {
      this.freeWorkers.splice(freeIdx, 1);
    }

    // Reject the in-flight task owned by this worker so callers never hang
    const activeTaskId = this.activeTaskByWorker.get(worker);
    this.activeTaskByWorker.delete(worker);
    if (activeTaskId !== undefined) {
      const pending = this.pendingTasks.get(activeTaskId);
      if (pending) {
        this.pendingTasks.delete(activeTaskId);
        pending.reject(err instanceof Error ? err : new Error(String(err)));
      }
    }

    if (!this.isDestroyed && this.workers.length < this.poolSize) {
      try {
        this._spawnWorker();
        this._processNext();
      } catch {
        // If respawning fails, drain queued tasks directly
      }
    }
  }

  _onWorkerError(worker, err) {
    this._handleWorkerFailure(worker, err);
  }

  _onWorkerExit(worker) {
    this._handleWorkerFailure(worker, new Error('Worker exited unexpectedly'));
  }

  _processNext() {
    if (this.queue.length === 0 || this.freeWorkers.length === 0) return;
    const task = this.queue.shift();
    const worker = this.freeWorkers.shift();
    this.activeTaskByWorker.set(worker, task.taskId);
    worker.ref();
    worker.postMessage(task);
  }

  /**
   * Dispatches a task to the worker pool.
   */
  async runTask(taskData) {
    if (this.isDestroyed || this.workers.length === 0) {
      return this._runDirect(taskData);
    }

    if (this.queue.length >= this.maxQueueSize) {
      throw new Error(`Worker pool queue is full (max ${this.maxQueueSize} tasks).`);
    }

    return new Promise((resolve, reject) => {
      const taskId = ++this.taskIdCounter;
      this.pendingTasks.set(taskId, {
        resolve: (res) => {
          if (res && res.buffer) res.buffer = Buffer.from(res.buffer);
          resolve(res);
        },
        reject,
      });
      this.queue.push({ taskId, ...taskData });
      this._processNext();
    });
  }

  async _runDirect(task) {
    const { type, buffer, mimeType, method, options, ext } = task;
    const { optimizeImage, optimizePerceptualImage } = require('./imageService');
    const { optimizeText } = require('./textService');
    const { optimizeEsbuild } = require('./esbuildService');
    const { optimizeWasm } = require('./wasmService');
    const { optimizeZip } = require('./archiveService');

    const buf = Buffer.from(buffer);
    if (type === 'image') return optimizeImage(buf, mimeType, method, options);
    if (type === 'perceptual-image') return optimizePerceptualImage(buf, mimeType, options);
    if (type === 'text') return optimizeText(buf, mimeType, method);
    if (type === 'esbuild') return optimizeEsbuild(buf, ext, method);
    if (type === 'wasm') return optimizeWasm(buf, method);
    if (type === 'archive') return optimizeZip(buf, options);
    throw new Error(`Unknown direct task type: ${type}`);
  }

  destroy() {
    this.isDestroyed = true;
    const shutdownErr = new Error('Worker pool destroyed');

    for (const [, pending] of this.pendingTasks.entries()) {
      pending.reject(shutdownErr);
    }
    this.pendingTasks.clear();
    this.activeTaskByWorker.clear();
    this.queue.length = 0;

    for (const w of this.workers) {
      this.deadWorkers.add(w);
      Promise.resolve(w.terminate()).catch(() => {});
    }
    this.workers = [];
    this.freeWorkers = [];
  }
}

// Global Singleton Pool
let globalPool = null;

function getWorkerPool() {
  if (!globalPool || globalPool.isDestroyed) {
    globalPool = new WorkerPool();
  }
  return globalPool;
}

module.exports = {
  WorkerPool,
  getWorkerPool,
};
