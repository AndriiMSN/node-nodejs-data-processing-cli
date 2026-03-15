import fs from 'node:fs';
import crypto from 'node:crypto';
import { pipeline } from 'node:stream/promises';
import { resolvePath } from '../utils/pathResolver.js';

const SUPPORTED_ALGORITHMS = ['sha256', 'md5', 'sha512'];

export const hashCompare = async (args) => {
  const inputPath = args.input;
  const hashFilePath = args.hash;
  const algorithm = args.algorithm || 'sha256';

  if (!inputPath || !hashFilePath) {
    throw new Error('Missing required arguments');
  }

  if (!SUPPORTED_ALGORITHMS.includes(algorithm)) {
    throw new Error('Unsupported algorithm');
  }

  const absoluteInput = resolvePath(inputPath);
  const absoluteHashFile = resolvePath(hashFilePath);

  const expectedHash = fs
    .readFileSync(absoluteHashFile, 'utf8')
    .trim()
    .toLowerCase();

  const hashObj = crypto.createHash(algorithm);
  const readStream = fs.createReadStream(absoluteInput);

  await pipeline(readStream, hashObj);

  const calculatedHash = hashObj.digest('hex').toLowerCase();

  if (calculatedHash === expectedHash) {
    console.log('OK');
  } else {
    console.log('MISMATCH');
  }
};
