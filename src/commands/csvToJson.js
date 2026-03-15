import fs from 'node:fs';
import { Transform } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { resolvePath } from '../utils/pathResolver.js';

export const csvToJson = async (args) => {
  const inputPath = args.input;
  const outputPath = args.output;

  if (!inputPath || !outputPath) {
    throw new Error('Missing required arguments');
  }

  const absoluteInput = resolvePath(inputPath);
  const absoluteOutput = resolvePath(outputPath);

  let headers = null;
  const rows = [];
  let buffer = '';

  const csvParser = new Transform({
    readableObjectMode: true,
    transform(chunk, encoding, callback) {
      buffer += chunk.toString();
      const lines = buffer.split('\n');
      buffer = lines.pop();

      for (const line of lines) {
        const trimmedLine = line.trim();
        if (!trimmedLine) continue;

        const values = parseCsvLine(trimmedLine);

        if (!headers) {
          headers = values;
        } else {
          const obj = {};
          for (let i = 0; i < headers.length; i++) {
            obj[headers[i]] = values[i] || '';
          }
          rows.push(obj);
        }
      }
      callback();
    },
    flush(callback) {
      if (buffer.trim()) {
        const values = parseCsvLine(buffer.trim());
        if (headers) {
          const obj = {};
          for (let i = 0; i < headers.length; i++) {
            obj[headers[i]] = values[i] || '';
          }
          rows.push(obj);
        }
      }
      this.push(JSON.stringify(rows, null, 2));
      callback();
    },
  });

  const readStream = fs.createReadStream(absoluteInput, { encoding: 'utf8' });
  const writeStream = fs.createWriteStream(absoluteOutput);

  await pipeline(readStream, csvParser, writeStream);
};

const parseCsvLine = (line) => {
  const result = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];

    if (char === '"') {
      inQuotes = !inQuotes;
    } else if (char === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += char;
    }
  }
  result.push(current.trim());

  return result;
};
