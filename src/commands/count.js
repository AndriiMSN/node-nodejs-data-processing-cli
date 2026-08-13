import fs from 'node:fs';
import { Transform } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { resolvePath } from '../utils/pathResolver.js';

export const count = async (args) => {
  const inputPath = args.input;

  if (!inputPath) {
    throw new Error('Missing required arguments');
  }

  const absoluteInput = resolvePath(inputPath);

  let lines = 0;
  let words = 0;
  let characters = 0;
  let hasContent = false;

  const counter = new Transform({
    transform(chunk, encoding, callback) {
      const text = chunk.toString();
      characters += text.length;

      for (const char of text) {
        if (char === '\n') {
          lines++;
        }
      }

      const wordsInChunk = text.split(/\s+/).filter((w) => w.length > 0);
      words += wordsInChunk.length;

      if (text.length > 0) {
        hasContent = true;
      }

      callback();
    },
    flush(callback) {
      if (hasContent && characters > 0) {
        const lastChar = this._lastChar;
        if (lastChar && lastChar !== '\n') {
          lines++;
        }
      }
      callback();
    },
  });

  const readStream = fs.createReadStream(absoluteInput, { encoding: 'utf8' });

  let lastChar = '';
  readStream.on('data', (chunk) => {
    lastChar = chunk.toString().slice(-1);
  });

  await pipeline(readStream, counter);

  if (hasContent && lastChar !== '\n') {
    lines++;
  }

  console.log(`Lines: ${lines}`);
  console.log(`Words: ${words}`);
  console.log(`Characters: ${characters}`);
};
