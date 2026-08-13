# Конспект по реализации Data Processing CLI

## Архитектура проекта

### Entry Point (`main.js`)
- Запускает приложение
- Устанавливает домашнюю директорию как текущую (`os.homedir()`)
- Выводит приветственное сообщение
- Запускает REPL

### REPL (`repl.js`)
- Использует `readline.createInterface()` для интерактивного ввода
- Парсит команды и аргументы
- Диспетчеризация команд на соответствующие обработчики
- Обработка выхода: `.exit`, `Ctrl+C`, `rl.on('close')`

### Навигация (`navigation.js`)
- **up** — переход в родительскую директорию через `path.dirname()`
- **cd** — смена директории с проверкой через `fs.stat()`
- **ls** — вывод содержимого через `fs.readdir({ withFileTypes: true })`
  - Сортировка: папки первыми, затем файлы, алфавитно

---

## Ключевые Node.js модули

### Streams API
```javascript
import { Transform } from 'node:stream';
import { pipeline } from 'node:stream/promises';
```

**Transform Stream** — преобразует данные на лету:
```javascript
const myTransform = new Transform({
  transform(chunk, encoding, callback) {
    // Обработка chunk
    this.push(processedData);
    callback();
  },
  flush(callback) {
    // Финализация
    callback();
  }
});
```

**Pipeline** — соединяет потоки с обработкой ошибок:
```javascript
await pipeline(readStream, transformStream, writeStream);
```

### Crypto модуль
```javascript
import crypto from 'node:crypto';

// Хеширование
const hash = crypto.createHash('sha256');
await pipeline(readStream, hash);
const digest = hash.digest('hex');

// Шифрование AES-256-GCM
const salt = crypto.randomBytes(16);
const iv = crypto.randomBytes(12);
const key = crypto.pbkdf2Sync(password, salt, 100000, 32, 'sha256');
const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
```

### Worker Threads
```javascript
import { Worker, workerData, parentPort } from 'node:worker_threads';

// Main thread
const worker = new Worker('./worker.js', { workerData: { ... } });
worker.on('message', (result) => { ... });

// Worker
parentPort.postMessage(result);
```

---

## Реализация команд

### csv-to-json
1. Читаем CSV через `fs.createReadStream()`
2. Transform stream парсит строки:
   - Первая строка → заголовки
   - Остальные → объекты
3. В `flush()` сериализуем в JSON

### json-to-csv
1. Читаем JSON в буфер
2. В `flush()` парсим JSON, формируем CSV
3. Записываем через pipeline

### count
1. Transform stream подсчитывает:
   - `lines` — количество `\n`
   - `words` — разбиваем по `/\s+/`
   - `characters` — длина текста

### hash
1. `crypto.createHash(algorithm)`
2. Pipeline: `readStream → hashObj`
3. `hashObj.digest('hex')`
4. Опция `--save` сохраняет в файл

### hash-compare
1. Читаем ожидаемый хеш из файла
2. Вычисляем хеш файла
3. Сравниваем case-insensitive

### encrypt (AES-256-GCM)
**Формат файла:**
```
[salt: 16 bytes][iv: 12 bytes][ciphertext][authTag: 16 bytes]
```

1. Генерируем `salt` и `iv`
2. Выводим ключ: `pbkdf2Sync(password, salt, 100000, 32, 'sha256')`
3. Записываем header (salt + iv)
4. Pipeline: `readStream → cipher → writeStream`
5. Дописываем `authTag`

### decrypt
1. Читаем header (28 bytes): salt + iv
2. Читаем authTag (последние 16 bytes)
3. Выводим ключ из password + salt
4. `decipher.setAuthTag(authTag)`
5. Pipeline: `readStream (ciphertext) → decipher → writeStream`

### log-stats (Worker Threads)
1. Определяем количество CPU: `os.cpus().length`
2. Делим файл на chunks по границам строк
3. Каждый chunk → отдельный Worker
4. Worker парсит строки, собирает статистику
5. Main thread объединяет результаты

**Формат лога:**
```
<timestamp> <level> <service> <status> <responseTime> <method> <path>
```

---

## Path Resolution

```javascript
import path from 'node:path';

// Храним текущую директорию как состояние приложения
let currentWorkingDirectory = os.homedir();

// НЕ используем process.cwd() — у нас своя текущая директория
const resolvePath = (inputPath) => {
  if (path.isAbsolute(inputPath)) {
    return inputPath;
  }
  return path.resolve(currentWorkingDirectory, inputPath);
};
```

---

## Обработка ошибок

```javascript
// В REPL
try {
  await command(args);
  console.log(`You are currently in ${getCurrentDir()}`);
} catch {
  console.log('Operation failed');
}

// Неизвестная команда
console.log('Invalid input');
```

---

## Полезные паттерны

### Чтение с позиции
```javascript
fs.createReadStream(path, { start: 100, end: 200 });
```

### Парсинг аргументов
```javascript
// --input file.txt --output out.json
const args = parseArgs(['--input', 'file.txt', '--output', 'out.json']);
// { input: 'file.txt', output: 'out.json' }
```

### Работа с буфером между chunks
```javascript
let buffer = '';
transform(chunk, encoding, callback) {
  buffer += chunk.toString();
  const lines = buffer.split('\n');
  buffer = lines.pop(); // Сохраняем незавершённую строку
  for (const line of lines) {
    // Обработка полных строк
  }
  callback();
}
```

---

## Тестирование

### Генерация тестовых логов
```bash
node src/scripts/generate-logs.js --output workspace/logs.txt --lines 500000
```

### Примеры команд
```bash
npm start

> cd workspace
> csv-to-json --input data.csv --output data.json
> hash --input data.json --algorithm sha256 --save
> hash-compare --input data.json --hash data.json.sha256
> encrypt --input secret.txt --output secret.enc --password mypass
> decrypt --input secret.enc --output restored.txt --password mypass
> log-stats --input logs.txt --output stats.json
```
