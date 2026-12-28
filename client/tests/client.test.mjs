import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ApiError, requestJson } from '../src/shared/api/request.js';
import { checkoutDestination } from '../src/features/customer/bookings/bookings.js';
import { adminConversationsLoadError } from '../src/features/admin/conversations/adminConversations.js';

// Only the network boundary is mocked. Each test's mock is restored by node:test.
// Keep these tests sequential because they replace the same global fetch.
test('authenticated writes send Bearer token and JSON and return API data', async (t) => {
  const body = { kind: 'DEPOSIT' };
  const payload = {
    payment: { id: 'pay-1', status: 'PENDING' },
    checkoutUrl: '/payments/test/pay-1',
  };
  const signal = new AbortController().signal;
  const fetchMock = t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(url, '/api/bookings/GS-1024/payments');
    assert.equal(options.method, 'POST');
    assert.equal(options.headers.Authorization, 'Bearer demo-token');
    assert.equal(options.headers.Accept, 'application/json');
    assert.equal(options.headers['Content-Type'], 'application/json');
    assert.equal(options.body, JSON.stringify(body));
    assert.equal(options.signal, signal);
    return Response.json(payload, { status: 201 });
  });
  assert.deepEqual(
    await requestJson('/api/bookings/GS-1024/payments', {
      method: 'POST',
      body,
      token: 'demo-token',
      signal,
    }),
    payload,
  );
  assert.equal(fetchMock.mock.callCount(), 1);
});

test('public reads default to GET without authentication or a JSON body', async (t) => {
  const payload = { services: [] };
  const fetchMock = t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(url, '/api/catalog');
    assert.equal(options.method, 'GET');
    assert.equal(options.headers.Authorization, undefined);
    assert.equal(options.headers['Content-Type'], undefined);
    assert.equal(options.body, undefined);
    return Response.json(payload);
  });
  assert.deepEqual(await requestJson('/api/catalog'), payload);
  assert.equal(fetchMock.mock.callCount(), 1);
});

test('validation failures preserve HTTP status, error code, message and field feedback', async (t) => {
  const error = {
    code: 'VALIDATION_ERROR',
    message: 'Chọn loại thanh toán.',
    fields: { kind: 'Loại thanh toán không hợp lệ.' },
  };
  t.mock.method(globalThis, 'fetch', async () => Response.json({ error }, { status: 400 }));
  await assert.rejects(
    requestJson('/api/bookings/GS-1024/payments', { method: 'POST', body: { kind: 'INVALID' } }),
    (actual) => {
      assert.ok(actual instanceof ApiError);
      assert.equal(actual.status, 400);
      assert.equal(actual.code, error.code);
      assert.equal(actual.message, error.message);
      assert.deepEqual(actual.fields, error.fields);
      return true;
    },
  );
});

test('authentication failures retain 401 and UNAUTHENTICATED for session handling', async (t) => {
  t.mock.method(globalThis, 'fetch', async () =>
    Response.json(
      { error: { code: 'UNAUTHENTICATED', message: 'Vui lòng đăng nhập.', fields: {} } },
      { status: 401 },
    ),
  );
  await assert.rejects(requestJson('/api/bookings', { token: 'expired' }), (error) => {
    assert.ok(error instanceof ApiError);
    assert.equal(error.status, 401);
    assert.equal(error.code, 'UNAUTHENTICATED');
    assert.deepEqual(error.fields, {});
    return true;
  });
});

test('non-JSON HTTP failures retain status with a fallback API error', async (t) => {
  t.mock.method(
    globalThis,
    'fetch',
    async () => new Response('Service unavailable', { status: 503 }),
  );
  await assert.rejects(requestJson('/api/bookings'), (error) => {
    assert.ok(error instanceof ApiError);
    assert.equal(error.status, 503);
    assert.equal(error.code, 'REQUEST_FAILED');
    assert.deepEqual(error.fields, {});
    return true;
  });
});

test('network failures become NETWORK_ERROR with status zero', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => {
    throw new TypeError('fetch failed');
  });
  await assert.rejects(requestJson('/api/bookings'), (error) => {
    assert.ok(error instanceof ApiError);
    assert.equal(error.status, 0);
    assert.equal(error.code, 'NETWORK_ERROR');
    return true;
  });
});

