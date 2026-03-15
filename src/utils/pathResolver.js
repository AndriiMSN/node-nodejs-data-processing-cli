import path from 'node:path';

let currentWorkingDirectory = null;

export const setCurrentDir = (dir) => {
  currentWorkingDirectory = dir;
};

export const getCurrentDir = () => {
  return currentWorkingDirectory;
};

export const resolvePath = (inputPath) => {
  if (path.isAbsolute(inputPath)) {
    return inputPath;
  }
  return path.resolve(currentWorkingDirectory, inputPath);
};
