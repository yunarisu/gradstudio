import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { after, afterEach, before, beforeEach, test } from 'node:test';
import jwt from 'jsonwebtoken';

// Check isolation before loading application modules or destructive fixture helpers.
const databaseUrl = new URL(process.env.DATABASE_URL);
assert.ok(['localhost', '127.0.0.1'].includes(databaseUrl.hostname));
assert.match(databaseUrl.pathname, /^\/gradstudio_(?:test|http_red_test_[a-z0-9_]+)$/);
const uploadDir = await fs.mkdtemp(path.join(os.tmpdir(), 'gradstudio-inquiry-outcomes-red-'));
const merchantId = 'INQUIRYOUTCOMESTEST';
const merchantSecret = 'synthetic-inquiry-outcomes-merchant-secret';
Object.assign(process.env, {
  JWT_SECRET: 'synthetic-inquiry-outcomes-app-secret',
  UPLOAD_DIR: uploadDir,
  APP_NOW: '2026-10-25T12:00:00+07:00',
  PAYMENT_PROVIDER: '2c2p',
  PAYMENT_RETURN_URL: 'http://localhost:4173/payments/return',
  TWO_C2P_MERCHANT_ID: merchantId,
  TWO_C2P_SECRET_KEY: merchantSecret,
  TWO_C2P_BASE_URL: 'https://sandbox-pgw.2c2p.com/payment/4.5',
});
const nativeFetch = globalThis.fetch;
const gatewayBase = 'https://sandbox-pgw.2c2p.com/payment/4.5/';
let server;
let tokens;
let responseCode;
let overrides;
let mode;
let placeholder;
let gatewayCalls;
let transportErrors;

// Mock only external fetch. Local HTTP, gateway JWT verification and PostgreSQL stay real.
globalThis.fetch = async (input, options) => {
  let request;
  let attempt;
  let endpoint;
  try {
    const url = String(input);
    assert.ok([`${gatewayBase}paymentToken`, `${gatewayBase}paymentInquiry`].includes(url));
    assert.equal(options.method, 'POST');
    request = jwt.verify(JSON.parse(options.body).payload, merchantSecret, {
      algorithms: ['HS256'],
    });
    assert.equal(request.merchantID, merchantId);
    attempt = (
      await pool.query('SELECT * FROM payments WHERE provider_ref = $1', [request.invoiceNo])
    ).rows[0];
    assert.ok(attempt, 'Every gateway request must reference an already committed invoice');
    endpoint = url.slice(gatewayBase.length);
    gatewayCalls.push({ endpoint, request });
    if (endpoint === 'paymentToken') {
      assert.equal(request.amount, attempt.amount);
      assert.equal(request.currencyCode, 'VND');
    } else {
      assert.deepEqual(Object.keys(request).sort(), ['invoiceNo', 'merchantID']);
    }
  } catch (error) {
    transportErrors.push(error.message);
    throw error;
  }
  if (endpoint === 'paymentToken') {
    return Response.json({
      payload: jwt.sign(
        {
          respCode: '0000',
          paymentToken: 'synthetic-inquiry-checkout',
          webPaymentUrl:
            'https://sandbox-pgw-ui.2c2p.com/payment/4.5/#/token/synthetic-inquiry-checkout',
        },
        merchantSecret,
        { algorithm: 'HS256', noTimestamp: true },
      ),
    });
  }
  if (mode === 'network') throw new Error('Synthetic inquiry connection failure');
  if (mode === 'timeout') {
    return new Promise((_, reject) => {
      options.signal.addEventListener(
        'abort',
        () => reject(new Error('Synthetic inquiry timeout')),
        { once: true },
      );
    });
  }
  if (mode === 'http-error') return Response.json({}, { status: 503 });
  if (mode === 'missing-payload') return Response.json({});
  const fields = placeholder
    ? { merchantID: null, invoiceNo: '', amount: 0, currencyCode: null }
    : {
        merchantID: merchantId,
        invoiceNo: attempt.provider_ref,
        amount: attempt.amount,
        currencyCode: 'VND',
      };
  return Response.json({
    payload: jwt.sign(
      { respCode: responseCode, ...fields, ...overrides },
      mode === 'forged' ? 'synthetic-wrong-signing-key' : merchantSecret,
      { algorithm: 'HS256', noTimestamp: true },
    ),
  });
};

const { env } = await import('../src/config/env.js');
const { pool } = await import('../src/db/pool.js');
const {
  closeDb,
  insertBooking,
  insertCatalogFixture,
  insertPreview,
  insertRoom,
  insertSettings,
  insertUser,
  mintJwt,
  resetEmptyDb,
  startTestServer,
} = await import('./helpers/db.js');
const bookingId = 'inquiry-booking';

