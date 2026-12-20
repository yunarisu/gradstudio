import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { after, afterEach, before, beforeEach, describe, test } from 'node:test';
import jwt from 'jsonwebtoken';

// Set synthetic payment configuration BEFORE importing env/app/helpers. Never load sandbox secrets.
// Run with an explicitly provisioned, disposable DATABASE_URL, not server/.env's database.
const databaseUrl = new URL(process.env.DATABASE_URL);
assert.ok(['localhost', '127.0.0.1'].includes(databaseUrl.hostname));
assert.match(databaseUrl.pathname, /^\/gradstudio_(?:test|http_red_test_[a-z0-9_]+)$/);
const uploadDir = await fs.mkdtemp(path.join(os.tmpdir(), 'gradstudio-http-red-'));
const merchantId = 'REDTESTMERCHANT';
const merchantSecret = 'synthetic-http-red-merchant-secret';
Object.assign(process.env, {
  JWT_SECRET: 'synthetic-http-red-app-secret',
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
let baseUrl;
let server;
let tokens;
let gatewayCalls = [];
let responseOverrides = {};
let tamperSignature = false;
let transportErrors = [];

// Only the external transport is replaced. All HTTP to Express uses native fetch.
// Unexpected destinations fail closed; no automated test can contact the live sandbox.
async function gatewayFetch(input, options) {
  const url = String(input);
  if (baseUrl && new URL(url).origin === baseUrl) return nativeFetch(input, options);
  assert.ok(
    [`${gatewayBase}paymentToken`, `${gatewayBase}paymentInquiry`].includes(url),
    `Unexpected network destination: ${url}`,
  );
  assert.equal(options.method, 'POST');
  const request = jwt.verify(JSON.parse(options.body).payload, merchantSecret, {
    algorithms: ['HS256'],
  });
  assert.equal(request.merchantID, merchantId);
  const endpoint = url.slice(gatewayBase.length);
  gatewayCalls.push({ endpoint, request });
  const attempt = (
    await pool.query('SELECT * FROM payments WHERE provider_ref = $1', [request.invoiceNo])
  ).rows[0];
  assert.ok(attempt, 'Gateway must be called using an already persisted attempt invoice');
  let response;
  if (endpoint === 'paymentToken') {
    assert.equal(request.amount, attempt.amount);
    assert.equal(request.currencyCode, 'VND');
    response = {
      respCode: '0000',
      paymentToken: 'synthetic-checkout-token',
      webPaymentUrl: 'https://sandbox-pgw-ui.2c2p.com/payment/4.5/#/token/synthetic-checkout-token',
    };
  } else {
    assert.deepEqual(Object.keys(request).sort(), ['invoiceNo', 'merchantID']);
    response = {
      respCode: '0000',
      merchantID: merchantId,
      invoiceNo: attempt.provider_ref,
      currencyCode: 'VND',
      amount: attempt.amount,
      ...responseOverrides,
    };
  }
  const payload = jwt.sign(response, tamperSignature ? 'synthetic-wrong-key' : merchantSecret, {
    algorithm: 'HS256',
    noTimestamp: true,
  });
  return Response.json({ payload });
}

globalThis.fetch = async (input, options) => {
  try {
    return await gatewayFetch(input, options);
  } catch (error) {
    // Adapter error handling must not turn a broken transport fixture into a passing negative test.
    transportErrors.push(error.message);
    throw error;
  }
};

const { env } = await import('../src/config/env.js');
const { pool } = await import('../src/db/pool.js');
const {
  closeDb,
  insertBooking,
  insertCatalogFixture,
  insertConversation,
  insertPreview,
  insertRoom,
  insertSettings,
  insertUser,
  mintJwt,
  resetEmptyDb,
  startTestServer,
} = await import('./helpers/db.js');
const { SAMPLE_PNG_BUFFER } = await import('../src/db/seed.js');
const { createPaymentGateway } = await import('../src/utils/paymentGateway.js');

const segments = [
  {
    kind: 'MAKEUP',
    startAt: '2026-10-24T13:00:00+07:00',
    endAt: '2026-10-24T14:00:00+07:00',
    staffId: 'u-mai',
    roomId: null,
  },
  {
    kind: 'SHOOT',
    startAt: '2026-10-24T14:00:00+07:00',
    endAt: '2026-10-24T16:00:00+07:00',
    staffId: 'u-tuan',
    roomId: 'room-b',
  },
];
const galleryPath = '/api/bookings/GS-gallery';
const paymentPath = '/api/payments/pay-fixture';
const previewIds = Array.from({ length: 31 }, (_, i) => `preview-${i + 1}`);

async function api(method, route, { user = 'linh', body, form } = {}) {
  const headers = {};
  if (user) headers.Authorization = `Bearer ${tokens[user]}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const response = await globalThis.fetch(baseUrl + route, {
    method,
    headers,
    body: form ?? (body === undefined ? undefined : JSON.stringify(body)),
  });
  const bytes = Buffer.from(await response.arrayBuffer());
  const data = response.headers.get('content-type')?.includes('application/json')
    ? JSON.parse(bytes.toString())
    : null;
  return { status: response.status, headers: response.headers, data, bytes };
}

function expectStatus(response, status) {
  assert.equal(response.status, status, JSON.stringify(response.data));
  if (response.data !== null)
    assert.match(response.headers.get('content-type'), /^application\/json/);
}

function inquiryCount() {
  return gatewayCalls.filter((call) => call.endpoint === 'paymentInquiry').length;
}

async function expectResult(
  response,
  { bookingId = 'GS-deposit', status, kind = 'DEPOSIT', amount = 540000 } = {},
) {
  expectStatus(response, 200);
  assert.deepEqual(Object.keys(response.data).sort(), ['booking', 'payment']);
  assert.deepEqual(response.data.payment, {
    id: 'pay-fixture',
    bookingId,
    kind,
    amount,
    status,
    failureReason: status === 'FAILED' ? response.data.payment.failureReason : null,
  });
  if (status === 'FAILED') assert.match(response.data.payment.failureReason, /[À-ỹ]/u);
  const booking = await api('GET', `/api/bookings/${bookingId}`);
  expectStatus(booking, 200);
  assert.deepEqual(response.data.booking, booking.data.booking);
}

function expectError(response, status, code, field) {
  expectStatus(response, status);
  assert.equal(response.data.error.code, code);
  assert.deepEqual(Object.keys(response.data.error).sort(), ['code', 'fields', 'message']);
  assert.equal(typeof response.data.error.message, 'string');
  if (field) assert.ok(response.data.error.fields[field]);
}

async function bookingState(id = 'GS-deposit') {
  return (await pool.query('SELECT status, payment_status FROM bookings WHERE id = $1', [id]))
    .rows[0];
}

async function effects(id = 'GS-deposit') {
  const jobs = await pool.query('SELECT * FROM jobs WHERE booking_id = $1 ORDER BY segment_index', [
    id,
  ]);
  const reminders = await pool.query('SELECT * FROM reminders WHERE booking_id = $1', [id]);
  const payments = await pool.query('SELECT * FROM payments WHERE booking_id = $1 ORDER BY id', [
    id,
  ]);
  return { jobs: jobs.rows, reminders: reminders.rows, payments: payments.rows };
}

async function pendingPayment({
  id = 'pay-fixture',
  bookingId = 'GS-deposit',
  kind = 'DEPOSIT',
  amount = 540000,
} = {}) {
  const providerRef = randomUUID().replaceAll('-', '');
  await pool.query(
    `INSERT INTO payments (id, booking_id, kind, amount, status, provider, provider_ref)
     VALUES ($1, $2, $3, $4, 'PENDING', '2c2p', $5)`,
    [id, bookingId, kind, amount, providerRef],
  );
  return providerRef;
}

async function result(providerRef, id = 'pay-fixture', user = 'linh') {
  return api('POST', `/api/payments/${id}/result`, { user, body: { resultToken: providerRef } });
}

async function assertPending(id = 'GS-deposit') {
  assert.deepEqual(await bookingState(id), {
    status: 'PENDING_DEPOSIT',
    payment_status: 'UNPAID',
  });
  const state = await effects(id);
  assert.equal(state.jobs.length, 0);
  assert.equal(state.reminders.length, 0);
  assert.equal(state.payments.length, 1);
  assert.equal(state.payments[0].status, 'PENDING');
  assert.equal(state.payments[0].settled_at, null);
}

async function assertDepositEffects(id = 'GS-deposit') {
  assert.deepEqual(await bookingState(id), { status: 'CONFIRMED', payment_status: 'DEPOSIT_PAID' });
  const state = await effects(id);
  assert.equal(state.payments.length, 1);
  assert.equal(state.payments[0].status, 'SUCCEEDED');
  assert.ok(state.payments[0].settled_at);
  assert.equal(state.jobs.length, segments.length);
  assert.deepEqual(
    state.jobs.map((job) => ({
      segment: job.segment_index,
      staff: job.staff_id,
      kind: job.kind,
      location: job.location,
      status: job.status,
      active: job.active,
      start: job.start_at.toISOString(),
      end: job.end_at.toISOString(),
    })),
    segments.map((segment, i) => ({
      segment: i,
      staff: segment.staffId,
      kind: segment.kind,
      location: segment.roomId ? 'Phòng B' : 'Tại studio',
      status: 'ASSIGNED',
      active: true,
      start: new Date(segment.startAt).toISOString(),
      end: new Date(segment.endAt).toISOString(),
    })),
  );
  assert.equal(state.reminders.length, 1);
  assert.equal(state.reminders[0].customer_id, 'u-linh');
  assert.equal(state.reminders[0].suppressed, false);
  assert.equal(state.reminders[0].email_status, 'PENDING');
  assert.deepEqual(state.reminders[0].channels, ['ACCOUNT', 'EMAIL']);
  assert.equal(state.reminders[0].due_at.toISOString(), '2026-10-23T06:00:00.000Z');
}

async function addJob({ id, staff = 'u-tuan', index = 1, active = true, hour = 14, duration = 1 }) {
  const start = `2026-10-23T${hour}:00:00+07:00`;
  const end = `2026-10-23T${hour + duration}:00:00+07:00`;
  await pool.query(
    `INSERT INTO jobs
     (id, booking_id, segment_index, staff_id, kind, start_at, end_at, location, status, active)
     VALUES ($1, 'GS-gallery', $2, $3, 'SHOOT', $4, $5, 'Phòng B', 'ASSIGNED', $6)`,
    [id, index, staff, start, end, active],
  );
}

async function selection() {
  return (
    await pool.query(
      'SELECT preview_id FROM photo_selections WHERE booking_id = $1 ORDER BY sort_order',
      ['GS-gallery'],
    )
  ).rows.map((row) => row.preview_id);
}

function uploadForm(bytes, mime = 'image/png', filename = 'preview.png') {
  const form = new FormData();
  if (bytes !== undefined) form.append('file', new Blob([bytes], { type: mime }), filename);
  return form;
}

async function fileSnapshot() {
  const files = (await fs.readdir(uploadDir)).sort();
  return {
    files,
    contents: await Promise.all(files.map((file) => fs.readFile(path.join(uploadDir, file)))),
    previews: (await pool.query('SELECT * FROM previews ORDER BY id')).rows,
  };
}

async function businessSnapshot() {
  // Explicit queries keep fixture SQL static and include effects on unrelated bookings.
  return {
    bookings: (await pool.query('SELECT * FROM bookings ORDER BY id')).rows,
    segments: (await pool.query('SELECT * FROM booking_segments ORDER BY id')).rows,
    conversations: (await pool.query('SELECT * FROM conversations ORDER BY id')).rows,
    messages: (await pool.query('SELECT * FROM conversation_messages ORDER BY id')).rows,
    jobs: (await pool.query('SELECT * FROM jobs ORDER BY id')).rows,
    reminders: (await pool.query('SELECT * FROM reminders ORDER BY id')).rows,
    selections: (await pool.query('SELECT * FROM photo_selections ORDER BY booking_id, sort_order'))
      .rows,
    // provider_payload may record inquiry evidence; it is not a settlement effect.
    payments: (
      await pool.query(
        'SELECT id, booking_id, kind, amount, status, failure_reason, provider, provider_ref, settled_at FROM payments ORDER BY id',
      )
    ).rows,
    uploads: await fileSnapshot(),
  };
}

describe('Hoang HTTP red contracts: jobs, payments, gallery and delivery', {
  concurrency: false,
}, () => {
  before(async () => {
    assert.equal(env.databaseUrl, databaseUrl.href);
    assert.equal(env.uploadDir, uploadDir);
    assert.equal(
      await fs.realpath(uploadDir),
      path.join(await fs.realpath(os.tmpdir()), path.basename(uploadDir)),
    );
    const identity = await pool.query(
      'SELECT current_database() AS name, current_setting($1) AS version',
      ['server_version'],
    );
    assert.equal(identity.rows[0].name, databaseUrl.pathname.slice(1));
    assert.match(identity.rows[0].version, /^17\./);
    console.info(
      `Confirmed disposable fixtures: database=${identity.rows[0].name}; UPLOAD_DIR=${uploadDir}`,
    );
    await resetEmptyDb();
    server = await startTestServer();
    baseUrl = server.baseUrl;
    expectStatus(await api('GET', '/api/catalog', { user: null }), 200);
  });

  beforeEach(async () => {
    // The before hook validates both destructive targets before this existing helper runs.
    await resetEmptyDb();
    gatewayCalls = [];
    responseOverrides = {};
    tamperSignature = false;
    transportErrors = [];
    tokens = {};
    for (const [name, role, staffKinds] of [
      ['linh', 'customer', []],
      ['customer2', 'customer', []],
      ['thao', 'admin', []],
      ['tuan', 'staff', ['SHOOT']],
      ['mai', 'staff', ['MAKEUP']],
      ['staff3', 'staff', ['SHOOT']],
    ]) {
      tokens[name] = mintJwt(
        await insertUser({
          id: `u-${name}`,
          name,
          email: `${name}@gradstudio.test`,
          role,
          staffKinds,
        }),
      );
    }
    await insertSettings();
    await insertRoom({ id: 'room-b', name: 'Phòng B' });
    await insertCatalogFixture();
    await insertBooking({ id: 'GS-deposit', customerId: 'u-linh', segments });
    await insertBooking({
      id: 'GS-gallery',
      customerId: 'u-linh',
      status: 'CONFIRMED',
      paymentStatus: 'DEPOSIT_PAID',
      segments,
    });
    // Keep gallery fixtures on a different day so deposit availability is initially clear.
    await pool.query(
      "UPDATE booking_segments SET start_at = start_at - INTERVAL '1 day', end_at = end_at - INTERVAL '1 day' WHERE booking_id = $1",
      ['GS-gallery'],
    );
    await addJob({ id: 'job-gallery', duration: 2 });
    for (const id of previewIds) await insertPreview({ id, bookingId: 'GS-gallery' });
    await insertPreview({ id: 'foreign-preview', bookingId: 'GS-deposit' });
  });

  afterEach(() => {
    assert.deepEqual(
      transportErrors,
      [],
      'Transport fixture failed; do not classify this as a business failure',
    );
  });

  after(async () => {
    globalThis.fetch = nativeFetch;
    await server?.close();
    await closeDb();
    await fs.rm(uploadDir, { recursive: true, force: true });
  });

  test('Fixture preflight: real PostgreSQL rows and real gateway adapter use signed synthetic transport', async () => {
    const ref = await pendingPayment();
    const gateway = createPaymentGateway({ merchantId, secretKey: merchantSecret });
    const checkout = await gateway.createCheckout({
      amount: 540000,
      bookingId: 'GS-deposit',
      paymentId: 'pay-fixture',
      providerRef: ref,
      returnUrl: env.payment.returnUrl,
    });
    assert.equal(checkout.providerRef, ref);
    assert.equal(
      (await gateway.inquirePayment({ providerRef: ref, amount: 540000 })).status,
      'SUCCEEDED',
    );
    responseOverrides = {
      respCode: '2002',
      merchantID: null,
      invoiceNo: '',
      currencyCode: null,
      amount: 0,
    };
    assert.equal(
      (await gateway.inquirePayment({ providerRef: ref, amount: 540000 })).status,
      'UNCONFIRMED',
    );
    assert.equal(gatewayCalls.length, 3);
    for (const overrides of [
      { merchantID: 'OTHER' },
      { invoiceNo: 'OTHER' },
      { currencyCode: 'USD' },
      { amount: 1 },
    ]) {
      responseOverrides = overrides;
      await assert.rejects(gateway.inquirePayment({ providerRef: ref, amount: 540000 }), {
        code: 'INVALID_PAYMENT_RESULT',
      });
    }
    responseOverrides = {};
    tamperSignature = true;
    await assert.rejects(gateway.inquirePayment({ providerRef: ref, amount: 540000 }), {
      code: 'INVALID_PAYMENT_RESULT',
    });
    tamperSignature = false;
    const gallerySegment = (
      await pool.query(
        "SELECT start_at, end_at FROM booking_segments WHERE booking_id = $1 AND kind = 'SHOOT'",
        ['GS-gallery'],
      )
    ).rows[0];
    const galleryJob = (
      await pool.query('SELECT start_at, end_at FROM jobs WHERE id = $1', ['job-gallery'])
    ).rows[0];
    assert.deepEqual(galleryJob, gallerySegment);
    await assertPending();
  });

  test('Jobs: list only assigned active jobs in start-time order', async () => {
    await addJob({ id: 'job-later', hour: 16 });
    await addJob({ id: 'job-earlier', hour: 10 });
    await addJob({ id: 'job-inactive', hour: 9, active: false });
    await addJob({ id: 'job-other', hour: 11, staff: 'u-staff3' });
    const response = await api('GET', '/api/jobs', { user: 'tuan' });
    expectStatus(response, 200);
    assert.deepEqual(
      response.data.items.map((job) => job.id),
      ['job-earlier', 'job-gallery', 'job-later'],
    );
    assert.deepEqual(Object.keys(response.data.items[0]).sort(), [
      'bookingId',
      'endAt',
      'id',
      'kind',
      'location',
      'startAt',
      'status',
    ]);
  });

  test('Jobs: forward transitions and idempotent repeats persist', async () => {
    for (const status of ['IN_PROGRESS', 'IN_PROGRESS', 'DONE', 'DONE']) {
      const response = await api('PATCH', '/api/jobs/job-gallery', {
        user: 'tuan',
        body: { status },
      });
      expectStatus(response, 200);
      assert.equal(response.data.job.status, status);
      assert.equal(
        (await pool.query('SELECT status FROM jobs WHERE id = $1', ['job-gallery'])).rows[0].status,
        status,
      );
    }
    assert.equal((await pool.query('SELECT * FROM jobs')).rowCount, 1);
  });

  test('Jobs: invalid status rejected without mutation', async () => {
    expectError(
      await api('PATCH', '/api/jobs/job-gallery', { user: 'tuan', body: { status: 'CANCELLED' } }),
      400,
      'VALIDATION_ERROR',
    );
    assert.equal((await pool.query('SELECT status FROM jobs')).rows[0].status, 'ASSIGNED');
  });

  test('Jobs: backwards transition rejected', async () => {
    await pool.query("UPDATE jobs SET status = 'DONE' WHERE id = $1", ['job-gallery']);
    expectError(
      await api('PATCH', '/api/jobs/job-gallery', {
        user: 'tuan',
        body: { status: 'IN_PROGRESS' },
      }),
      409,
      'INVALID_JOB_STATUS',
    );
    assert.equal((await pool.query('SELECT status FROM jobs')).rows[0].status, 'DONE');
  });

  test('Jobs: staff3 has no visibility or assignment through capability alone', async () => {
    const response = await api('GET', '/api/jobs', { user: 'staff3' });
    expectStatus(response, 200);
    assert.deepEqual(response.data, { items: [] });
  });

  test('R4: owned pending deposit creates server-derived amount and persisted unique invoice', async () => {
    const response = await api('POST', '/api/bookings/GS-deposit/payments', {
      body: { kind: 'DEPOSIT' },
    });
    expectStatus(response, 201);
    const payment = response.data.payment;
    assert.deepEqual(payment, {
      id: payment.id,
      bookingId: 'GS-deposit',
      kind: 'DEPOSIT',
      amount: 540000,
      status: 'PENDING',
      failureReason: null,
    });
    assert.equal(new URL(response.data.checkoutUrl).origin, 'https://sandbox-pgw-ui.2c2p.com');
    const state = await effects();
    assert.equal(state.payments.length, 1);
    assert.match(state.payments[0].provider_ref, /^[a-zA-Z0-9]{1,50}$/);
    assert.equal(gatewayCalls.length, 1);
    assert.equal(gatewayCalls[0].request.invoiceNo, state.payments[0].provider_ref);
    await assertPending();
  });

  test('R4: concurrent creation permits one pending charge only', async () => {
    const responses = await Promise.all(
      Array.from({ length: 3 }, () =>
        api('POST', '/api/bookings/GS-deposit/payments', { body: { kind: 'DEPOSIT' } }),
      ),
    );
    assert.deepEqual(responses.map((r) => r.status).sort(), [201, 409, 409]);
    for (const response of responses.filter((r) => r.status === 409))
      expectError(response, 409, 'PAYMENT_PENDING');
    assert.equal((await effects()).payments.length, 1);
    assert.equal(gatewayCalls.filter((call) => call.endpoint === 'paymentToken').length, 1);
  });

  test('R4: verified deposit confirms booking and creates each segment job plus one reminder', async () => {
    const response = await result(await pendingPayment());
    expectStatus(response, 200);
    assert.equal(response.data.payment.status, 'SUCCEEDED');
    assert.equal(response.data.booking.status, 'CONFIRMED');
    assert.equal(response.data.booking.paymentStatus, 'DEPOSIT_PAID');
    assert.equal(gatewayCalls.filter((call) => call.endpoint === 'paymentInquiry').length, 1);
    await assertDepositEffects();
  });

  test('R4/R8: concurrent results and owner replay preserve exact payment, job and reminder rows', async () => {
    const ref = await pendingPayment();
    const responses = await Promise.all(Array.from({ length: 4 }, () => result(ref)));
    for (const response of responses) {
      expectStatus(response, 200);
      assert.equal(response.data.payment.status, 'SUCCEEDED');
    }
    assert.equal(
      inquiryCount(),
      responses.length,
      'Each concurrent request requires authoritative evidence',
    );
    await assertDepositEffects();
    const settled = await effects();
    const replay = await result(ref);
    expectStatus(replay, 200);
    assert.equal(replay.data.booking.paymentStatus, 'DEPOSIT_PAID');
    assert.equal(inquiryCount(), responses.length + 1, 'A replay must perform a fresh inquiry');
    assert.equal(
      gatewayCalls.length,
      inquiryCount(),
      'Settlement and replay must not create another checkout',
    );
    assert.deepEqual(await effects(), settled);
  });

  test('R4: recheck availability after checkout; overlapping confirmed booking prevents confirmation', async () => {
    const ref = await pendingPayment();
    await insertBooking({
      id: 'GS-conflict',
      customerId: 'u-customer2',
      status: 'CONFIRMED',
      paymentStatus: 'DEPOSIT_PAID',
      segments,
    });
    const response = await result(ref);
    expectStatus(response, 200);
    assert.equal(response.data.payment.status, 'FAILED');
    assert.ok(response.data.payment.failureReason);
    assert.deepEqual(await bookingState(), { status: 'PENDING_DEPOSIT', payment_status: 'UNPAID' });
    assert.equal((await effects()).jobs.length, 0);
    assert.equal((await effects()).reminders.length, 0);
    assert.equal((await effects()).payments[0].status, 'FAILED');
    assert.equal((await bookingState('GS-conflict')).status, 'CONFIRMED');
  });

  test('R4: concurrent settlement of overlapping pending bookings confirms at most one', async () => {
    await insertBooking({ id: 'GS-rival', customerId: 'u-customer2', segments });
    const first = await pendingPayment();
    const second = await pendingPayment({ id: 'pay-rival', bookingId: 'GS-rival' });
    const responses = await Promise.all([result(first), result(second, 'pay-rival', 'customer2')]);
    for (const response of responses) expectStatus(response, 200);
    assert.deepEqual(responses.map((r) => r.data.payment.status).sort(), ['FAILED', 'SUCCEEDED']);
    const states = await pool.query('SELECT status FROM bookings WHERE id = ANY($1::text[])', [
      ['GS-deposit', 'GS-rival'],
    ]);
    assert.deepEqual(states.rows.map((r) => r.status).sort(), ['CONFIRMED', 'PENDING_DEPOSIT']);
    const combined = [await effects(), await effects('GS-rival')];
    assert.equal(combined.flatMap((state) => state.jobs).length, 2);
    assert.equal(combined.flatMap((state) => state.reminders).length, 1);
  });

  for (const [name, overrides] of [
    ['cancelled booking', { status: 'CANCELLED' }],
    ['changed outstanding amount', { amount: 550000 }],
  ]) {
    test(`R4/R8: verified funds cannot settle ${name}`, async () => {
      const ref = await pendingPayment();
      if (overrides.status)
        await pool.query('UPDATE bookings SET status = $1 WHERE id = $2', [
          overrides.status,
          'GS-deposit',
        ]);
      if (overrides.amount)
        await pool.query('UPDATE bookings SET deposit_vnd = $1 WHERE id = $2', [
          overrides.amount,
          'GS-deposit',
        ]);
      const previous = await bookingState();
      const response = await result(ref);
      expectStatus(response, 200);
      assert.equal(response.data.payment.status, 'FAILED');
      assert.ok(response.data.payment.failureReason);
      assert.deepEqual(await bookingState(), previous);
      const state = await effects();
      assert.equal(state.jobs.length, 0);
      assert.equal(state.reminders.length, 0);
      assert.equal(state.payments[0].status, 'FAILED');
    });
  }

  for (const [name, body, code] of [
    ['missing', {}, 'VALIDATION_ERROR'],
    ['forged', { resultToken: 'forged-payment-result' }, 'INVALID_PAYMENT_RESULT'],
    ['mismatched', { resultToken: 'anotherPersistedInvoice' }, 'INVALID_PAYMENT_RESULT'],
  ]) {
    test(`R8: ${name} correlation token cannot settle`, async () => {
      await pendingPayment();
      if (name === 'mismatched') {
        await pendingPayment({ id: 'pay-other', bookingId: 'GS-gallery' });
        await pool.query('UPDATE payments SET provider_ref = $1 WHERE id = $2', [
          'anotherPersistedInvoice',
          'pay-other',
        ]);
      }
      expectError(await api('POST', `${paymentPath}/result`, { body }), 400, code);
      assert.equal(gatewayCalls.length, 0);
      await assertPending();
    });
  }

  for (const [name, overrides, tampered] of [
    ['tampered signature', {}, true],
    ['merchant mismatch', { merchantID: 'OTHER' }],
    ['invoice mismatch', { invoiceNo: 'OTHER' }],
    ['currency mismatch', { currencyCode: 'USD' }],
    ['amount mismatch', { amount: 1 }],
    ['missing merchant', { merchantID: null }],
    ['missing invoice', { invoiceNo: null }],
    ['missing currency', { currencyCode: null }],
    ['missing amount', { amount: null }],
  ]) {
    test(`R8: signed success with ${name} rejected by real adapter`, async () => {
      const ref = await pendingPayment();
      responseOverrides = overrides;
      tamperSignature = Boolean(tampered);
      expectError(await result(ref), 400, 'INVALID_PAYMENT_RESULT');
      assert.equal(gatewayCalls.length, 1, 'Must exercise signed response verification');
      await assertPending();
    });
  }

  for (const [first, equivalent] of [
    ['4005', '4051'],
    ['0003', '4080'],
  ]) {
    test(`R8: response codes ${first} and ${equivalent} share an idempotent normalized outcome`, async () => {
      const ref = await pendingPayment();
      responseOverrides = { respCode: first };
      await expectResult(await result(ref), { status: 'FAILED' });
      const previous = await businessSnapshot();
      responseOverrides = { respCode: equivalent };
      await expectResult(await result(ref), { status: 'FAILED' });
      assert.equal(inquiryCount(), 2);
      assert.deepEqual(await businessSnapshot(), previous);
    });
  }

  test('R8: actual signed 2002 placeholder stays pending and creates no business effects', async () => {
    const ref = await pendingPayment();
    const previous = await businessSnapshot();
    const previousBooking = await api('GET', '/api/bookings/GS-deposit');
    expectStatus(previousBooking, 200);
    responseOverrides = {
      respCode: '2002',
      merchantID: null,
      invoiceNo: '',
      currencyCode: null,
      amount: 0,
    };
    const response = await result(ref);
    await expectResult(response, { status: 'PENDING' });
    assert.deepEqual(response.data.booking, previousBooking.data.booking);
    assert.equal(inquiryCount(), 1);
    await assertPending();
    assert.deepEqual(await businessSnapshot(), previous);
  });

  for (const [name, respCode] of [
    ['decline', '4005'],
    ['cancellation', '0003'],
  ]) {
    test(`R8: verified ${name} fails payment but leaves booking unchanged`, async () => {
      const ref = await pendingPayment();
      responseOverrides = { respCode };
      const response = await result(ref);
      expectStatus(response, 200);
      assert.equal(response.data.payment.status, 'FAILED');
      assert.match(response.data.payment.failureReason, /[À-ỹ]/u);
      assert.deepEqual(await bookingState(), {
        status: 'PENDING_DEPOSIT',
        payment_status: 'UNPAID',
      });
      const state = await effects();
      assert.equal(state.payments[0].status, 'FAILED');
      assert.equal(state.jobs.length, 0);
      assert.equal(state.reminders.length, 0);
    });
  }

  test('R8: forged replay cannot bypass verification of an already settled payment', async () => {
    const ref = await pendingPayment();
    expectStatus(await result(ref), 200);
    const settled = await effects();
    const previousInquiries = inquiryCount();
    expectError(await result('forged-payment-result'), 400, 'INVALID_PAYMENT_RESULT');
    assert.equal(inquiryCount(), previousInquiries, 'Reject bad correlation before gateway access');
    assert.deepEqual(await effects(), settled);
  });

  for (const extra of [{ amount: 1 }, { status: 'SUCCEEDED' }, { respCode: '0000' }]) {
    test(`R8: unsigned client field ${Object.keys(extra)[0]} rejected`, async () => {
      const ref = await pendingPayment();
      expectError(
        await api('POST', `${paymentPath}/result`, { body: { resultToken: ref, ...extra } }),
        400,
        'VALIDATION_ERROR',
      );
      assert.equal(gatewayCalls.length, 0);
      await assertPending();
    });
  }

  for (const count of [1, 30]) {
    test(`R5: owner saves ${count} distinct booking-owned previews`, async () => {
      const ids = previewIds.slice(0, count);
      const response = await api('PUT', `${galleryPath}/selection`, { body: { previewIds: ids } });
      expectStatus(response, 200);
      assert.deepEqual(response.data, { selection: { previewIds: ids, limit: 30 } });
      assert.deepEqual(await selection(), ids);
    });
  }

  for (const [name, ids] of [
    ['empty', []],
    ['31 previews', previewIds],
    ['duplicates', [previewIds[0], previewIds[0]]],
    ['foreign', ['foreign-preview']],
  ]) {
    test(`R5: ${name} selection rejected without replacing previous selection`, async () => {
      await pool.query(
        'INSERT INTO photo_selections (booking_id, preview_id, sort_order) VALUES ($1, $2, 0)',
        ['GS-gallery', previewIds[0]],
      );
      expectError(
        await api('PUT', `${galleryPath}/selection`, { body: { previewIds: ids } }),
        400,
        'VALIDATION_ERROR',
        'previewIds',
      );
      assert.deepEqual(await selection(), [previewIds[0]]);
    });
  }

  for (const [name, status, paymentStatus, pending] of [
    ['balance pending', 'CONFIRMED', 'DEPOSIT_PAID', true],
    ['fully paid', 'CONFIRMED', 'PAID'],
    ['pending deposit', 'PENDING_DEPOSIT', 'UNPAID'],
    ['cancelled', 'CANCELLED', 'DEPOSIT_PAID'],
    ['completed', 'COMPLETED', 'PAID'],
  ]) {
    test(`R5: selection forbidden when ${name}`, async () => {
      await pool.query('UPDATE bookings SET status = $1, payment_status = $2 WHERE id = $3', [
        status,
        paymentStatus,
        'GS-gallery',
      ]);
      if (pending)
        await pendingPayment({ bookingId: 'GS-gallery', kind: 'BALANCE', amount: 1260000 });
      await pool.query('INSERT INTO photo_selections (booking_id, preview_id) VALUES ($1, $2)', [
        'GS-gallery',
        previewIds[1],
      ]);
      const previous = await businessSnapshot();
      expectError(
        await api('PUT', `${galleryPath}/selection`, { body: { previewIds: [previewIds[0]] } }),
        409,
        'SELECTION_NOT_ALLOWED',
      );
      assert.deepEqual(await selection(), [previewIds[1]]);
      assert.deepEqual(await businessSnapshot(), previous);
    });
  }

  for (const reason of ['shoot not finished', 'no saved selection']) {
    test(`R6: balance disallowed with ${reason}`, async () => {
      if (reason === 'shoot not finished') {
        await pool.query(
          "UPDATE booking_segments SET start_at = start_at + INTERVAL '4 days', end_at = end_at + INTERVAL '4 days' WHERE booking_id = $1",
          ['GS-gallery'],
        );
        await pool.query('INSERT INTO photo_selections (booking_id, preview_id) VALUES ($1, $2)', [
          'GS-gallery',
          previewIds[0],
        ]);
      }
      expectError(
        await api('POST', `${galleryPath}/payments`, { body: { kind: 'BALANCE' } }),
        409,
        'PAYMENT_NOT_ALLOWED',
      );
      assert.equal((await effects('GS-gallery')).payments.length, 0);
      assert.equal(gatewayCalls.length, 0);
    });
  }

  test('R6: completed shoot and selection permit server-derived balance attempt', async () => {
    await pool.query('INSERT INTO photo_selections (booking_id, preview_id) VALUES ($1, $2)', [
      'GS-gallery',
      previewIds[0],
    ]);
    const response = await api('POST', `${galleryPath}/payments`, { body: { kind: 'BALANCE' } });
    expectStatus(response, 201);
    assert.equal(response.data.payment.amount, 1260000);
    assert.equal(response.data.payment.kind, 'BALANCE');
    assert.equal(response.data.payment.status, 'PENDING');
    assert.equal((await effects('GS-gallery')).payments[0].amount, 1260000);
    assert.equal(gatewayCalls.length, 1);
  });

  test('R6/R8: verified concurrent balance settlement and replay mark PAID without new jobs or reminders', async () => {
    await pool.query('INSERT INTO photo_selections (booking_id, preview_id) VALUES ($1, $2)', [
      'GS-gallery',
      previewIds[0],
    ]);
    const ref = await pendingPayment({ bookingId: 'GS-gallery', kind: 'BALANCE', amount: 1260000 });
    const beforeState = await effects('GS-gallery');
    const responses = await Promise.all([result(ref), result(ref)]);
    for (const response of responses) {
      expectStatus(response, 200);
      assert.equal(response.data.payment.status, 'SUCCEEDED');
      assert.equal(response.data.booking.status, 'CONFIRMED');
      assert.equal(response.data.booking.paymentStatus, 'PAID');
    }
    assert.equal(inquiryCount(), responses.length);
    const settled = await effects('GS-gallery');
    assert.equal(settled.payments.length, 1);
    assert.equal(settled.payments[0].status, 'SUCCEEDED');
    assert.deepEqual(settled.jobs, beforeState.jobs);
    assert.deepEqual(settled.reminders, beforeState.reminders);
    assert.deepEqual(await bookingState('GS-gallery'), {
      status: 'CONFIRMED',
      payment_status: 'PAID',
    });
    expectStatus(await result(ref), 200);
    assert.equal(inquiryCount(), responses.length + 1);
    assert.deepEqual(await effects('GS-gallery'), settled);
  });

  for (const [name, status, paymentStatus, url] of [
    ['unconfirmed', 'PENDING_DEPOSIT', 'PAID', '/assets/graduation.svg'],
    ['unpaid', 'CONFIRMED', 'DEPOSIT_PAID', '/assets/graduation.svg'],
    ['no final URL', 'CONFIRMED', 'PAID', null],
  ]) {
    test(`R6: delivery rejected when ${name}`, async () => {
      await pool.query(
        'UPDATE bookings SET status = $1, payment_status = $2, final_file_url = $3 WHERE id = $4',
        [status, paymentStatus, url, 'GS-gallery'],
      );
      const previous = await bookingState('GS-gallery');
      expectError(await api('POST', `${galleryPath}/receive`), 409, 'DELIVERY_NOT_READY');
      assert.deepEqual(await bookingState('GS-gallery'), previous);
    });
  }

  test('R6: owner receive completes linked booking and conversation; concurrent replay is safe', async () => {
    await insertConversation({
      id: 'conv-delivery',
      customerId: 'u-linh',
      status: 'SCHEDULED',
      bookingId: 'GS-gallery',
    });
    await pool.query(
      "UPDATE bookings SET conversation_id = $1, payment_status = 'PAID', final_file_url = $2 WHERE id = $3",
      ['conv-delivery', '/assets/graduation.svg', 'GS-gallery'],
    );
    const beforeState = await effects('GS-gallery');
    const first = await api('POST', `${galleryPath}/receive`);
    expectStatus(first, 200);
    assert.equal(first.data.booking.status, 'COMPLETED');
    assert.equal(first.data.booking.paymentStatus, 'PAID');
    assert.equal(first.data.booking.finalFileUrl, '/assets/graduation.svg');
    for (const response of await Promise.all([
      api('POST', `${galleryPath}/receive`),
      api('POST', `${galleryPath}/receive`),
    ])) {
      expectStatus(response, 200);
      assert.deepEqual(response.data, first.data);
    }
    assert.equal((await bookingState('GS-gallery')).status, 'COMPLETED');
    assert.equal(
      (await pool.query('SELECT status FROM conversations WHERE id = $1', ['conv-delivery']))
        .rows[0].status,
      'COMPLETED',
    );
    assert.deepEqual(await effects('GS-gallery'), beforeState);
  });

  const protectedRoutes = [
    ['POST', '/api/bookings/GS-deposit/payments', { kind: 'DEPOSIT' }, 'tuan'],
    ['GET', paymentPath, undefined, 'tuan'],
    ['POST', `${paymentPath}/result`, { resultToken: 'ignored' }, 'tuan'],
    ['GET', '/api/jobs', undefined, 'linh'],
    ['PATCH', '/api/jobs/job-gallery', { status: 'DONE' }, 'linh'],
    ['POST', `${galleryPath}/previews`, undefined, 'linh'],
    ['GET', `${galleryPath}/previews`, undefined, 'thao'],
    ['GET', `${galleryPath}/previews/preview-1/file`, undefined, 'thao'],
    ['PUT', `${galleryPath}/selection`, { previewIds: ['preview-1'] }, 'tuan'],
    ['POST', `${galleryPath}/receive`, undefined, 'tuan'],
  ];
  for (const [method, route, body, wrongRole] of protectedRoutes) {
    test(`S4: missing token gets 401: ${method} ${route}`, async () => {
      const ref = await pendingPayment();
      const previous = await businessSnapshot();
      const requestBody = route.endsWith('/result') ? { resultToken: ref } : body;
      const form =
        method === 'POST' && route.endsWith('/previews')
          ? uploadForm(SAMPLE_PNG_BUFFER)
          : undefined;
      expectError(
        await api(method, route, { user: null, body: requestBody, form }),
        401,
        'UNAUTHENTICATED',
      );
      assert.equal(gatewayCalls.length, 0);
      assert.deepEqual(await businessSnapshot(), previous);
    });
    test(`S4: wrong role gets 403: ${method} ${route}`, async () => {
      const ref = await pendingPayment();
      const previous = await businessSnapshot();
      const requestBody = route.endsWith('/result') ? { resultToken: ref } : body;
      const form =
        method === 'POST' && route.endsWith('/previews')
          ? uploadForm(SAMPLE_PNG_BUFFER)
          : undefined;
      expectError(
        await api(method, route, { user: wrongRole, body: requestBody, form }),
        403,
        'FORBIDDEN',
      );
      assert.equal(gatewayCalls.length, 0);
      assert.deepEqual(await businessSnapshot(), previous);
    });
  }

  for (const [user, method, route, body] of [
    ['customer2', 'GET', paymentPath],
    ['customer2', 'POST', `${paymentPath}/result`, { resultToken: 'ownedInvoice' }],
    ['customer2', 'POST', '/api/bookings/GS-deposit/payments', { kind: 'DEPOSIT' }],
    ['customer2', 'GET', `${galleryPath}/previews`],
    ['customer2', 'GET', `${galleryPath}/previews/preview-1/file`],
    ['customer2', 'PUT', `${galleryPath}/selection`, { previewIds: ['preview-1'] }],
    ['customer2', 'POST', `${galleryPath}/receive`],
    ['staff3', 'GET', `${galleryPath}/previews`],
    ['staff3', 'GET', `${galleryPath}/previews/preview-1/file`],
    ['staff3', 'PATCH', '/api/jobs/job-gallery', { status: 'DONE' }],
  ]) {
    test(`S4: ${user} foreign resource concealed: ${method} ${route}`, async () => {
      const ref = await pendingPayment();
      const previous = await businessSnapshot();
      const requestBody = route.endsWith('/result') ? { resultToken: ref } : body;
      expectError(await api(method, route, { user, body: requestBody }), 404, 'NOT_FOUND');
      assert.deepEqual(await businessSnapshot(), previous);
      assert.equal(gatewayCalls.length, 0);
      await assertPending();
      assert.equal(
        (await pool.query('SELECT status FROM jobs WHERE id = $1', ['job-gallery'])).rows[0].status,
        'ASSIGNED',
      );
      assert.deepEqual(await selection(), []);
    });
  }

  test('S4: staff3 upload rejected before any persistence', async () => {
    const previous = await fileSnapshot();
    expectError(
      await api('POST', `${galleryPath}/previews`, {
        user: 'staff3',
        form: uploadForm(SAMPLE_PNG_BUFFER),
      }),
      404,
      'NOT_FOUND',
    );
    assert.deepEqual(await fileSnapshot(), previous);
  });

  test('S4: owner can read a pending payment without triggering settlement', async () => {
    await pendingPayment();
    const response = await api('GET', paymentPath);
    expectStatus(response, 200);
    assert.deepEqual(response.data, {
      payment: {
        id: 'pay-fixture',
        bookingId: 'GS-deposit',
        kind: 'DEPOSIT',
        amount: 540000,
        status: 'PENDING',
        failureReason: null,
      },
    });
    assert.equal(gatewayCalls.length, 0);
    await assertPending();
  });

  test('S4: a foreign preview cannot be retrieved through an owned booking path', async () => {
    expectError(await api('GET', `${galleryPath}/previews/foreign-preview/file`), 404, 'NOT_FOUND');
  });

  const jpeg = Buffer.from(
    '/9j/4AAQSkZJRgABAgAAAQABAAD//gAPTGF2YzYzLjEuMTAyAP/bAEMACAQEBAQEBQUFBQUFBgYGBgYGBgYGBgYGBgYGBgcHBwgICAcHBwYGBwcICAgICQkJCAgICAkJCgoKDAwLCw4ODhERFP/EAEsAAQEAAAAAAAAAAAAAAAAAAAAHAQEAAAAAAAAAAAAAAAAAAAAAEAEAAAAAAAAAAAAAAAAAAAAAEQEAAAAAAAAAAAAAAAAAAAAA/8AAEQgAAgACAwEiAAIRAAMRAP/aAAwDAQACEQMRAD8Av4AP/9k=',
    'base64',
  );
  const webp = Buffer.from('UklGRiIAAABXRUJQVlA4IBYAAAAwAQCdASoBAAEADsD+JaQAA3AAAAAA', 'base64');
  const fiveMiB = Buffer.alloc(5 * 1024 * 1024);
  SAMPLE_PNG_BUFFER.copy(fiveMiB);
  for (const [name, bytes, mime, extension] of [
    ['PNG', SAMPLE_PNG_BUFFER, 'image/png', 'png'],
    ['JPEG', jpeg, 'image/jpeg', 'jpg'],
    ['WebP', webp, 'image/webp', 'webp'],
    ['exactly 5 MiB', fiveMiB, 'image/png', 'png'],
  ]) {
    test(`S5: ${name} upload stored by UUID with matching bytes, metadata and private retrieval`, async () => {
      const previous = await fileSnapshot();
      const response = await api('POST', `${galleryPath}/previews`, {
        user: 'tuan',
        form: uploadForm(bytes, mime, '../../index.js'),
      });
      expectStatus(response, 201);
      const preview = response.data.preview;
      assert.deepEqual(Object.keys(preview).sort(), ['alt', 'id', 'url']);
      assert.equal(preview.url, `${galleryPath}/previews/${preview.id}/file`);
      assert.equal(preview.alt, 'Ảnh xem trước tốt nghiệp');
      const row = (await pool.query('SELECT * FROM previews WHERE id = $1', [preview.id])).rows[0];
      assert.match(
        row.storage_key,
        new RegExp(
          `^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\\.${extension}$`,
          'i',
        ),
      );
      assert.equal(row.mime_type, mime);
      assert.equal(row.size_bytes, bytes.length);
      const stored = await fileSnapshot();
      assert.equal(stored.previews.length, previous.previews.length + 1);
      assert.deepEqual(
        stored.previews.filter((previewRow) => previewRow.id !== preview.id),
        previous.previews,
      );
      assert.equal(path.dirname(path.resolve(uploadDir, row.storage_key)), uploadDir);
      assert.deepEqual(await fs.readFile(path.join(uploadDir, row.storage_key)), bytes);
      assert.deepEqual(
        (await fs.readdir(uploadDir)).sort(),
        [...previous.files, row.storage_key].sort(),
      );
      for (const user of ['linh', 'tuan']) {
        const retrieved = await api('GET', preview.url, { user });
        expectStatus(retrieved, 200);
        assert.equal(retrieved.headers.get('content-type'), mime);
        assert.equal(retrieved.headers.get('cache-control'), 'private, no-store');
        assert.deepEqual(retrieved.bytes, bytes);
      }
    });
  }

  for (const [name, bytes, mime, status, code] of [
    [
      'larger than 5 MiB',
      Buffer.concat([fiveMiB, Buffer.from([0])]),
      'image/png',
      413,
      'UPLOAD_TOO_LARGE',
    ],
    [
      'HTML disguised as PNG',
      Buffer.from('<html><script>alert(1)</script></html>'),
      'image/png',
      400,
      'VALIDATION_ERROR',
    ],
    ['missing file', undefined, 'image/png', 400, 'VALIDATION_ERROR'],
    ['empty file', Buffer.alloc(0), 'image/png', 400, 'VALIDATION_ERROR'],
    ['MIME mismatch', SAMPLE_PNG_BUFFER, 'image/jpeg', 400, 'VALIDATION_ERROR'],
  ]) {
    test(`S5: ${name} rejected without database rows or orphaned files`, async () => {
      const previous = await businessSnapshot();
      const response = await api('POST', `${galleryPath}/previews`, {
        user: 'tuan',
        form: uploadForm(bytes, mime),
      });
      expectError(response, status, code, status === 400 ? 'file' : undefined);
      assert.deepEqual(await businessSnapshot(), previous);
    });
  }

  test('S5: assigned staff cannot upload to a non-confirmed booking', async () => {
    await pool.query("UPDATE bookings SET status = 'CANCELLED' WHERE id = $1", ['GS-gallery']);
    const previous = await fileSnapshot();
    expectError(
      await api('POST', `${galleryPath}/previews`, {
        user: 'tuan',
        form: uploadForm(SAMPLE_PNG_BUFFER),
      }),
      409,
      'UPLOAD_NOT_ALLOWED',
    );
    assert.deepEqual(await fileSnapshot(), previous);
  });

  test('R5: owner gallery lists previews in insertion order and saved selection', async () => {
    await pool.query('INSERT INTO photo_selections (booking_id, preview_id) VALUES ($1, $2)', [
      'GS-gallery',
      previewIds[0],
    ]);
    const response = await api('GET', `${galleryPath}/previews`);
    expectStatus(response, 200);
    assert.deepEqual(
      response.data.items.map((preview) => preview.id),
      previewIds,
    );
    assert.deepEqual(response.data.selection, { previewIds: [previewIds[0]], limit: 30 });
  });

  for (const [name, respCode, status] of [
    ['success', '0000', 'SUCCEEDED'],
    ['decline', '4005', 'FAILED'],
    ['cancellation', '0003', 'FAILED'],
  ]) {
    test(`R8: matching verified ${name} replay performs fresh inquiry and is idempotent`, async () => {
      const ref = await pendingPayment();
      responseOverrides = { respCode };
      await expectResult(await result(ref), { status });
      const previous = await businessSnapshot();
      await expectResult(await result(ref), { status });
      assert.equal(inquiryCount(), 2);
      assert.deepEqual(await businessSnapshot(), previous);
    });

    test(`R8: signed 2002 replay preserves a settled ${name} without terminal conflict`, async () => {
      const ref = await pendingPayment();
      responseOverrides = { respCode };
      await expectResult(await result(ref), { status });
      const previous = await businessSnapshot();
      responseOverrides = {
        respCode: '2002',
        merchantID: null,
        invoiceNo: '',
        currencyCode: null,
        amount: 0,
      };
      await expectResult(await result(ref), { status });
      assert.equal(inquiryCount(), 2);
      assert.deepEqual(await businessSnapshot(), previous);
    });
  }

  for (const [first, contradictory] of [
    ['0000', '4005'],
    ['0000', '0003'],
    ['4005', '0000'],
    ['0003', '0000'],
    ['4005', '0003'],
    ['0003', '4005'],
  ]) {
    test(`R8: verified terminal contradiction ${first} then ${contradictory} returns 409 without effects`, async () => {
      const ref = await pendingPayment();
      responseOverrides = { respCode: first };
      await expectResult(await result(ref), { status: first === '0000' ? 'SUCCEEDED' : 'FAILED' });
      const previous = await businessSnapshot();
      responseOverrides = { respCode: contradictory };
      expectError(await result(ref), 409, 'PAYMENT_ALREADY_SETTLED');
      assert.equal(inquiryCount(), 2);
      assert.deepEqual(await businessSnapshot(), previous);
    });
  }

  for (const [name, overrides, tampered] of [
    ['signature', {}, true],
    ['merchant', { merchantID: 'OTHER' }],
    ['invoice', { invoiceNo: 'OTHER' }],
    ['currency', { currencyCode: 'USD' }],
    ['amount', { amount: 1 }],
  ]) {
    test(`R8: settled replay still rejects invalid ${name} evidence`, async () => {
      const ref = await pendingPayment();
      await expectResult(await result(ref), { status: 'SUCCEEDED' });
      const previous = await businessSnapshot();
      responseOverrides = overrides;
      tamperSignature = Boolean(tampered);
      expectError(await result(ref), 400, 'INVALID_PAYMENT_RESULT');
      assert.equal(inquiryCount(), 2);
      assert.deepEqual(await businessSnapshot(), previous);
    });
  }

  for (const [user, status, code] of [
    [null, 401, 'UNAUTHENTICATED'],
    ['tuan', 403, 'FORBIDDEN'],
    ['customer2', 404, 'NOT_FOUND'],
  ]) {
    test(`S4/R8: ${user ?? 'unauthenticated'} cannot replay Linh's settled invoice`, async () => {
      const ref = await pendingPayment();
      await expectResult(await result(ref), { status: 'SUCCEEDED' });
      const previous = await businessSnapshot();
      expectError(await result(ref, 'pay-fixture', user), status, code);
      assert.equal(
        inquiryCount(),
        1,
        'Authorization must precede inquiry even on settled attempts',
      );
      assert.deepEqual(await businessSnapshot(), previous);
    });
  }

  test('R8: inconclusive 2002 can later settle from verified success with the same correlation value', async () => {
    const ref = await pendingPayment();
    responseOverrides = {
      respCode: '2002',
      merchantID: null,
      invoiceNo: '',
      currencyCode: null,
      amount: 0,
    };
    await expectResult(await result(ref), { status: 'PENDING' });
    await assertPending();
    responseOverrides = {};
    await expectResult(await result(ref), { status: 'SUCCEEDED' });
    assert.equal(inquiryCount(), 2);
    await assertDepositEffects();
  });

  for (const resource of ['staff', 'room']) {
    test(`R4: settlement independently rechecks overlapping ${resource}`, async () => {
      const ref = await pendingPayment();
      await insertRoom({ id: 'room-c', name: 'Phòng C' });
      await insertBooking({
        id: 'GS-conflict',
        customerId: 'u-customer2',
        status: 'CONFIRMED',
        paymentStatus: 'DEPOSIT_PAID',
        segments: [
          {
            ...segments[1],
            staffId: resource === 'staff' ? 'u-tuan' : 'u-staff3',
            roomId: resource === 'room' ? 'room-b' : 'room-c',
          },
        ],
      });
      await expectResult(await result(ref), { status: 'FAILED' });
      assert.deepEqual(await bookingState(), {
        status: 'PENDING_DEPOSIT',
        payment_status: 'UNPAID',
      });
      assert.equal((await effects()).jobs.length, 0);
      assert.equal((await effects()).reminders.length, 0);
      const previous = await businessSnapshot();
      // The provider still reports success; local rejection is not a contradictory provider outcome.
      await expectResult(await result(ref), { status: 'FAILED' });
      assert.equal(inquiryCount(), 2);
      assert.deepEqual(await businessSnapshot(), previous);
    });
  }

  test('R4: changed server price determines deposit; client cannot supply amount', async () => {
    await pool.query(
      'UPDATE bookings SET total_vnd = $1, deposit_vnd = $2, balance_vnd = $3 WHERE id = $4',
      [1900000, 570000, 1330000, 'GS-deposit'],
    );
    const previous = await businessSnapshot();
    expectError(
      await api('POST', '/api/bookings/GS-deposit/payments', {
        body: { kind: 'DEPOSIT', amount: 1 },
      }),
      400,
      'VALIDATION_ERROR',
    );
    assert.equal(gatewayCalls.length, 0);
    assert.deepEqual(await businessSnapshot(), previous);
    const response = await api('POST', '/api/bookings/GS-deposit/payments', {
      body: { kind: 'DEPOSIT' },
    });
    expectStatus(response, 201);
    assert.equal(response.data.payment.amount, 570000);
    assert.equal((await effects()).payments[0].amount, 570000);
    assert.equal(gatewayCalls[0].request.amount, 570000);
  });

  test('R4: duplicate pending deposit rejected without another checkout or invoice', async () => {
    await pendingPayment();
    const previous = await businessSnapshot();
    expectError(
      await api('POST', '/api/bookings/GS-deposit/payments', { body: { kind: 'DEPOSIT' } }),
      409,
      'PAYMENT_PENDING',
    );
    assert.equal(gatewayCalls.length, 0);
    assert.deepEqual(await businessSnapshot(), previous);
  });

  test('R4/R8: verified failed attempt allows a new attempt with a distinct persisted invoice', async () => {
    const first = await pendingPayment();
    responseOverrides = { respCode: '4005' };
    await expectResult(await result(first), { status: 'FAILED' });
    const response = await api('POST', '/api/bookings/GS-deposit/payments', {
      body: { kind: 'DEPOSIT' },
    });
    expectStatus(response, 201);
    assert.equal(response.data.payment.status, 'PENDING');
    assert.notEqual(response.data.payment.id, 'pay-fixture');
    const state = await effects();
    assert.equal(state.payments.length, 2);
    const next = state.payments.find((payment) => payment.id === response.data.payment.id);
    assert.match(next.provider_ref, /^[a-zA-Z0-9]{1,50}$/);
    assert.notEqual(next.provider_ref, first);
    assert.equal(state.jobs.length, 0);
    assert.equal(state.reminders.length, 0);
  });

  for (const [status, paymentStatus] of [
    ['CONFIRMED', 'DEPOSIT_PAID'],
    ['CANCELLED', 'UNPAID'],
    ['COMPLETED', 'PAID'],
  ]) {
    test(`R4: deposit not allowed for ${status}/${paymentStatus}`, async () => {
      await pool.query('UPDATE bookings SET status = $1, payment_status = $2 WHERE id = $3', [
        status,
        paymentStatus,
        'GS-deposit',
      ]);
      const previous = await businessSnapshot();
      expectError(
        await api('POST', '/api/bookings/GS-deposit/payments', { body: { kind: 'DEPOSIT' } }),
        409,
        'PAYMENT_NOT_ALLOWED',
      );
      assert.equal(gatewayCalls.length, 0);
      assert.deepEqual(await businessSnapshot(), previous);
    });
  }

  test('R5: saving a new selection replaces old IDs and preserves requested order', async () => {
    await pool.query('INSERT INTO photo_selections (booking_id, preview_id) VALUES ($1, $2)', [
      'GS-gallery',
      previewIds[0],
    ]);
    const ids = [previewIds[2], previewIds[1]];
    const response = await api('PUT', `${galleryPath}/selection`, { body: { previewIds: ids } });
    expectStatus(response, 200);
    assert.deepEqual(response.data, { selection: { previewIds: ids, limit: 30 } });
    assert.deepEqual(await selection(), ids);
  });

  test('R5: unknown preview selection rejected without losing the saved selection', async () => {
    await pool.query('INSERT INTO photo_selections (booking_id, preview_id) VALUES ($1, $2)', [
      'GS-gallery',
      previewIds[0],
    ]);
    const previous = await businessSnapshot();
    expectError(
      await api('PUT', `${galleryPath}/selection`, { body: { previewIds: ['missing-preview'] } }),
      400,
      'VALIDATION_ERROR',
      'previewIds',
    );
    assert.deepEqual(await businessSnapshot(), previous);
  });

  for (const reason of ['shoot moved into future', 'selection removed']) {
    test(`R6: balance settlement rechecks ${reason}`, async () => {
      await pool.query('INSERT INTO photo_selections (booking_id, preview_id) VALUES ($1, $2)', [
        'GS-gallery',
        previewIds[0],
      ]);
      const ref = await pendingPayment({
        bookingId: 'GS-gallery',
        kind: 'BALANCE',
        amount: 1260000,
      });
      if (reason === 'shoot moved into future') {
        await pool.query(
          "UPDATE booking_segments SET start_at = start_at + INTERVAL '4 days', end_at = end_at + INTERVAL '4 days' WHERE booking_id = $1",
          ['GS-gallery'],
        );
      } else {
        await pool.query('DELETE FROM photo_selections WHERE booking_id = $1', ['GS-gallery']);
      }
      const previous = await bookingState('GS-gallery');
      const existing = await effects('GS-gallery');
      await expectResult(await result(ref), {
        bookingId: 'GS-gallery',
        status: 'FAILED',
        kind: 'BALANCE',
        amount: 1260000,
      });
      assert.deepEqual(await bookingState('GS-gallery'), previous);
      assert.deepEqual((await effects('GS-gallery')).jobs, existing.jobs);
      assert.deepEqual((await effects('GS-gallery')).reminders, existing.reminders);
    });
  }

  test('R6: receive and replay work without a linked conversation', async () => {
    await pool.query(
      "UPDATE bookings SET payment_status = 'PAID', final_file_url = $1 WHERE id = $2",
      ['/assets/graduation.svg', 'GS-gallery'],
    );
    const first = await api('POST', `${galleryPath}/receive`);
    expectStatus(first, 200);
    assert.deepEqual(Object.keys(first.data), ['booking']);
    assert.equal(first.data.booking.conversationId, null);
    assert.equal(first.data.booking.status, 'COMPLETED');
    const previous = await businessSnapshot();
    const replay = await api('POST', `${galleryPath}/receive`);
    expectStatus(replay, 200);
    assert.deepEqual(replay.data, first.data);
    assert.deepEqual(await businessSnapshot(), previous);
    assert.equal((await pool.query('SELECT * FROM conversations')).rowCount, 0);
  });

  for (const [method, route, body] of [
    ['GET', '/api/payments/missing-payment'],
    ['POST', '/api/payments/missing-payment/result', { resultToken: 'unknownInvoice' }],
    ['GET', `${galleryPath}/previews/missing-preview/file`],
  ]) {
    test(`S4: missing resource returns 404: ${method} ${route}`, async () => {
      const previous = await businessSnapshot();
      expectError(await api(method, route, { body }), 404, 'NOT_FOUND');
      assert.equal(gatewayCalls.length, 0);
      assert.deepEqual(await businessSnapshot(), previous);
    });
  }

  test('S4: assigned staff can list the gallery with an empty selection', async () => {
    const response = await api('GET', `${galleryPath}/previews`, { user: 'tuan' });
    expectStatus(response, 200);
    assert.deepEqual(
      response.data.items.map((preview) => preview.id),
      previewIds,
    );
    assert.deepEqual(response.data.selection, { previewIds: [], limit: 30 });
  });

  for (const name of ['wrong multipart field', 'multiple files', 'unsupported MIME']) {
    test(`S5: ${name} rejected with no file changes or other business effects`, async () => {
      const form = new FormData();
      const field = name === 'wrong multipart field' ? 'photo' : 'file';
      form.append(
        field,
        new Blob([SAMPLE_PNG_BUFFER], {
          type: name === 'unsupported MIME' ? 'text/html' : 'image/png',
        }),
        'preview.png',
      );
      if (name === 'multiple files')
        form.append('file', new Blob([SAMPLE_PNG_BUFFER], { type: 'image/png' }), 'other.png');
      const previous = await businessSnapshot();
      expectError(
        await api('POST', `${galleryPath}/previews`, { user: 'tuan', form }),
        400,
        'VALIDATION_ERROR',
        'file',
      );
      assert.deepEqual(await businessSnapshot(), previous);
    });
  }
});
