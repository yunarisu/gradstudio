import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, test } from 'node:test';
import { pool } from '../src/db/pool.js';
import {
  closeDb,
  insertBooking,
  insertCatalogFixture,
  insertConversation,
  insertRoom,
  insertSettings,
  insertUser,
  mintJwt,
  resetEmptyDb,
  runSeed,
  startTestServer,
} from './helpers/db.js';

let server;
let baseUrl;

async function api(method, path, { token, body } = {}) {
  const headers = {};
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => null);
  return { status: res.status, data };
}

async function setupBaseFixtures() {
  const linh = await insertUser({
    id: 'u-linh',
    name: 'Linh',
    email: 'linh@gradstudio.test',
    role: 'customer',
    sortOrder: 1,
  });
  const customer2 = await insertUser({
    id: 'u-customer2',
    name: 'Khách hàng 2',
    email: 'customer2@gradstudio.test',
    role: 'customer',
    sortOrder: 2,
  });
  const thao = await insertUser({
    id: 'u-thao',
    name: 'Thảo',
    email: 'thao@gradstudio.test',
    role: 'admin',
    sortOrder: 3,
  });
  const mai = await insertUser({
    id: 'u-mai',
    name: 'Mai',
    email: 'mai@gradstudio.test',
    role: 'staff',
    staffKinds: ['MAKEUP'],
    sortOrder: 4,
  });
  const tuan = await insertUser({
    id: 'u-tuan',
    name: 'Tuấn',
    email: 'tuan@gradstudio.test',
    role: 'staff',
    staffKinds: ['SHOOT'],
    sortOrder: 5,
  });
  const staff3 = await insertUser({
    id: 'u-staff3',
    name: 'Nhân viên 3',
    email: 'staff3@gradstudio.test',
    role: 'staff',
    staffKinds: ['SHOOT'],
    sortOrder: 6,
  });

  await insertRoom({ id: 'room-b', name: 'Phòng B', sortOrder: 1 });
  await insertSettings({ openingTime: '08:00', closingTime: '18:00', reminderLeadHours: 24 });
  await insertCatalogFixture();

  await pool.query(
    `INSERT INTO staff_busy_slots (staff_id, start_at, end_at, reason)
     VALUES ($1, $2, $3, $4)`,
    ['u-mai', '2026-10-24T08:00:00+07:00', '2026-10-24T12:00:00+07:00', 'Mai bận 08:00–12:00.'],
  );

  return {
    linhToken: mintJwt(linh),
    customer2Token: mintJwt(customer2),
    thaoToken: mintJwt(thao),
    maiToken: mintJwt(mai),
    tuanToken: mintJwt(tuan),
    staff3Token: mintJwt(staff3),
  };
}

