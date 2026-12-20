import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { after, afterEach, before, beforeEach, test } from 'node:test';
import pg from 'pg';

// Refuse normal databases before importing application configuration or destructive helpers.
const databaseUrl = new URL(process.env.DATABASE_URL);
assert.ok(['localhost', '127.0.0.1'].includes(databaseUrl.hostname));
assert.match(databaseUrl.pathname, /^\/gradstudio_(?:test|http_red_test_[a-z0-9_]+)$/);
const uploadDir = await fs.mkdtemp(path.join(os.tmpdir(), 'gradstudio-gallery-commit-red-'));
Object.assign(process.env, {
  JWT_SECRET: 'synthetic-gallery-commit-secret',
  UPLOAD_DIR: uploadDir,
  APP_NOW: '2026-10-25T12:00:00+07:00',
});
const { env } = await import('../src/config/env.js');
const { pool, withTransaction } = await import('../src/db/pool.js');
const { createJobsForBooking } = await import('../src/services/jobs.service.js');
const { SAMPLE_PNG_BUFFER } = await import('../src/db/seed.js');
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
const witness = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 3 });
const originalConnect = pool.connect;
const originalQuery = pool.query;
let server;
let tokens;
let faults;
let injectionErrors;
let verificationUnavailable;
const bookingId = 'commit-booking';
const secondBookingId = 'commit-booking-other';
const existingKey = 'existing-preview.png';
const unrelatedKey = 'unrelated-preview.png';
const bytes = Buffer.concat([SAMPLE_PNG_BUFFER, Buffer.from('exact upload contents')]);
const storageKeyPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.png$/;

function connectionLost() {
  return Object.assign(new Error('Synthetic lost transaction acknowledgement'), {
    code: 'ECONNRESET',
  });
}
async function rows() {
  return (await witness.query('SELECT * FROM previews ORDER BY id')).rows;
}
async function files() {
  const names = (await fs.readdir(uploadDir)).sort();
  return Promise.all(
    names.map(async (name) => [name, await fs.readFile(path.join(uploadDir, name))]),
  );
}
async function protectedState() {
  return {
    rows: (await rows()).filter((row) =>
      ['existing-preview', 'unrelated-preview'].includes(row.id),
    ),
    existing: await fs.readFile(path.join(uploadDir, existingKey)),
    unrelated: await fs.readFile(path.join(uploadDir, unrelatedKey)),
  };
}

