import fs from 'node:fs';
import { pipeline } from 'node:stream/promises';
import { Transform } from 'node:stream';
import { resolvePath } from '../utils/pathResolver.js';

export const jsonToCsv = async (args) => {
  const inputPath = args.input;
  const outputPath = args.output;

  if (!inputPath || !outputPath) {
    throw new Error('Missing required arguments');
  }

  const absoluteInput = resolvePath(inputPath);
  const absoluteOutput = resolvePath(outputPath);

  let jsonBuffer = '';

  const jsonParser = new Transform({
    transform(chunk, encoding, callback) {
      jsonBuffer += chunk.toString();
      callback();
    },
    flush(callback) {
      try {
        const data = JSON.parse(jsonBuffer);

        if (!Array.isArray(data) || data.length === 0) {
          callback(new Error('Invalid JSON format'));
          return;
        }

        const headers = Object.keys(data[0]);
        let csv = headers.join(',') + '\n';

        for (const row of data) {
          const values = headers.map((header) => {
            const value = row[header];
            if (value === undefined || value === null) return '';
            const strValue = String(value);
            if (
              strValue.includes(',') ||
              strValue.includes('"') ||
              strValue.includes('\n')
            ) {
              return `"${strValue.replace(/"/g, '""')}"`;
            }
            return strValue;
          });
          csv += values.join(',') + '\n';
        }

        this.push(csv);
        callback();
      } catch (err) {
        callback(err);
      }
    },
  });

  const readStream = fs.createReadStream(absoluteInput, { encoding: 'utf8' });
  const writeStream = fs.createWriteStream(absoluteOutput);

  await pipeline(readStream, jsonParser, writeStream);
};
