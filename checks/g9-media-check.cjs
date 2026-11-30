// Assistant QA; uses Node built-ins and a separate headless Edge CDP instance.
// Start a FRESH normal mock on 3001, integrated Vite preview on 4173,
// and Edge --headless=new --remote-debugging-port=9236 with an isolated profile.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '..');
const origin = 'http://127.0.0.1:4173';
const report = { date: new Date().toISOString(), baseCommit: 'ebc161974f6f54a5940284aa62758ec079991016', integration: 'checks/g9-router-handoff.patch applied only in temporary worktree', javascript: true, checks: [], responsive: [] };
const record = (name, evidence) => { report.checks.push({ name, status: 'PASS', evidence }); console.log('PASS', name); };

(async () => {
  const tab = await (await fetch('http://127.0.0.1:9236/json/new?about:blank', { method: 'PUT' })).json();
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
  async function reload(ready) {
    await evaluate('window.beforeReload=true'); await call('Page.reload');
    await wait(`!window.beforeReload && ${has(ready)}`);
  }
  const checked = () => evaluate(`[...document.querySelectorAll('.gallery-choice input:checked')].map(e=>e.parentElement.textContent)`);
  async function gallery(id) {
    await goto('/customer/bookings/'+id, 'Lịch hẹn '+id);
    await wait(`!!document.querySelector('a[href$="/gallery"]')`);
    await click('a[href$="/gallery"]'); await wait(has('Đang chọn:'));
  }
  try {
    await call('Page.enable'); await call('Runtime.enable'); await call('Network.enable');
    await call('Page.addScriptToEvaluateOnNewDocument',{source:`window.urls={created:[],revoked:[]};const create=URL.createObjectURL,revoke=URL.revokeObjectURL;URL.createObjectURL=function(b){const u=create(b);urls.created.push(u);return u;};URL.revokeObjectURL=function(u){urls.revoked.push(u);return revoke(u);};`});
    await login('linh');
    await call('Network.setBlockedURLs',{urls:['*GS-1024/previews/*/file']});
    await gallery('GS-1024'); await wait(has('Không tải được ảnh.'));
    await call('Network.setBlockedURLs',{urls:[]}); await button('Thử lại');
    await wait(`document.querySelector('.customer-gallery img')?.naturalWidth>0`);
    record('Private image error and inline retry','Browser blocks image request only; retry decodes real mock image');
    for(const width of [360,768,1280]) {
      await call('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:false});
      const layout=await evaluate(`({width:innerWidth,scroll:document.documentElement.scrollWidth,client:document.documentElement.clientWidth,targets:[...document.querySelectorAll('main button,main a,.gallery-choice')].map(e=>({label:e.textContent,height:e.getBoundingClientRect().height})),bodyFont:getComputedStyle(document.body).fontSize})`);
      assert.equal(layout.scroll,layout.client); assert.ok(layout.targets.every(t=>t.height>=44)); report.responsive.push(layout);
      const shot=await call('Page.captureScreenshot',{format:'png',captureBeyondViewport:true}); fs.writeFileSync(path.join(root,'screenshots/g9-'+width+'.png'),Buffer.from(shot.data,'base64'));
    }
    record('Loaded-image responsive layout and targets',report.responsive);
    const created=await evaluate('urls.created.slice()'); await click('main a[href="/customer/bookings/GS-1024"]');
    await wait(`!document.querySelector('.customer-gallery')`);
    assert.ok(await evaluate(`${JSON.stringify(created)}.every(u=>urls.revoked.includes(u))`));
    record('Private blob cleanup on navigation','All gallery object URLs revoked');
  } catch(error) {report.checks.push({name:'Execution',status:'FAIL',evidence:error.stack});console.error(error);process.exitCode=1;}
  finally {await call('Network.setBlockedURLs',{urls:[]});fs.writeFileSync(path.join(root,'checks/g9-media-results.json'),JSON.stringify(report,null,2));ws.close();}
})();
