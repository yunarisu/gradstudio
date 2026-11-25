import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { createServer, createStore } from './server.mjs';

const servers = new Set();
async function start(mode = 'normal', store = createStore()) {
  const server = createServer({ mode, store });
  servers.add(server);
  await new Promise((resolve, reject) => server.listen(0, '127.0.0.1', error => error ? reject(error) : resolve()));
  return { server, base: `http://127.0.0.1:${server.address().port}` };
}
async function stop(server) {
  servers.delete(server);
  server.closeAllConnections?.();
  await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
}
after(async () => {
  await Promise.all([...servers].map(stop));
});

test('main conversation, booking, payment, schedule and delivery flow', { timeout: 30000 }, async () => {
  const { server, base } = await start();
  try {
    async function request(method, path, token, body) {
      const isForm = body instanceof FormData;
      const response = await fetch(`${base}${path}`, {
        method,
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
          ...(body !== undefined && !isForm ? { 'Content-Type': 'application/json' } : {}),
        },
        body: body === undefined ? undefined : isForm ? body : JSON.stringify(body),
      });
      return { status: response.status, body: await response.json() };
    }
    async function login(email, password) {
      const result = await request('POST', '/api/auth/login', null, { email, password });
      assert.equal(result.status, 200);
      return result.body.token;
    }
    const linh = await login('linh@gradstudio.test', 'linh-demo');
    const thao = await login('thao@gradstudio.test', 'thao-demo');
    const superadmin = await login('superadmin@gradstudio.test', 'superadmin-demo');
    const mai = await login('mai@gradstudio.test', 'mai-demo');
    const tuan = await login('tuan@gradstudio.test', 'tuan-demo');

    let result = await request('POST', '/api/conversations', linh, {
      message: 'Em muốn chụp tốt nghiệp có trang điểm lúc 09:00.',
      bookingRequest: { serviceId: 'graduation', preferredStartAt: '2026-10-24T09:00:00+07:00', extraIds: ['makeup'] },
    });
    assert.equal(result.status, 201);
    assert.equal(result.body.conversation.id, 'conv-1024');
    const customer2 = await login('customer2@gradstudio.test', 'customer2-demo');
    result = await request('GET', '/api/conversations/conv-1024', customer2);
    assert.equal(result.status, 404);
    result = await request('GET', '/api/resources', tuan);
    assert.equal(result.status, 403);

    result = await request('POST', '/api/bookings', thao, { conversationId: 'conv-1024', proposalId: 'prop-1' });
    assert.equal(result.status, 409);
    assert.equal(result.body.error.code, 'AGREEMENT_REQUIRED');
    result = await request('POST', '/api/conversations/conv-1024/messages', thao, { text: 'Studio sẽ kiểm tra lịch và gửi giờ thay thế.' });
    assert.equal(result.status, 201);
    assert.equal(result.body.conversation.status, 'CONSULTING');

    const proposedSegments = [
      { kind: 'MAKEUP', startAt: '2026-10-24T13:00:00+07:00', endAt: '2026-10-24T14:00:00+07:00', staffId: 'u-mai', roomId: null },
      { kind: 'SHOOT', startAt: '2026-10-24T14:00:00+07:00', endAt: '2026-10-24T16:00:00+07:00', staffId: 'u-tuan', roomId: 'room-b' },
    ];
    result = await request('POST', '/api/availability/check', thao, {
      segments: [
        { ...proposedSegments[0], startAt: '2026-10-24T09:00:00+07:00', endAt: '2026-10-24T10:00:00+07:00' },
        { ...proposedSegments[1], startAt: '2026-10-24T10:00:00+07:00', endAt: '2026-10-24T12:00:00+07:00' },
      ],
    });
    assert.equal(result.status, 200);
    assert.equal(result.body.available, false);
    assert.match(result.body.conflicts[0].reason, /Mai/);
    assert.deepEqual(result.body.alternative, proposedSegments);

    result = await request('POST', '/api/conversations/conv-1024/proposals', thao, {
      packageId: 'graduation-premium', extraIds: ['makeup'], segments: proposedSegments,
    });
    assert.equal(result.status, 201);
    result = await request('POST', '/api/conversations/conv-1024/proposals/prop-1/decision', linh, { decision: 'ACCEPT' });
    assert.equal(result.status, 200);
    assert.equal(result.body.conversation.status, 'SCHEDULED');
    result = await request('POST', '/api/bookings', thao, { conversationId: 'conv-1024', proposalId: 'prop-1' });
    assert.equal(result.status, 201);
    assert.equal(result.body.booking.id, 'GS-1024');
    assert.equal(result.body.booking.money.total, 1800000);
    assert.equal(result.body.booking.money.deposit, 540000);
    assert.equal(result.body.booking.money.balance, 1260000);

    result = await request('POST', '/api/bookings/GS-1024/payments', linh, { kind: 'DEPOSIT' });
    assert.equal(result.status, 201);
    assert.equal(result.body.payment.id, 'pay-1');
    assert.equal(result.body.payment.amount, 540000);
    result = await request('GET', '/api/payments/pay-1', linh);
    assert.equal(result.status, 200);
    assert.equal(result.body.payment.status, 'PENDING');
    result = await request('POST', '/api/payments/pay-1/result', linh, { resultToken: 'demo-pay-1-failed' });
    assert.equal(result.status, 200);
    assert.equal(result.body.booking.status, 'PENDING_DEPOSIT');
    result = await request('POST', '/api/bookings/GS-1024/payments', linh, { kind: 'DEPOSIT' });
    assert.equal(result.body.payment.id, 'pay-2');
    result = await request('POST', '/api/payments/pay-2/result', linh, { resultToken: 'demo-pay-2-succeeded' });
    assert.equal(result.body.booking.status, 'CONFIRMED');
    assert.equal(result.body.booking.paymentStatus, 'DEPOSIT_PAID');

    result = await request('GET', '/api/jobs', mai);
    assert.equal(result.body.items[0].id, 'job-1');
    assert.equal(result.body.items[0].kind, 'MAKEUP');
    assert.equal(result.body.items[0].startAt, '2026-10-24T13:00:00+07:00');
    result = await request('GET', '/api/jobs', tuan);
    assert.equal(result.body.items[0].id, 'job-2');
    assert.equal(result.body.items[0].kind, 'SHOOT');
    assert.equal(result.body.items[0].location, 'Phòng B');
    result = await request('PATCH', '/api/jobs/job-2', tuan, { status: 'IN_PROGRESS' });
    assert.equal(result.status, 200);
    assert.equal(result.body.job.status, 'IN_PROGRESS');
    result = await request('GET', '/api/reminders', linh);
    assert.equal(result.body.items[0].id, 'rem-1');
    assert.equal(result.body.items[0].dueAt, '2026-10-23T13:00:00+07:00');
    assert.deepEqual(result.body.items[0].channels, ['ACCOUNT', 'EMAIL']);
    assert.equal(result.body.items[0].emailStatus, 'SENT');
    result = await request('GET', '/api/bookings/GS-1024/previews', linh);
    assert.deepEqual(result.body.items, []);

    const image = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a9XcAAAAASUVORK5CYII=', 'base64');
    const form = new FormData();
    form.append('file', new Blob([image], { type: 'image/png' }), 'preview.png');
    const upload = await fetch(`${base}/api/bookings/GS-1024/previews`, {
      method: 'POST', headers: { Authorization: `Bearer ${tuan}` }, body: form,
    });
    result = { status: upload.status, body: await upload.json() };
    assert.equal(result.status, 201);
    assert.equal(result.body.preview.id, 'preview-1');
    const privateImage = await fetch(`${base}${result.body.preview.url}`, {
      headers: { Authorization: `Bearer ${linh}` },
    });
    assert.equal(privateImage.status, 200);
    assert.equal(privateImage.headers.get('cache-control'), 'private, no-store');
    assert.ok((await privateImage.arrayBuffer()).byteLength > 0);
    result = await request('PUT', '/api/bookings/GS-1024/selection', linh, { previewIds: ['preview-1'] });
    assert.equal(result.status, 200);
    result = await request('POST', '/api/bookings/GS-1024/payments', linh, { kind: 'BALANCE' });
    assert.equal(result.body.payment.id, 'pay-3');
    assert.equal(result.body.payment.amount, 1260000);
    result = await request('POST', '/api/payments/pay-3/result', linh, { resultToken: 'demo-pay-3-succeeded' });
    assert.equal(result.body.booking.paymentStatus, 'PAID');
    result = await request('PUT', '/api/bookings/GS-1024/final-link', thao, { url: '/assets/graduation.svg' });
    assert.equal(result.status, 200);
    result = await request('POST', '/api/bookings/GS-1024/receive', linh);
    assert.equal(result.body.booking.status, 'COMPLETED');

    result = await request('GET', '/api/admin-accounts', superadmin);
    assert.deepEqual(result.body.items.map(user => user.id), ['u-thao']);
    result = await request('POST', '/api/admin-accounts', superadmin, {
      name: 'Admin 2', email: 'admin2@gradstudio.test', password: 'admin2-demo',
    });
    assert.equal(result.body.user.id, 'u-admin2');
    result = await request('GET', '/api/admin-accounts', superadmin);
    assert.deepEqual(result.body.items.map(user => user.id), ['u-thao', 'u-admin2']);
    assert.equal((await login('admin2@gradstudio.test', 'admin2-demo')) !== '', true);
    result = await request('GET', '/api/settings', superadmin);
    assert.deepEqual(result.body.settings, { openingTime: '08:00', closingTime: '18:00', reminderLeadHours: 24 });
    result = await request('PUT', '/api/settings', superadmin, {
      openingTime: '08:00', closingTime: '19:00', reminderLeadHours: 24,
    });
    assert.equal(result.status, 200);
    result = await request('GET', '/api/settings', superadmin);
    assert.deepEqual(result.body.settings, { openingTime: '08:00', closingTime: '19:00', reminderLeadHours: 24 });
    result = await request('PATCH', '/api/bookings/GS-1022/schedule', thao, {
      segments: [
        { kind: 'MAKEUP', startAt: '2026-10-24T09:00:00+07:00', endAt: '2026-10-24T10:00:00+07:00', staffId: 'u-mai', roomId: null },
        { kind: 'SHOOT', startAt: '2026-10-24T10:00:00+07:00', endAt: '2026-10-24T12:00:00+07:00', staffId: 'u-tuan', roomId: 'room-b' },
      ],
    });
    assert.equal(result.status, 409);
    result = await request('PATCH', '/api/bookings/GS-1022/schedule', thao, {
      segments: [{ kind: 'SHOOT', startAt: '2026-10-24T16:00:00+07:00', endAt: '2026-10-24T18:00:00+07:00', staffId: 'u-tuan', roomId: 'room-b' }],
    });
    assert.equal(result.status, 200);
    result = await request('POST', '/api/bookings/GS-1022/cancel', thao);
    assert.equal(result.status, 200);
    assert.equal(result.body.booking.status, 'CANCELLED');
  } finally {
    await stop(server);
  }
});

