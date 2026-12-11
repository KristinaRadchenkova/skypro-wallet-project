// Клиент REST-обёртки над JSON-файлом текущего аккаунта (см. server/api.js).

import { postJson, request } from './client';

const ENDPOINT = '/api/expenses';

export function fetchExpenses() {
  return request(ENDPOINT);
}

export function createExpense(payload) {
  return postJson(ENDPOINT, payload);
}

export function deleteExpense(id) {
  return request(`${ENDPOINT}/${encodeURIComponent(id)}`, { method: 'DELETE' });
}
