import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { after, afterEach, before, beforeEach, test } from 'node:test';
import jwt from 'jsonwebtoken';

const databaseUrl = new URL(process.env.DATABASE_URL);
assert.ok(['localhost', '127.0.0.1'].includes(databaseUrl.hostname));
assert.match(databaseUrl.pathname, /^\/gradstudio_(?:test|http_red_test_[a-z0-9_]+)$/);
const uploadDir = await fs.mkdtemp(path.join(os.tmpdir(), 'gradstudio-checkout-recovery-red-'));
const merchantId = 'RECOVERYTEST';
const merchantSecret = 'synthetic-recovery-merchant-secret';
Object.assign(process.env, {
  JWT_SECRET: 'synthetic-recovery-app-secret',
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
const checkoutUrl = 'https://sandbox-pgw-ui.2c2p.com/payment/4.5/#/token/synthetic-recovery';
let mode;
let responseCode;
let gatewayCalls;
let transportErrors;
let blocker;
let server;
let tokens;

globalThis.fetch = async (input, options) => {
  let attempt;
  let endpoint;
  try {
    const url = String(input);
    assert.ok([`${gatewayBase}paymentToken`, `${gatewayBase}paymentInquiry`].includes(url));
    assert.equal(options.method, 'POST');
    const request = jwt.verify(JSON.parse(options.body).payload, merchantSecret, {
      algorithms: ['HS256'],
    });
    assert.equal(request.merchantID, merchantId);
    attempt = (
      await pool.query('SELECT * FROM payments WHERE provider_ref = $1', [request.invoiceNo])
    ).rows[0];
    assert.ok(attempt, 'Gateway calls must use a durably persisted invoice');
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
  if (endpoint === 'paymentToken' && mode === 'network')
    throw new Error('Synthetic connection loss');
  if (endpoint === 'paymentToken' && mode === 'timeout') {
    return new Promise((_, reject) => {
      options.signal.addEventListener('abort', () => reject(new Error('Synthetic timeout')), {
        once: true,
      });
    });
  }
  if (endpoint === 'paymentToken' && mode === 'database') {
    // Hold only the already committed payment row; cancel the application's later metadata write.
    blocker = await pool.connect();
    await blocker.query('BEGIN');
    await blocker.query('SELECT id FROM payments WHERE id = $1 FOR UPDATE', [attempt.id]);
  }
  const response =
    endpoint === 'paymentToken'
      ? { respCode: '0000', paymentToken: 'synthetic-recovery', webPaymentUrl: checkoutUrl }
      : responseCode === '2002'
        ? { respCode: '2002', merchantID: null, invoiceNo: '', amount: 0, currencyCode: null }
        : {
            respCode: responseCode,
            merchantID: merchantId,
            invoiceNo: attempt.provider_ref,
            amount: attempt.amount,
            currencyCode: 'VND',
          };
  return Response.json({
    payload: jwt.sign(response, merchantSecret, { algorithm: 'HS256', noTimestamp: true }),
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
const bookingId = 'recovery-booking';
const shoot = {
  kind: 'SHOOT',
  startAt: '2026-10-24T14:00:00+07:00',
  endAt: '2026-10-24T16:00:00+07:00',
  staffId: 'recovery-staff',
  roomId: 'recovery-room',
};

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
const discoveryPath = (kind = 'DEPOSIT', id = bookingId) =>
  `/api/bookings/${id}/payments?kind=${kind}`;
const create = (kind = 'DEPOSIT') =>
  api('POST', `/api/bookings/${bookingId}/payments`, { body: { kind } });
const inquire = (id, resultToken) =>
  api('POST', `/api/payments/${id}/result`, { body: { resultToken } });

function expectError(response, status, code) {
  assert.equal(response.status, status, JSON.stringify(response.data));
  assert.deepEqual(Object.keys(response.data), ['error']);
  assert.deepEqual(Object.keys(response.data.error).sort(), ['code', 'fields', 'message']);
  assert.equal(response.data.error.code, code);
  assert.equal(typeof response.data.error.message, 'string');
  assert.ok(response.data.error.message.length > 0);
}
async function attempt() {
  const rows = (
    await pool.query('SELECT * FROM payments WHERE booking_id = $1 ORDER BY id', [bookingId])
  ).rows;
  assert.equal(rows.length, 1);
  assert.match(rows[0].provider_ref, /^[a-zA-Z0-9]{1,50}$/);
  return rows[0];
}
async function snapshot() {
  const files = (await fs.readdir(uploadDir)).sort();
  return {
    payments: (await pool.query('SELECT * FROM payments ORDER BY id')).rows,
    counters: (await pool.query('SELECT * FROM id_counters ORDER BY name')).rows,
    bookings: (await pool.query('SELECT * FROM bookings ORDER BY id')).rows,
    segments: (await pool.query('SELECT * FROM booking_segments ORDER BY id')).rows,
    jobs: (await pool.query('SELECT * FROM jobs ORDER BY id')).rows,
    reminders: (await pool.query('SELECT * FROM reminders ORDER BY id')).rows,
    selections: (await pool.query('SELECT * FROM photo_selections ORDER BY booking_id, sort_order'))
      .rows,
    previews: (await pool.query('SELECT * FROM previews ORDER BY id')).rows,
    conversations: (await pool.query('SELECT * FROM conversations ORDER BY id')).rows,
    messages: (await pool.query('SELECT * FROM conversation_messages ORDER BY id')).rows,
    files,
    contents: await Promise.all(files.map((file) => fs.readFile(path.join(uploadDir, file)))),
    gatewayCalls: structuredClone(gatewayCalls),
  };
}
async function discover(expected, { kind = 'DEPOSIT', id = bookingId, user = 'owner' } = {}) {
  const beforeState = await snapshot();
  const response = await api('GET', discoveryPath(kind, id), { user });
  // Assert absence of side effects even while the missing route produces RED responses.
  assert.deepEqual(await snapshot(), beforeState);
  assert.equal(response.status, 200, JSON.stringify(response.data));
  assert.deepEqual(response.data, {
    payment: expected
      ? {
          id: expected.id,
          bookingId: expected.booking_id,
          kind: expected.kind,
          amount: expected.amount,
          status: 'PENDING',
          failureReason: null,
        }
      : null,
    checkoutUrl: null,
    resultToken: expected?.provider_ref ?? null,
  });
  return response.data;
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
    'Confirmed disposable recovery fixture targets:',
    target.name,
    target.version,
    uploadDir,
  );
  await resetEmptyDb();
  server = await startTestServer();
});
beforeEach(async () => {
  await resetEmptyDb();
  mode = 'success';
  responseCode = '0000';
  gatewayCalls = [];
  transportErrors = [];
  tokens = {};
  for (const [name, role] of Object.entries({
    owner: 'customer',
    other: 'customer',
    staff: 'staff',
    admin: 'admin',
    superadmin: 'superadmin',
  })) {
    const user = await insertUser({
      id: `recovery-${name}`,
      name,
      email: `${name}@recovery.test`,
      role,
      staffKinds: role === 'staff' ? ['SHOOT'] : [],
    });
    tokens[name] = mintJwt(user);
  }
  await insertSettings();
  await insertCatalogFixture();
  await insertRoom({ id: shoot.roomId, name: 'Recovery room' });
  await insertBooking({ id: bookingId, customerId: 'recovery-owner', segments: [shoot] });
});
afterEach(async () => {
  if (blocker) {
    await blocker.query('ROLLBACK');
    blocker.release();
    blocker = undefined;
  }
  assert.deepEqual(
    transportErrors,
    [],
    'Synthetic gateway fixture assertions must never be swallowed',
  );
});
after(async () => {
  globalThis.fetch = nativeFetch;
  await server?.close();
  await closeDb();
  await fs.rm(uploadDir, { recursive: true, force: true });
});

test('lost successful creation response: recover by booking/kind without knowing payment ID', async () => {
  const response = await create();
  assert.equal(response.status, 201);
  // Simulate the caller losing the response; discovery receives neither its ID nor its invoice.
  const persisted = await attempt();
  assert.equal(persisted.provider_payload.checkoutUrl, checkoutUrl);
  await discover(persisted);
});
for (const failure of ['network', 'timeout']) {
  test(`${failure}: retain the durable pending invoice and discover it without another checkout`, async () => {
    mode = failure;
    expectError(
      await create(),
      502,
      failure === 'timeout' ? 'PAYMENT_GATEWAY_TIMEOUT' : 'PAYMENT_GATEWAY_ERROR',
    );
    const persisted = await attempt();
    assert.equal(persisted.status, 'PENDING');
    assert.equal(persisted.provider_payload?.checkoutUrl ?? null, null);
    assert.equal(gatewayCalls.length, 1);
    mode = 'success';
    await discover(persisted);
  });
}
test('database failure after gateway checkout creation retains original invoice for discovery', async () => {
  mode = 'database';
  const request = create();
  let cancelled = false;
  try {
    for (let i = 0; i < 200; i += 1) {
      const waiting = await pool.query(
        "SELECT pid FROM pg_stat_activity WHERE datname = current_database() AND pid <> pg_backend_pid() AND wait_event_type = 'Lock' AND query LIKE '%FOR UPDATE OF p%'",
      );
      if (waiting.rowCount) {
        assert.equal(
          (await pool.query('SELECT pg_cancel_backend($1) AS cancelled', [waiting.rows[0].pid]))
            .rows[0].cancelled,
          true,
        );
        cancelled = true;
        break;
      }
      await new Promise((resolve) => setTimeout(resolve, 25));
    }
  } finally {
    if (blocker) {
      await blocker.query('ROLLBACK');
      blocker.release();
      blocker = undefined;
    }
  }
  const response = await request;
  assert.equal(cancelled, true, 'Must interrupt the actual post-checkout database operation');
  expectError(response, 500, 'INTERNAL_ERROR');
  const persisted = await attempt();
  assert.equal(persisted.status, 'PENDING');
  assert.equal(persisted.provider_payload?.checkoutUrl ?? null, null);
  assert.equal(gatewayCalls.filter((call) => call.endpoint === 'paymentToken').length, 1);
  await discover(persisted);
});
test('BALANCE discovery returns only the requested charge and preserves existing retrieval envelope', async () => {
  const deposit = await create();
  assert.equal(deposit.status, 201);
  assert.equal(
    (await inquire(deposit.data.payment.id, (await attempt()).provider_ref)).data.payment.status,
    'SUCCEEDED',
  );
  await insertPreview({ id: 'recovery-preview', bookingId });
  assert.equal(
    (
      await api('PUT', `/api/bookings/${bookingId}/selection`, {
        body: { previewIds: ['recovery-preview'] },
      })
    ).status,
    200,
  );
  const balance = await create('BALANCE');
  assert.equal(balance.status, 201);
  const persisted = (
    await pool.query('SELECT * FROM payments WHERE id = $1', [balance.data.payment.id])
  ).rows[0];
  assert.deepEqual((await api('GET', `/api/payments/${persisted.id}`)).data, {
    payment: balance.data.payment,
  });
  await discover(persisted, { kind: 'BALANCE' });
  await discover(null, { kind: 'DEPOSIT' });
});
for (const kind of ['DEPOSIT', 'BALANCE']) {
  test(`no matching ${kind} pending attempt returns the exact all-null response`, async () => {
    await discover(null, { kind });
  });
}
for (const code of ['0000', '4051', '0003']) {
  test(`terminal ${code} attempt is excluded from pending discovery`, async () => {
    assert.equal((await create()).status, 201);
    const persisted = await attempt();
    responseCode = code;
    const settled = await inquire(persisted.id, persisted.provider_ref);
    assert.equal(settled.status, 200);
    assert.equal(settled.data.payment.status, code === '0000' ? 'SUCCEEDED' : 'FAILED');
    await discover(null);
  });
}
for (const value of [
  null,
  '',
  'https://attacker.test/token',
  'http://sandbox-pgw-ui.2c2p.com/payment/4.5/#/token/x',
  '../../index.js',
  checkoutUrl,
]) {
  test(`stored URL ${JSON.stringify(value)} is never exposed or recreated`, async () => {
    assert.equal((await create()).status, 201);
    const persisted = await attempt();
    await pool.query('UPDATE payments SET provider_payload = $1::jsonb WHERE id = $2', [
      JSON.stringify({ checkoutUrl: value }),
      persisted.id,
    ]);
    await discover(persisted);
  });
}
test('changed booking eligibility does not hide an outstanding pending invoice', async () => {
  assert.equal((await create()).status, 201);
  const persisted = await attempt();
  await pool.query("UPDATE bookings SET status = 'CANCELLED' WHERE id = $1", [bookingId]);
  await discover(persisted);
});
test('concurrent discovery returns the same pending invoice without records, counter, storage or gateway changes', async () => {
  assert.equal((await create()).status, 201);
  const persisted = await attempt();
  const results = await Promise.all(Array.from({ length: 8 }, () => discover(persisted)));
  assert.ok(results.every((result) => result.resultToken === persisted.provider_ref));
});
for (const [name, route, user, status, code] of [
  ['unauthenticated', discoveryPath(), null, 401, 'UNAUTHENTICATED'],
  ['staff', discoveryPath(), 'staff', 403, 'FORBIDDEN'],
  ['admin', discoveryPath(), 'admin', 403, 'FORBIDDEN'],
  ['superadmin', discoveryPath(), 'superadmin', 403, 'FORBIDDEN'],
  ['foreign booking', discoveryPath(), 'other', 404, 'NOT_FOUND'],
  ['missing booking', discoveryPath('DEPOSIT', 'missing-booking'), 'owner', 404, 'NOT_FOUND'],
  ['missing kind', `/api/bookings/${bookingId}/payments`, 'owner', 400, 'VALIDATION_ERROR'],
  ['empty kind', discoveryPath(''), 'owner', 400, 'VALIDATION_ERROR'],
  ['invalid kind', discoveryPath('REFUND'), 'owner', 400, 'VALIDATION_ERROR'],
  ['lowercase kind', discoveryPath('deposit'), 'owner', 400, 'VALIDATION_ERROR'],
  ['repeated kind', `${discoveryPath()}&kind=BALANCE`, 'owner', 400, 'VALIDATION_ERROR'],
  ['unknown query', `${discoveryPath()}&status=SUCCEEDED`, 'owner', 400, 'VALIDATION_ERROR'],
]) {
  test(`discovery rejects ${name} without gateway calls or mutation`, async () => {
    assert.equal((await create()).status, 201);
    const beforeState = await snapshot();
    const response = await api('GET', route, { user });
    assert.deepEqual(await snapshot(), beforeState);
    expectError(response, status, code);
    // A generic missing-route 404 must not masquerade as successful ownership enforcement.
    // The owner's valid discovery is the positive control for every rejection case.
    await discover(await attempt());
  });
}
test('discovery cannot expose terminal held funds or bypass the reconciliation creation guard', async () => {
  assert.equal((await create()).status, 201);
  const persisted = await attempt();
  await pool.query('UPDATE bookings SET deposit_vnd = deposit_vnd + 1 WHERE id = $1', [bookingId]);
  const failed = await inquire(persisted.id, persisted.provider_ref);
  assert.equal(failed.status, 200);
  assert.equal(failed.data.payment.status, 'FAILED');
  await pool.query('UPDATE bookings SET deposit_vnd = $1 WHERE id = $2', [
    persisted.amount,
    bookingId,
  ]);
  assert.equal((await attempt()).provider_payload.reconciliationRequired, true);
  const beforeState = await snapshot();
  expectError(await create(), 409, 'PAYMENT_NOT_ALLOWED');
  assert.deepEqual(await snapshot(), beforeState);
  responseCode = '2002';
  assert.equal((await inquire(persisted.id, persisted.provider_ref)).status, 200);
  assert.deepEqual(await snapshot(), {
    ...beforeState,
    gatewayCalls: structuredClone(gatewayCalls),
  });
  assert.equal((await attempt()).provider_payload.reconciliationRequired, true);
  await discover(null);
});
for (const code of ['2002', '0000']) {
  test(`recovered correlation uses fresh signed inquiry ${code}, never discovery as payment proof`, async () => {
    assert.equal((await create()).status, 201);
    const persisted = await attempt();
    const recovered = await discover(persisted);
    const calls = gatewayCalls.length;
    expectError(
      await inquire(recovered.payment.id, 'forged-result'),
      400,
      'INVALID_PAYMENT_RESULT',
    );
    assert.equal(gatewayCalls.length, calls);
    responseCode = code;
    const beforeState = await snapshot();
    const result = await inquire(recovered.payment.id, recovered.resultToken);
    assert.equal(result.status, 200);
    assert.deepEqual(Object.keys(result.data).sort(), ['booking', 'payment']);
    assert.equal(gatewayCalls.length, calls + 1);
    assert.equal(gatewayCalls.at(-1).endpoint, 'paymentInquiry');
    assert.equal(gatewayCalls.at(-1).request.invoiceNo, persisted.provider_ref);
    assert.equal(result.data.payment.status, code === '0000' ? 'SUCCEEDED' : 'PENDING');
    assert.equal(result.data.booking.status, code === '0000' ? 'CONFIRMED' : 'PENDING_DEPOSIT');
    assert.equal(result.data.booking.paymentStatus, code === '0000' ? 'DEPOSIT_PAID' : 'UNPAID');
    if (code === '2002') {
      assert.deepEqual(await snapshot(), {
        ...beforeState,
        gatewayCalls: structuredClone(gatewayCalls),
      });
    } else {
      assert.equal(
        (await pool.query('SELECT * FROM jobs WHERE booking_id = $1', [bookingId])).rowCount,
        1,
      );
      assert.equal(
        (await pool.query('SELECT * FROM reminders WHERE booking_id = $1', [bookingId])).rowCount,
        1,
      );
    }
  });
}
