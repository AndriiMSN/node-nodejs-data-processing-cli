import fs from 'node:fs';
import crypto from 'node:crypto';
import { pipeline } from 'node:stream/promises';
import { resolvePath } from '../utils/pathResolver.js';

export const encrypt = async (args) => {
  const inputPath = args.input;
  const outputPath = args.output;
  const password = args.password;

  if (!inputPath || !outputPath || !password) {
    throw new Error('Missing required arguments');
  }

  const absoluteInput = resolvePath(inputPath);
  const absoluteOutput = resolvePath(outputPath);

  const salt = crypto.randomBytes(16);
  const iv = crypto.randomBytes(12);
  const key = crypto.pbkdf2Sync(password, salt, 100000, 32, 'sha256');

  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);

  const readStream = fs.createReadStream(absoluteInput);
  const writeStream = fs.createWriteStream(absoluteOutput);

  writeStream.write(salt);
  writeStream.write(iv);

  await pipeline(readStream, cipher, writeStream);

  const authTag = cipher.getAuthTag();

  fs.appendFileSync(absoluteOutput, authTag);
};
