import fs from 'node:fs/promises';
import path from 'node:path';
import { getCurrentDir, setCurrentDir } from './utils/pathResolver.js';

export const handleNavigation = async (command, args) => {
  try {
    switch (command) {
      case 'up': {
        const current = getCurrentDir();
        const parent = path.dirname(current);
        setCurrentDir(parent);
        return true;
      }

      case 'cd': {
        if (args.length === 0) {
          console.log('Invalid input');
          return false;
        }

        const targetPath = args[0];
        const absolutePath = path.isAbsolute(targetPath)
          ? targetPath
          : path.resolve(getCurrentDir(), targetPath);

        const stats = await fs.stat(absolutePath);
        if (!stats.isDirectory()) {
          console.log('Operation failed');
          return false;
        }

        setCurrentDir(absolutePath);
        return true;
      }

      case 'ls': {
        const currentDir = getCurrentDir();
        const entries = await fs.readdir(currentDir, { withFileTypes: true });

        const folders = [];
        const files = [];

        for (const entry of entries) {
          if (entry.isDirectory()) {
            folders.push(entry.name);
          } else {
            files.push(entry.name);
          }
        }

        folders.sort((a, b) => a.localeCompare(b));
        files.sort((a, b) => a.localeCompare(b));

        for (const folder of folders) {
          console.log(`${folder.padEnd(20)}[folder]`);
        }
        for (const file of files) {
          console.log(`${file.padEnd(20)}[file]`);
        }

        return true;
      }

      default:
        console.log('Invalid input');
        return false;
    }
  } catch {
    console.log('Operation failed');
    return false;
  }
};
