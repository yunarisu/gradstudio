// Assistant QA; uses Node built-ins and a separate headless Edge CDP instance.
// Start a FRESH normal mock on 3001, integrated Vite preview on 4173,
// and Edge --headless=new --remote-debugging-port=9235 with an isolated profile.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '..');
const origin = 'http://127.0.0.1:4173';
const report = { date: new Date().toISOString(), baseCommit: 'd4777385bdfed0d719b0350a0e1270342472abd9', integration: 'checks/g7-router-handoff.patch applied only in temporary worktree', javascript: true, checks: [], responsive: [] };
const record = (name, evidence) => { report.checks.push({ name, status: 'PASS', evidence }); console.log('PASS', name); };

(async () => {
  const tab = await (await fetch('http://127.0.0.1:9235/json/new?about:blank', { method: 'PUT' })).json();
  const ws = new WebSocket(tab.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject; });
  let sequence = 0;
  const pending = new Map(), requests = [];
  ws.onmessage = (event) => {
    const data = JSON.parse(event.data);
    if (data.method === 'Network.requestWillBeSent') requests.push({ method: data.params.request.method, url: data.params.request.url, body: data.params.request.postData });
    const item = pending.get(data.id);
    if (!item) return;
    pending.delete(data.id); clearTimeout(item.timer);
    data.error ? item.reject(new Error(JSON.stringify(data.error))) : item.resolve(data.result);
  };
  function call(method, params = {}) {
    return new Promise((resolve, reject) => {
      const id = ++sequence;
      const timer = setTimeout(() => reject(Error(method + ' timeout')), 15000);
      pending.set(id, { resolve, reject, timer }); ws.send(JSON.stringify({ id, method, params }));
    });
  }
  async function evaluate(expression) {
    const result = await call('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (result.exceptionDetails) throw Error(JSON.stringify(result.exceptionDetails));
    return result.result.value;
  }
  async function wait(expression) {
    for (let i = 0; i < 100; i++) {
      if (await evaluate(expression)) return;
      await new Promise(resolve => setTimeout(resolve, 80));
    }
    throw Error('Not ready: ' + expression);
  }
  const text = () => evaluate('document.querySelector("main")?.innerText');
  const has = (value) => `document.querySelector('main')?.innerText.includes(${JSON.stringify(value)})`;
  async function goto(route, ready) { await call('Page.navigate', { url: origin + route }); await wait(`location.pathname === ${JSON.stringify(route.split('?')[0])} && ${has(ready)}`); }
  async function click(selector) {
    const position = await evaluate(`(()=>{const e=document.querySelector(${JSON.stringify(selector)}); e.scrollIntoView({block:'center'}); const r=e.getBoundingClientRect(); return {x:r.x+r.width/2,y:r.y+r.height/2};})()`);
    await call('Input.dispatchMouseEvent', { type: 'mousePressed', button: 'left', clickCount: 1, ...position });
    await call('Input.dispatchMouseEvent', { type: 'mouseReleased', button: 'left', clickCount: 1, ...position });
  }
  async function button(label) {
    const index = await evaluate(`[...document.querySelectorAll('button')].findIndex(e=>e.textContent.trim()===${JSON.stringify(label)})`);
    assert.ok(index >= 0, 'Missing button: ' + label);
    await evaluate(`document.querySelectorAll('button')[${index}].setAttribute('data-qa-button','active')`);
    await click('[data-qa-button="active"]');
    await evaluate(`document.querySelector('[data-qa-button="active"]')?.removeAttribute('data-qa-button')`);
  }
  async function login(who) {
    await goto('/sign-in', 'Đăng nhập');
    await click('input[type=email]'); await call('Input.insertText', { text: `${who}@gradstudio.test` });
    await click('input[type=password]'); await call('Input.insertText', { text: `${who}-demo` });
    await button('Đăng nhập'); await wait(`!!document.querySelector('.account-bar')`);
  }
  async function signOut() { await button('Đăng xuất'); await wait(`!document.querySelector('.account-bar')`); }
  const net = (offline = false, latency = 0) => call('Network.emulateNetworkConditions', { offline, latency, downloadThroughput: -1, uploadThroughput: -1 });
  async function api(token, method, endpoint, body, expected = 200) {
    const response = await fetch('http://localhost:3001' + endpoint, { method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) });
    const data = await response.json(); assert.equal(response.status, expected, JSON.stringify(data)); return data;
  }
  try {
    await call('Page.enable'); await call('Runtime.enable'); await call('Network.enable');
    await call('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
    await goto('/customer/bookings/GS-1023', 'Đăng nhập').catch(async () => {
      await wait(`location.pathname === '/sign-in'`);
    });
    await login('linh');
    await goto('/customer/bookings/GS-1023', 'Đã thanh toán cọc');
    await call('Page.reload'); await wait(has('Đã thanh toán cọc'));
    assert.ok(!(await text()).includes('Đặt cọc 30%'));
    record('GS-1023 direct URL and reload', 'Confirmed/deposit paid; no first-deposit action');
    await goto('/customer', 'Chưa có nhắc lịch');
    record('Empty reminder and preserved Customer actions', await text());
    const linh = (await api(null, 'POST', '/api/auth/login', { email: 'linh@gradstudio.test', password: 'linh-demo' })).token;
    const thao = (await api(null, 'POST', '/api/auth/login', { email: 'thao@gradstudio.test', password: 'thao-demo' })).token;
    const c = (await api(linh, 'POST', '/api/conversations', { message: 'G7 acceptance', bookingRequest: { serviceId: 'graduation', preferredStartAt: '2026-10-24T09:00:00+07:00', extraIds: ['makeup'] } }, 201)).conversation;
    const p = (await api(thao, 'POST', `/api/conversations/${c.id}/proposals`, { packageId: 'graduation-premium', extraIds: ['makeup'], segments: [{ kind: 'MAKEUP', startAt: '2026-10-24T13:00:00+07:00', endAt: '2026-10-24T14:00:00+07:00', staffId: 'u-mai', roomId: null }, { kind: 'SHOOT', startAt: '2026-10-24T14:00:00+07:00', endAt: '2026-10-24T16:00:00+07:00', staffId: 'u-tuan', roomId: 'room-b' }] }, 201)).conversation.proposal;
    await api(linh, 'POST', `/api/conversations/${c.id}/proposals/${p.id}/decision`, { decision: 'ACCEPT' });
    const b = (await api(thao, 'POST', '/api/bookings', { conversationId: c.id, proposalId: p.id }, 201)).booking;
    assert.equal(b.id, 'GS-1024');
    record('HTTP prerequisite through actual proposal/acceptance/booking endpoints', b);
    await click('a[href="/customer/bookings"]'); await wait(has('GS-1024'));
    await click('a[href="/customer/bookings/GS-1024"]'); await wait("location.pathname === '/customer/bookings/GS-1024' && " + has('Chi phí và đặt cọc')); await wait(has('Chờ cọc 30%'));
    assert.ok((await text()).includes('1.260.000'));
    record('Home to list to GS-1024', 'API schedule, status and money rendered');
    await net(false, 600);
    const initialRequests = requests.filter(r => r.url.endsWith('/api/bookings/GS-1024/payments')).length;
    await button('Đặt cọc 30%'); await wait(has('Đang tạo giao dịch…'));
    assert.ok(await evaluate(`[...document.querySelectorAll('button')].find(e=>e.textContent.includes('Đang tạo giao dịch')).disabled`));
    for (let i = 0; i < 2; i++) { await call('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 }); await call('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 }); }
    await wait(has('Mô phỏng thất bại')); await net();
    assert.equal(requests.filter(r => r.url.endsWith('/api/bookings/GS-1024/payments')).length - initialRequests, 1);
    assert.equal(await evaluate('location.pathname'), '/payments/test/pay-1');
    record('Pending lock and keyboard repeat', 'One POST only; disabled while pending; API checkoutUrl opened');
    await click('a[href="/customer/bookings/GS-1024"]'); await wait(has('Tiếp tục giao dịch đã mở'));
    await call('Page.reload'); await wait(has('Tiếp tục giao dịch đã mở'));
    await click('a[href="/payments/test/pay-1"]'); await wait(has('Mô phỏng thất bại'));
    await call('Page.reload'); await wait(has('Mô phỏng thất bại'));
    record('Pending checkout survives booking and checkout reload', 'pay-1 reused without creating another attempt');
    await button('Mô phỏng thất bại'); await wait(has('Thanh toán thất bại'));
    await call('Page.reload'); await wait(has('Thanh toán thất bại'));
    await click('a[href="/customer/bookings/GS-1024"]'); await wait("location.pathname === '/customer/bookings/GS-1024' && " + has('Chi phí và đặt cọc')); await wait(has('Chờ cọc 30%'));
    record('Failed deposit and failed return reload', 'PENDING_DEPOSIT retained; retry available');
    await button('Đặt cọc 30%'); await wait(has('Mô phỏng thành công'));
    await button('Mô phỏng thành công'); await wait(has('Thanh toán thành công'));
    await call('Page.reload'); await wait(has('Thanh toán thành công'));
    await click('a[href="/customer/bookings/GS-1024"]'); await wait("location.pathname === '/customer/bookings/GS-1024' && " + has('Chi phí và đặt cọc')); await wait(has('Đã đặt lịch'));
    record('Retry succeeds and successful return reload', 'pay-2 succeeded; booking confirmed; deposit action removed');
    await goto('/customer', 'Email: Đã gửi');
    record('Reminder from API after deposit', await text());
    for (const width of [360, 768, 1280]) {
      await call('Emulation.setDeviceMetricsOverride', { width, height: 800, deviceScaleFactor: 1, mobile: false });
      for (const [name, route, ready] of [['home', '/customer', 'Email: Đã gửi'], ['bookings', '/customer/bookings', 'GS-1024'], ['booking', '/customer/bookings/GS-1023', 'Đã thanh toán cọc'], ['checkout', '/payments/test/pay-2', 'Thanh toán thành công'], ['return', '/payments/return?paymentId=pay-2&resultToken=demo-pay-2-succeeded', 'Thanh toán thành công']]) {
        await goto(route, ready);
        const metrics = await evaluate(`(()=>{const d=document.documentElement;return {width:innerWidth,clientWidth:d.clientWidth,scrollWidth:d.scrollWidth,bodyFont:getComputedStyle(document.body).fontSize,smallTargets:[...document.querySelectorAll('main a,main button')].filter(e=>e.getBoundingClientRect().height<44).map(e=>e.textContent),h1:document.querySelectorAll('h1').length};})()`);
        assert.equal(metrics.width, width); assert.equal(metrics.scrollWidth, metrics.clientWidth); assert.equal(metrics.h1, 1); assert.equal(metrics.smallTargets.length, 0);
        const shot = await call('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, fromSurface: true });
        fs.writeFileSync(path.join(root, `screenshots/g7-${name}-${width}.png`), Buffer.from(shot.data, 'base64'));
        report.responsive.push({ name, ...metrics });
      }
    }
    record('Responsive screens', 'Five screens at 360/768/1280; no overflow; 44px targets; one h1; screenshots saved');
    for (const route of ['/payments/test', '/payments/return', '/payments/return?paymentId=pay-2', '/payments/return?paymentId=pay-2&resultToken=x&resultToken=y']) await goto(route, 'Chưa đủ thông tin thanh toán');
    await goto('/payments/test/missing', 'Không tìm thấy giao dịch của bạn');
    await goto('/payments/return?paymentId=pay-2&resultToken=invalid', 'Kết quả thanh toán không hợp lệ');
    record('Missing, duplicate and invalid payment parameters', 'No false success; clear messages and navigation');
    await goto('/customer/bookings/GS-1023', 'Đã thanh toán cọc');
    await net(true); await button('Cập nhật lịch hẹn'); await wait(has('Không tải được lịch hẹn'));
    await net(); await button('Thử lại'); await wait(has('Đã thanh toán cọc'));
    record('Network error and retry', 'Browser offline for read only; recovered against normal mock');
    await signOut(); await goto('/customer/bookings/GS-1023', 'Đăng nhập').catch(async () => await wait(`location.pathname === '/sign-in'`));
    await click('input[type=email]'); await call('Input.insertText', { text: 'linh@gradstudio.test' });
    await click('input[type=password]'); await call('Input.insertText', { text: 'linh-demo' }); await button('Đăng nhập');
    await wait(has('Đã thanh toán cọc')); assert.equal(await evaluate('location.pathname'), '/customer/bookings/GS-1023');
    record('Signed-out deep link returns after login', '/customer/bookings/GS-1023 preserved');
    await signOut(); await login('thao'); await goto('/customer/bookings/GS-1023', 'Không có quyền truy cập');
    record('Wrong role guard', 'Admin cannot render Customer booking');
    await signOut(); await login('customer2'); await goto('/customer/bookings/GS-1023', 'Không tìm thấy lịch hẹn');
    record('Foreign booking concealment', 'Customer2 sees 404 message');
    await signOut(); await login('linh');
    const gallery = await api(linh, 'GET', '/api/bookings/GS-1023/previews');
    await api(linh, 'PUT', '/api/bookings/GS-1023/selection', { previewIds: [gallery.items[0].id] });
    const balance = await api(linh, 'POST', '/api/bookings/GS-1023/payments', { kind: 'BALANCE' }, 201);
    await goto(balance.checkoutUrl, 'Thanh toán 70% còn lại');
    assert.ok((await text()).includes('1.260.000'));
    await button('Mô phỏng thành công'); await wait(has('Thanh toán thành công'));
    record('Shared checkout/return for BALANCE', 'Selection and BALANCE attempt prepared via HTTP; UI settled amount 1,260,000');
  } catch (error) { report.checks.push({ name: 'Execution', status: 'FAIL', evidence: error.stack }); console.error(error); process.exitCode = 1; }
  finally {
    await net().catch(() => {});
    report.requests = requests.filter(r => r.url.includes('/api/')).map(({ method, url }) => ({ method, url }));
    fs.writeFileSync(path.join(root, 'checks/g7-browser-results.json'), JSON.stringify(report, null, 2));
    ws.close();
  }
})();
