import os from 'node:os';
import { startREPL } from './repl.js';
import { setCurrentDir } from './utils/pathResolver.js';

const main = () => {
  const homeDir = os.homedir();
  setCurrentDir(homeDir);

  console.log('Welcome to Data Processing CLI!');
  console.log(`You are currently in ${homeDir}`);

  startREPL();
};

main();
