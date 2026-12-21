import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, test } from 'node:test';
import { closeDb, insertUser, mintJwt, resetEmptyDb, startTestServer } from './helpers/db.js';

let server;
let baseUrl;

describe('Zero-trust /api/payments/return redirect bridge', () => {
  before(async () => {
    server = await startTestServer();
    baseUrl = server.baseUrl;
  });

  beforeEach(async () => {
    await resetEmptyDb();
  });

  after(async () => {
    if (server) {
      await server.close();
    }
    await closeDb();
  });

  test('POST /api/payments/return discards form-urlencoded payload and redirects 303 to /payments/return', async () => {
    const res = await fetch(`${baseUrl}/api/payments/return`, {
      method: 'POST',
      redirect: 'manual',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: 'paymentResponse=forged&respCode=0000&amount=1',
    });
    assert.equal(res.status, 303);
    assert.equal(res.headers.get('location'), '/payments/return');
    assert.equal(res.headers.get('cache-control'), 'no-store');
  });

  test('POST /api/payments/return discards JSON payload and redirects 303 to /payments/return', async () => {
    const res = await fetch(`${baseUrl}/api/payments/return`, {
      method: 'POST',
      redirect: 'manual',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ paymentResponse: 'forged', respCode: '0000', amount: 1 }),
    });
    assert.equal(res.status, 303);
    assert.equal(res.headers.get('location'), '/payments/return');
    assert.equal(res.headers.get('cache-control'), 'no-store');
  });

  test('GET /api/payments/return redirects 303 to /payments/return without echoing query params', async () => {
    const res = await fetch(`${baseUrl}/api/payments/return?respCode=0000&amount=1`, {
      method: 'GET',
      redirect: 'manual',
    });
    assert.equal(res.status, 303);
    assert.equal(res.headers.get('location'), '/payments/return');
    assert.equal(res.headers.get('cache-control'), 'no-store');
  });

  test('GET /api/payments/missing-payment still requires auth (401) and returns 404 when authenticated', async () => {
    const unauth = await fetch(`${baseUrl}/api/payments/missing-payment`);
    assert.equal(unauth.status, 401);

    const linh = await insertUser({
      id: 'u-linh',
      name: 'Linh',
      email: 'linh@gradstudio.test',
      role: 'customer',
      sortOrder: 1,
    });
    const token = mintJwt(linh);
    const authed = await fetch(`${baseUrl}/api/payments/missing-payment`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    assert.equal(authed.status, 404);
  });
});