test('cancelled requests preserve the abort error instead of reporting a network failure', async (t) => {
  const controller = new AbortController();
  const abortError = new DOMException('Cancelled by navigation', 'AbortError');
  t.mock.method(globalThis, 'fetch', async (_url, { signal }) => {
    assert.equal(signal, controller.signal);
    controller.abort();
    throw abortError;
  });
  await assert.rejects(requestJson('/api/bookings', { signal: controller.signal }), (error) => {
    assert.equal(error, abortError);
    return true;
  });
});

test('successful HTTP responses with malformed JSON are rejected as INVALID_RESPONSE', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => new Response('{broken', { status: 200 }));
  await assert.rejects(requestJson('/api/bookings'), (error) => {
    assert.ok(error instanceof ApiError);
    assert.equal(error.status, 200);
    assert.equal(error.code, 'INVALID_RESPONSE');
    return true;
  });
});

test('successful HTTP responses with null payload are rejected as INVALID_RESPONSE', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => Response.json(null));
  await assert.rejects(requestJson('/api/bookings'), (error) => {
    assert.ok(error instanceof ApiError);
    assert.equal(error.code, 'INVALID_RESPONSE');
    return true;
  });
});

test('non-API destinations are rejected before any token can be sent', async (t) => {
  const fetchMock = t.mock.method(globalThis, 'fetch', async () => Response.json({}));
  await assert.rejects(
    requestJson('https://example.test/api/bookings', { token: 'demo-token' }),
    TypeError,
  );
  assert.equal(fetchMock.mock.callCount(), 0);
});

test('checkoutDestination allows local mock checkout and trusted 2C2P sandbox HTTPS URLs only', () => {
  const origin = 'http://localhost:4173';
  assert.deepEqual(checkoutDestination('/payments/test/pay-1', origin), {
    external: false,
    url: '/payments/test/pay-1',
  });
  const sandboxUrl = 'https://sandbox-pgw-ui.2c2p.com/payment/4.5/#/token/sample-token';
  assert.deepEqual(checkoutDestination(sandboxUrl, origin), {
    external: true,
    url: sandboxUrl,
  });
  assert.throws(() =>
    checkoutDestination('http://sandbox-pgw-ui.2c2p.com/payment/4.5/#/token/x', origin),
  );
  assert.throws(() => checkoutDestination('https://evil.example/pay', origin));
  assert.throws(() => checkoutDestination('javascript:alert(1)', origin));
  assert.throws(() =>
    checkoutDestination('https://user:pass@sandbox-pgw-ui.2c2p.com/payment/4.5/#/token/x', origin),
  );
});

test('adminConversationsLoadError combines both query failures into one retry action', () => {
  assert.equal(
    adminConversationsLoadError(
      { error: null, retry: () => assert.fail('unexpected conversations retry') },
      { error: null, retry: () => assert.fail('unexpected catalog retry') },
    ),
    null,
  );

  const convError = new ApiError(500, { message: 'Conversations failed' });
  const catError = new ApiError(503, { message: 'Catalog failed' });
  let convRetries = 0;
  let catRetries = 0;

  const both = adminConversationsLoadError(
    { error: convError, retry: () => (convRetries += 1) },
    { error: catError, retry: () => (catRetries += 1) },
  );
  assert.equal(both.error, convError);
  assert.equal(both.message, 'Không tải được danh sách hội thoại và tên dịch vụ.');
  both.retry();
  assert.equal(convRetries, 1);
  assert.equal(catRetries, 1);

  const onlyConv = adminConversationsLoadError(
    { error: convError, retry: () => (convRetries += 1) },
    { error: null, retry: () => (catRetries += 1) },
  );
  assert.equal(onlyConv.error, convError);
  assert.equal(onlyConv.message, 'Không tải được danh sách hội thoại.');
  onlyConv.retry();
  assert.equal(convRetries, 2);
  assert.equal(catRetries, 1);

  const onlyCat = adminConversationsLoadError(
    { error: null, retry: () => (convRetries += 1) },
    { error: catError, retry: () => (catRetries += 1) },
  );
  assert.equal(onlyCat.error, catError);
  assert.equal(onlyCat.message, 'Không tải được tên dịch vụ.');
  onlyCat.retry();
  assert.equal(convRetries, 2);
  assert.equal(catRetries, 2);
});
