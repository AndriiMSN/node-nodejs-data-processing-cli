import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Worker } from 'node:worker_threads';
import { resolvePath } from '../utils/pathResolver.js';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const logStats = async (args) => {
  const inputPath = args.input;
  const outputPath = args.output;

  if (!inputPath || !outputPath) {
    throw new Error('Missing required arguments');
  }

  const absoluteInput = resolvePath(inputPath);
  const absoluteOutput = resolvePath(outputPath);

  const numCpus = os.cpus().length;
  const fileStats = fs.statSync(absoluteInput);
  const fileSize = fileStats.size;

  const chunkSize = Math.ceil(fileSize / numCpus);
  const chunks = [];

  const fd = fs.openSync(absoluteInput, 'r');
  let currentPos = 0;

  for (let i = 0; i < numCpus && currentPos < fileSize; i++) {
    let endPos = Math.min(currentPos + chunkSize, fileSize);

    if (endPos < fileSize) {
      const buffer = Buffer.alloc(1024);
      let bytesRead = fs.readSync(fd, buffer, 0, 1024, endPos);
      let offset = 0;

      while (offset < bytesRead && buffer[offset] !== 10) {
        offset++;
      }
      endPos += offset + 1;
    }

    chunks.push({ start: currentPos, end: Math.min(endPos, fileSize) });
    currentPos = endPos;
  }

  fs.closeSync(fd);

  const workerPath = path.join(__dirname, '..', 'workers', 'logWorker.js');

  const workerPromises = chunks.map((chunk) => {
    return new Promise((resolve, reject) => {
      const worker = new Worker(workerPath, {
        workerData: {
          filePath: absoluteInput,
          start: chunk.start,
          end: chunk.end,
        },
      });

      worker.on('message', resolve);
      worker.on('error', reject);
      worker.on('exit', (code) => {
        if (code !== 0) {
          reject(new Error(`Worker stopped with exit code ${code}`));
        }
      });
    });
  });

  const results = await Promise.all(workerPromises);

  const merged = {
    total: 0,
    levels: {},
    status: {},
    paths: {},
    responseTimeSum: 0,
  };

  for (const result of results) {
    merged.total += result.total;
    merged.responseTimeSum += result.responseTimeSum;

    for (const [level, count] of Object.entries(result.levels)) {
      merged.levels[level] = (merged.levels[level] || 0) + count;
    }

    for (const [status, count] of Object.entries(result.status)) {
      merged.status[status] = (merged.status[status] || 0) + count;
    }

    for (const [pathKey, count] of Object.entries(result.paths)) {
      merged.paths[pathKey] = (merged.paths[pathKey] || 0) + count;
    }
  }

  const topPaths = Object.entries(merged.paths)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([pathKey, count]) => ({ path: pathKey, count }));

  const output = {
    total: merged.total,
    levels: merged.levels,
    status: merged.status,
    topPaths,
    avgResponseTimeMs:
      merged.total > 0
        ? Number((merged.responseTimeSum / merged.total).toFixed(2))
        : 0,
  };

  fs.writeFileSync(absoluteOutput, JSON.stringify(output, null, 2));
};
