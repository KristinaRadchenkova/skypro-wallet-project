

import { request } from './client';

export function fetchExpenses(token) {
  return request('/transactions', { token });
}

export async function createExpense(token, payload) {
  const data = await request('/transactions', { method: 'POST', token, body: payload });
  return data?.transactions ?? [];
}

export async function deleteExpense(token, id) {
  const data = await request(`/transactions/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    token,
  });
  return data?.transactions ?? [];
}