// Only the client's transport boundary is wrapped. BEGIN, INSERT, COMMIT and witness reads
// execute against real PostgreSQL; shared helpers and application modules are not replaced.
function installFaults(specifications) {
  faults = new Map(specifications.map(([id, mode]) => [id, { mode, injected: 0, rollback: 0 }]));
  pool.query = function (...args) {
    if (verificationUnavailable) return Promise.reject(connectionLost());
    return originalQuery.apply(this, args);
  };
  pool.connect = function (...args) {
    // pg's pool.query uses callback-style checkout; preserve its API and real queries.
    if (args.length > 0) return originalConnect.apply(this, args);
    if (verificationUnavailable) return Promise.reject(connectionLost());
    return originalConnect.call(this).then((real) => {
      let state;
      return new Proxy(real, {
        get(target, property) {
          if (property === 'release') {
            return (...releaseArgs) => {
              if (state?.unresolved) {
                state.releaseRequested = true;
                return;
              }
              return target.release(...releaseArgs);
            };
          }
          if (property !== 'query') {
            const value = Reflect.get(target, property);
            return typeof value === 'function' ? value.bind(target) : value;
          }
          return async (text, params) => {
            const sql = typeof text === 'string' ? text : text.text;
            if (/INSERT INTO previews\b/.test(sql)) {
              state = faults.get(params[1]);
              if (state) {
                state.real = real;
                state.key = params[2];
                state.id = params[0];
                try {
                  assert.match(state.key, storageKeyPattern);
                  assert.deepEqual(await fs.readFile(path.join(uploadDir, state.key)), bytes);
                } catch (error) {
                  injectionErrors.push(error.message);
                  throw error;
                }
                if (state.mode === 'insert-failure') {
                  // An actual FK violation aborts the actual transaction, not a fake rejection.
                  const invalid = [...params];
                  invalid[1] = 'nonexistent-fault-booking';
                  try {
                    return await real.query(text, invalid);
                  } catch (error) {
                    state.insertionError = error.code;
                    state.injected += 1;
                    throw error;
                  }
                }
                const result = await real.query(text, params);
                state.inserted = result.rowCount;
                return result;
              }
            }
            if (sql === 'COMMIT' && state) {
              if (state.mode === 'rollback') {
                state.rollbackCommand = (await real.query('ROLLBACK')).command;
                state.injected += 1;
                // Model a definitive PostgreSQL transaction-rollback diagnostic, not
                // a transport failure whose outcome would remain ambiguous to callers.
                throw Object.assign(new Error('Synthetic definitive transaction rollback'), {
                  code: '40001',
                });
              }
              if (state.mode === 'unresolved' || state.mode === 'unresolved-unavailable') {
                // COMMIT delivery is unknown to the application. Keep the real insertion open
                // until the test resolves it AFTER observing the application's cleanup decision.
                state.unresolved = true;
                state.absentBefore = (
                  await witness.query('SELECT id FROM previews WHERE storage_key = $1', [state.key])
                ).rowCount;
                state.backendPid = real.processID;
              } else {
                const committed = await real.query('COMMIT');
                state.commitCommand = committed.command;
                state.visibleBeforeError = (
                  await witness.query('SELECT * FROM previews WHERE storage_key = $1', [state.key])
                ).rows;
                // Prove the lost acknowledgement is injected AFTER genuine durable COMMIT.
                try {
                  assert.equal(state.commitCommand, 'COMMIT');
                  assert.equal(state.visibleBeforeError.length, 1);
                  assert.equal(state.visibleBeforeError[0].id, state.id);
                  assert.deepEqual(await fs.readFile(path.join(uploadDir, state.key)), bytes);
                } catch (error) {
                  injectionErrors.push(error.message);
                  throw error;
                }
              }
              state.injected += 1;
              if (state.mode.endsWith('unavailable')) verificationUnavailable = true;
              throw connectionLost();
            }
            if (sql === 'ROLLBACK' && state) {
              state.rollback += 1;
              if (state.unresolved) throw connectionLost();
            }
            return real.query(text, params);
          };
        },
      });
    });
  };
}
function restoreTransport() {
  verificationUnavailable = false;
  pool.connect = originalConnect;
  pool.query = originalQuery;
}
async function resolveOutstanding(commit = false) {
  for (const state of faults?.values() ?? []) {
    if (!state.unresolved) continue;
    try {
      const result = await state.real.query(commit ? 'COMMIT' : 'ROLLBACK');
      if (commit) assert.equal(result.command, 'COMMIT');
    } finally {
      state.unresolved = false;
      state.real.release();
    }
  }
}
async function api(
  method,
  route,
  { user = 'staff', buffer = bytes, mime = 'image/png', filename = '../../index.js' } = {},
) {
  const form = new FormData();
  form.append('file', new Blob([buffer], { type: mime }), filename);
  const response = await fetch(server.baseUrl + route, {
    method,
    headers: user ? { Authorization: `Bearer ${tokens[user]}` } : {},
    body: method === 'POST' ? form : undefined,
    signal: AbortSignal.timeout(8000),
  });
  const contents = Buffer.from(await response.arrayBuffer());
  return {
    status: response.status,
    headers: response.headers,
    buffer: contents,
    data: response.headers.get('content-type')?.includes('application/json')
      ? JSON.parse(contents.toString())
      : null,
  };
}
const upload = (id = bookingId, options) => api('POST', `/api/bookings/${id}/previews`, options);
async function retrieve(row) {
  const response = await api('GET', `/api/bookings/${row.booking_id}/previews/${row.id}/file`, {
    user: 'owner',
  });
  assert.equal(response.status, 200, response.buffer.toString());
  assert.equal(response.headers.get('content-type'), 'image/png');
  assert.equal(response.headers.get('cache-control'), 'private, no-store');
  assert.deepEqual(response.buffer, bytes);
}
function assertError(response, status, code) {
  assert.equal(response.status, status, JSON.stringify(response.data));
  assert.deepEqual(Object.keys(response.data), ['error']);
  assert.deepEqual(Object.keys(response.data.error).sort(), ['code', 'fields', 'message']);
  assert.equal(response.data.error.code, code);
}
function assertFault(state) {
  assert.equal(state.injected, 1, 'The intended transaction fault must actually be injected');
  assert.match(state.key, storageKeyPattern);
  assert.deepEqual(
    injectionErrors,
    [],
    'Fault-injection assertions must never masquerade as application errors',
  );
}

