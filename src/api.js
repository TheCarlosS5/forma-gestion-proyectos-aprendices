export async function api(path, { method = 'GET', body, signal, headers } = {}) {
  const endpoint = path.startsWith('/api/') ? path : `/api/${path.replace(/^\//, '')}`;
  const requestHeaders = new Headers(headers);
  const isJson = body !== undefined && !(body instanceof FormData);
  if (isJson) requestHeaders.set('Content-Type', 'application/json');

  const response = await fetch(endpoint, {
    method,
    signal,
    headers: requestHeaders,
    credentials: 'same-origin',
    body: isJson ? JSON.stringify(body) : body,
  });
  const contentType = response.headers.get('content-type') || '';
  const payload = contentType.includes('json') ? await response.json() : null;
  if (!response.ok) {
    const message = [payload?.error, payload?.message].find(value => typeof value === 'string');
    const error = new Error(message || 'No se pudo completar la operación.');
    error.status = response.status;
    throw error;
  }
  return payload;
}
