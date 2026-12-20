// Сховище даних: локальний JSON-файл (server/data/db.json).
// При першому запуску файл створюється автоматично з тестовими даними.
const fs = require('fs');
const path = require('path');

const FILE = path.join(__dirname, 'data', 'db.json');
let cache = null;

function save(data) {
  fs.mkdirSync(path.dirname(FILE), { recursive: true });
  fs.writeFileSync(FILE, JSON.stringify(data, null, 2), 'utf8');
  cache = data;
}

function load() {
  if (!cache) {
    if (!fs.existsSync(FILE)) save(require('./seed')());
    else cache = JSON.parse(fs.readFileSync(FILE, 'utf8'));
  }
  return cache;
}

function nextId(list) {
  return list.reduce((m, x) => Math.max(m, x.id), 0) + 1;
}

module.exports = { load, save, nextId };