test('mock error, empty and slow modes', { timeout: 10000 }, async () => {
  for (const mode of ['error', 'empty', 'slow']) {
    const { server, base } = await start(mode);
    try {
      const started = Date.now();
      const response = await fetch(`${base}/api/catalog`);
      const elapsed = Date.now() - started;
      if (mode === 'error') {
        assert.equal(response.status, 500);
        assert.equal((await response.json()).error.code, 'MOCK_ERROR');
        const login = await fetch(`${base}/api/auth/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: 'linh@gradstudio.test', password: 'linh-demo' }),
        });
        assert.equal(login.status, 200);
      } else {
        assert.equal(response.status, 200);
        const data = await response.json();
        if (mode === 'empty') assert.deepEqual(data.services, []);
        if (mode === 'slow') assert.ok(elapsed >= 1900);
      }
    } finally {
      await stop(server);
    }
  }
});

test('GS-1023 seeded gallery accepts 30 selected photos and rejects 31', { timeout: 10000 }, async () => {
  const { server, base } = await start();
  try {
    const login = await fetch(`${base}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'linh@gradstudio.test', password: 'linh-demo' }),
    });
    const { token } = await login.json();
    const gallery = await fetch(`${base}/api/bookings/GS-1023/previews`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    assert.equal(gallery.status, 200);
    const { items } = await gallery.json();
    assert.equal(items.length, 31);

    const requestSelection = previewIds => fetch(`${base}/api/bookings/GS-1023/selection`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ previewIds }),
    });
    const accepted = await requestSelection(items.slice(0, 30).map(item => item.id));
    assert.equal(accepted.status, 200);
    assert.equal((await accepted.json()).selection.previewIds.length, 30);
    const rejected = await requestSelection(items.map(item => item.id));
    assert.equal(rejected.status, 400);
    assert.equal((await rejected.json()).error.code, 'VALIDATION_ERROR');
  } finally {
    await stop(server);
  }
});

