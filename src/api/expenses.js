// Клиент REST-обёртки над data/expenses.json (см. expensesApi в vite.config.js).

const ENDPOINT = '/api/expenses';

async function request(url, options) {
  let response;

  try {
    response = await fetch(url, options);
  } catch {
    throw new Error('Нет связи с сервером данных. Запустите npm run dev');
  }

  const text = await response.text();
  let data = null;

  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      throw new Error('Сервер вернул ответ не в формате JSON');
    }
  }

  if (!response.ok) {
    throw new Error(data?.error || `Ошибка запроса: HTTP ${response.status}`);
  }

  return data;
}

export function fetchExpenses() {
  return request(ENDPOINT);
}

export function createExpense(payload) {
  return request(ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

export function deleteExpense(id) {
  return request(`${ENDPOINT}/${encodeURIComponent(id)}`, { method: 'DELETE' });
}
