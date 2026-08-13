import fs from 'node:fs';
import crypto from 'node:crypto';
import { pipeline } from 'node:stream/promises';
import { resolvePath } from '../utils/pathResolver.js';

const SUPPORTED_ALGORITHMS = ['sha256', 'md5', 'sha512'];

export const hash = async (args) => {
  const inputPath = args.input;
  const algorithm = args.algorithm || 'sha256';
  const save = args.save === true;

  if (!inputPath) {
    throw new Error('Missing required arguments');
  }

  if (!SUPPORTED_ALGORITHMS.includes(algorithm)) {
    throw new Error('Unsupported algorithm');
  }

  const absoluteInput = resolvePath(inputPath);

  const hashObj = crypto.createHash(algorithm);
  const readStream = fs.createReadStream(absoluteInput);

  await pipeline(readStream, hashObj);

  const hashValue = hashObj.digest('hex');
  console.log(`${algorithm}: ${hashValue}`);

  if (save) {
    const hashFilePath = `${absoluteInput}.${algorithm}`;
    fs.writeFileSync(hashFilePath, hashValue);
  }
};
