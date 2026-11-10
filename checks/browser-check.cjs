// Node 22+ built-ins only. Use an isolated headless Edge CDP instance on 9234.
// This file is QA tooling; none of the product pages loads JavaScript.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const { pathToFileURL, fileURLToPath } = require('node:url');
const root = path.resolve(__dirname, '..');
const port = process.env.GRADSTUDIO_CDP_PORT || '9234';
const base = `http://127.0.0.1:${port}`;

(async () => {
  const tab = await (await fetch(`${base}/json/new?about:blank`, { method: 'PUT' })).json();
  const ws = new WebSocket(tab.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject; });
  let next = 0;
  const pending = new Map();
  ws.onmessage = event => {
    const data = JSON.parse(event.data);
    if (!pending.has(data.id)) return;
    const item = pending.get(data.id);
    pending.delete(data.id); clearTimeout(item.timer);
    data.error ? item.reject(new Error(JSON.stringify(data.error))) : item.resolve(data.result);
  };
  function call(method, params = {}) {
    return new Promise((resolve, reject) => {
      const id = ++next;
      const timer = setTimeout(() => { pending.delete(id); reject(new Error(`Timed out: ${method}`)); }, 30000);
      pending.set(id, { resolve, reject, timer });
      ws.send(JSON.stringify({ id, method, params }));
    });
  }
  async function evaluate(expression) {
    const r = await call('Runtime.evaluate', { expression, returnByValue: true });
    if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails));
    return r.result.value;
  }
  async function navigate(name) {
    await call('Page.navigate', { url: pathToFileURL(path.join(root, name)).href });
    for (let i = 0; i < 50; i++) {
      await new Promise(resolve => setTimeout(resolve, 80));
      if (await evaluate(`document.readyState === 'complete' && location.pathname.endsWith(${JSON.stringify(name)})`)) return;
    }
    throw new Error(`Page not ready: ${name}`);
  }
  async function click(selector) {
    await evaluate(`document.querySelector(${JSON.stringify(selector)}).scrollIntoView({block:'center'})`);
    const p = await evaluate(`(() => {const r=document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()`);
    await call('Input.dispatchMouseEvent', { type: 'mousePressed', button: 'left', clickCount: 1, ...p });
    await call('Input.dispatchMouseEvent', { type: 'mouseReleased', button: 'left', clickCount: 1, ...p });
  }
  const samples = [];
  const sources = Object.fromEntries(['index.html','studio.html','booking.html','styles.css',...fs.readdirSync(path.join(root,'assets')).map(n=>'assets/'+n)].map(n=>[n,createHash('sha256').update(fs.readFileSync(path.join(root,n))).digest('hex')]));
  const report = { producer: 'Assistant-run Chrome for Testing CDP checks; not independent student review', date: '2026-11-10', checkedAtUtc: new Date().toISOString(), sources, browser: (await (await fetch(`${base}/json/version`)).json()).Browser, javascriptDisabled: true, protocol: 'file:', samples, navigation: [], labelFocus: [], keyboard: [] };
  try {
    await call('Page.enable'); await call('Runtime.enable');
    await call('Emulation.setScriptExecutionDisabled', { value: true });
    fs.mkdirSync(path.join(root, 'screenshots'), { recursive: true });
    for (const page of ['index', 'studio', 'booking']) {
      for (const width of [360, 768, 1280]) {
        await call('Emulation.setDeviceMetricsOverride', { width, height: 900, deviceScaleFactor: 1, mobile: true });
        await navigate(`${page}.html`);
        const sample = await evaluate(`(() => {
          const width=document.documentElement.clientWidth;
          const elements=[...document.querySelectorAll('body *')];
          const rect=e=>e.getBoundingClientRect();
          const controls=[...document.querySelectorAll('a,button')].map(e=>({text:e.innerText,height:rect(e).height,disabled:!!e.disabled}));
          const fields=[...document.querySelectorAll('input,textarea,select')].map(e=>({id:e.id,labels:[...e.labels].map(l=>l.innerText),readonly:e.readOnly,disabled:e.disabled}));
          const links=[...document.querySelectorAll('a')].map(e=>e.getAttribute('href'));
          const forms=[...document.querySelectorAll('form')].map(e=>({action:e.getAttribute('action'),method:e.method}));
          return {width,scrollWidth:document.documentElement.scrollWidth,bodyFont:getComputedStyle(document.body).fontSize,
            viewport:document.querySelector('meta[name=viewport]')?.content,
            overflow:elements.filter(e=>rect(e).width&& (rect(e).right>width+.5||rect(e).left<-.5)).map(e=>({tag:e.tagName,class:e.className,text:e.innerText?.slice(0,100)})),
            clippedRegions:elements.filter(e=>['auto','scroll','hidden','clip'].includes(getComputedStyle(e).overflowY)&&e.scrollHeight>e.clientHeight+1).map(e=>e.className),
            headings:[...document.querySelectorAll('h1,h2,h3,h4,h5,h6')].map(e=>({level:+e.tagName[1],text:e.innerText})),
            landmarks:[...document.querySelectorAll('header,nav,main,footer')].map(e=>e.tagName),controls,fields,links,forms,
            missingAlt:[...document.querySelectorAll('img')].filter(e=>!e.hasAttribute('alt')).length,
            brokenImages:[...document.images].filter(e=>!e.complete||!e.naturalWidth).map(e=>e.src),
            textColors:[...new Set(elements.filter(e=>[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim())).map(e=>{const s=getComputedStyle(e);let p=e,bg=s.backgroundColor;while(bg==='rgba(0, 0, 0, 0)'&&p.parentElement){p=p.parentElement;bg=getComputedStyle(p).backgroundColor;}return s.color+'|'+bg}))],
            selectedHour:document.querySelector('.studio-slot')?.innerText,
            bookingDisabled:document.querySelector('button[type=submit]')?.disabled,
            fullFormVisible:!!document.querySelector('#booking-remainder')};
        })()`);
        assert.equal(sample.width, width); assert.equal(sample.scrollWidth, width);
        assert.deepEqual(sample.overflow, []); assert.deepEqual(sample.clippedRegions, []);
        assert.equal(sample.headings.filter(h => h.level === 1).length, 1);
        let previous = 0; for (const h of sample.headings) { assert.ok(h.level <= previous + 1); previous = h.level; }
        assert.ok(['HEADER', 'NAV', 'MAIN', 'FOOTER'].every(t => sample.landmarks.includes(t)));
        assert.equal(sample.missingAlt, 0); assert.deepEqual(sample.brokenImages, []);
        assert.ok(parseFloat(sample.bodyFont) >= 16);
        assert.ok(sample.fields.every(f => f.labels.length > 0));
        if (width === 360) assert.ok(sample.controls.every(c => c.height >= 44), JSON.stringify(sample.controls));
        for (const href of [...sample.links, ...sample.forms.map(f => f.action)]) {
          assert.ok(href && !href.startsWith('#') && !href.startsWith('/'));
          const destination = new URL(href, pathToFileURL(path.join(root, page + '.html')));
          assert.ok(fs.existsSync(fileURLToPath(destination)));
        }
        if (page === 'studio') { assert.equal(sample.bookingDisabled, false); assert.ok(sample.selectedHour.includes('14:00')); assert.ok(sample.fullFormVisible); }
        const ax = await call('Accessibility.getFullAXTree');
        sample.accessibility = ax.nodes.filter(n => !n.ignored && ['banner','navigation','main','contentinfo','heading','textbox','button','link'].includes(n.role?.value)).map(n => ({role:n.role.value,name:n.name?.value}));
        const metrics = await call('Page.getLayoutMetrics');
        const screenshot = await call('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip: { x: 0, y: 0, width, height: Math.ceil(metrics.cssContentSize.height), scale: 1 } });
        fs.writeFileSync(path.join(root, 'screenshots', `${page}-${width}.png`), Buffer.from(screenshot.data, 'base64'));
        samples.push({ page, ...sample });
        console.log(`${page} ${width}: passed, height ${Math.ceil(metrics.cssContentSize.height)}`);
      }
    }
    await call('Emulation.setDeviceMetricsOverride', { width: 360, height: 900, deviceScaleFactor: 1, mobile: true });
    await navigate('index.html');
    await click('a[href="studio.html"]');
    await new Promise(resolve => setTimeout(resolve, 300));
    assert.ok((await evaluate('location.href')).includes('studio.html'));
    report.navigation.push('Customer → Admin via real role-labelled link: passed');
    for (const selector of ['label[for="booking-customer"]','label[for="booking-package"]']) {
      const id=await evaluate(`document.querySelector(${JSON.stringify(selector)}).htmlFor`);
      await click(selector); assert.equal(await evaluate('document.activeElement.id'),id);
      report.labelFocus.push(id + ': label click focuses control');
    }
    await click('button[type="submit"]');
    await new Promise(resolve => setTimeout(resolve, 300));
    assert.ok((await evaluate('location.href')).includes('booking.html'));
    assert.ok(await evaluate(`document.body.innerText.includes('GS-1024') && document.querySelector('button').disabled`));
    report.navigation.push('Admin → customer via native GET submit with JavaScript disabled: passed');
    for (const page of ['index','studio','booking']) {
      await navigate(page+'.html');
      await call('Input.dispatchKeyEvent',{type:'keyDown',key:'Tab',code:'Tab',windowsVirtualKeyCode:9});
      await call('Input.dispatchKeyEvent',{type:'keyUp',key:'Tab',code:'Tab',windowsVirtualKeyCode:9});
      const focused=await evaluate(`({tag:document.activeElement.tagName,text:document.activeElement.innerText,visible:document.activeElement.matches(':focus-visible')})`);
      assert.equal(focused.tag,'A'); assert.equal(focused.visible,true);
      report.keyboard.push({page,firstTab:focused});
    }
    function luminance(rgb) {
      const values=rgb.match(/[\d.]+/g).slice(0,3).map(Number).map(x=>{x/=255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4;});
      return values[0]*.2126+values[1]*.7152+values[2]*.0722;
    }
    const pairs=[...new Set(samples.flatMap(s=>s.textColors))];
    report.contrast=pairs.map(pair=>{const [fg,bg]=pair.split('|'); const a=luminance(fg),b=luminance(bg);return {fg,bg,ratio:+((Math.max(a,b)+.05)/(Math.min(a,b)+.05)).toFixed(2)};});
    assert.ok(report.contrast.every(c=>c.ratio>=4.5),JSON.stringify(report.contrast));
    report.passed=true;
    fs.writeFileSync(path.join(__dirname,'browser-results.json'),JSON.stringify(report,null,2)+'\n');
    console.log('Native navigation, label focus, keyboard smoke checks and text contrast: passed.');
  } finally { await call('Target.closeTarget',{targetId:tab.id}); ws.close(); }
})().catch(error => { console.error(error); process.exitCode=1; });
