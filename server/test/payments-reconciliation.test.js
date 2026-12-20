import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { after, afterEach, before, beforeEach, describe, test } from 'node:test';
import jwt from 'jsonwebtoken';

// Refuse the ordinary application database before importing any application modules.
const databaseUrl = new URL(process.env.DATABASE_URL);
assert.ok(['localhost', '127.0.0.1'].includes(databaseUrl.hostname));
assert.match(databaseUrl.pathname, /^\/gradstudio_(?:test|http_red_test_[a-z0-9_]+)$/);
const uploadDir = await fs.mkdtemp(path.join(os.tmpdir(), 'gradstudio-reconciliation-red-'));
const merchantId = 'RECONCILIATIONTEST';
const merchantSecret = 'synthetic-reconciliation-merchant-secret';
Object.assign(process.env, {
  JWT_SECRET: 'synthetic-reconciliation-app-secret',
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
let responseCode = '0000';
let gatewayCalls = [];
let transportErrors = [];
let server;
let tokens;

// Replace only external transport. HTTP, middleware, adapter and PostgreSQL remain real.
globalThis.fetch = async (input, options) => {
  try {
    const url = String(input);
    assert.ok([`${gatewayBase}paymentToken`, `${gatewayBase}paymentInquiry`].includes(url));
    assert.equal(options.method, 'POST');
    const request = jwt.verify(JSON.parse(options.body).payload, merchantSecret, {
      algorithms: ['HS256'],
    });
    assert.equal(request.merchantID, merchantId);
    const attempt = (
      await pool.query('SELECT * FROM payments WHERE provider_ref = $1', [request.invoiceNo])
    ).rows[0];
    assert.ok(attempt, 'Every gateway request must reference an already persisted attempt');
    const endpoint = url.slice(gatewayBase.length);
    gatewayCalls.push({ endpoint, request });
    let response;
    if (endpoint === 'paymentToken') {
      assert.equal(request.amount, attempt.amount);
      assert.equal(request.currencyCode, 'VND');
      response = {
        respCode: '0000',
        paymentToken: 'synthetic-reconciliation-checkout',
        webPaymentUrl:
          'https://sandbox-pgw-ui.2c2p.com/payment/4.5/#/token/synthetic-reconciliation-checkout',
      };
    } else {
      assert.deepEqual(Object.keys(request).sort(), ['invoiceNo', 'merchantID']);
      response =
        responseCode === '2002'
          ? { respCode: '2002', merchantID: null, invoiceNo: '', currencyCode: null, amount: 0 }
          : {
              respCode: responseCode,
              merchantID: merchantId,
              invoiceNo: attempt.provider_ref,
              currencyCode: 'VND',
              amount: attempt.amount,
            };
    }
    return Response.json({
      payload: jwt.sign(response, merchantSecret, { algorithm: 'HS256', noTimestamp: true }),
    });
  } catch (error) {
    // Never mistake a broken synthetic transport for successful rejection by the application.
    transportErrors.push(error.message);
    throw error;
  }
};

const { env } = await import('../src/config/env.js');
const { pool, withTransaction } = await import('../src/db/pool.js');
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

const bookingId = 'reconciliation-booking';
const rivalId = 'reconciliation-rival';
const shoot = {
  kind: 'SHOOT',
  startAt: '2026-10-24T14:00:00+07:00',
  endAt: '2026-10-24T16:00:00+07:00',
  staffId: 'reconciliation-staff',
  roomId: 'reconciliation-room',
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

function expectError(response, status, code) {
  assert.equal(response.status, status, JSON.stringify(response.data));
  assert.deepEqual(Object.keys(response.data), ['error']);
  assert.deepEqual(Object.keys(response.data.error).sort(), ['code', 'fields', 'message']);
  assert.equal(response.data.error.code, code);
  assert.equal(typeof response.data.error.message, 'string');
  assert.deepEqual(response.data.error.fields, {});
}

function checkoutCount() {
  return gatewayCalls.filter((call) => call.endpoint === 'paymentToken').length;
}

function inquiryCount() {
  return gatewayCalls.filter((call) => call.endpoint === 'paymentInquiry').length;
}

async function payment(id) {
  return (await pool.query('SELECT * FROM payments WHERE id = $1', [id])).rows[0];
}

async function createAttempt(kind, id = bookingId) {
  const response = await api('POST', `/api/bookings/${id}/payments`, { body: { kind } });
  assert.equal(response.status, 201, JSON.stringify(response.data));
  assert.deepEqual(Object.keys(response.data).sort(), ['checkoutUrl', 'payment']);
  const attempt = await payment(response.data.payment.id);
  assert.deepEqual(response.data.payment, {
    id: attempt.id,
    bookingId: id,
    kind,
    amount: kind === 'DEPOSIT' ? 540000 : 1260000,
    status: 'PENDING',
    failureReason: null,
  });
  assert.match(attempt.provider_ref, /^[a-zA-Z0-9]{1,50}$/);
  assert.equal(new URL(response.data.checkoutUrl).origin, 'https://sandbox-pgw-ui.2c2p.com');
  return attempt;
}

async function result(attempt, { user = 'owner', token = attempt.provider_ref } = {}) {
  return api('POST', `/api/payments/${attempt.id}/result`, {
    user,
    body: { resultToken: token },
  });
}

async function snapshot() {
  const files = (await fs.readdir(uploadDir)).sort();
  return {
    bookings: (await pool.query('SELECT * FROM bookings ORDER BY id')).rows,
    segments: (await pool.query('SELECT * FROM booking_segments ORDER BY id')).rows,
    // Include hold/evidence explicitly, without prohibiting separate future inquiry audit metadata.
    payments: (
      await pool.query(
        `SELECT id, booking_id, kind, amount, status, failure_reason, provider, provider_ref,
                settled_at, created_at,
                provider_payload->'settlementEvidence' AS settlement_evidence,
                provider_payload->'reconciliationRequired' AS reconciliation_required,
                provider_payload->>'checkoutUrl' AS checkout_url
         FROM payments ORDER BY id`,
      )
    ).rows,
    counters: (await pool.query('SELECT * FROM id_counters ORDER BY name')).rows,
    jobs: (await pool.query('SELECT * FROM jobs ORDER BY id')).rows,
    reminders: (await pool.query('SELECT * FROM reminders ORDER BY id')).rows,
    previews: (await pool.query('SELECT * FROM previews ORDER BY id')).rows,
    selections: (await pool.query('SELECT * FROM photo_selections ORDER BY booking_id, sort_order'))
      .rows,
    conversations: (await pool.query('SELECT * FROM conversations ORDER BY id')).rows,
    messages: (await pool.query('SELECT * FROM conversation_messages ORDER BY id')).rows,
    files,
    contents: await Promise.all(files.map((file) => fs.readFile(path.join(uploadDir, file)))),
  };
}

function withoutPayments(state) {
  const business = { ...state };
  delete business.payments;
  return business;
}

async function assertHold(attempt) {
  const persisted = await payment(attempt.id);
  assert.equal(persisted.status, 'FAILED');
  assert.ok(persisted.settled_at);
  assert.match(persisted.failure_reason, /[À-ỹ]/u);
  assert.equal(persisted.provider_ref, attempt.provider_ref);
  assert.equal(persisted.provider_payload.reconciliationRequired, true);
  assert.deepEqual(persisted.provider_payload.settlementEvidence, {
    paymentId: attempt.id,
    bookingId: attempt.booking_id,
    kind: attempt.kind,
    provider: '2c2p',
    providerRef: attempt.provider_ref,
    amount: attempt.amount,
    status: 'SUCCEEDED',
    responseCode: '0000',
  });
}

async function assertEligible(kind) {
  const booking = (await pool.query('SELECT * FROM bookings WHERE id = $1', [bookingId])).rows[0];
  assert.equal(booking.status, kind === 'DEPOSIT' ? 'PENDING_DEPOSIT' : 'CONFIRMED');
  assert.equal(booking.payment_status, kind === 'DEPOSIT' ? 'UNPAID' : 'DEPOSIT_PAID');
  assert.equal(
    kind === 'DEPOSIT' ? booking.deposit_vnd : booking.balance_vnd,
    kind === 'DEPOSIT' ? 540000 : 1260000,
  );
  if (kind === 'BALANCE') {
    assert.ok(
      (await pool.query('SELECT * FROM photo_selections WHERE booking_id = $1', [bookingId]))
        .rowCount > 0,
    );
    const segments = (
      await pool.query('SELECT end_at FROM booking_segments WHERE booking_id = $1', [bookingId])
    ).rows;
    assert.ok(segments.every((segment) => segment.end_at <= new Date(env.appNow)));
  }
}

async function prepareCharge(kind) {
  if (kind === 'BALANCE') {
    // Build the paid-deposit state through the real settlement endpoint, including jobs/reminder.
    const deposit = await createAttempt('DEPOSIT');
    const settled = await result(deposit);
    assert.equal(settled.status, 200, JSON.stringify(settled.data));
    assert.equal(settled.data.payment.status, 'SUCCEEDED');
    await insertPreview({ id: 'reconciliation-preview', bookingId });
    const saved = await api('PUT', `/api/bookings/${bookingId}/selection`, {
      body: { previewIds: ['reconciliation-preview'] },
    });
    assert.equal(saved.status, 200, JSON.stringify(saved.data));
  }
  return createAttempt(kind);
}

async function changeSelection(present) {
  // Simulate persisted selection loss/restoration, not an invented public delete endpoint.
  await withTransaction(async (client) => {
    await client.query('SELECT id FROM bookings WHERE id = $1 FOR UPDATE', [bookingId]);
    await client.query('DELETE FROM photo_selections WHERE booking_id = $1', [bookingId]);
    if (present) {
      await client.query('INSERT INTO photo_selections (booking_id, preview_id) VALUES ($1, $2)', [
        bookingId,
        'reconciliation-preview',
      ]);
    }
  });
}

async function makeHold(kind, reason = kind === 'DEPOSIT' ? 'staff conflict' : 'amount changed') {
  const attempt = await prepareCharge(kind);
  if (reason.endsWith('conflict')) {
    await insertBooking({
      id: rivalId,
      customerId: 'reconciliation-other',
      status: 'CONFIRMED',
      paymentStatus: 'DEPOSIT_PAID',
      segments: [
        {
          ...shoot,
          staffId: reason === 'room conflict' ? 'reconciliation-staff2' : shoot.staffId,
          roomId: reason === 'staff conflict' ? 'reconciliation-room2' : shoot.roomId,
        },
      ],
    });
  } else if (reason === 'amount changed') {
    // The booking's server-owned outstanding amount changes; the persisted attempt does not.
    if (kind === 'DEPOSIT') {
      await pool.query('UPDATE bookings SET deposit_vnd = deposit_vnd + 1 WHERE id = $1', [
        bookingId,
      ]);
    } else {
      await pool.query('UPDATE bookings SET balance_vnd = balance_vnd + 1 WHERE id = $1', [
        bookingId,
      ]);
    }
  } else if (reason === 'shoot moved') {
    const moved = await api('PATCH', `/api/bookings/${bookingId}/schedule`, {
      user: 'admin',
      body: {
        segments: [
          { ...shoot, startAt: '2026-10-26T14:00:00+07:00', endAt: '2026-10-26T16:00:00+07:00' },
        ],
      },
    });
    assert.equal(moved.status, 200, JSON.stringify(moved.data));
  } else if (reason === 'selection lost') {
    await changeSelection(false);
  } else if (reason === 'cancelled') {
    const cancelled = await api('POST', `/api/bookings/${bookingId}/cancel`, { user: 'admin' });
    assert.equal(cancelled.status, 200, JSON.stringify(cancelled.data));
  } else {
    assert.fail(`Unknown hold fixture reason: ${reason}`);
  }
  const before = await snapshot();
  const failed = await result(attempt);
  assert.equal(failed.status, 200, JSON.stringify(failed.data));
  assert.equal(failed.data.payment.status, 'FAILED');
  assert.deepEqual(withoutPayments(await snapshot()), withoutPayments(before));
  await assertHold(attempt);

  // Restore ordinary eligibility without ever modifying provider evidence or reconciliation flags.
  if (reason.endsWith('conflict')) {
    const released = await api('POST', `/api/bookings/${rivalId}/cancel`, { user: 'admin' });
    assert.equal(released.status, 200, JSON.stringify(released.data));
  } else if (reason === 'amount changed') {
    if (kind === 'DEPOSIT') {
      await pool.query('UPDATE bookings SET deposit_vnd = $1 WHERE id = $2', [
        attempt.amount,
        bookingId,
      ]);
    } else {
      await pool.query('UPDATE bookings SET balance_vnd = $1 WHERE id = $2', [
        attempt.amount,
        bookingId,
      ]);
    }
  } else if (reason === 'shoot moved') {
    const restored = await api('PATCH', `/api/bookings/${bookingId}/schedule`, {
      user: 'admin',
      body: { segments: [shoot] },
    });
    assert.equal(restored.status, 200, JSON.stringify(restored.data));
  } else if (reason === 'selection lost') {
    await changeSelection(true);
  }
  await assertHold(attempt);
  if (reason !== 'cancelled') await assertEligible(kind);
  return attempt;
}

async function assertBlockedRetry(kind, { concurrent = 1 } = {}) {
  const before = await snapshot();
  const checkouts = checkoutCount();
  const responses = await Promise.all(
    Array.from({ length: concurrent }, () =>
      api('POST', `/api/bookings/${bookingId}/payments`, { body: { kind } }),
    ),
  );
  for (const response of responses) {
    expectError(response, 409, 'PAYMENT_NOT_ALLOWED');
    assert.match(response.data.error.message, /đối soát/iu);
  }
  assert.equal(checkoutCount(), checkouts, 'A held retry must not request another checkout');
  // Covers all persisted invoices, attempt/ID allocation, hold/evidence and business/storage effects.
  assert.deepEqual(await snapshot(), before);
}

describe('Stage 7E reconciliation hold HTTP regressions', { concurrency: false }, () => {
  before(async () => {
    assert.equal(env.databaseUrl, databaseUrl.href);
    assert.equal(env.uploadDir, uploadDir);
    assert.equal(
      await fs.realpath(uploadDir),
      path.join(await fs.realpath(os.tmpdir()), path.basename(uploadDir)),
    );
    const identity = (
      await pool.query('SELECT current_database() AS name, current_setting($1) AS version', [
        'server_version',
      ])
    ).rows[0];
    assert.equal(identity.name, databaseUrl.pathname.slice(1));
    assert.match(identity.version, /^17\./);
    console.info(
      `Confirmed disposable reconciliation fixtures: database=${identity.name}; UPLOAD_DIR=${uploadDir}`,
    );
    await resetEmptyDb();
    server = await startTestServer();
  });

  beforeEach(async () => {
    // Both destructive targets were confirmed by the before hook, before this helper is used.
    await resetEmptyDb();
    responseCode = '0000';
    gatewayCalls = [];
    transportErrors = [];
    tokens = {};
    for (const [name, role, staffKinds] of [
      ['owner', 'customer', []],
      ['other', 'customer', []],
      ['admin', 'admin', []],
      ['staff', 'staff', ['SHOOT']],
      ['staff2', 'staff', ['SHOOT']],
    ]) {
      tokens[name] = mintJwt(
        await insertUser({
          id: `reconciliation-${name}`,
          name,
          email: `${name}@reconciliation.test`,
          role,
          staffKinds,
        }),
      );
    }
    await insertSettings();
    await insertCatalogFixture();
    await insertRoom({ id: shoot.roomId, name: 'Phòng giữ chỗ' });
    await insertRoom({ id: 'reconciliation-room2', name: 'Phòng khác' });
    await insertBooking({ id: bookingId, customerId: 'reconciliation-owner', segments: [shoot] });
  });

  afterEach(() => {
    assert.deepEqual(
      transportErrors,
      [],
      'Gateway fixture errors must never count as business RED',
    );
  });

  after(async () => {
    globalThis.fetch = nativeFetch;
    await server?.close();
    await closeDb();
    await fs.rm(uploadDir, { recursive: true, force: true });
  });

  for (const resource of ['staff', 'room']) {
    test(`hold blocks DEPOSIT retry after verified success and ${resource} conflict, even after releasing the resource`, async () => {
      await makeHold('DEPOSIT', `${resource} conflict`);
      await assertBlockedRetry('DEPOSIT');
    });
  }

  for (const [kind, reason] of [
    ['DEPOSIT', 'amount changed'],
    ['BALANCE', 'amount changed'],
    ['BALANCE', 'shoot moved'],
    ['BALANCE', 'selection lost'],
  ]) {
    test(`hold blocks ${kind} retry after ${reason} and restored ordinary eligibility`, async () => {
      await makeHold(kind, reason);
      await assertBlockedRetry(kind);
    });
  }

  for (const kind of ['DEPOSIT', 'BALANCE']) {
    test(`${kind}: cancelled booking keeps verified funds on hold without revival or another checkout`, async () => {
      const held = await makeHold(kind, 'cancelled');
      const before = await snapshot();
      const checkouts = checkoutCount();
      expectError(
        await api('POST', `/api/bookings/${bookingId}/payments`, { body: { kind } }),
        409,
        'PAYMENT_NOT_ALLOWED',
      );
      await assertHold(held);
      assert.equal(checkoutCount(), checkouts);
      assert.deepEqual(await snapshot(), before);
      assert.equal(before.bookings.find((booking) => booking.id === bookingId).status, 'CANCELLED');
    });

    for (const [name, code, outcome] of [
      ['decline', '4005', 'FAILED'],
      ['terminal cancellation', '0003', 'CANCELLED'],
    ]) {
      test(`${kind}: genuine verified ${name} permits an eligible retry with a new invoice`, async () => {
        const first = await prepareCharge(kind);
        const before = await snapshot();
        responseCode = code;
        const failed = await result(first);
        assert.equal(failed.status, 200, JSON.stringify(failed.data));
        assert.equal(failed.data.payment.status, 'FAILED');
        const persisted = await payment(first.id);
        assert.equal(persisted.provider_payload.settlementEvidence.status, outcome);
        assert.equal(persisted.provider_payload.reconciliationRequired, false);
        assert.deepEqual(withoutPayments(await snapshot()), withoutPayments(before));
        await assertEligible(kind);
        const checkouts = checkoutCount();
        const next = await createAttempt(kind);
        assert.notEqual(next.provider_ref, first.provider_ref);
        assert.equal(checkoutCount(), checkouts + 1);
        assert.deepEqual(await payment(first.id), persisted);
      });
    }

    test(`${kind}: six concurrent retries cannot bypass the hold or allocate another invoice`, async () => {
      await makeHold(kind);
      await assertBlockedRetry(kind, { concurrent: 6 });
    });

    test(`${kind}: a later genuine decline cannot hide an older unresolved hold`, async () => {
      await makeHold(kind);
      // Historical/imported attempts can predate the new guard. Do not create this fixture
      // through an endpoint that a correct implementation is required to refuse.
      const id = `historical-${kind.toLowerCase()}`;
      const providerRef = randomUUID().replaceAll('-', '');
      await pool.query(
        `INSERT INTO payments (id, booking_id, kind, amount, status, provider, provider_ref)
         VALUES ($1, $2, $3, $4, 'PENDING', '2c2p', $5)`,
        [id, bookingId, kind, kind === 'DEPOSIT' ? 540000 : 1260000, providerRef],
      );
      responseCode = '4005';
      const declined = await result(await payment(id));
      assert.equal(declined.status, 200, JSON.stringify(declined.data));
      assert.equal((await payment(id)).provider_payload.reconciliationRequired, false);
      await assertBlockedRetry(kind);
    });

    for (const code of ['0000', '2002']) {
      test(`${kind}: verified ${code} replay preserves the original hold and settlement evidence`, async () => {
        const held = await makeHold(kind);
        const before = await snapshot();
        const inquiries = inquiryCount();
        responseCode = code;
        const replay = await result(held);
        assert.equal(replay.status, 200, JSON.stringify(replay.data));
        assert.deepEqual(Object.keys(replay.data).sort(), ['booking', 'payment']);
        assert.equal(replay.data.payment.status, 'FAILED');
        assert.equal(inquiryCount(), inquiries + 1, 'Every replay requires fresh signed inquiry');
        await assertHold(held);
        assert.deepEqual(await snapshot(), before);
      });
    }

    test(`${kind}: contradictory provider evidence cannot clear the reconciliation hold`, async () => {
      const held = await makeHold(kind);
      const before = await snapshot();
      responseCode = '4005';
      expectError(await result(held), 409, 'PAYMENT_ALREADY_SETTLED');
      await assertHold(held);
      assert.deepEqual(await snapshot(), before);
    });

    test(`${kind}: a hold does not block a different eligible booking charge`, async () => {
      const held = await makeHold(kind);
      await insertBooking({
        id: 'unrelated-booking',
        customerId: 'reconciliation-owner',
        segments: [
          { ...shoot, startAt: '2026-10-27T14:00:00+07:00', endAt: '2026-10-27T16:00:00+07:00' },
        ],
      });
      const original = await payment(held.id);
      await createAttempt('DEPOSIT', 'unrelated-booking');
      assert.deepEqual(await payment(held.id), original);
    });
  }

  for (const route of ['create', 'read', 'result']) {
    for (const [user, status, code] of [
      [null, 401, 'UNAUTHENTICATED'],
      ['staff', 403, 'FORBIDDEN'],
      ['other', 404, 'NOT_FOUND'],
    ]) {
      test(`authorization: ${user ?? 'unauthenticated'} cannot ${route} an owned held charge`, async () => {
        const held = await makeHold('DEPOSIT');
        const before = await snapshot();
        const calls = gatewayCalls.length;
        const response =
          route === 'create'
            ? await api('POST', `/api/bookings/${bookingId}/payments`, {
                user,
                body: { kind: 'DEPOSIT' },
              })
            : route === 'read'
              ? await api('GET', `/api/payments/${held.id}`, { user })
              : await result(held, { user });
        expectError(response, status, code);
        assert.equal(gatewayCalls.length, calls, 'Authorization must precede gateway access');
        assert.deepEqual(await snapshot(), before);
      });
    }
  }

  test('forged correlation cannot modify a held attempt or contact the gateway', async () => {
    const held = await makeHold('DEPOSIT');
    const before = await snapshot();
    const calls = gatewayCalls.length;
    expectError(
      await result(held, { token: 'forged-reconciliation-result' }),
      400,
      'INVALID_PAYMENT_RESULT',
    );
    assert.equal(gatewayCalls.length, calls);
    assert.deepEqual(await snapshot(), before);
  });
});
