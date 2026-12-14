import { request } from './client';

export function loginRequest(login, password) {
  return request('/user/login', { method: 'POST', body: { login, password } }).then(
    (data) => data.user
  );
}

export function registerRequest({ name, login, password }) {
  return request('/user', { method: 'POST', body: { name, login, password } }).then(
    (data) => data.user
  );
}
