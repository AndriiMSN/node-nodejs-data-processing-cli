import readline from 'node:readline';
import { getCurrentDir } from './utils/pathResolver.js';
import { parseArgs } from './utils/argParser.js';
import { handleNavigation } from './navigation.js';
import { csvToJson } from './commands/csvToJson.js';
import { jsonToCsv } from './commands/jsonToCsv.js';
import { count } from './commands/count.js';
import { hash } from './commands/hash.js';
import { hashCompare } from './commands/hashCompare.js';
import { encrypt } from './commands/encrypt.js';
import { decrypt } from './commands/decrypt.js';
import { logStats } from './commands/logStats.js';

const commands = {
  'csv-to-json': csvToJson,
  'json-to-csv': jsonToCsv,
  count,
  hash,
  'hash-compare': hashCompare,
  encrypt,
  decrypt,
  'log-stats': logStats,
};

const handleCommand = async (input) => {
  const parts = input.trim().split(/\s+/);
  const command = parts[0];
  const args = parts.slice(1);

  if (command === '.exit') {
    console.log('Thank you for using Data Processing CLI!');
    process.exit(0);
  }

  if (['up', 'cd', 'ls'].includes(command)) {
    const success = await handleNavigation(command, args);
    if (success) {
      console.log(`You are currently in ${getCurrentDir()}`);
    }
    return;
  }

  if (commands[command]) {
    const parsedArgs = parseArgs(args);
    try {
      await commands[command](parsedArgs);
      console.log(`You are currently in ${getCurrentDir()}`);
    } catch {
      console.log('Operation failed');
    }
    return;
  }

  console.log('Invalid input');
};

export const startREPL = () => {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  const prompt = () => {
    rl.question('> ', async (input) => {
      if (!input.trim()) {
        prompt();
        return;
      }

      await handleCommand(input);
      prompt();
    });
  };

  rl.on('close', () => {
    console.log('\nThank you for using Data Processing CLI!');
    process.exit(0);
  });

  process.on('SIGINT', () => {
    console.log('\nThank you for using Data Processing CLI!');
    process.exit(0);
  });

  prompt();
};
