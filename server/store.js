// Хранилище: JSON-файлы в data/ и 24-символьные id.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));

export const DATA_DIR = path.join(ROOT, 'data');
export const USERS_FILE = path.join(DATA_DIR, 'users.json');
export const EXPENSES_FILE = path.join(DATA_DIR, 'expenses.json');
const SECRET_FILE = path.join(DATA_DIR, '.secret');

export function ensureDirs() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

export function getSecret() {
  ensureDirs();

  if (!fs.existsSync(SECRET_FILE)) {
    fs.writeFileSync(SECRET_FILE, crypto.randomBytes(32).toString('hex'), 'utf8');
  }

  return fs.readFileSync(SECRET_FILE, 'utf8').trim();
}

export function readJson(file, fallback) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return fallback;
  }
}

// Запись атомарная: сначала tmp, потом rename.
export function writeJson(file, value) {
  fs.mkdirSync(path.dirname(file), { recursive: true });

  const tmp = `${file}.tmp`;
  fs.writeFileSync(tmp, `${JSON.stringify(value, null, 2)}\n`, 'utf8');
  fs.renameSync(tmp, file);
}

export function readUsers() {
  const users = readJson(USERS_FILE, []);
  return Array.isArray(users) ? users : [];
}

export function saveUsers(users) {
  writeJson(USERS_FILE, users);
}

// Одна общая коллекция: записи всех аккаунтов различаются полем userId.
export function readExpenses() {
  const rows = readJson(EXPENSES_FILE, []);
  return Array.isArray(rows) ? rows : [];
}

export function saveExpenses(rows) {
  writeJson(EXPENSES_FILE, rows);
}

// 24-символьный hex, как ObjectId в Mongo: 8 символов времени + 16 случайных.
export function objectId() {
  const timestamp = Math.floor(Date.now() / 1000)
    .toString(16)
    .padStart(8, '0');
  return `${timestamp}${crypto.randomBytes(8).toString('hex')}`;
}
