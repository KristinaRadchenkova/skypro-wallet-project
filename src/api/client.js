

export const API_URL = 'https://wedev-api.sky.pro/api';

export async function request(path, { method = 'GET', body, token } = {}) {
  const headers = {};

  if (body !== undefined) headers['Content-Type'] = 'text/plain';
  if (token) headers.Authorization = `Bearer ${token}`;

  let response;

  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new Error('Нет связи с API. Проверьте интернет и попробуйте снова');
  }

  const text = await response.text();
  let data = null;

  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      throw new Error('API вернул ответ не в формате JSON');
    }
  }

  if (!response.ok) {
    const error = new Error(
      data?.error || data?.message || `Ошибка запроса: HTTP ${response.status}`
    );
    error.status = response.status;

    if (response.status === 401 && !path.startsWith('/user')) {
      window.dispatchEvent(new Event('auth:unauthorized'));
    }

    throw error;
  }

  return data;
}
