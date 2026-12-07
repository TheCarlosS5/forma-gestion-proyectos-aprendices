let unauthorizedHandler = null

export function onUnauthorized(handler) {
  unauthorizedHandler = handler
  return () => {
    if (unauthorizedHandler === handler) unauthorizedHandler = null
  }
}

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
    error.code = payload?.code || '';
    const retryHeader = Number(response.headers.get('retry-after'));
    const retryBody = Number(payload?.retryAfter);
    const retryAfter = Number.isFinite(retryHeader) && retryHeader > 0
      ? retryHeader
      : (Number.isFinite(retryBody) && retryBody > 0 ? retryBody : 0);
    if (retryAfter > 0) error.retryAfter = Math.ceil(retryAfter);
    if (response.status === 401 && endpoint !== '/api/login' && endpoint !== '/api/session') {
      unauthorizedHandler?.(error);
    }
    throw error;
  }
  return payload;
}
