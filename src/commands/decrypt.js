import fs from 'node:fs';
import crypto from 'node:crypto';
import { pipeline } from 'node:stream/promises';
import { resolvePath } from '../utils/pathResolver.js';

export const decrypt = async (args) => {
  const inputPath = args.input;
  const outputPath = args.output;
  const password = args.password;

  if (!inputPath || !outputPath || !password) {
    throw new Error('Missing required arguments');
  }

  const absoluteInput = resolvePath(inputPath);
  const absoluteOutput = resolvePath(outputPath);

  const fileStats = fs.statSync(absoluteInput);
  const fileSize = fileStats.size;

  const headerSize = 28;
  const authTagSize = 16;
  const ciphertextSize = fileSize - headerSize - authTagSize;

  const fd = fs.openSync(absoluteInput, 'r');

  const headerBuffer = Buffer.alloc(headerSize);
  fs.readSync(fd, headerBuffer, 0, headerSize, 0);

  const salt = headerBuffer.subarray(0, 16);
  const iv = headerBuffer.subarray(16, 28);

  const authTagBuffer = Buffer.alloc(authTagSize);
  fs.readSync(fd, authTagBuffer, 0, authTagSize, headerSize + ciphertextSize);

  fs.closeSync(fd);

  const key = crypto.pbkdf2Sync(password, salt, 100000, 32, 'sha256');
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAuthTag(authTagBuffer);

  const readStream = fs.createReadStream(absoluteInput, {
    start: headerSize,
    end: headerSize + ciphertextSize - 1,
  });

  const writeStream = fs.createWriteStream(absoluteOutput);

  await pipeline(readStream, decipher, writeStream);
};