describe('PA#4 Scheduling, Proposals, Bookings & Ownership (R1, R2, R3, R7, S4)', () => {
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

  test('R1: GET /api/resources includes u-staff3; availability detects busy staff, ignores PENDING_DEPOSIT, blocks CONFIRMED, and respects half-open intervals', async () => {
    const { thaoToken } = await setupBaseFixtures();

    const resList = await api('GET', '/api/resources', { token: thaoToken });
    assert.equal(resList.status, 200);
    assert.ok(resList.data.staff.some((s) => s.id === 'u-staff3'));
    assert.ok(resList.data.rooms.some((r) => r.id === 'room-b'));

    const busyCheck = await api('POST', '/api/availability/check', {
      token: thaoToken,
      body: {
        segments: [
          {
            kind: 'MAKEUP',
            startAt: '2026-10-24T09:00:00+07:00',
            endAt: '2026-10-24T10:00:00+07:00',
            staffId: 'u-mai',
            roomId: null,
          },
          {
            kind: 'SHOOT',
            startAt: '2026-10-24T10:00:00+07:00',
            endAt: '2026-10-24T12:00:00+07:00',
            staffId: 'u-tuan',
            roomId: 'room-b',
          },
        ],
      },
    });
    assert.equal(busyCheck.status, 200);
    assert.equal(busyCheck.data.available, false);
    assert.equal(busyCheck.data.conflicts[0].segmentIndex, 0);
    assert.equal(busyCheck.data.conflicts[0].resourceId, 'u-mai');
    assert.ok(Array.isArray(busyCheck.data.alternative));

    await insertBooking({
      id: 'GS-PENDING',
      customerId: 'u-customer2',
      status: 'PENDING_DEPOSIT',
      paymentStatus: 'UNPAID',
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

    const pendingCheck = await api('POST', '/api/availability/check', {
      token: thaoToken,
      body: {
        segments: [
          {
            kind: 'SHOOT',
            startAt: '2026-10-24T14:00:00+07:00',
            endAt: '2026-10-24T16:00:00+07:00',
            staffId: 'u-tuan',
            roomId: 'room-b',
          },
        ],
      },
    });
    assert.equal(pendingCheck.status, 200);
    assert.equal(pendingCheck.data.available, true);

    await insertBooking({
      id: 'GS-CONFIRMED',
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

    const confirmedCheck = await api('POST', '/api/availability/check', {
      token: thaoToken,
      body: {
        segments: [
          {
            kind: 'SHOOT',
            startAt: '2026-10-24T14:00:00+07:00',
            endAt: '2026-10-24T16:00:00+07:00',
            staffId: 'u-tuan',
            roomId: 'room-b',
          },
        ],
      },
    });
    assert.equal(confirmedCheck.status, 200);
    assert.equal(confirmedCheck.data.available, false);

    const adjacentCheck = await api('POST', '/api/availability/check', {
      token: thaoToken,
      body: {
        segments: [
          {
            kind: 'SHOOT',
            startAt: '2026-10-24T16:00:00+07:00',
            endAt: '2026-10-24T18:00:00+07:00',
            staffId: 'u-tuan',
            roomId: 'room-b',
          },
        ],
      },
    });
    assert.equal(adjacentCheck.status, 200);
    assert.equal(adjacentCheck.data.available, true);
  });

  test('R2 & R3: booking fails with 409 AGREEMENT_REQUIRED before acceptance, and computes total/deposit/balance on server', async () => {
    const { linhToken, thaoToken } = await setupBaseFixtures();

    const convRes = await api('POST', '/api/conversations', {
      token: linhToken,
      body: {
        message: 'Em muốn chụp tốt nghiệp lúc 13:00.',
        bookingRequest: {
          serviceId: 'graduation',
          preferredStartAt: '2026-10-24T13:00:00+07:00',
          extraIds: ['makeup', 'costume'],
        },
      },
    });
    assert.equal(convRes.status, 201);
    const convId = convRes.data.conversation.id;

    const propRes = await api('POST', `/api/conversations/${convId}/proposals`, {
      token: thaoToken,
      body: {
        packageId: 'graduation-premium',
        extraIds: ['makeup', 'costume'],
        segments: [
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
        ],
      },
    });
    assert.equal(propRes.status, 201);
    const propId = propRes.data.conversation.proposal.id;

    const beforeAccept = await api('POST', '/api/bookings', {
      token: thaoToken,
      body: { conversationId: convId, proposalId: propId },
    });
    assert.equal(beforeAccept.status, 409);
    assert.equal(beforeAccept.data.error.code, 'AGREEMENT_REQUIRED');

    const acceptRes = await api(
      'POST',
      `/api/conversations/${convId}/proposals/${propId}/decision`,
      {
        token: linhToken,
        body: { decision: 'ACCEPT' },
      },
    );
    assert.equal(acceptRes.status, 200);
    assert.equal(acceptRes.data.conversation.proposal.status, 'ACCEPTED');

    const tamperedBody = await api('POST', '/api/bookings', {
      token: thaoToken,
      body: { conversationId: convId, proposalId: propId, total: 1000 },
    });
    assert.equal(tamperedBody.status, 400);
    assert.equal(tamperedBody.data.error.code, 'VALIDATION_ERROR');

    const createRes = await api('POST', '/api/bookings', {
      token: thaoToken,
      body: { conversationId: convId, proposalId: propId },
    });
    assert.equal(createRes.status, 201);
    assert.equal(createRes.data.booking.status, 'PENDING_DEPOSIT');
    assert.equal(createRes.data.booking.paymentStatus, 'UNPAID');
    assert.deepEqual(createRes.data.booking.money, {
      currency: 'VND',
      total: 1900000,
      deposit: 570000,
      balance: 1330000,
    });
  });

  test('R7: reschedule rejects conflicts, ignores own slot, and cancel releases resources & blocks terminal transitions', async () => {
    const { thaoToken } = await setupBaseFixtures();

    await insertBooking({
      id: 'GS-2001',
      customerId: 'u-customer2',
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

    const conflictRes = await api('PATCH', '/api/bookings/GS-2001/schedule', {
      token: thaoToken,
      body: {
        segments: [
          {
            kind: 'MAKEUP',
            startAt: '2026-10-24T09:00:00+07:00',
            endAt: '2026-10-24T10:00:00+07:00',
            staffId: 'u-mai',
            roomId: null,
          },
          {
            kind: 'SHOOT',
            startAt: '2026-10-24T10:00:00+07:00',
            endAt: '2026-10-24T12:00:00+07:00',
            staffId: 'u-tuan',
            roomId: 'room-b',
          },
        ],
      },
    });
    assert.equal(conflictRes.status, 409);
    assert.equal(conflictRes.data.error.code, 'SCHEDULE_CONFLICT');

    const selfOverlapRes = await api('PATCH', '/api/bookings/GS-2001/schedule', {
      token: thaoToken,
      body: {
        segments: [
          {
            kind: 'SHOOT',
            startAt: '2026-10-24T15:00:00+07:00',
            endAt: '2026-10-24T17:00:00+07:00',
            staffId: 'u-tuan',
            roomId: 'room-b',
          },
        ],
      },
    });
    assert.equal(selfOverlapRes.status, 200);
    assert.equal(selfOverlapRes.data.booking.segments[0].startAt, '2026-10-24T15:00:00+07:00');

    const cancelRes = await api('POST', '/api/bookings/GS-2001/cancel', {
      token: thaoToken,
    });
    assert.equal(cancelRes.status, 200);
    assert.equal(cancelRes.data.booking.status, 'CANCELLED');

    const freeCheck = await api('POST', '/api/availability/check', {
      token: thaoToken,
      body: {
        segments: [
          {
            kind: 'SHOOT',
            startAt: '2026-10-24T15:00:00+07:00',
            endAt: '2026-10-24T17:00:00+07:00',
            staffId: 'u-tuan',
            roomId: 'room-b',
          },
        ],
      },
    });
    assert.equal(freeCheck.status, 200);
    assert.equal(freeCheck.data.available, true);

    const terminalReschedule = await api('PATCH', '/api/bookings/GS-2001/schedule', {
      token: thaoToken,
      body: {
        segments: [
          {
            kind: 'SHOOT',
            startAt: '2026-10-24T16:00:00+07:00',
            endAt: '2026-10-24T18:00:00+07:00',
            staffId: 'u-tuan',
            roomId: 'room-b',
          },
        ],
      },
    });
    assert.equal(terminalReschedule.status, 409);
    assert.equal(terminalReschedule.data.error.code, 'INVALID_BOOKING_STATUS');
  });

  test('S4 & final-link: enforces 401/403/404 ownership, hides finalFileUrl until PAID, and requires CONFIRMED + PAID for final-link', async () => {
    const { linhToken, customer2Token, thaoToken } = await setupBaseFixtures();

    await insertConversation({ id: 'conv-linh', customerId: 'u-linh', status: 'NEW' });
    await insertBooking({
      id: 'GS-UNPAID',
      customerId: 'u-linh',
      status: 'CONFIRMED',
      paymentStatus: 'DEPOSIT_PAID',
      finalFileUrl: 'https://files.gradstudio.test/secret.zip',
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
    await insertBooking({
      id: 'GS-PAID',
      customerId: 'u-linh',
      status: 'CONFIRMED',
      paymentStatus: 'PAID',
      segments: [
        {
          kind: 'SHOOT',
          startAt: '2026-10-22T14:00:00+07:00',
          endAt: '2026-10-22T16:00:00+07:00',
          staffId: 'u-tuan',
          roomId: 'room-b',
        },
      ],
    });

    const unauth = await api('GET', '/api/conversations');
    assert.equal(unauth.status, 401);

    const wrongRole = await api('GET', '/api/resources', { token: linhToken });
    assert.equal(wrongRole.status, 403);

    const otherConv = await api('GET', '/api/conversations/conv-linh', { token: customer2Token });
    assert.equal(otherConv.status, 404);

    const otherBooking = await api('GET', '/api/bookings/GS-UNPAID', { token: customer2Token });
    assert.equal(otherBooking.status, 404);

    const unpaidView = await api('GET', '/api/bookings/GS-UNPAID', { token: linhToken });
    assert.equal(unpaidView.status, 200);
    assert.equal(unpaidView.data.booking.finalFileUrl, null);

    const linkBlocked = await api('PUT', '/api/bookings/GS-UNPAID/final-link', {
      token: thaoToken,
      body: { url: '/assets/graduation.svg' },
    });
    assert.equal(linkBlocked.status, 409);
    assert.equal(linkBlocked.data.error.code, 'FINAL_LINK_NOT_ALLOWED');

    const linkOk = await api('PUT', '/api/bookings/GS-PAID/final-link', {
      token: thaoToken,
      body: { url: '/assets/graduation.svg' },
    });
    assert.equal(linkOk.status, 200);
    assert.equal(linkOk.data.booking.finalFileUrl, '/assets/graduation.svg');

    const paidCustomerView = await api('GET', '/api/bookings/GS-PAID', { token: linhToken });
    assert.equal(paidCustomerView.status, 200);
    assert.equal(paidCustomerView.data.booking.finalFileUrl, '/assets/graduation.svg');
  });

  test('Stage 8B regression: fresh-seed conversation, message, and proposal counters match seed.js', async () => {
    await runSeed();

    const linhLogin = await api('POST', '/api/auth/login', {
      body: { email: 'linh@gradstudio.test', password: 'linh-demo' },
    });
    assert.equal(linhLogin.status, 200);
    const thaoLogin = await api('POST', '/api/auth/login', {
      body: { email: 'thao@gradstudio.test', password: 'thao-demo' },
    });
    assert.equal(thaoLogin.status, 200);

    const created = await api('POST', '/api/conversations', {
      token: linhLogin.data.token,
      body: {
        message: 'Em muốn chụp tốt nghiệp có trang điểm lúc 09:00.',
        bookingRequest: {
          serviceId: 'graduation',
          preferredStartAt: '2026-10-24T09:00:00+07:00',
          extraIds: ['makeup'],
        },
      },
    });
    assert.equal(created.status, 201);
    assert.equal(created.data.conversation.id, 'conv-1024');
    assert.equal(created.data.conversation.messages[0].id, 'msg-1');

    const replied = await api('POST', '/api/conversations/conv-1024/messages', {
      token: thaoLogin.data.token,
      body: { text: 'Studio sẽ kiểm tra lịch và gửi giờ thay thế.' },
    });
    assert.equal(replied.status, 201);
    assert.equal(replied.data.conversation.messages[1].id, 'msg-2');

    const proposed = await api('POST', '/api/conversations/conv-1024/proposals', {
      token: thaoLogin.data.token,
      body: {
        packageId: 'graduation-premium',
        extraIds: ['makeup'],
        segments: [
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
        ],
      },
    });
    assert.equal(proposed.status, 201);
    assert.equal(proposed.data.conversation.proposal.id, 'prop-1');

    const counterRows = await pool.query('SELECT name FROM id_counters ORDER BY name ASC');
    const names = counterRows.rows.map((r) => r.name);
    assert.ok(
      !names.includes('conversation'),
      `Unexpected counter name 'conversation' in ${names}`,
    );
    assert.ok(!names.includes('message'), `Unexpected counter name 'message' in ${names}`);
    assert.ok(!names.includes('proposal'), `Unexpected counter name 'proposal' in ${names}`);
  });
});