async function api(method, route, { user = 'owner', body } = {}) {
  const response = await nativeFetch(server.baseUrl + route, {
    method,
    headers: {
      ...(user ? { Authorization: `Bearer ${tokens[user]}` } : {}),
      ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  assert.match(response.headers.get('content-type'), /^application\/json/);
  return { status: response.status, data: await response.json() };
}
function expectError(response, status, code) {
  assert.equal(response.status, status, JSON.stringify(response.data));
  assert.deepEqual(Object.keys(response.data), ['error']);
  assert.deepEqual(Object.keys(response.data.error).sort(), ['code', 'fields', 'message']);
  assert.equal(response.data.error.code, code);
  assert.equal(typeof response.data.error.message, 'string');
  assert.deepEqual(response.data.error.fields, {});
}
async function payment(id) {
  return (await pool.query('SELECT * FROM payments WHERE id = $1', [id])).rows[0];
}
function result(attempt, { user = 'owner', token = attempt.provider_ref } = {}) {
  return api('POST', `/api/payments/${attempt.id}/result`, { user, body: { resultToken: token } });
}
async function prepare(state = 'pending') {
  const created = await api('POST', `/api/bookings/${bookingId}/payments`, {
    body: { kind: 'DEPOSIT' },
  });
  assert.equal(created.status, 201, JSON.stringify(created.data));
  let attempt = await payment(created.data.payment.id);
  if (state !== 'pending') {
    responseCode = state === 'declined' ? '4051' : state === 'cancelled' ? '0003' : '0000';
    if (state === 'held')
      await pool.query('UPDATE bookings SET deposit_vnd = deposit_vnd + 1 WHERE id = $1', [
        bookingId,
      ]);
    const settled = await result(attempt);
    assert.equal(settled.status, 200, JSON.stringify(settled.data));
    assert.equal(settled.data.payment.status, state === 'succeeded' ? 'SUCCEEDED' : 'FAILED');
    attempt = await payment(attempt.id);
    if (state === 'held') {
      assert.equal(attempt.provider_payload.settlementEvidence.status, 'SUCCEEDED');
      assert.equal(attempt.provider_payload.reconciliationRequired, true);
      await pool.query('UPDATE bookings SET deposit_vnd = $1 WHERE id = $2', [
        attempt.amount,
        bookingId,
      ]);
    }
  }
  return attempt;
}
async function snapshot() {
  const files = (await fs.readdir(uploadDir)).sort();
  return {
    payments: (await pool.query('SELECT * FROM payments ORDER BY id')).rows,
    bookings: (await pool.query('SELECT * FROM bookings ORDER BY id')).rows,
    segments: (await pool.query('SELECT * FROM booking_segments ORDER BY id')).rows,
    jobs: (await pool.query('SELECT * FROM jobs ORDER BY id')).rows,
    reminders: (await pool.query('SELECT * FROM reminders ORDER BY id')).rows,
    previews: (await pool.query('SELECT * FROM previews ORDER BY id')).rows,
    selections: (await pool.query('SELECT * FROM photo_selections ORDER BY booking_id, sort_order'))
      .rows,
    conversations: (await pool.query('SELECT * FROM conversations ORDER BY id')).rows,
    messages: (await pool.query('SELECT * FROM conversation_messages ORDER BY id')).rows,
    counters: (await pool.query('SELECT * FROM id_counters ORDER BY name')).rows,
    files,
    contents: await Promise.all(files.map((file) => fs.readFile(path.join(uploadDir, file)))),
  };
}
async function publicEnvelope(attempt) {
  const owned = await api('GET', `/api/payments/${attempt.id}`);
  const booking = await api('GET', `/api/bookings/${bookingId}`);
  assert.equal(owned.status, 200);
  assert.equal(booking.status, 200);
  assert.deepEqual(Object.keys(owned.data), ['payment']);
  assert.deepEqual(Object.keys(booking.data), ['booking']);
  assert.deepEqual(Object.keys(owned.data.payment).sort(), [
    'amount',
    'bookingId',
    'failureReason',
    'id',
    'kind',
    'status',
  ]);
  return { payment: owned.data.payment, booking: booking.data.booking };
}
async function unchangedResult(
  attempt,
  { status = 200, errorCode, concurrent = 1, repeat = 1 } = {},
) {
  const beforeState = await snapshot();
  const expected = await publicEnvelope(attempt);
  const start = gatewayCalls.length;
  const responses = [];
  for (let i = 0; i < repeat; i += 1) {
    responses.push(
      ...(await Promise.all(Array.from({ length: concurrent }, () => result(attempt)))),
    );
  }
  // Perform state and fresh-inquiry assertions BEFORE the expected HTTP assertion goes RED.
  assert.deepEqual(await snapshot(), beforeState);
  const calls = gatewayCalls.slice(start);
  assert.equal(calls.length, concurrent * repeat);
  assert.ok(
    calls.every(
      (call) =>
        call.endpoint === 'paymentInquiry' && call.request.invoiceNo === attempt.provider_ref,
    ),
  );
  for (const response of responses) {
    if (errorCode) expectError(response, status, errorCode);
    else {
      assert.equal(response.status, 200, JSON.stringify(response.data));
      assert.deepEqual(response.data, expected);
    }
  }
  return responses;
}

before(async () => {
  assert.equal(env.databaseUrl, process.env.DATABASE_URL);
  assert.equal(await fs.realpath(env.uploadDir), await fs.realpath(uploadDir));
  assert.ok((await fs.realpath(uploadDir)).startsWith(`${await fs.realpath(os.tmpdir())}/`));
  const target = (
    await pool.query('SELECT current_database() AS name, current_setting($1) AS version', [
      'server_version',
    ])
  ).rows[0];
  assert.equal(target.name, databaseUrl.pathname.slice(1));
  assert.match(target.version, /^17\./);
  console.log(
    'Confirmed disposable inquiry fixture targets:',
    target.name,
    target.version,
    uploadDir,
  );
  await resetEmptyDb();
  server = await startTestServer();
});
beforeEach(async () => {
  await resetEmptyDb();
  responseCode = '0000';
  overrides = {};
  mode = 'signed';
  placeholder = false;
  gatewayCalls = [];
  transportErrors = [];
  tokens = {};
  for (const [name, role] of Object.entries({
    owner: 'customer',
    other: 'customer',
    staff: 'staff',
    admin: 'admin',
  })) {
    const user = await insertUser({
      id: `inquiry-${name}`,
      name,
      email: `${name}@inquiry.test`,
      role,
      staffKinds: role === 'staff' ? ['SHOOT'] : [],
    });
    tokens[name] = mintJwt(user);
  }
  await insertSettings();
  await insertCatalogFixture();
  await insertRoom({ id: 'inquiry-room', name: 'Inquiry room' });
  await insertBooking({
    id: bookingId,
    customerId: 'inquiry-owner',
    segments: [
      {
        kind: 'SHOOT',
        startAt: '2026-10-24T14:00:00+07:00',
        endAt: '2026-10-24T16:00:00+07:00',
        staffId: 'inquiry-staff',
        roomId: 'inquiry-room',
      },
    ],
  });
  // Nonempty unrelated gallery state makes accidental deletion visible in snapshots.
  await insertPreview({ id: 'inquiry-existing-preview', bookingId });
});
afterEach(() =>
  assert.deepEqual(transportErrors, [], 'Synthetic transport assertions must not be swallowed'),
);
after(async () => {
  globalThis.fetch = nativeFetch;
  await server?.close();
  await closeDb();
  await fs.rm(uploadDir, { recursive: true, force: true });
});

// Existing adapter mappings, not newly assigned provider meanings. 9876 is synthetic UNKNOWN.
for (const [code, classification] of [
  ['0001', 'PENDING'],
  ['2001', 'PENDING'],
  ['2002', 'UNCONFIRMED'],
  ['2003', 'UNCONFIRMED'],
  ['0999', 'UNCONFIRMED'],
  ['9876', 'UNKNOWN'],
]) {
  for (const state of ['pending', 'succeeded', 'declined', 'cancelled', 'held']) {
    test(`${classification} ${code} preserves ${state} attempt, full evidence and all business state`, async () => {
      const attempt = await prepare(state);
      responseCode = code;
      placeholder = classification === 'UNCONFIRMED';
      await unchangedResult(attempt);
    });
  }
}
for (const code of ['4051', '0003']) {
  test(`signed ${code} with placeholder identity stays adapter-UNCONFIRMED, not terminal`, async () => {
    const attempt = await prepare();
    responseCode = code;
    placeholder = true;
    await unchangedResult(attempt);
  });
}
for (const state of ['pending', 'succeeded', 'held']) {
  for (const strategy of ['repeat', 'concurrent']) {
    test(`${strategy} nonterminal results preserve ${state} and perform fresh inquiry each time`, async () => {
      const attempt = await prepare(state);
      responseCode = '2003';
      await unchangedResult(attempt, strategy === 'repeat' ? { repeat: 3 } : { concurrent: 6 });
    });
  }
}
for (const state of ['succeeded', 'declined', 'held']) {
  for (const missing of ['null-payload', 'missing-evidence', 'incomplete-binding']) {
    test(`legacy ${state} with ${missing}: terminal replay requires 409 reconciliation without inference`, async () => {
      const attempt = await prepare(state);
      let payload = { ...attempt.provider_payload };
      if (missing === 'null-payload') payload = null;
      else if (missing === 'missing-evidence') delete payload.settlementEvidence;
      else
        payload.settlementEvidence = { status: attempt.provider_payload.settlementEvidence.status };
      await pool.query('UPDATE payments SET provider_payload = $1::jsonb WHERE id = $2', [
        payload === null ? null : JSON.stringify(payload),
        attempt.id,
      ]);
      responseCode = state === 'declined' ? '4051' : '0000';
      const responses = await unchangedResult(attempt, {
        status: 409,
        errorCode: 'PAYMENT_ALREADY_SETTLED',
        concurrent: 3,
      });
      for (const response of responses) assert.match(response.data.error.message, /đối soát/u);
    });
  }
}
for (const code of ['0001', '2002', '2003', '9876']) {
  test(`legacy settled attempt without evidence still returns unchanged 200 for nonterminal ${code}`, async () => {
    const attempt = await prepare('succeeded');
    await pool.query('UPDATE payments SET provider_payload = NULL WHERE id = $1', [attempt.id]);
    responseCode = code;
    await unchangedResult(attempt);
  });
}
for (const code of ['0001', '2002', '9876']) {
  for (const [field, value] of [
    ['merchantID', 'FOREIGNMERCHANT'],
    ['invoiceNo', 'foreigninvoice'],
    ['amount', 1],
    ['currencyCode', 'USD'],
  ]) {
    test(`signed nonterminal ${code} with mismatched ${field} remains rejected`, async () => {
      const attempt = await prepare('held');
      responseCode = code;
      overrides = { [field]: value };
      await unchangedResult(attempt, { status: 400, errorCode: 'INVALID_PAYMENT_RESULT' });
    });
  }
}
for (const [name, configuration, status, errorCode] of [
  ['forged signature', { mode: 'forged' }, 400, 'INVALID_PAYMENT_RESULT'],
  ['missing gateway payload', { mode: 'missing-payload' }, 502, 'PAYMENT_GATEWAY_ERROR'],
  ['malformed signed response code', { code: 'pending' }, 502, 'PAYMENT_GATEWAY_ERROR'],
  ['nonnumeric signed response code', { code: 2001 }, 502, 'PAYMENT_GATEWAY_ERROR'],
  ['network failure', { mode: 'network' }, 502, 'PAYMENT_GATEWAY_ERROR'],
  ['gateway HTTP failure', { mode: 'http-error' }, 502, 'PAYMENT_GATEWAY_ERROR'],
  ['inquiry timeout', { mode: 'timeout' }, 502, 'PAYMENT_GATEWAY_TIMEOUT'],
]) {
  test(`${name} preserves settled evidence and hold instead of returning inconclusive success`, async () => {
    const attempt = await prepare('held');
    mode = configuration.mode ?? 'signed';
    responseCode = configuration.code ?? '2001';
    await unchangedResult(attempt, { status, errorCode });
  });
}
for (const [user, token, status, errorCode] of [
  [null, null, 401, 'UNAUTHENTICATED'],
  ['staff', null, 403, 'FORBIDDEN'],
  ['admin', null, 403, 'FORBIDDEN'],
  ['other', null, 404, 'NOT_FOUND'],
  ['owner', 'forged-result', 400, 'INVALID_PAYMENT_RESULT'],
]) {
  test(`nonterminal inquiry cannot bypass ${user ?? 'missing'} authorization/correlation`, async () => {
    const attempt = await prepare();
    responseCode = '2003';
    const beforeState = await snapshot();
    const calls = gatewayCalls.length;
    expectError(
      await result(attempt, { user, token: token ?? attempt.provider_ref }),
      status,
      errorCode,
    );
    assert.equal(gatewayCalls.length, calls);
    assert.deepEqual(await snapshot(), beforeState);
  });
}
for (const state of ['succeeded', 'declined', 'cancelled', 'held']) {
  test(`complete ${state} evidence retains matching and contradictory terminal replay semantics`, async () => {
    const attempt = await prepare(state);
    responseCode = state === 'declined' ? '4054' : state === 'cancelled' ? '4080' : '0000';
    await unchangedResult(attempt, { concurrent: 3 });
    responseCode = state === 'succeeded' || state === 'held' ? '4051' : '0000';
    await unchangedResult(attempt, {
      status: 409,
      errorCode: 'PAYMENT_ALREADY_SETTLED',
      concurrent: 3,
    });
  });
}