before(async () => {
  assert.equal(env.databaseUrl, process.env.DATABASE_URL);
  assert.equal(await fs.realpath(env.uploadDir), await fs.realpath(uploadDir));
  assert.ok((await fs.realpath(uploadDir)).startsWith(`${await fs.realpath(os.tmpdir())}/`));
  const target = (
    await witness.query('SELECT current_database() AS name, current_setting($1) AS version', [
      'server_version',
    ])
  ).rows[0];
  assert.equal(target.name, databaseUrl.pathname.slice(1));
  assert.match(target.version, /^17\./);
  console.log(
    'Confirmed disposable commit-recovery targets:',
    target.name,
    target.version,
    uploadDir,
  );
  await resetEmptyDb();
  server = await startTestServer();
});
beforeEach(async () => {
  restoreTransport();
  faults = new Map();
  injectionErrors = [];
  await resetEmptyDb();
  tokens = {};
  for (const [name, role] of Object.entries({
    owner: 'customer',
    other: 'customer',
    staff: 'staff',
    staff3: 'staff',
  })) {
    const user = await insertUser({
      id: `commit-${name}`,
      name,
      email: `${name}@commit.test`,
      role,
      staffKinds: role === 'staff' ? ['SHOOT'] : [],
    });
    tokens[name] = mintJwt(user);
  }
  await insertCatalogFixture();
  await insertSettings();
  await insertRoom({ id: 'commit-room', name: 'Commit room' });
  for (const id of [bookingId, secondBookingId]) {
    await insertBooking({
      id,
      customerId: 'commit-owner',
      status: 'CONFIRMED',
      paymentStatus: 'DEPOSIT_PAID',
      segments: [
        {
          kind: 'SHOOT',
          startAt: '2026-10-24T14:00:00+07:00',
          endAt: '2026-10-24T16:00:00+07:00',
          staffId: 'commit-staff',
          roomId: 'commit-room',
        },
      ],
    });
    await withTransaction((client) => createJobsForBooking(client, id));
  }
  await insertPreview({ id: 'existing-preview', bookingId, storageKey: existingKey });
  await insertPreview({
    id: 'unrelated-preview',
    bookingId: secondBookingId,
    storageKey: unrelatedKey,
  });
});
afterEach(async () => {
  restoreTransport();
  await resolveOutstanding();
  assert.deepEqual(injectionErrors, []);
});
after(async () => {
  restoreTransport();
  await resolveOutstanding();
  await server?.close();
  await witness.end();
  await closeDb();
  await fs.rm(uploadDir, { recursive: true, force: true });
});

