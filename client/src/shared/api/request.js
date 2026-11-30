export class ApiError extends Error {
  constructor(
    status,
    { code = 'REQUEST_FAILED', message = 'Không thể kết nối với studio.', fields = {} } = {},
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
}

export async function requestJson(path, { method = 'GET', body, token, signal } = {}) {
  if (!path.startsWith('/api/')) throw new TypeError('Expected a relative /api/ URL.');

  const headers = { Accept: 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  let response;
  try {
    response = await fetch(path, { method, headers, body: JSON.stringify(body), signal });
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new ApiError(0, { code: 'NETWORK_ERROR' });
  }

  let payload;
  try {
    payload = await response.json();
  } catch (error) {
    if (signal?.aborted) throw error;
  }

  if (!response.ok) throw new ApiError(response.status, payload?.error ?? undefined);
  if (!payload || typeof payload !== 'object') {
    throw new ApiError(response.status, {
      code: 'INVALID_RESPONSE',
      message: 'Studio trả về dữ liệu không hợp lệ.',
    });
  }

  return payload;
}
