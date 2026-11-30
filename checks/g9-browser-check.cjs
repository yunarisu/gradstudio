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
    await call('Page.addScriptToEvaluateOnNewDocument', { source: `window.urls={created:[],revoked:[]}; const create=URL.createObjectURL,revoke=URL.revokeObjectURL;URL.createObjectURL=function(b){const u=create(b);urls.created.push(u);return u;};URL.revokeObjectURL=function(u){urls.revoked.push(u);return revoke(u);};` });
    await call('Emulation.setDeviceMetricsOverride', { width:1280,height:900,deviceScaleFactor:1,mobile:false });
    await login('linh'); await gallery('GS-1023');
    await wait(`document.querySelectorAll('.gallery-choice input').length>=31`);
    for(let i=0;i<30;i++) await click(`.customer-gallery article:nth-child(${i+1}) input`);
    assert.ok(await evaluate(`[...document.querySelectorAll('button')].find(e=>e.textContent==='Thanh toán 70% còn lại').disabled`));
    await button('Lưu lựa chọn'); await wait(has('Đã lưu lựa chọn.'));
    const thirty = await checked(); assert.equal(thirty.length,30);
    await click('.customer-gallery article:nth-child(31) input'); await wait(has('tối đa 30 ảnh'));
    assert.deepEqual(await checked(),thirty);
    await reload('Đã lưu: 30 ảnh'); assert.deepEqual(await checked(),thirty);
    record('GS-1023 save 30, reject 31st, reload exact selection', thirty);
    await click('.customer-gallery article:nth-child(1) input');
    await click('.customer-gallery article:nth-child(31) input'); assert.equal((await checked()).length,30);
    await net(true); await button('Lưu lựa chọn'); await wait(`!!document.querySelector('[role=alert]')`);
    const edited=await checked(); assert.equal(edited.length,30); await net();
    await button('Lưu lựa chọn'); await wait(has('Đã lưu lựa chọn.')); assert.deepEqual(await checked(),edited);
    record('Replace selection and preserve draft on failed save', 'Unchecked first, checked 31st; offline save retained draft; retry saved');
    const linh=(await api(null,'POST','/api/auth/login',{email:'linh@gradstudio.test',password:'linh-demo'})).token;
    const thao=(await api(null,'POST','/api/auth/login',{email:'thao@gradstudio.test',password:'thao-demo'})).token;
    const tuan=(await api(null,'POST','/api/auth/login',{email:'tuan@gradstudio.test',password:'tuan-demo'})).token;
    const c=(await api(linh,'POST','/api/conversations',{message:'G9 setup',bookingRequest:{serviceId:'graduation',preferredStartAt:'2026-10-24T09:00:00+07:00',extraIds:['makeup']}},201)).conversation;
    const p=(await api(thao,'POST',`/api/conversations/${c.id}/proposals`,{packageId:'graduation-premium',extraIds:['makeup'],segments:[{kind:'MAKEUP',startAt:'2026-10-24T13:00:00+07:00',endAt:'2026-10-24T14:00:00+07:00',staffId:'u-mai',roomId:null},{kind:'SHOOT',startAt:'2026-10-24T14:00:00+07:00',endAt:'2026-10-24T16:00:00+07:00',staffId:'u-tuan',roomId:'room-b'}]},201)).conversation.proposal;
    await api(linh,'POST',`/api/conversations/${c.id}/proposals/${p.id}/decision`,{decision:'ACCEPT'});
    const b=(await api(thao,'POST','/api/bookings',{conversationId:c.id,proposalId:p.id},201)).booking; assert.equal(b.id,'GS-1024');
    const pay=await api(linh,'POST','/api/bookings/GS-1024/payments',{kind:'DEPOSIT'},201);
    await api(linh,'POST',`/api/payments/${pay.payment.id}/result`,{resultToken:`demo-${pay.payment.id}-succeeded`});
    await gallery('GS-1024'); await wait(has('Chưa có ảnh xem trước'));
    record('Empty gallery', 'Fresh real GS-1024 before Staff upload');
    const form=new FormData(); form.append('file',new Blob([fs.readFileSync(path.join(root,'screenshots/booking-360.png'))],{type:'image/png'}),'preview.png');
    const upload=await fetch('http://localhost:3001/api/bookings/GS-1024/previews',{method:'POST',headers:{Authorization:`Bearer ${tuan}`},body:form}); assert.equal(upload.status,201);
    assert.equal((await upload.json()).preview.id,'preview-1');
    record('HTTP SETUP GS-1024 and Staff preview-1', 'Real conversation, proposal, acceptance, booking, deposit and Tuấn multipart upload; G8 router not integrated');
    await button('Cập nhật từ studio'); await wait(`document.querySelector('.customer-gallery img')?.naturalWidth>0`);
    await click('.gallery-choice input');
    assert.ok(await evaluate(`[...document.querySelectorAll('button')].find(e=>e.textContent==='Thanh toán 70% còn lại').disabled`));
    await button('Lưu lựa chọn'); await wait(has('Đã lưu lựa chọn.'));
    for(const outcome of ['thất bại','thành công']) {
      await net(false,500); await button('Thanh toán 70% còn lại');
      assert.ok(await evaluate(`[...document.querySelectorAll('button')].find(e=>e.textContent==='Thanh toán 70% còn lại')?.disabled`));
      await wait(has('Thanh toán thử nghiệm')); await net(); await wait(has('1.260.000'));
      await button('Mô phỏng '+outcome); await wait(has('Thanh toán '+outcome));
      await button('Về lịch hẹn GS-1024').catch(async()=>click('a[href="/customer/bookings/GS-1024"]'));
      await wait(`location.pathname==='/customer/bookings/GS-1024' && !!document.querySelector('a[href$="/gallery"]')`);
      await click('a[href$="/gallery"]'); await wait(has('Đã lưu: 1 ảnh'));
      if(outcome==='thất bại') assert.ok((await text()).includes('Khoản còn phải trả: 1.260.000'));
      else await wait(has('Đang chờ studio bàn giao'));
      record('BALANCE '+outcome+' via shared G7 checkout',await text());
    }
    assert.equal(requests.filter(r=>r.method==='POST' && r.url.endsWith('/GS-1024/payments')).length,2);
    await api(thao,'PUT','/api/bookings/GS-1024/final-link',{url:'/assets/graduation.svg'});
    record('Admin G10 final link via HTTP', 'Real PUT final-link; not Admin browser interaction');
    await button('Cập nhật từ studio'); await wait(has('Nhận ảnh'));
    assert.equal(await evaluate(`document.querySelector('a[target=_blank]').getAttribute('href')`),'/assets/graduation.svg');
    await button('Nhận ảnh'); await wait(has('Trạng thái: Hoàn thành'));
    await reload('Trạng thái: Hoàn thành');
    await wait(`document.querySelector('.customer-gallery img')?.naturalWidth>0`);
    record('Receive confirmed by API and persists after reload', await text());
    for(const width of [360,768,1280]) {
      await call('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:false});
      const layout=await evaluate(`({width:innerWidth,scroll:document.documentElement.scrollWidth,client:document.documentElement.clientWidth})`);
      assert.equal(layout.scroll,layout.client); report.responsive.push(layout);
      const shot=await call('Page.captureScreenshot',{format:'png',captureBeyondViewport:true}); fs.writeFileSync(path.join(root,'screenshots/g9-'+width+'.png'),Buffer.from(shot.data,'base64'));
    }
    record('Responsive 360/768/1280',report.responsive);
    await gallery('GS-1023'); await wait(`!!document.querySelector('.gallery-choice input')`);
    await evaluate(`document.querySelector('.gallery-choice input:checked').setAttribute('data-keyboard','true');document.querySelector('[data-keyboard]').focus()`);
    const was=await evaluate(`document.querySelector('[data-keyboard]').checked`);
    await call('Input.dispatchKeyEvent',{type:'keyDown',key:' ',code:'Space',windowsVirtualKeyCode:32});
    await call('Input.dispatchKeyEvent',{type:'keyUp',key:' ',code:'Space',windowsVirtualKeyCode:32});
    assert.notEqual(await evaluate(`document.querySelector('[data-keyboard]').checked`),was);
    record('Keyboard checkbox selection', 'Space toggles labeled checkbox');
    await signOut(); await login('customer2'); await goto('/customer/bookings/GS-1024/gallery','Không tìm thấy booking');
    assert.equal(await evaluate(`document.querySelectorAll('.customer-gallery img').length`),0);
    record('customer2 ownership concealment','404 booking; no Linh image');
  } catch(error) { report.checks.push({name:'Execution',status:'FAIL',evidence:error.stack}); console.error(error);process.exitCode=1; }
  finally {
    await net().catch(()=>{});
    report.requests=requests.filter(r=>r.url.includes('/api/')).map(({method,url})=>({method,url}));
    fs.writeFileSync(path.join(root,'checks/g9-browser-results.json'),JSON.stringify(report,null,2));ws.close();
  }
})();
