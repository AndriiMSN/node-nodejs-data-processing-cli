# Node.js Data Processing CLI

CLI tool for data processing with REPL interface.

## Installation

```bash
npm install
```

## Usage

```bash
npm start
```

## Project Structure

```
src/
  main.js
  repl.js
  navigation.js
  commands/
    csvToJson.js
    jsonToCsv.js
    count.js
    hash.js
    hashCompare.js
    encrypt.js
    decrypt.js
    logStats.js
  workers/
    logWorker.js
  utils/
    pathResolver.js
    argParser.js
```

## Development

```bash
npm run lint
npm run lint:fix
npm run format
npm run format:check
```

