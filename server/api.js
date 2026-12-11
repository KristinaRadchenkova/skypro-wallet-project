import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { createSessionToken, hashPassword, readSessionToken, verifyPassword } from './auth.js';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const DATA_DIR = path.join(ROOT, 'data');
const USERS_FILE = path.join(DATA_DIR, 'users.json');
const EXPENSES_FILE = path.join(DATA_DIR, 'expenses.json');
const SECRET_FILE = path.join(DATA_DIR, '.secret');

const COOKIE_NAME = 'wallet_session';
const SESSION_TTL = 7 * 24 * 60 * 60 * 1000;
const MAX_BODY = 64 * 1024;

// Категории хранятся слагами (как в образце: food, joy, ...), подписи — на клиенте.
const CATEGORIES = ['food', 'transport', 'housing', 'joy', 'education', 'other'];
const LOGIN_RE = /^[a-z0-9_-]{3,20}$/;

function ensureDirs() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

function getSecret() {
  ensureDirs();
  if (!fs.existsSync(SECRET_FILE)) {
    fs.writeFileSync(SECRET_FILE, crypto.randomBytes(32).toString('hex'), 'utf8');
  }
  return fs.readFileSync(SECRET_FILE, 'utf8').trim();
}

function readJson(file, fallback) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return fallback;
  }
}

function writeJson(file, value) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = `${file}.tmp`;
  fs.writeFileSync(tmp, `${JSON.stringify(value, null, 2)}\n`, 'utf8');
  fs.renameSync(tmp, file);
}

function readUsers() {
  const users = readJson(USERS_FILE, []);
  return Array.isArray(users) ? users : [];
}

function saveUsers(users) {
  writeJson(USERS_FILE, users);
}

// Одна общая коллекция: записи всех аккаунтов различаются полем userId.
function readExpenses() {
  const rows = readJson(EXPENSES_FILE, []);
  return Array.isArray(rows) ? rows : [];
}

function saveExpenses(rows) {
  writeJson(EXPENSES_FILE, rows);
}

// 24-символьный hex, как ObjectId в Mongo: 8 символов времени + 16 случайных.
function objectId() {
  const timestamp = Math.floor(Date.now() / 1000)
    .toString(16)
    .padStart(8, '0');
  return `${timestamp}${crypto.randomBytes(8).toString('hex')}`;
}

function sendJson(res, status, payload) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(payload));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > MAX_BODY) {
        reject(new Error('Слишком большой запрос'));
        req.destroy();
      }
    });
    req.on('end', () => resolve(raw));
    req.on('error', reject);
  });
}

async function readJsonBody(req) {
  const raw = await readBody(req);
  if (!raw) return {};
  try {
    return JSON.parse(raw);
  } catch {
    throw new Error('Некорректный JSON');
  }
}

function parseCookies(header = '') {
  return header.split(';').reduce((acc, part) => {
    const index = part.indexOf('=');
    if (index > 0) {
      const key = part.slice(0, index).trim();
      const value = part.slice(index + 1).trim();
      if (key) acc[key] = decodeURIComponent(value);
    }
    return acc;
  }, {});
}

function getSessionUser(req) {
  const token = parseCookies(req.headers.cookie || '')[COOKIE_NAME];
  const session = readSessionToken(token, getSecret());
  if (!session) return null;

  return readUsers().find((user) => user._id === session.userId) || null;
}

function setSessionCookie(res, token) {
  res.setHeader(
    'Set-Cookie',
    `${COOKIE_NAME}=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${Math.floor(SESSION_TTL / 1000)}`
  );
}

function clearSessionCookie(res) {
  res.setHeader('Set-Cookie', `${COOKIE_NAME}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0`);
}

function publicUser(user) {
  return { _id: user._id, login: user.login, name: user.name };
}

// Дата хранится как ISO-строка UTC: полночь понедельника по местному времени → предыдущий день 21:00Z.
function normalizeDate(value) {
  const raw = String(value ?? '').trim();
  if (!raw) return null;

  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
    const [year, month, day] = raw.split('-').map(Number);
    const date = new Date(year, month - 1, day);
    if (Number.isNaN(date.getTime())) return null;
    return date.toISOString();
  }

  const date = new Date(raw);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

function validateExpense(payload) {
  if (!payload || typeof payload !== 'object') return 'Тело запроса должно быть объектом';

  const description = String(payload.description ?? '').trim();
  if (!description || description.length > 120) return 'Описание: 1–120 символов';
  if (!CATEGORIES.includes(payload.category)) {
    return `Категория должна быть одной из: ${CATEGORIES.join(', ')}`;
  }

  if (!normalizeDate(payload.date)) return 'Дата должна быть ISO-строкой или YYYY-MM-DD';

  const sum = Number(payload.sum);
  if (!Number.isFinite(sum) || sum <= 0 || sum > 1_000_000_000) {
    return 'Поле sum должно быть положительным числом';
  }

  return null;
}

