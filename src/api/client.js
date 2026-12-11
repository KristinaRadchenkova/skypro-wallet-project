// Общий HTTP-клиент: JSON, коды ошибок и централизованная реакция на 401.

export async function request(url, options = {}) {
  let response;

  try {
    response = await fetch(url, options);
  } catch {
    throw new Error('Нет связи с сервером. Запустите npm run dev');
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
    const error = new Error(data?.error || `Ошибка запроса: HTTP ${response.status}`);
    error.status = response.status;

    // Истёкшая сессия: сообщаем приложению, что пора на страницу входа.
    if (response.status === 401 && !url.startsWith('/api/auth/')) {
      window.dispatchEvent(new Event('auth:unauthorized'));
    }

    throw error;
  }

  return data;
}

export function postJson(url, payload) {
  return request(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}