test('normal upload commits the public DTO, UUID key and exact bytes without touching existing files', async () => {
  const beforeState = await protectedState();
  const response = await upload();
  assert.equal(response.status, 201, JSON.stringify(response.data));
  assert.deepEqual(Object.keys(response.data), ['preview']);
  assert.deepEqual(Object.keys(response.data.preview).sort(), ['alt', 'id', 'url']);
  const row = (await rows()).find((item) => item.id === response.data.preview.id);
  assert.ok(row);
  assert.match(row.storage_key, storageKeyPattern);
  assert.equal(row.mime_type, 'image/png');
  assert.equal(row.size_bytes, bytes.length);
  assert.equal(response.data.preview.url, `/api/bookings/${bookingId}/previews/${row.id}/file`);
  assert.deepEqual(await fs.readFile(path.join(uploadDir, row.storage_key)), bytes);
  assert.deepEqual(await protectedState(), beforeState);
  await retrieve(row);
});
for (const mode of ['insert-failure', 'rollback']) {
  test(`definite ${mode} removes only the newly created file and preserves existing previews`, async () => {
    const beforeRows = await rows();
    const beforeFiles = await files();
    installFaults([[bookingId, mode]]);
    const response = await upload();
    restoreTransport();
    const state = faults.get(bookingId);
    assertFault(state);
    assertError(response, 500, 'INTERNAL_ERROR');
    if (mode === 'insert-failure') assert.equal(state.insertionError, '23503');
    else assert.equal(state.rollbackCommand, 'ROLLBACK');
    assert.equal(state.rollback, 1);
    assert.deepEqual(await rows(), beforeRows);
    assert.deepEqual(await files(), beforeFiles);
  });
}
for (const mode of ['lost-commit', 'lost-commit-unavailable']) {
  test(`${mode}: genuine committed preview retains its file after acknowledgement loss`, async () => {
    const protectedBefore = await protectedState();
    installFaults([[bookingId, mode]]);
    const response = await upload();
    if (mode.endsWith('unavailable')) {
      assert.equal(verificationUnavailable, true);
      await assert.rejects(pool.query('SELECT 1'), { code: 'ECONNRESET' });
    }
    restoreTransport();
    const state = faults.get(bookingId);
    assertFault(state);
    assert.ok(
      [201, 500].includes(response.status),
      'Preserve success or the existing generic server-error envelope',
    );
    if (response.status === 500) assertError(response, 500, 'INTERNAL_ERROR');
    assert.equal(state.commitCommand, 'COMMIT');
    assert.equal(state.visibleBeforeError.length, 1);
    assert.equal(
      (await witness.query('SELECT * FROM previews WHERE storage_key = $1', [state.key])).rowCount,
      1,
    );
    assert.deepEqual(await protectedState(), protectedBefore);
    console.log(
      'Real COMMIT independently observed before injected acknowledgement loss:',
      state.id,
      state.key,
    );
    assert.deepEqual(
      await fs.readFile(path.join(uploadDir, state.key)),
      bytes,
      'A committed file must never be compensated away',
    );
  });
}
test('private retrieval after a real committed upload with lost acknowledgement returns MIME and exact bytes', async () => {
  installFaults([[bookingId, 'lost-commit']]);
  await upload();
  restoreTransport();
  const state = faults.get(bookingId);
  assertFault(state);
  assert.equal(state.commitCommand, 'COMMIT');
  const row = (await witness.query('SELECT * FROM previews WHERE storage_key = $1', [state.key]))
    .rows[0];
  assert.ok(row);
  await retrieve(row);
});
for (const mode of ['unresolved', 'unresolved-unavailable']) {
  test(`${mode}: absence in another session cannot justify deletion before the original transaction resolves`, async () => {
    const protectedBefore = await protectedState();
    installFaults([[bookingId, mode]]);
    const response = await upload();
    if (mode.endsWith('unavailable')) {
      assert.equal(verificationUnavailable, true);
      await assert.rejects(pool.query('SELECT 1'), { code: 'ECONNRESET' });
    }
    restoreTransport();
    const state = faults.get(bookingId);
    assertFault(state);
    assertError(response, 500, 'INTERNAL_ERROR');
    assert.equal(state.inserted, 1);
    assert.equal(state.absentBefore, 0);
    assert.equal(state.unresolved, true);
    assert.equal(
      (await witness.query('SELECT id FROM previews WHERE storage_key = $1', [state.key])).rowCount,
      0,
    );
    assert.equal(
      (await witness.query('SELECT state FROM pg_stat_activity WHERE pid = $1', [state.backendPid]))
        .rows[0].state,
      'idle in transaction',
    );
    assert.deepEqual(await protectedState(), protectedBefore);
    const retained = await fs.readFile(path.join(uploadDir, state.key)).catch((error) => {
      if (error.code === 'ENOENT') return null;
      throw error;
    });
    // Resolve the genuine still-open transaction AFTER the application's cleanup decision.
    await resolveOutstanding(true);
    const committed = (
      await witness.query('SELECT * FROM previews WHERE storage_key = $1', [state.key])
    ).rows[0];
    assert.ok(committed, 'A previously invisible row really can commit after the ambiguous error');
    console.log(
      'Unresolved transaction absent to witness, then genuinely committed:',
      state.id,
      state.key,
    );
    assert.deepEqual(
      retained,
      bytes,
      'Uncertainty requires retaining the file for later reconciliation',
    );
    await retrieve(committed);
  });
}
test('concurrent uploads isolate definite rollback cleanup from successful upload files', async () => {
  const protectedBefore = await protectedState();
  installFaults([[bookingId, 'insert-failure']]);
  const [failed, succeeded] = await Promise.all([upload(), upload(secondBookingId)]);
  restoreTransport();
  assertError(failed, 500, 'INTERNAL_ERROR');
  assert.equal(succeeded.status, 201);
  assertFault(faults.get(bookingId));
  assert.equal((await rows()).length, 3);
  assert.equal((await files()).length, 3);
  assert.deepEqual(await protectedState(), protectedBefore);
  await retrieve((await rows()).find((row) => row.id === succeeded.data.preview.id));
});
test('concurrent lost acknowledgement and successful upload preserve both committed files independently', async () => {
  const protectedBefore = await protectedState();
  installFaults([[bookingId, 'lost-commit']]);
  const [, succeeded] = await Promise.all([upload(), upload(secondBookingId)]);
  restoreTransport();
  assert.equal(succeeded.status, 201);
  const state = faults.get(bookingId);
  assertFault(state);
  assert.equal(state.commitCommand, 'COMMIT');
  assert.equal((await rows()).length, 4);
  assert.deepEqual(await protectedState(), protectedBefore);
  const other = (await rows()).find((row) => row.id === succeeded.data.preview.id);
  await retrieve(other);
  assert.deepEqual(await fs.readFile(path.join(uploadDir, state.key)), bytes);
  assert.equal((await files()).length, 4);
});
for (const [name, options, status, code] of [
  ['missing authentication', { user: null }, 401, 'UNAUTHENTICATED'],
  ['customer upload', { user: 'owner' }, 403, 'FORBIDDEN'],
  ['unassigned staff', { user: 'staff3' }, 404, 'NOT_FOUND'],
  [
    'HTML disguised as PNG',
    { buffer: Buffer.from('<html>not an image</html>') },
    400,
    'VALIDATION_ERROR',
  ],
  ['MIME mismatch', { mime: 'image/jpeg' }, 400, 'VALIDATION_ERROR'],
]) {
  test(`${name} cannot persist or remove any preview or file`, async () => {
    const beforeRows = await rows();
    const beforeFiles = await files();
    assertError(await upload(bookingId, options), status, code);
    assert.deepEqual(await rows(), beforeRows);
    assert.deepEqual(await files(), beforeFiles);
  });
}
