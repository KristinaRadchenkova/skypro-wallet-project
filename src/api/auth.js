import { postJson, request } from './client';

export function getMe() {
  return request('/api/auth/me');
}

export function loginRequest(login, password) {
  return postJson('/api/auth/login', { login, password });
}

export function registerRequest({ name, login, password }) {
  return postJson('/api/auth/register', { name, login, password });
}

export function logoutRequest() {
  return request('/api/auth/logout', { method: 'POST' });
}
