import fs from 'node:fs';
import { parentPort, workerData } from 'node:worker_threads';
import readline from 'node:readline';

const { filePath, start, end } = workerData;

const stats = {
  total: 0,
  levels: {},
  status: {},
  paths: {},
  responseTimeSum: 0,
};

const getStatusClass = (code) => {
  const num = parseInt(code, 10);
  if (num >= 200 && num < 300) return '2xx';
  if (num >= 300 && num < 400) return '3xx';
  if (num >= 400 && num < 500) return '4xx';
  if (num >= 500 && num < 600) return '5xx';
  return 'other';
};

const processLine = (line) => {
  const trimmed = line.trim();
  if (!trimmed) return;

  const parts = trimmed.split(' ');
  if (parts.length < 7) return;

  const level = parts[1];
  const statusCode = parts[3];
  const responseTime = parseInt(parts[4], 10);
  const pathValue = parts[6];

  stats.total++;
  stats.levels[level] = (stats.levels[level] || 0) + 1;

  const statusClass = getStatusClass(statusCode);
  stats.status[statusClass] = (stats.status[statusClass] || 0) + 1;

  stats.paths[pathValue] = (stats.paths[pathValue] || 0) + 1;

  if (!isNaN(responseTime)) {
    stats.responseTimeSum += responseTime;
  }
};

const readStream = fs.createReadStream(filePath, {
  start,
  end: end - 1,
  encoding: 'utf8',
});

const rl = readline.createInterface({
  input: readStream,
  crlfDelay: Infinity,
});

rl.on('line', processLine);

rl.on('close', () => {
  parentPort.postMessage(stats);
});
