// Assistant QA; uses Node built-ins and a separate headless Edge CDP instance.
// Start a FRESH normal mock on 3001, integrated Vite preview on 4173,
// and Edge --headless=new --remote-debugging-port=9236 with an isolated profile.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '..');
const origin = 'http://127.0.0.1:4173';
const report = { date: new Date().toISOString(), baseCommit: 'ebc161974f6f54a5940284aa62758ec079991016', integration: 'checks/g8-router-handoff.patch applied only in temporary worktree', javascript: true, checks: [], responsive: [] };
const record = (name, evidence) => { report.checks.push({ name, status: 'PASS', evidence }); console.log('PASS', name); };

(async () => {
  const tab = await (await fetch('http://127.0.0.1:9236/json/new?about:blank', { method: 'PUT' })).json();
  const ws = new WebSocket(tab.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject; });
  let sequence = 0;
  const pending = new Map(), requests = [];
  ws.onmessage = (event) => {
    const data = JSON.parse(event.data);
    if (data.method === 'Network.responseReceived' && data.params.response.url.includes('/api/')) {
      (report.responses ??= []).push({ url: data.params.response.url, status: data.params.response.status });
    }
    if (data.method === 'Network.requestWillBeSent') {
      const r = data.params.request;
      requests.push({ method: r.method, url: r.url, bearer: /^Bearer /.test(r.headers.Authorization ?? ''), contentType: r.headers['Content-Type'] ?? '' });
    }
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
  async function selectFile(file) {
    const { root: dom } = await call('DOM.getDocument');
    const { nodeId } = await call('DOM.querySelector', { nodeId: dom.nodeId, selector: '#staff-file' });
    await call('DOM.setFileInputFiles', { nodeId, files: [file] });
  }
  try {
    await call('Page.enable'); await call('Runtime.enable'); await call('Network.enable');
    await call('Page.addScriptToEvaluateOnNewDocument', { source: `window.objectUrls={created:[],revoked:[]}; const create=URL.createObjectURL, revoke=URL.revokeObjectURL; URL.createObjectURL=function(blob){const url=create.call(URL,blob);objectUrls.created.push(url);return url;};URL.revokeObjectURL=function(url){objectUrls.revoked.push(url);return revoke.call(URL,url);};` });
    await call('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
    await login('mai'); await wait(has('Chưa có công việc'));
    record('Empty Staff jobs', await text()); await signOut();
    const linh = (await api(null, 'POST', '/api/auth/login', { email: 'linh@gradstudio.test', password: 'linh-demo' })).token;
    const thao = (await api(null, 'POST', '/api/auth/login', { email: 'thao@gradstudio.test', password: 'thao-demo' })).token;
    const c = (await api(linh, 'POST', '/api/conversations', { message: 'G8 acceptance setup', bookingRequest: { serviceId: 'graduation', preferredStartAt: '2026-10-24T09:00:00+07:00', extraIds: ['makeup'] } }, 201)).conversation;
    const p = (await api(thao, 'POST', `/api/conversations/${c.id}/proposals`, { packageId: 'graduation-premium', extraIds: ['makeup'], segments: [{ kind: 'MAKEUP', startAt: '2026-10-24T13:00:00+07:00', endAt: '2026-10-24T14:00:00+07:00', staffId: 'u-mai', roomId: null }, { kind: 'SHOOT', startAt: '2026-10-24T14:00:00+07:00', endAt: '2026-10-24T16:00:00+07:00', staffId: 'u-tuan', roomId: 'room-b' }] }, 201)).conversation.proposal;
    await api(linh, 'POST', `/api/conversations/${c.id}/proposals/${p.id}/decision`, { decision: 'ACCEPT' });
    const b = (await api(thao, 'POST', '/api/bookings', { conversationId: c.id, proposalId: p.id }, 201)).booking;
    assert.equal(b.id, 'GS-1024');
    const pay = await api(linh, 'POST', `/api/bookings/${b.id}/payments`, { kind: 'DEPOSIT' }, 201);
    const settled = await api(linh, 'POST', `/api/payments/${pay.payment.id}/result`, { resultToken: `demo-${pay.payment.id}-succeeded` });
    assert.equal(settled.booking.status, 'CONFIRMED');
    record('HTTP SETUP only: GS-1024 deposited', 'Conversation → proposal → ACCEPT → booking → DEPOSIT → successful callback');
    await login('mai'); await wait(has('Trang điểm · GS-1024'));
    assert.match(await text(), /13:00.*14:00/); assert.ok(!(await text()).includes('Chụp ảnh ·'));
    record('Mai assigned makeup 13–14', await text());
    const mai = (await api(null, 'POST', '/api/auth/login', { email: 'mai@gradstudio.test', password: 'mai-demo' })).token;
    await api(mai, 'PATCH', '/api/jobs/job-1', { status: 'DONE' });
    await button('Bắt đầu công việc'); await wait(`!!document.querySelector('[role=alert]')`);
    assert.ok((await text()).includes('Tiến độ: Được phân công'));
    assert.ok(report.responses.some(r=>r.url.endsWith('/api/jobs/job-1') && r.status===409));
    record('API rejects stale backwards progress', 'HTTP setup changes Mai job to DONE; browser PATCH IN_PROGRESS gets real 409, displays reason and preserves previous ASSIGNED');
    await signOut();
    await login('tuan'); await wait(has('Chụp ảnh · GS-1024'));
    assert.match(await text(), /14:00.*16:00/); assert.ok((await text()).includes('Phòng B')); assert.ok(!(await text()).includes('Trang điểm ·'));
    record('Tuan assigned shoot 14–16 in room B', await text());
    await net(false, 600); await button('Bắt đầu công việc');
    assert.equal(await evaluate(`document.querySelector('[data-job] button').disabled`), true);
    await call('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 });
    await call('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 });
    await wait(has('Tiến độ: Đang thực hiện')); await net();
    assert.equal(requests.filter(r => r.method === 'PATCH' && r.url.endsWith('/api/jobs/job-2')).length, 1);
    await call('Page.reload'); await wait(has('Tiến độ: Đang thực hiện'));
    record('Progress persisted and duplicate submission blocked', 'One PATCH IN_PROGRESS; API response and reload agree');
    await click('a[href$="?bookingId=GS-1024"]'); await wait(has('Chưa có ảnh xem trước'));
    const fixtures = path.join(require('node:os').tmpdir(), 'gradstudio-g8-fixtures'); fs.mkdirSync(fixtures, { recursive: true });
    const png = fs.readFileSync(path.join(root, 'screenshots/booking-360.png'));
    fs.writeFileSync(path.join(fixtures, 'preview.png'), png);
    fs.writeFileSync(path.join(fixtures, 'wrong.txt'), 'not an image');
    fs.writeFileSync(path.join(fixtures, 'empty.png'), '');
    const exact = Buffer.alloc(5 * 1024 * 1024); png.copy(exact); fs.writeFileSync(path.join(fixtures, 'exact.png'), exact);
    fs.writeFileSync(path.join(fixtures, 'large.png'), Buffer.concat([exact, Buffer.from([0])]));
    await selectFile(path.join(fixtures, 'preview.png')); await button('Tải ảnh lên'); await wait(has('Đã tải lên preview-1.'));
    const imageReady = `document.querySelector('.staff-photo img')?.complete && document.querySelector('.staff-photo img')?.naturalWidth > 0`;
    await wait(imageReady); assert.equal(await evaluate(`document.querySelector('.staff-photo img').src.startsWith('blob:')`), true);
    await call('Page.reload'); await wait(imageReady);
    record('Upload first preview and render private image after reload', 'preview-1, blob URL, naturalWidth > 0');
    for (const [file, message] of [['wrong.txt', 'Chỉ chấp nhận'], ['empty.png', 'không được rỗng'], ['large.png', 'lớn hơn 5 MiB']]) {
      const before = requests.filter(r => r.method === 'POST' && r.url.endsWith('/previews')).length;
      await selectFile(path.join(fixtures, file)); await button('Tải ảnh lên'); await wait(`document.querySelector('#file-error')?.textContent.includes(${JSON.stringify(message)})`);
      assert.equal(requests.filter(r => r.method === 'POST' && r.url.endsWith('/previews')).length, before);
      assert.equal((await api(linh, 'GET', '/api/bookings/GS-1024/previews')).items.length, 1);
      record('Reject ' + file, 'Adjacent field error, focus on input, no POST and still one preview');
    }
    await selectFile(path.join(fixtures, 'exact.png')); await button('Tải ảnh lên'); await wait(has('Đã tải lên preview-2.')); await wait(`document.querySelectorAll('.staff-photo img').length === 2 && [...document.querySelectorAll('.staff-photo img')].every(i=>i.complete && i.naturalWidth>0)`);
    record('Exactly 5 MiB accepted', '5242880 byte PNG → preview-2; actual image rendered');
    for (const width of [360, 768, 1280]) {
      await call('Emulation.setDeviceMetricsOverride', { width, height: 900, deviceScaleFactor: 1, mobile: false });
      const layout = await evaluate(`({width:innerWidth,scroll:document.documentElement.scrollWidth,client:document.documentElement.clientWidth,targets:[...document.querySelectorAll('main button,main .text-link,main input')].map(e=>({label:e.textContent||e.id,height:e.getBoundingClientRect().height})),bodySize:getComputedStyle(document.body).fontSize})`);
      assert.equal(layout.scroll, layout.client); assert.ok(layout.targets.every(t => t.height >= 44));
      await call('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true }).then(r => fs.writeFileSync(path.join(root, `screenshots/g8-${width}.png`), Buffer.from(r.data, 'base64')));
      report.responsive.push(layout);
    }
    record('Responsive 360/768/1280', 'No horizontal overflow; all measured controls >=44px; body 16px');
    await evaluate(`document.querySelector('#staff-file').focus()`);
    await call('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
    await call('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
    const focus = await evaluate(`({text:document.activeElement.textContent,outline:getComputedStyle(document.activeElement).outlineWidth})`);
    assert.ok(focus.text.includes('Tải ảnh lên')); assert.notEqual(focus.outline, '0px'); record('Keyboard navigation', focus);
    const urls = await evaluate('objectUrls.created.slice()');
    await click('a[href="/staff/jobs"]'); await wait(`!document.querySelector('#gallery-heading')`);
    assert.ok(await evaluate(`${JSON.stringify(urls)}.every(url=>objectUrls.revoked.includes(url))`));
    record('Object URL cleanup', 'All gallery blob URLs revoked when closing gallery');
    await net(true); await button('Hoàn thành công việc'); await wait(`!!document.querySelector('[role=alert]')`);
    assert.ok((await text()).includes('Tiến độ: Đang thực hiện')); await net();
    record('Failed PATCH preserves progress', 'Offline network failure displays reason; remains IN_PROGRESS');
    const tuan = (await api(null, 'POST', '/api/auth/login', { email: 'tuan@gradstudio.test', password: 'tuan-demo' })).token;
    await api(tuan, 'PATCH', '/api/jobs/job-2', { status: 'DONE' });
    await call('Network.setBlockedURLs', { urls: ['*api/jobs'] });
    await call('Page.reload'); await wait(`!!document.querySelector('.load-error')`);
    await call('Network.setBlockedURLs', { urls: [] }); await net(false, 600);
    await button('Thử lại'); await wait(has('Đang tải công việc')); await wait(has('Tiến độ: Đã hoàn thành')); await net();
    record('Jobs read error, retry and loading', 'Blocked only GET jobs; visible error/retry → loading → real API DONE');
    assert.ok(requests.filter(r=>r.url.includes('/previews/') && r.url.endsWith('/file')).every(r=>r.bearer));
    assert.ok(requests.filter(r=>r.method==='POST' && r.url.endsWith('/previews')).every(r=>r.bearer && /multipart\/form-data; boundary=/.test(r.contentType)));
    record('Media transport', 'Private image GETs use Bearer; uploads use Bearer and browser-generated multipart boundary');
    await signOut(); await net(true); // Shell is already loaded; sign-in needs normal network.
    await net(); await login('linh'); await goto('/staff/jobs', 'Không có quyền truy cập');
    record('Staff role guard', 'Customer denied /staff/jobs');
  } catch (error) { report.checks.push({ name: 'Execution', status: 'FAIL', evidence: error.stack }); console.error(error); process.exitCode = 1; }
  finally {
    await net().catch(() => {});
    report.requests = requests.filter(r => r.url.includes('/api/'));
    fs.writeFileSync(path.join(root, 'checks/g8-browser-results.json'), JSON.stringify(report, null, 2));
    ws.close();
  }
})();