test('deposit success rechecks resources and does not hold a newly conflicted slot', { timeout: 15000 }, async () => {
  const store = createStore();
  const { server, base } = await start('normal', store);
  try {
    async function request(method, path, token, body) {
      const response = await fetch(`${base}${path}`, {
        method,
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
          ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      return { status: response.status, body: await response.json() };
    }
    const login = async (email, password) =>
      (await request('POST', '/api/auth/login', null, { email, password })).body.token;
    const linh = await login('linh@gradstudio.test', 'linh-demo');
    const thao = await login('thao@gradstudio.test', 'thao-demo');
    await request('POST', '/api/conversations', linh, {
      message: 'Em muốn chụp tốt nghiệp có trang điểm.',
      bookingRequest: { serviceId: 'graduation', preferredStartAt: '2026-10-24T09:00:00+07:00', extraIds: ['makeup'] },
    });
    const segments = [
      { kind: 'MAKEUP', startAt: '2026-10-24T13:00:00+07:00', endAt: '2026-10-24T14:00:00+07:00', staffId: 'u-mai', roomId: null },
      { kind: 'SHOOT', startAt: '2026-10-24T14:00:00+07:00', endAt: '2026-10-24T16:00:00+07:00', staffId: 'u-tuan', roomId: 'room-b' },
    ];
    await request('POST', '/api/conversations/conv-1024/proposals', thao, {
      packageId: 'graduation-premium', extraIds: ['makeup'], segments,
    });
    await request('POST', '/api/conversations/conv-1024/proposals/prop-1/decision', linh, { decision: 'ACCEPT' });
    await request('POST', '/api/bookings', thao, { conversationId: 'conv-1024', proposalId: 'prop-1' });
    await request('POST', '/api/bookings/GS-1024/payments', linh, { kind: 'DEPOSIT' });

    store.bookings.push({
      id: 'GS-CONFLICT',
      customerId: 'u-customer2',
      status: 'CONFIRMED',
      segments: [{ ...segments[0], startAt: '2026-10-24T13:30:00+07:00', endAt: '2026-10-24T14:30:00+07:00' }],
    });
    const settled = await request('POST', '/api/payments/pay-1/result', linh, {
      resultToken: 'demo-pay-1-succeeded',
    });
    assert.equal(settled.status, 200);
    assert.equal(settled.body.payment.status, 'FAILED');
    assert.match(settled.body.payment.failureReason, /Mai/);
    assert.equal(settled.body.booking.status, 'PENDING_DEPOSIT');
    assert.deepEqual(store.jobs, []);
    assert.deepEqual(store.reminders, []);
  } finally {
    await stop(server);
  }
});
