import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import net from 'node:net';
import path from 'node:path';
import { after, before, beforeEach, describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import jwt from 'jsonwebtoken';
import { env } from '../src/config/env.js';
import { pool } from '../src/db/pool.js';
import {
  closeDb,
  insertBooking,
  insertCatalogFixture,
  insertRoom,
  insertSettings,
  insertUser,
  mintJwt,
  resetEmptyDb,
  startTestServer,
} from './helpers/db.js';

const TEST_DIR = path.dirname(fileURLToPath(import.meta.url));
const SERVER_ROOT = path.resolve(TEST_DIR, '..');

let server;
let baseUrl;

async function api(method, requestPath, { token, body, headers: extraHeaders = {} } = {}) {
  const headers = { ...extraHeaders };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  let rawBody;
  if (typeof body === 'string') {
    rawBody = body;
    if (!headers['Content-Type']) {
      headers['Content-Type'] = 'application/json';
    }
  } else if (body !== undefined) {
    rawBody = JSON.stringify(body);
    if (!headers['Content-Type']) {
      headers['Content-Type'] = 'application/json';
    }
  }
  const res = await fetch(`${baseUrl}${requestPath}`, {
    method,
    headers,
    body: rawBody,
  });
  const data = await res.json().catch(() => null);
  return { status: res.status, headers: res.headers, data };
}

function runNodeScript(scriptRelativePath, extraEnv = {}, timeoutMs = 5000) {
  return new Promise((resolve) => {
    const child = spawn(process.execPath, [scriptRelativePath], {
      cwd: SERVER_ROOT,
      env: { ...process.env, ...extraEnv },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let stdout = '';
    let stderr = '';
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      child.kill('SIGKILL');
    }, timeoutMs);
    child.stdout.on('data', (chunk) => {
      stdout += chunk.toString('utf8');
    });
    child.stderr.on('data', (chunk) => {
      stderr += chunk.toString('utf8');
    });
    child.on('close', (code, signal) => {
      clearTimeout(timer);
      resolve({ code, signal, stdout, stderr, timedOut });
    });
  });
}

function decodeQuotedPrintable(input) {
  const unfolded = input.replace(/=\r?\n/g, '');
  const bytes = [];
  for (let i = 0; i < unfolded.length; i += 1) {
    if (unfolded[i] === '=' && /^[0-9A-Fa-f]{2}$/.test(unfolded.slice(i + 1, i + 3))) {
      bytes.push(Number.parseInt(unfolded.slice(i + 1, i + 3), 16));
      i += 2;
    } else {
      bytes.push(unfolded.charCodeAt(i));
    }
  }
  return Buffer.from(bytes).toString('utf8');
}

function decodeEmailMessage(raw) {
  const splitIdx = raw.indexOf('\r\n\r\n');
  const headerPart = splitIdx >= 0 ? raw.slice(0, splitIdx) : '';
  const bodyPart = splitIdx >= 0 ? raw.slice(splitIdx + 4) : raw;
  const encodingMatch = headerPart.match(/^Content-Transfer-Encoding:\s*(.+)$/im);
  const encoding = encodingMatch ? encodingMatch[1].trim().toLowerCase() : '';
  let decodedBody = bodyPart;
  if (encoding === 'base64') {
    decodedBody = Buffer.from(bodyPart.replace(/\s+/g, ''), 'base64').toString('utf8');
  } else if (encoding === 'quoted-printable') {
    decodedBody = decodeQuotedPrintable(bodyPart);
  }
  return `${headerPart}\n\n${decodedBody}`;
}

function startLoopbackSmtpServer() {
  const messages = [];
  const tcpServer = net.createServer((socket) => {
    let buffer = '';
    let inData = false;
    let dataLines = [];
    let mailFrom = '';
    let rcptTo = [];

    socket.write('220 127.0.0.1 ESMTP Test\r\n');

    socket.on('data', (chunk) => {
      buffer += chunk.toString('utf8');
      while (buffer.includes('\r\n')) {
        const idx = buffer.indexOf('\r\n');
        const line = buffer.slice(0, idx);
        buffer = buffer.slice(idx + 2);

        if (inData) {
          if (line === '.') {
            inData = false;
            const raw = dataLines.join('\r\n');
            messages.push({
              mailFrom,
              rcptTo: [...rcptTo],
              raw,
              decoded: decodeEmailMessage(raw),
            });
            dataLines = [];
            socket.write('250 2.0.0 OK\r\n');
          } else {
            dataLines.push(line.startsWith('..') ? line.slice(1) : line);
          }
          continue;
        }

        const upper = line.toUpperCase();
        if (upper.startsWith('EHLO') || upper.startsWith('HELO')) {
          socket.write('250-127.0.0.1\r\n250 OK\r\n');
        } else if (upper.startsWith('MAIL FROM:')) {
          mailFrom = line.slice(10).trim();
          socket.write('250 2.1.0 OK\r\n');
        } else if (upper.startsWith('RCPT TO:')) {
          rcptTo.push(line.slice(8).trim());
          socket.write('250 2.1.5 OK\r\n');
        } else if (upper === 'DATA') {
          inData = true;
          dataLines = [];
          socket.write('354 End data with <CR><LF>.<CR><LF>\r\n');
        } else if (upper === 'RSET') {
          mailFrom = '';
          rcptTo = [];
          socket.write('250 2.0.0 OK\r\n');
        } else if (upper === 'NOOP') {
          socket.write('250 2.0.0 OK\r\n');
        } else if (upper === 'QUIT') {
          socket.write('221 2.0.0 Bye\r\n');
          socket.end();
        } else {
          socket.write('250 OK\r\n');
        }
      }
    });
  });

  return new Promise((resolve, reject) => {
    tcpServer.once('error', reject);
    tcpServer.listen(0, '127.0.0.1', () => {
      const addr = tcpServer.address();
      resolve({
        port: addr.port,
        messages,
        close: () =>
          new Promise((resClose) => {
            tcpServer.close(() => resClose());
          }),
      });
    });
  });
}

async function setupBaseFixtures() {
  const linh = await insertUser({
    id: 'u-linh',
    name: 'Linh',
    email: 'linh@gradstudio.test',
    password: 'linh-demo',
    role: 'customer',
    sortOrder: 1,
  });
  const customer2 = await insertUser({
    id: 'u-customer2',
    name: 'Khách hàng 2',
    email: 'customer2@gradstudio.test',
    password: 'customer2-demo',
    role: 'customer',
    sortOrder: 2,
  });
  const thao = await insertUser({
    id: 'u-thao',
    name: 'Thảo',
    email: 'thao@gradstudio.test',
    password: 'thao-demo',
    role: 'admin',
    sortOrder: 3,
  });
  const tuan = await insertUser({
    id: 'u-tuan',
    name: 'Tuấn',
    email: 'tuan@gradstudio.test',
    password: 'tuan-demo',
    role: 'staff',
    staffKinds: ['SHOOT'],
    sortOrder: 5,
  });
  const superadmin = await insertUser({
    id: 'u-superadmin',
    name: 'Superadmin',
    email: 'superadmin@gradstudio.test',
    password: 'superadmin-demo',
    role: 'superadmin',
    sortOrder: 7,
  });

  await insertRoom({ id: 'room-b', name: 'Phòng B', sortOrder: 1 });
  await insertSettings({ openingTime: '08:00', closingTime: '18:00', reminderLeadHours: 24 });
  await insertCatalogFixture();
  await pool.query(
    `INSERT INTO id_counters (name, next_val) VALUES ('admin', 2)
     ON CONFLICT (name) DO UPDATE SET next_val = EXCLUDED.next_val`,
  );

  return {
    linh,
    customer2,
    thao,
    tuan,
    superadmin,
    linhToken: mintJwt(linh),
    customer2Token: mintJwt(customer2),
    thaoToken: mintJwt(thao),
    tuanToken: mintJwt(tuan),
    superadminToken: mintJwt(superadmin),
  };
}

describe('PA#4 Auth, Security, Catalog, Admin Accounts, Settings & Reminders (S1-S4, R9)', () => {
  before(async () => {
    await resetEmptyDb();
    const started = await startTestServer();
    server = started;
    baseUrl = started.baseUrl;
  });

  beforeEach(async () => {
    await resetEmptyDb();
  });

  after(async () => {
    await server?.close();
    await closeDb();
  });

  test('S1: SQL/NoSQL injection, malformed JSON, and unknown fields never return 500 or leak stack traces', async () => {
    const { superadminToken } = await setupBaseFixtures();

    const injectionPayloads = ["' OR '1'='1", "'; DROP TABLE users; --", { $ne: null }];
    for (const payload of injectionPayloads) {
      const loginAttempt = await api('POST', '/api/auth/login', {
        body: { email: payload, password: payload },
      });
      assert.notEqual(loginAttempt.status, 500);
      assert.ok(loginAttempt.status === 400 || loginAttempt.status === 401);
      assert.equal(loginAttempt.data?.error?.stack, undefined);

      const adminCreateAttempt = await api('POST', '/api/admin-accounts', {
        token: superadminToken,
        body: { name: payload, email: 'bad-email', password: 'password-123' },
      });
      assert.equal(adminCreateAttempt.status, 400);
      assert.equal(adminCreateAttempt.data?.error?.code, 'VALIDATION_ERROR');
      assert.equal(adminCreateAttempt.data?.error?.stack, undefined);
    }

    const queryInject = await api('GET', '/api/catalog?sort=%27%20OR%201%3D1--');
    assert.equal(queryInject.status, 400);
    assert.equal(queryInject.data?.error?.code, 'VALIDATION_ERROR');

    const malformed = await api('POST', '/api/auth/login', { body: '{not-valid-json' });
    assert.equal(malformed.status, 400);
    assert.equal(malformed.data?.error?.code, 'VALIDATION_ERROR');
    assert.deepEqual(Object.keys(malformed.data.error).sort(), ['code', 'fields', 'message']);

    const unknownLoginField = await api('POST', '/api/auth/login', {
      body: { email: 'linh@gradstudio.test', password: 'linh-demo', role: 'superadmin' },
    });
    assert.equal(unknownLoginField.status, 400);
    assert.equal(unknownLoginField.data?.error?.code, 'VALIDATION_ERROR');

    const usersCount = await pool.query('SELECT COUNT(*)::int AS count FROM users');
    assert.equal(usersCount.rows[0].count, 5);
  });

  test('S2: server fails fast on startup when JWT_SECRET or DATABASE_URL is missing', async () => {
    const missingJwt = await runNodeScript('src/index.js', { JWT_SECRET: '' });
    assert.equal(missingJwt.timedOut, false);
    assert.notEqual(missingJwt.code, 0);
    assert.match(missingJwt.stderr, /JWT_SECRET/);

    const missingDb = await runNodeScript('src/index.js', { DATABASE_URL: '' });
    assert.equal(missingDb.timedOut, false);
    assert.notEqual(missingDb.code, 0);
    assert.match(missingDb.stderr, /DATABASE_URL/);
  });

  test('S3: CORS rejects untrusted origins without wildcard or reflection and allows configured origin', async () => {
    await setupBaseFixtures();

    const untrustedGet = await api('GET', '/api/catalog', {
      headers: { Origin: 'http://attacker.example' },
    });
    assert.equal(untrustedGet.status, 200);
    assert.equal(untrustedGet.headers.get('access-control-allow-origin'), null);

    const untrustedPreflight = await api('OPTIONS', '/api/catalog', {
      headers: {
        Origin: 'http://attacker.example',
        'Access-Control-Request-Method': 'GET',
      },
    });
    assert.equal(untrustedPreflight.headers.get('access-control-allow-origin'), null);

    const allowedOrigin = env.corsOrigins[0] || 'http://localhost:4173';
    const trustedGet = await api('GET', '/api/catalog', {
      headers: { Origin: allowedOrigin },
    });
    assert.equal(trustedGet.status, 200);
    assert.equal(trustedGet.headers.get('access-control-allow-origin'), allowedOrigin);
  });

  test('01-catalog & 02-auth: public catalog works; login returns HS256 JWT <= 24h and identical 401 errors', async () => {
    await setupBaseFixtures();

    const catalogRes = await api('GET', '/api/catalog');
    assert.equal(catalogRes.status, 200);
    assert.ok(Array.isArray(catalogRes.data?.services));
    assert.equal(catalogRes.data.services.length, 1);
    assert.equal(catalogRes.data.services[0].id, 'graduation');
    assert.equal(catalogRes.data.services[0].packages[0].id, 'graduation-premium');
    assert.equal(catalogRes.data.services[0].packages[0].photoLimit, 30);
    assert.deepEqual(catalogRes.data.services[0].packages[0].includedExtraIds, ['makeup']);
    assert.equal(catalogRes.data.services[0].extras.length, 2);

    const loginOk = await api('POST', '/api/auth/login', {
      body: { email: '  Linh@GradStudio.Test  ', password: 'linh-demo' },
    });
    assert.equal(loginOk.status, 200);
    assert.equal(typeof loginOk.data?.token, 'string');
    assert.deepEqual(loginOk.data?.user, {
      id: 'u-linh',
      name: 'Linh',
      email: 'linh@gradstudio.test',
      role: 'customer',
    });
    assert.equal(loginOk.data.user.passwordHash, undefined);
    assert.equal(loginOk.data.user.password_hash, undefined);

    const verified = jwt.verify(loginOk.data.token, env.jwtSecret, { algorithms: ['HS256'] });
    assert.equal(verified.id, 'u-linh');
    assert.equal(verified.role, 'customer');
    assert.ok(verified.exp - verified.iat <= 24 * 60 * 60);

    const wrongPass = await api('POST', '/api/auth/login', {
      body: { email: 'linh@gradstudio.test', password: 'wrong-password' },
    });
    const unknownEmail = await api('POST', '/api/auth/login', {
      body: { email: 'nobody@gradstudio.test', password: 'wrong-password' },
    });
    assert.equal(wrongPass.status, 401);
    assert.equal(unknownEmail.status, 401);
    assert.equal(wrongPass.data?.error?.code, 'INVALID_CREDENTIALS');
    assert.deepEqual(wrongPass.data, unknownEmail.data);
  });

  test('S4: rejects missing, wrong-secret, alg:none, expired, and tampered JWTs with 401', async () => {
    const { linh } = await setupBaseFixtures();

    const validToken = mintJwt(linh);
    const [headerB64, payloadB64, sigB64] = validToken.split('.');
    const tamperedPayload = Buffer.from(
      JSON.stringify({
        sub: linh.id,
        id: linh.id,
        email: linh.email,
        name: linh.name,
        role: 'superadmin',
        iat: Math.floor(Date.now() / 1000),
        exp: Math.floor(Date.now() / 1000) + 3600,
      }),
    ).toString('base64url');
    const tamperedToken = `${headerB64}.${tamperedPayload}.${sigB64}`;

    const algNoneHeader = Buffer.from(JSON.stringify({ alg: 'none', typ: 'JWT' })).toString(
      'base64url',
    );
    const algNoneToken = `${algNoneHeader}.${payloadB64}.`;

    const wrongSecretToken = mintJwt(linh, { secret: 'completely-wrong-secret-key-value' });
    const expiredToken = mintJwt(linh, { expiresIn: '-10s' });

    const protectedPaths = ['/api/reminders', '/api/admin-accounts', '/api/settings'];
    for (const targetPath of protectedPaths) {
      const noAuth = await api('GET', targetPath);
      assert.equal(noAuth.status, 401);
      assert.equal(noAuth.data?.error?.code, 'UNAUTHENTICATED');

      for (const badToken of [wrongSecretToken, algNoneToken, expiredToken, tamperedToken]) {
        const res = await api('GET', targetPath, { token: badToken });
        assert.equal(res.status, 401);
        assert.equal(res.data?.error?.code, 'UNAUTHENTICATED');
      }
    }
  });

  test('07-admin-accounts & 08-settings: superadmin-only access, forced admin role, duplicate email 409, and settings validation', async () => {
    const { linhToken, thaoToken, tuanToken, superadminToken } = await setupBaseFixtures();

    for (const nonSuperToken of [linhToken, thaoToken, tuanToken]) {
      const listAdmins = await api('GET', '/api/admin-accounts', { token: nonSuperToken });
      assert.equal(listAdmins.status, 403);
      assert.equal(listAdmins.data?.error?.code, 'FORBIDDEN');

      const getSettings = await api('GET', '/api/settings', { token: nonSuperToken });
      assert.equal(getSettings.status, 403);
      assert.equal(getSettings.data?.error?.code, 'FORBIDDEN');

      const putSettings = await api('PUT', '/api/settings', {
        token: nonSuperToken,
        body: { openingTime: '08:00', closingTime: '19:00', reminderLeadHours: 24 },
      });
      assert.equal(putSettings.status, 403);
      assert.equal(putSettings.data?.error?.code, 'FORBIDDEN');
    }

    const createAdmin = await api('POST', '/api/admin-accounts', {
      token: superadminToken,
      body: { name: 'Admin 2', email: 'ADMIN2@gradstudio.test', password: 'admin2-demo' },
    });
    assert.equal(createAdmin.status, 201);
    assert.deepEqual(createAdmin.data?.user, {
      id: 'u-admin2',
      name: 'Admin 2',
      email: 'admin2@gradstudio.test',
      role: 'admin',
    });

    const newAdminLogin = await api('POST', '/api/auth/login', {
      body: { email: 'admin2@gradstudio.test', password: 'admin2-demo' },
    });
    assert.equal(newAdminLogin.status, 200);
    assert.equal(newAdminLogin.data?.user?.role, 'admin');

    const adminList = await api('GET', '/api/admin-accounts', { token: superadminToken });
    assert.equal(adminList.status, 200);
    assert.deepEqual(
      adminList.data?.items?.map((u) => u.id),
      ['u-thao', 'u-admin2'],
    );

    const duplicateEmail = await api('POST', '/api/admin-accounts', {
      token: superadminToken,
      body: { name: 'Dup', email: 'admin2@gradstudio.test', password: 'admin2-demo' },
    });
    assert.equal(duplicateEmail.status, 409);
    assert.equal(duplicateEmail.data?.error?.code, 'EMAIL_IN_USE');

    const escalateRole = await api('POST', '/api/admin-accounts', {
      token: superadminToken,
      body: {
        name: 'Bad Role',
        email: 'badrole@gradstudio.test',
        password: 'password-123',
        role: 'superadmin',
      },
    });
    assert.equal(escalateRole.status, 400);
    assert.equal(escalateRole.data?.error?.code, 'VALIDATION_ERROR');

    const getSettings = await api('GET', '/api/settings', { token: superadminToken });
    assert.equal(getSettings.status, 200);
    assert.deepEqual(getSettings.data?.settings, {
      openingTime: '08:00',
      closingTime: '18:00',
      reminderLeadHours: 24,
    });

    const invalidHours = await api('PUT', '/api/settings', {
      token: superadminToken,
      body: { openingTime: '18:00', closingTime: '08:00', reminderLeadHours: 24 },
    });
    assert.equal(invalidHours.status, 400);
    assert.equal(invalidHours.data?.error?.code, 'VALIDATION_ERROR');

    const invalidLead = await api('PUT', '/api/settings', {
      token: superadminToken,
      body: { openingTime: '08:00', closingTime: '18:00', reminderLeadHours: 0 },
    });
    assert.equal(invalidLead.status, 400);
    assert.equal(invalidLead.data?.error?.code, 'VALIDATION_ERROR');

    const updateSettings = await api('PUT', '/api/settings', {
      token: superadminToken,
      body: { openingTime: '08:00', closingTime: '19:00', reminderLeadHours: 36 },
    });
    assert.equal(updateSettings.status, 200);
    assert.deepEqual(updateSettings.data?.settings, {
      openingTime: '08:00',
      closingTime: '19:00',
      reminderLeadHours: 36,
    });

    const verifySettings = await api('GET', '/api/settings', { token: superadminToken });
    assert.equal(verifySettings.status, 200);
    assert.deepEqual(verifySettings.data?.settings, {
      openingTime: '08:00',
      closingTime: '19:00',
      reminderLeadHours: 36,
    });
  });

  test('10-reminders & S4: customer only sees own non-suppressed reminders sorted by dueAt ASC; non-customers get 403', async () => {
    const { linhToken, customer2Token, thaoToken, tuanToken, superadminToken } =
      await setupBaseFixtures();

    await insertBooking({
      id: 'GS-1030',
      customerId: 'u-linh',
      status: 'CONFIRMED',
      paymentStatus: 'DEPOSIT_PAID',
      segments: [
        {
          kind: 'SHOOT',
          startAt: '2026-10-24T14:00:00+07:00',
          endAt: '2026-10-24T16:00:00+07:00',
          staffId: 'u-tuan',
          roomId: 'room-b',
        },
      ],
    });
    await insertBooking({
      id: 'GS-1031',
      customerId: 'u-linh',
      status: 'CONFIRMED',
      paymentStatus: 'DEPOSIT_PAID',
      segments: [
        {
          kind: 'SHOOT',
          startAt: '2026-10-23T14:00:00+07:00',
          endAt: '2026-10-23T16:00:00+07:00',
          staffId: 'u-tuan',
          roomId: 'room-b',
        },
      ],
    });

    await pool.query(
      `INSERT INTO reminders (id, booking_id, customer_id, due_at, channels, email_status, suppressed)
       VALUES
         ('rem-later', 'GS-1030', 'u-linh', '2026-10-23T14:00:00+07:00', ARRAY['ACCOUNT', 'EMAIL'], 'PENDING', FALSE),
         ('rem-earlier', 'GS-1031', 'u-linh', '2026-10-22T14:00:00+07:00', ARRAY['ACCOUNT', 'EMAIL'], 'SENT', FALSE),
         ('rem-hidden', 'GS-1030', 'u-linh', '2026-10-21T14:00:00+07:00', ARRAY['ACCOUNT', 'EMAIL'], 'PENDING', TRUE)`,
    );

    const linhRes = await api('GET', '/api/reminders', { token: linhToken });
    assert.equal(linhRes.status, 200);
    assert.deepEqual(linhRes.data, {
      items: [
        {
          id: 'rem-earlier',
          bookingId: 'GS-1031',
          dueAt: '2026-10-22T14:00:00+07:00',
          channels: ['ACCOUNT', 'EMAIL'],
          emailStatus: 'SENT',
        },
        {
          id: 'rem-later',
          bookingId: 'GS-1030',
          dueAt: '2026-10-23T14:00:00+07:00',
          channels: ['ACCOUNT', 'EMAIL'],
          emailStatus: 'PENDING',
        },
      ],
    });

    const customer2Res = await api('GET', '/api/reminders', { token: customer2Token });
    assert.equal(customer2Res.status, 200);
    assert.deepEqual(customer2Res.data, { items: [] });

    for (const nonCustomerToken of [thaoToken, tuanToken, superadminToken]) {
      const res = await api('GET', '/api/reminders', { token: nonCustomerToken });
      assert.equal(res.status, 403);
      assert.equal(res.data?.error?.code, 'FORBIDDEN');
    }
  });

  test('R9: send-reminders dispatches due CONFIRMED reminders via SMTP once and skips future, cancelled, or suppressed rows', async () => {
    await setupBaseFixtures();

    await insertBooking({
      id: 'GS-2001',
      customerId: 'u-linh',
      status: 'CONFIRMED',
      paymentStatus: 'DEPOSIT_PAID',
      segments: [
        {
          kind: 'SHOOT',
          startAt: '2026-10-24T14:00:00+07:00',
          endAt: '2026-10-24T16:00:00+07:00',
          staffId: 'u-tuan',
          roomId: 'room-b',
        },
      ],
    });
    await insertBooking({
      id: 'GS-2002',
      customerId: 'u-linh',
      status: 'CONFIRMED',
      paymentStatus: 'DEPOSIT_PAID',
      segments: [
        {
          kind: 'SHOOT',
          startAt: '2026-10-27T14:00:00+07:00',
          endAt: '2026-10-27T16:00:00+07:00',
          staffId: 'u-tuan',
          roomId: 'room-b',
        },
      ],
    });
    await insertBooking({
      id: 'GS-2003',
      customerId: 'u-linh',
      status: 'CANCELLED',
      paymentStatus: 'DEPOSIT_PAID',
      segments: [
        {
          kind: 'SHOOT',
          startAt: '2026-10-24T10:00:00+07:00',
          endAt: '2026-10-24T12:00:00+07:00',
          staffId: 'u-tuan',
          roomId: 'room-b',
        },
      ],
    });
    await insertBooking({
      id: 'GS-2004',
      customerId: 'u-linh',
      status: 'CONFIRMED',
      paymentStatus: 'DEPOSIT_PAID',
      segments: [
        {
          kind: 'SHOOT',
          startAt: '2026-10-24T10:00:00+07:00',
          endAt: '2026-10-24T12:00:00+07:00',
          staffId: 'u-tuan',
          roomId: 'room-b',
        },
      ],
    });

    await pool.query(
      `INSERT INTO reminders (id, booking_id, customer_id, due_at, channels, email_status, suppressed)
       VALUES
         ('rem-due', 'GS-2001', 'u-linh', '2026-10-23T14:00:00+07:00', ARRAY['ACCOUNT', 'EMAIL'], 'PENDING', FALSE),
         ('rem-future', 'GS-2002', 'u-linh', '2026-10-26T14:00:00+07:00', ARRAY['ACCOUNT', 'EMAIL'], 'PENDING', FALSE),
         ('rem-cancelled', 'GS-2003', 'u-linh', '2026-10-23T10:00:00+07:00', ARRAY['ACCOUNT', 'EMAIL'], 'PENDING', FALSE),
         ('rem-suppressed', 'GS-2004', 'u-linh', '2026-10-23T10:00:00+07:00', ARRAY['ACCOUNT', 'EMAIL'], 'PENDING', TRUE)`,
    );

    const smtp = await startLoopbackSmtpServer();
    try {
      const smtpEnv = {
        SMTP_HOST: '127.0.0.1',
        SMTP_PORT: String(smtp.port),
        SMTP_USER: '',
        SMTP_PASS: '',
        APP_NOW: '2026-10-25T12:00:00+07:00',
      };

      const firstRun = await runNodeScript('src/scripts/send-reminders.js', smtpEnv, 8000);
      assert.equal(firstRun.timedOut, false);
      assert.equal(firstRun.code, 0, `stderr: ${firstRun.stderr}`);
      assert.equal(smtp.messages.length, 1);

      const sentMsg = smtp.messages[0];
      assert.ok(sentMsg.rcptTo.some((addr) => addr.includes('linh@gradstudio.test')));
      assert.match(sentMsg.decoded, /GS-2001/);
      assert.match(sentMsg.decoded, /14:00/);
      assert.match(sentMsg.decoded, /Phòng B/);

      const rowsRes = await pool.query(
        'SELECT id, email_status, sent_at FROM reminders ORDER BY id ASC',
      );
      const byId = new Map(rowsRes.rows.map((r) => [r.id, r]));
      assert.equal(byId.get('rem-due').email_status, 'SENT');
      assert.ok(byId.get('rem-due').sent_at !== null);
      assert.equal(byId.get('rem-future').email_status, 'PENDING');
      assert.equal(byId.get('rem-cancelled').email_status, 'PENDING');
      assert.equal(byId.get('rem-suppressed').email_status, 'PENDING');

      const secondRun = await runNodeScript('src/scripts/send-reminders.js', smtpEnv, 8000);
      assert.equal(secondRun.timedOut, false);
      assert.equal(secondRun.code, 0, `stderr: ${secondRun.stderr}`);
      assert.equal(smtp.messages.length, 1);
    } finally {
      await smtp.close();
    }
  });
});