function validateRegistration(payload) {
  const login = String(payload.login ?? '')
    .trim()
    .toLowerCase();
  const name = String(payload.name ?? '').trim();
  const password = String(payload.password ?? '');

  if (!LOGIN_RE.test(login)) return 'Логин: 3–20 символов, латиница, цифры, - и _';
  if (!name || name.length > 40) return 'Имя: 1–40 символов';
  if (password.length < 4 || password.length > 100) return 'Пароль: 4–100 символов';

  return null;
}

async function handleAuth(req, res, pathname) {
  if (pathname === '/api/auth/me' && req.method === 'GET') {
    const user = getSessionUser(req);
    if (!user) return sendJson(res, 401, { error: 'Не авторизован' });
    return sendJson(res, 200, publicUser(user));
  }

  if (pathname === '/api/auth/login' && req.method === 'POST') {
    const payload = await readJsonBody(req);
    const login = String(payload.login ?? '')
      .trim()
      .toLowerCase();
    const password = String(payload.password ?? '');
    const user = readUsers().find((item) => item.login === login);

    if (!user || !verifyPassword(password, user.salt, user.passwordHash)) {
      return sendJson(res, 401, { error: 'Неверный логин или пароль' });
    }

    const token = createSessionToken(user._id, getSecret(), SESSION_TTL);
    setSessionCookie(res, token);
    return sendJson(res, 200, publicUser(user));
  }

  if (pathname === '/api/auth/register' && req.method === 'POST') {
    const payload = await readJsonBody(req);
    const problem = validateRegistration(payload);
    if (problem) return sendJson(res, 400, { error: problem });

    const login = String(payload.login).trim().toLowerCase();
    const users = readUsers();
    if (users.some((item) => item.login === login)) {
      return sendJson(res, 409, { error: 'Такой логин уже занят' });
    }

    const { salt, passwordHash } = hashPassword(payload.password);
    const user = {
      _id: objectId(),
      login,
      name: String(payload.name).trim(),
      salt,
      passwordHash,
      createdAt: new Date().toISOString(),
    };

    saveUsers([...users, user]);

    const token = createSessionToken(user._id, getSecret(), SESSION_TTL);
    setSessionCookie(res, token);
    return sendJson(res, 201, publicUser(user));
  }

  if (pathname === '/api/auth/logout' && req.method === 'POST') {
    clearSessionCookie(res);
    return sendJson(res, 200, { ok: true });
  }

  return sendJson(res, 404, { error: 'Такого метода авторизации нет' });
}

async function handleExpenses(req, res, pathname) {
  const user = getSessionUser(req);
  if (!user) return sendJson(res, 401, { error: 'Нужно войти в аккаунт' });

  if (pathname === '/api/expenses' && req.method === 'GET') {
    const rows = readExpenses().filter((row) => row.userId === user._id);
    return sendJson(res, 200, rows);
  }

  if (pathname === '/api/expenses' && req.method === 'POST') {
    const payload = await readJsonBody(req);
    const problem = validateExpense(payload);
    if (problem) return sendJson(res, 400, { error: problem });

    const rows = readExpenses();
    const expense = {
      _id: objectId(),
      userId: user._id,
      description: String(payload.description).trim(),
      category: payload.category,
      date: normalizeDate(payload.date),
      sum: Math.round(Number(payload.sum)),
    };

    saveExpenses([expense, ...rows]);
    return sendJson(res, 201, expense);
  }

  if (pathname.startsWith('/api/expenses/') && req.method === 'DELETE') {
    const id = decodeURIComponent(pathname.replace('/api/expenses/', ''));
    if (!id) return sendJson(res, 400, { error: 'Не указан _id' });

    const rows = readExpenses();
    const target = rows.find((row) => row._id === id);

    // Удалять можно только свои записи: чужая для этого пользователя «не найдена».
    if (!target || target.userId !== user._id) {
      return sendJson(res, 404, { error: `Запись ${id} не найдена` });
    }

    const nextRows = rows.filter((row) => row._id !== id);
    saveExpenses(nextRows);
    return sendJson(res, 200, { ok: true, _id: id, removed: 1 });
  }

  res.setHeader('Allow', 'GET, POST, DELETE');
  return sendJson(res, 405, { error: 'Метод не поддерживается' });
}

// REST-слой: авторизация на подписанной cookie + отдельный JSON-файл на аккаунт.
export function apiPlugin() {
  const middleware = async (req, res, next) => {
    const url = new URL(req.url ?? '/', 'http://localhost');
    const { pathname } = url;

    if (!pathname.startsWith('/api/')) return next();

    try {
      if (pathname.startsWith('/api/auth/')) {
        return await handleAuth(req, res, pathname);
      }

      if (pathname.startsWith('/api/expenses')) {
        return await handleExpenses(req, res, pathname);
      }

      return sendJson(res, 404, { error: 'Неизвестный метод API' });
    } catch (error) {
      return sendJson(res, error.message === 'Некорректный JSON' ? 400 : 500, {
        error: error.message,
      });
    }
  };

  return {
    name: 'wallet-api',
    configureServer(server) {
      server.middlewares.use(middleware);
    },
    configurePreviewServer(server) {
      server.middlewares.use(middleware);
    },
  };
}
