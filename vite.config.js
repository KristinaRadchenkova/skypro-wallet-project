import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const DB_FILE = fileURLToPath(new URL('./data/expenses.json', import.meta.url));

const CATEGORIES = ['Еда', 'Транспорт', 'Жильё', 'Развлечения', 'Образование', 'Другое'];
const MAX_BODY = 64 * 1024;

function readDb() {
  const raw = fs.readFileSync(DB_FILE, 'utf8');
  const rows = JSON.parse(raw);
  if (!Array.isArray(rows)) throw new Error('data/expenses.json должен содержать массив');
  return rows;
}

function writeDb(rows) {
  const tmp = `${DB_FILE}.tmp`;
  fs.writeFileSync(tmp, `${JSON.stringify(rows, null, 2)}\n`, 'utf8');
  fs.renameSync(tmp, DB_FILE);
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

function validateExpense(payload) {
  if (!payload || typeof payload !== 'object') return 'Тело запроса должно быть объектом';

  const description = String(payload.description ?? '').trim();
  if (!description || description.length > 120) return 'Описание: 1–120 символов';
  if (!CATEGORIES.includes(payload.category)) return 'Неизвестная категория';

  const date = String(payload.date ?? '');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return 'Дата должна быть в формате YYYY-MM-DD';
  if (Number.isNaN(new Date(`${date}T00:00:00`).getTime())) return 'Некорректная дата';

  const amount = Number(payload.amount);
  if (!Number.isFinite(amount) || amount <= 0 || amount > 1_000_000_000) {
    return 'Сумма должна быть положительным числом';
  }

  return null;
}

// REST-обёртка над JSON-файлом: работает и в `vite dev`, и в `vite preview`.
function expensesApi() {
  const middleware = async (req, res, next) => {
    const url = new URL(req.url ?? '/', 'http://localhost');
    if (!url.pathname.startsWith('/api/expenses')) return next();

    try {
      if (req.method === 'GET') {
        return sendJson(res, 200, readDb());
      }

      if (req.method === 'POST') {
        const raw = await readBody(req);
        let payload;
        try {
          payload = JSON.parse(raw);
        } catch {
          return sendJson(res, 400, { error: 'Некорректный JSON' });
        }

        const problem = validateExpense(payload);
        if (problem) return sendJson(res, 400, { error: problem });

        const rows = readDb();
        const expense = {
          id: `api-${Date.now().toString(36)}-${rows.length}`,
          description: String(payload.description).trim(),
          category: payload.category,
          date: payload.date,
          amount: Math.round(Number(payload.amount)),
        };

        writeDb([expense, ...rows]);
        return sendJson(res, 201, expense);
      }

      if (req.method === 'DELETE') {
        const id = decodeURIComponent(url.pathname.replace('/api/expenses/', ''));
        if (!id) return sendJson(res, 400, { error: 'Не указан id' });

        const rows = readDb();
        const nextRows = rows.filter((row) => row.id !== id);
        if (nextRows.length === rows.length) {
          return sendJson(res, 404, { error: `Запись ${id} не найдена` });
        }

        writeDb(nextRows);
        return sendJson(res, 200, { ok: true, id, removed: rows.length - nextRows.length });
      }

      res.setHeader('Allow', 'GET, POST, DELETE');
      return sendJson(res, 405, { error: 'Метод не поддерживается' });
    } catch (error) {
      return sendJson(res, 500, { error: error.message });
    }
  };

  return {
    name: 'expenses-json-api',
    configureServer(server) {
      server.middlewares.use(middleware);
    },
    configurePreviewServer(server) {
      server.middlewares.use(middleware);
    },
  };
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), expensesApi()],
});
