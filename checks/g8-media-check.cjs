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
  try {
    await call('Page.enable'); await call('Runtime.enable'); await call('Network.enable');
    const png = fs.readFileSync(path.join(root, 'screenshots/booking-360.png')).toString('base64');
    // Browser-only fixtures: real login/session and built React, simulated jobs,
    // lists and media. Deliberately deliver A even after its signal is aborted.
    await call('Page.addScriptToEvaluateOnNewDocument', { source: `
      const realFetch = window.fetch.bind(window);
      window.qa = { mode:'race', events:[], urls:{}, revoked:[], violations:[] };
      const create = URL.createObjectURL.bind(URL), revoke = URL.revokeObjectURL.bind(URL);
      URL.createObjectURL = blob => { const url=create(blob); qa.urls[url]=blob.qaBooking; return url; };
      URL.revokeObjectURL = url => { qa.revoked.push(url); revoke(url); };
      const inspect = () => {
        if(document.querySelector('#gallery-heading')?.textContent.includes('QA-B')) {
          for(const img of document.querySelectorAll('.staff-photo img')) {
            if(qa.urls[img.src]==='QA-A') qa.violations.push('A image under B');
          }
        }
      };
      new MutationObserver(inspect).observe(document,{subtree:true,childList:true,attributes:true});
      const json = data => new Response(JSON.stringify(data),{status:200,headers:{'Content-Type':'application/json'}});
      const photo = booking => {
        const bytes=Uint8Array.from(atob(${JSON.stringify(png)}),c=>c.charCodeAt(0));
        const blob=new Blob([bytes],{type:'image/png'}); blob.qaBooking=booking;
        const response=new Response(blob); response.blob=async()=>blob; return response;
      };
      window.fetch = async (path,options={}) => {
        if(path==='/api/jobs') return json({items:['QA-A','QA-B'].map((bookingId,i)=>({id:'qa-job-'+i,bookingId,kind:'SHOOT',startAt:'2026-10-24T14:00:00+07:00',endAt:'2026-10-24T16:00:00+07:00',location:'QA fixture room',status:'ASSIGNED'}))});
        const match=String(path).match(/^\\/api\\/bookings\\/(QA-[AB])\\/previews(.*)$/);
        if(!match) return realFetch(path,options);
        const booking=match[1], tail=match[2];
        qa.events.push({path,bearer:/^Bearer /.test(options.headers?.Authorization||'')});
        if(!tail) return json({items:(qa.mode==='401'?['visible','expired']:['photo']).map(id=>({id,url:path+'/'+id+'/file',alt:booking+' simulated preview '+id})),selection:{previewIds:[],limit:30}});
        if(tail==='/expired/file') return new Promise(resolve=>{qa.release401=()=>{qa.events.push({response:401});resolve(new Response(JSON.stringify({error:{code:'UNAUTHENTICATED',message:'Simulated expired session'}}),{status:401,headers:{'Content-Type':'application/json'}}));};});
        if(booking==='QA-A') return new Promise(resolve=>{
          options.signal.addEventListener('abort',()=>qa.events.push({aborted:'QA-A'}));
          qa.releaseA=()=>{qa.events.push({lateResponse:'QA-A',signalAborted:options.signal.aborted});resolve(photo(booking));};
        });
        return photo(booking);
      };
    ` });
    await login('tuan'); await wait(has('Chụp ảnh · QA-B'));
    await click('a[href$="?bookingId=QA-A"]'); await wait('typeof qa.releaseA === "function"');
    assert.ok((await text()).includes('Đang tải ảnh'));
    await click('a[href$="?bookingId=QA-B"]');
    await wait(`document.querySelector('.staff-photo img')?.naturalWidth > 0`);
    assert.equal(await evaluate(`qa.urls[document.querySelector('.staff-photo img').src]`), 'QA-B');
    await evaluate('qa.releaseA()');
    await evaluate('new Promise(resolve=>setTimeout(resolve,300))');
    assert.deepEqual(await evaluate('qa.violations'), []);
    assert.equal(await evaluate(`Object.values(qa.urls).includes('QA-A')`), false);
    assert.ok(await evaluate(`qa.events.some(e=>e.lateResponse==='QA-A' && e.signalAborted)`));
    record('A to B while A pending, including late A response', await evaluate('({events:qa.events,violations:qa.violations,displayed:[...document.querySelectorAll(".staff-photo img")].map(i=>qa.urls[i.src])})'));
    await click('a[href="/staff/jobs"]'); await wait(`!document.querySelector('#gallery-heading')`);
    await evaluate(`qa.mode='401'`);
    await click('a[href$="?bookingId=QA-B"]');
    await wait(`typeof qa.release401 === 'function' && document.querySelector('.staff-photo img')?.naturalWidth>0`);
    const before = await evaluate('Object.keys(qa.urls)');
    await evaluate('qa.release401()');
    await wait(`location.pathname==='/sign-in' && !!document.querySelector('input[type=password]')`);
    const after = await evaluate(`({session:sessionStorage.getItem('gradstudio.session'),privateImages:document.querySelectorAll('.staff-photo img').length,loading:document.querySelectorAll('.loading').length,account:!!document.querySelector('.account-bar'),revoked:qa.revoked,events:qa.events})`);
    assert.equal(after.session,null); assert.equal(after.privateImages,0); assert.equal(after.loading,0); assert.equal(after.account,false);
    assert.ok(before.every(url=>after.revoked.includes(url)));
    record('Simulated image 401 after successful list and visible private image', after);
    report.setup = 'Real normal mock login for Tuấn. Browser-only fetch fixtures QA-A/QA-B jobs, preview lists and PNG bytes; no real booking created. A delay intentionally ignores abort to deliver a late response. 401 is simulated at image fetch boundary. Built app and shared session/route guard are real.';
  } catch(error) { recordFailure(error); }
  finally {
    fs.writeFileSync(path.join(root,'checks/g8-media-results.json'),JSON.stringify(report,null,2));
    ws.close();
  }
  function recordFailure(error) { report.checks.push({name:'Execution',status:'FAIL',evidence:error.stack}); console.error(error); process.exitCode=1; }
})();
