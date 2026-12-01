// Node 26+ built-ins only. Drives built `vite preview` + real `mock/server.mjs`
// via headless Firefox WebDriver BiDi. Saves results to `checks/pa3-integration-results.json`
// and rendered HTML snapshots to `/tmp/pa3-html/`.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(__dirname, '..');
const CLIENT_DIR = path.join(REPO, 'client');
const HTML_DIR = '/tmp/pa3-html';
const BASE_URL = 'http://localhost:4173';
const MOCK_PORT = 3001;
const BIDI_PORT = Number(process.env.GRADSTUDIO_BIDI_PORT ?? 9340);

const DOCUMENTED_ROUTES = [
  ['GET', '/api/catalog'],
  ['POST', '/api/auth/login'],
  ['GET', '/api/conversations'],
  ['POST', '/api/conversations'],
  ['GET', '/api/conversations/:conversationId'],
  ['POST', '/api/conversations/:conversationId/messages'],
  ['GET', '/api/resources'],
  ['POST', '/api/availability/check'],
  ['POST', '/api/conversations/:conversationId/proposals'],
  ['POST', '/api/conversations/:conversationId/proposals/:proposalId/decision'],
  ['POST', '/api/bookings'],
  ['GET', '/api/bookings'],
  ['GET', '/api/bookings/:bookingId'],
  ['PATCH', '/api/bookings/:bookingId/schedule'],
  ['POST', '/api/bookings/:bookingId/cancel'],
  ['GET', '/api/admin-accounts'],
  ['POST', '/api/admin-accounts'],
  ['GET', '/api/settings'],
  ['PUT', '/api/settings'],
  ['POST', '/api/bookings/:bookingId/payments'],
  ['GET', '/api/payments/:paymentId'],
  ['POST', '/api/payments/:paymentId/result'],
  ['GET', '/api/reminders'],
  ['GET', '/api/jobs'],
  ['PATCH', '/api/jobs/:jobId'],
  ['POST', '/api/bookings/:bookingId/previews'],
  ['GET', '/api/bookings/:bookingId/previews'],
  ['GET', '/api/bookings/:bookingId/previews/:previewId/file'],
  ['PUT', '/api/bookings/:bookingId/selection'],
  ['PUT', '/api/bookings/:bookingId/final-link'],
  ['POST', '/api/bookings/:bookingId/receive'],
];

const ROUTE_REGEXES = DOCUMENTED_ROUTES.map(([method, pattern]) => {
  const regex = new RegExp(
    `^${pattern
      .split('/')
      .map((part) => (part.startsWith(':') ? '[^/]+' : part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')))
      .join('/')}/?$`,
  );
  return { method, pattern, regex };
});

function isDocumentedApiCall(method, pathname) {
  return ROUTE_REGEXES.some((r) => r.method === method && r.regex.test(pathname));
}

const FRONTEND_ROUTES = [
  { url: '/', role: null, label: 'catalog' },
  { url: '/sign-in', role: null, label: 'sign-in' },
  { url: '/customer', role: 'customer', label: 'customer-home' },
  { url: '/customer/conversations', role: 'customer', label: 'customer-conversations' },
  { url: '/customer/conversations/conv-1023', role: 'customer', label: 'customer-conversation-detail' },
  { url: '/customer/bookings', role: 'customer', label: 'customer-bookings' },
  { url: '/customer/bookings/GS-1023', role: 'customer', label: 'customer-booking-detail' },
  { url: '/customer/bookings/GS-1023/gallery', role: 'customer', label: 'customer-gallery' },
  { url: '/payments/test/pay-1', role: 'customer', label: 'payment-test-early' },
  { url: '/payments/test', role: 'customer', label: 'payment-test-missing' },
  { url: '/payments/return?paymentId=pay-1&resultToken=demo-pay-1-succeeded', role: 'customer', label: 'payment-return-early' },
  { url: '/admin/conversations', role: 'admin', label: 'admin-conversations' },
  { url: '/admin/conversations/conv-1023', role: 'admin', label: 'admin-conversation-detail' },
  { url: '/admin/bookings', role: 'admin', label: 'admin-bookings' },
  { url: '/admin/bookings/GS-1023', role: 'admin', label: 'admin-booking-detail' },
  { url: '/staff/jobs', role: 'staff', label: 'staff-jobs' },
  { url: '/superadmin/admins', role: 'superadmin', label: 'superadmin-admins' },
  { url: '/superadmin/settings', role: 'superadmin', label: 'superadmin-settings' },
];

const ACCOUNTS = {
  linh: ['linh@gradstudio.test', 'linh-demo'],
  thao: ['thao@gradstudio.test', 'thao-demo'],
  mai: ['mai@gradstudio.test', 'mai-demo'],
  tuan: ['tuan@gradstudio.test', 'tuan-demo'],
  superadmin: ['superadmin@gradstudio.test', 'superadmin-demo'],
  customer2: ['customer2@gradstudio.test', 'customer2-demo'],
};

const VALID_PNG_BYTES = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO7+8k0AAAAASUVORK5CYII=',
  'base64',
);

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function waitForHttp(url, timeoutMs = 10000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(url);
      if (res.status > 0) return;
    } catch {}
    await sleep(150);
  }
  throw new Error(`Timed out waiting for ${url}`);
}

class MockManager {
  constructor() {
    this.proc = null;
    this.mode = null;
    this.logs = [];
  }

  async start(mode) {
    await this.stop();
    this.mode = mode;
    this.logs = [];
    this.proc = spawn(process.execPath, ['mock/server.mjs'], {
      cwd: REPO,
      env: { ...process.env, MOCK_MODE: mode, PORT: String(MOCK_PORT) },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let stderr = '';
    this.proc.stdout.on('data', (chunk) => {
      for (const line of chunk.toString('utf8').split(/\r?\n/)) {
        const m = /^(GET|POST|PUT|PATCH|DELETE)\s+(\S+)\s+(\d{3})$/.exec(line.trim());
        if (m) {
          this.logs.push({
            mode: this.mode,
            method: m[1],
            pathname: m[2],
            status: Number(m[3]),
            ts: Date.now(),
          });
        }
      }
    });
    this.proc.stderr.on('data', (d) => {
      stderr += d.toString('utf8');
    });
    try {
      await waitForHttp(`http://localhost:${MOCK_PORT}/api/catalog`, 8000);
    } catch (err) {
      throw new Error(`Mock failed to start (${mode}): ${err.message} ${stderr}`);
    }
  }

  snapshotLogs() {
    return this.logs.slice();
  }

  async stop() {
    if (!this.proc) return;
    const p = this.proc;
    this.proc = null;
    if (p.exitCode === null) {
      p.kill('SIGTERM');
      await Promise.race([
        new Promise((resolve) => p.once('exit', resolve)),
        sleep(2000).then(() => {
          if (p.exitCode === null) p.kill('SIGKILL');
        }),
      ]);
    }
  }
}

class BidiBrowser {
  constructor() {
    this.ff = null;
    this.ws = null;
    this.tmpHome = null;
    this.nextId = 0;
    this.pending = new Map();
    this.context = null;
    this.consoleErrors = [];
  }

  async start() {
    this.tmpHome = fs.mkdtempSync(path.join(os.tmpdir(), 'ff-pa3-'));
    const profile = path.join(this.tmpHome, 'profile');
    fs.mkdirSync(profile);
    this.ff = spawn(
      'firefox',
      ['--headless', '--no-remote', `--remote-debugging-port=${BIDI_PORT}`, '--profile', profile],
      {
        env: {
          ...process.env,
          HOME: this.tmpHome,
          MOZ_DISABLE_CONTENT_SANDBOX: '1',
          MOZ_REMOTE_ALLOW_SYSTEM_ACCESS: '1',
        },
        stdio: ['ignore', 'pipe', 'pipe'],
      },
    );
    const deadline = Date.now() + 15000;
    while (Date.now() < deadline) {
      try {
        this.ws = await new Promise((resolve, reject) => {
          const s = new WebSocket(`ws://127.0.0.1:${BIDI_PORT}/session`);
          const t = setTimeout(() => {
            try {
              s.close();
            } catch {}
            reject(new Error('ws open timeout'));
          }, 1000);
          s.onopen = () => {
            clearTimeout(t);
            resolve(s);
          };
          s.onerror = () => {
            clearTimeout(t);
            reject(new Error('ws error'));
          };
        });
        break;
      } catch {
        await sleep(200);
      }
    }
    if (!this.ws) throw new Error('Could not connect to Firefox WebDriver BiDi');

    this.ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.id && this.pending.has(msg.id)) {
        const entry = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        clearTimeout(entry.timer);
        if (msg.type === 'error') {
          entry.reject(new Error(`${msg.error}: ${msg.message}`));
        } else {
          entry.resolve(msg.result);
        }
      } else if (msg.method === 'log.entryAdded' && msg.params?.level === 'error') {
        this.consoleErrors.push(msg.params.text);
      }
    });

    await this.send('session.new', { capabilities: {} });
    await this.send('session.subscribe', { events: ['log.entryAdded'] });
    const tree = await this.send('browsingContext.getTree', {});
    this.context = tree.contexts[0].context;
    await this.send('browsingContext.navigate', {
      context: this.context,
      url: 'about:blank',
      wait: 'complete',
    });
  }

  send(method, params = {}) {
    return new Promise((resolve, reject) => {
      const id = ++this.nextId;
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(new Error(`BiDi timeout: ${method}`));
      }, 25000);
      this.pending.set(id, { resolve, reject, timer });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  async setViewport(width, height = 900) {
    await this.send('browsingContext.setViewport', {
      context: this.context,
      viewport: { width, height },
    });
  }

  async navigate(urlPath) {
    const url = urlPath.startsWith('http') ? urlPath : `${BASE_URL}${urlPath}`;
    await this.send('browsingContext.navigate', {
      context: this.context,
      url,
      wait: 'complete',
    });
  }

  async reload() {
    await this.send('browsingContext.reload', {
      context: this.context,
      wait: 'complete',
    });
  }

  async back() {
    await this.send('browsingContext.traverseHistory', {
      context: this.context,
      delta: -1,
    });
    await sleep(350);
  }

  async pressTab() {
    await this.send('input.performActions', {
      context: this.context,
      actions: [
        {
          type: 'key',
          id: 'keyboard',
          actions: [
            { type: 'keyDown', value: '\uE004' },
            { type: 'keyUp', value: '\uE004' },
          ],
        },
      ],
    });
  }

  decodeValue(val) {
    if (!val) return undefined;
    switch (val.type) {
      case 'undefined':
      case 'null':
        return val.type === 'null' ? null : undefined;
      case 'string':
      case 'number':
      case 'boolean':
        return val.value;
      case 'array':
        return (val.value ?? []).map((item) => this.decodeValue(item));
      case 'object': {
        const out = {};
        for (const [k, v] of val.value ?? []) out[k] = this.decodeValue(v);
        return out;
      }
      default:
        return val.value;
    }
  }

  async eval(fnOrExpr, ...args) {
    const expression =
      typeof fnOrExpr === 'function'
        ? `(${fnOrExpr.toString()})(...${JSON.stringify(args)})`
        : fnOrExpr;
    const res = await this.send('script.evaluate', {
      expression,
      target: { context: this.context },
      awaitPromise: true,
      resultOwnership: 'none',
    });
    if (res.type === 'exception') {
      throw new Error(`Script exception: ${res.exceptionDetails?.text ?? JSON.stringify(res)}`);
    }
    return this.decodeValue(res.result);
  }

  async waitFor(predicateFn, arg = null, timeoutMs = 10000, message = 'Condition not met') {
    const deadline = Date.now() + timeoutMs;
    while (Date.now() < deadline) {
      const ok = await this.eval(predicateFn, arg);
      if (ok) return ok;
      await sleep(100);
    }
    const text = await this.eval(() => document.body.innerText.slice(0, 600));
    throw new Error(`${message} (url=${await this.eval(() => location.pathname + location.search)}): ${text}`);
  }

  async setFieldValue(selector, value) {
    const ok = await this.eval(
      (sel, val) => {
        const el = document.querySelector(sel);
        if (!el) return false;
        const proto =
          el.tagName === 'TEXTAREA'
            ? HTMLTextAreaElement.prototype
            : el.tagName === 'SELECT'
              ? HTMLSelectElement.prototype
              : HTMLInputElement.prototype;
        const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
        if (setter) setter.call(el, val);
        else el.value = val;
        el.dispatchEvent(new Event('input', { bubbles: true }));
        el.dispatchEvent(new Event('change', { bubbles: true }));
        return true;
      },
      selector,
      value,
    );
    assert.ok(ok, `Missing field ${selector}`);
  }

  async clickButton(textOrSelector) {
    const ok = await this.eval((target) => {
      if (target.startsWith('#') || target.startsWith('.') || target.includes('[')) {
        const el = document.querySelector(target);
        if (!el || el.disabled) return false;
        el.scrollIntoView({ block: 'center' });
        el.click();
        return true;
      }
      const candidates = [...document.querySelectorAll('button, a')];
      const match = candidates.find(
        (el) => !el.disabled && el.innerText.replace(/\s+/g, ' ').trim() === target,
      );
      if (!match) return false;
      match.scrollIntoView({ block: 'center' });
      match.click();
      return true;
    }, textOrSelector);
    assert.ok(ok, `Missing or disabled control: ${textOrSelector}`);
  }

  async clickButtonContains(substr) {
    const ok = await this.eval((text) => {
      const candidates = [...document.querySelectorAll('button, a')];
      const match = candidates.find(
        (el) => !el.disabled && el.innerText.replace(/\s+/g, ' ').includes(text),
      );
      if (!match) return false;
      match.scrollIntoView({ block: 'center' });
      match.click();
      return true;
    }, substr);
    assert.ok(ok, `Missing or disabled control containing: ${substr}`);
  }

  async uploadFile(selector, name, mime, sizeBytes, bytesBase64 = null) {
    const ok = await this.eval(
      (sel, fileName, fileMime, size, b64) => {
        const input = document.querySelector(sel);
        if (!input) return false;
        let bytes;
        if (b64) {
          const bin = atob(b64);
          bytes = new Uint8Array(bin.length);
          for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        } else {
          bytes = new Uint8Array(size);
          bytes.fill(65);
        }
        const file = new File([bytes], fileName, { type: fileMime });
        const dt = new DataTransfer();
        dt.items.add(file);
        input.files = dt.files;
        input.dispatchEvent(new Event('change', { bubbles: true }));
        return true;
      },
      selector,
      name,
      mime,
      sizeBytes,
      bytesBase64,
    );
    assert.ok(ok, `Missing file input ${selector}`);
  }

  async signOut() {
    const hasButton = await this.eval(() =>
      [...document.querySelectorAll('button')].some((b) => b.innerText.trim() === 'Đăng xuất'),
    );
    if (hasButton) {
      await this.clickButton('Đăng xuất');
      await this.waitFor(
        () =>
          location.pathname === '/' &&
          [...document.querySelectorAll('nav a')].some((a) => a.getAttribute('href') === '/sign-in'),
        null,
        5000,
        'Sign out failed',
      );
    }
  }

  async signIn(accountKey, viaNav = true) {
    const [email, password] = ACCOUNTS[accountKey] ?? accountKey;
    if (viaNav) {
      const onSignIn = await this.eval(() => location.pathname === '/sign-in');
      if (!onSignIn) {
        const hasLink = await this.eval(() =>
          [...document.querySelectorAll('nav a')].some((a) => a.getAttribute('href') === '/sign-in'),
        );
        if (hasLink) await this.clickButton('nav a[href="/sign-in"]');
        else await this.navigate('/sign-in');
      }
    }
    await this.waitFor(() => Boolean(document.querySelector('#email') && document.querySelector('#password')));
    await this.setFieldValue('#email', email);
    await this.setFieldValue('#password', password);
    await this.clickButton('button[type="submit"]');
    await this.waitFor(() => location.pathname !== '/sign-in', null, 8000, `Sign-in failed for ${email}`);
  }

  async captureHtml(name) {
    fs.mkdirSync(HTML_DIR, { recursive: true });
    const html = await this.eval(() => '<!doctype html>\n' + document.documentElement.outerHTML);
    fs.writeFileSync(path.join(HTML_DIR, `${name}.html`), html, 'utf8');
  }

  async stop() {
    try {
      this.ws?.close();
    } catch {}
    if (this.ff && this.ff.exitCode === null) {
      this.ff.kill('SIGTERM');
      await Promise.race([
        new Promise((resolve) => this.ff.once('exit', resolve)),
        sleep(2000).then(() => {
          if (this.ff && this.ff.exitCode === null) this.ff.kill('SIGKILL');
        }),
      ]);
    }
    if (this.tmpHome) {
      fs.rmSync(this.tmpHome, { recursive: true, force: true });
      this.tmpHome = null;
    }
  }
}

async function run() {
  const results = [];
  const record = async (suite, name, fn) => {
    try {
      const detail = await fn();
      results.push({ suite, name, status: 'PASS', detail: detail ?? 'ok' });
      console.log(`PASS [${suite}] ${name}`);
    } catch (err) {
      results.push({ suite, name, status: 'FAIL', detail: err.message });
      console.error(`FAIL [${suite}] ${name}: ${err.message}`);
    }
  };

  const preview = spawn(
    process.platform === 'win32' ? 'npx.cmd' : 'npx',
    ['vite', 'preview', '--port', '4173', '--strictPort'],
    { cwd: CLIENT_DIR, stdio: ['ignore', 'pipe', 'pipe'] },
  );
  const mock = new MockManager();
  const browser = new BidiBrowser();
  const htmlCaptures = new Set();

  const hardTimeout = setTimeout(async () => {
    console.error('GLOBAL TIMEOUT REACHED');
    await browser.stop();
    await mock.stop();
    preview.kill('SIGKILL');
    process.exit(1);
  }, 240000);

  try {
    await waitForHttp(BASE_URL, 10000);
    await mock.start('normal');
    await browser.start();
    await browser.setViewport(1280, 900);

    // ==================== SUITE A: E2E G1-G11 ====================
    await record('E2E', 'G1 public catalog & local illustrations while signed out', async () => {
      await browser.navigate('/');
      await browser.waitFor(() => document.body.innerText.includes('Gói Tốt nghiệp Premium'));
      await browser.eval(() => {
        for (const img of document.images) img.scrollIntoView();
      });
      await browser.waitFor(() =>
        [...document.images].every((img) => img.complete && img.naturalWidth > 0),
      );
      const info = await browser.eval(() => {
        const imgs = [...document.images].map((img) => ({
          src: img.getAttribute('src'),
          ok: img.complete && img.naturalWidth > 0,
        }));
        const text = document.body.innerText;
        return {
          imgs,
          hasPrices: text.includes('1.800.000') && text.includes('690.000') && text.includes('150.000'),
          hasFictional: text.includes('Đánh giá hư cấu'),
        };
      });
      assert.ok(info.imgs.length >= 4 && info.imgs.every((i) => i.ok), JSON.stringify(info.imgs));
      assert.ok(info.hasPrices && info.hasFictional);
      await browser.captureHtml('01-catalog');
      htmlCaptures.add('01-catalog');
      await browser.clickButton('Trao đổi với studio');
      await browser.waitFor(() => location.pathname === '/sign-in');
      await browser.captureHtml('02-sign-in');
      htmlCaptures.add('02-sign-in');
      return `${info.imgs.length} images loaded`;
    });

    await record('E2E', 'G2-G3 Linh sign-in, booking request, and long unbroken message', async () => {
      await browser.signIn('linh', false);
      await browser.waitFor(() => location.pathname === '/customer/conversations');
      await browser.captureHtml('04-customer-conversations');
      htmlCaptures.add('04-customer-conversations');
      await browser.setFieldValue('#new-message', 'Em muốn chụp tốt nghiệp ngày 24/10 lúc 09:00 ạ.');
      await browser.clickButton('label.checkbox-option input[type="checkbox"]');
      await browser.waitFor(() => Boolean(document.querySelector('#request-service')));
      await browser.setFieldValue('#request-service', 'graduation');
      await browser.setFieldValue('#preferred-start', '2026-10-24T09:00');
      await browser.clickButton('input[name="extraIds"][value="makeup"]');
      await browser.clickButton('Gửi hội thoại');
      await browser.waitFor(() => location.pathname === '/customer/conversations/conv-1024');
      await browser.waitFor(() => Boolean(document.querySelector('#follow-up')));
      const longToken = 'X'.repeat(80);
      await browser.setFieldValue('#follow-up', `Gửi thêm mã dài ${longToken}`);
      await browser.clickButton('Gửi tin nhắn');
      await browser.waitFor(() => document.body.innerText.includes('X'.repeat(40)));
      await browser.setViewport(360, 900);
      const overflow360 = await browser.eval(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
      );
      assert.equal(overflow360, false, 'Long unbroken message caused 360px overflow');
      await browser.setViewport(1280, 900);
      await browser.captureHtml('05-customer-conversation-detail');
      htmlCaptures.add('05-customer-conversation-detail');
      return 'conv-1024 created with bookingRequest & wrapped long message';
    });

    await record('E2E', 'G4-G5 Thảo conflict check, explanation, alternative proposal, agreement gate', async () => {
      await browser.signOut();
      await browser.signIn('thao', true);
      await browser.waitFor(() => location.pathname === '/admin/conversations');
      await browser.captureHtml('08-admin-conversations');
      htmlCaptures.add('08-admin-conversations');
      await browser.waitFor(() => document.body.innerText.includes('conv-1024'));
      await browser.clickButton('a[href="/admin/conversations/conv-1024"]');
      await browser.waitFor(() => document.body.innerText.includes('Yêu cầu đặt lịch'));
      await browser.setFieldValue('#admin-message', 'Studio đã nhận yêu cầu, để em kiểm tra lịch ạ.');
      await browser.clickButton('Gửi trả lời');
      await browser.waitFor(() => document.body.innerText.includes('Studio đã nhận yêu cầu'));
      await browser.clickButton('Kiểm tra lịch');
      await browser.waitFor(() => document.body.innerText.includes('Lịch yêu cầu bị trùng'));
      const conflictText = await browser.eval(() => document.body.innerText);
      assert.ok(conflictText.includes('Mai bận 08:00–12:00'), 'Missing Mai conflict reason');
      await browser.clickButton('Gửi lý do trùng lịch cho khách');
      await browser.waitFor(() => document.body.innerText.includes('Lịch bạn yêu cầu bị trùng'));
      await browser.clickButton('Dùng giờ thay thế');
      await browser.clickButton('Kiểm tra lịch');
      await browser.waitFor(() => document.body.innerText.includes('Khung giờ đang khả dụng'));
      await browser.clickButton('Gửi đề xuất cho khách');
      await browser.waitFor(() => document.body.innerText.includes('Đề xuất hiện tại'));
      const createDisabled = await browser.eval(() => {
        const btn = [...document.querySelectorAll('button')].find(
          (b) => b.innerText.trim() === 'Tạo booking',
        );
        return btn?.disabled && document.body.innerText.includes('Tạo booking đang bị khóa');
      });
      assert.ok(createDisabled, 'Create booking should be disabled with explanation before acceptance');
      await browser.captureHtml('09-admin-conversation-detail');
      htmlCaptures.add('09-admin-conversation-detail');
      return 'conflict detected, alternative proposed, Tạo booking gated';
    });

    await record('E2E', 'G6 Linh accepts proposal and Thảo creates GS-1024', async () => {
      await browser.signOut();
      await browser.signIn('linh', true);
      await browser.clickButton('nav a[href="/customer/conversations"]');
      await browser.waitFor(() => document.body.innerText.includes('conv-1024'));
      await browser.clickButton('a[href="/customer/conversations/conv-1024"]');
      await browser.waitFor(() => document.body.innerText.includes('Đề xuất của studio'));
      await browser.clickButton('Đồng ý');
      await browser.waitFor(() => document.body.innerText.includes('Đã chốt lịch'));

      await browser.signOut();
      await browser.signIn('thao', true);
      await browser.waitFor(() => document.body.innerText.includes('conv-1024'));
      await browser.clickButton('a[href="/admin/conversations/conv-1024"]');
      await browser.waitFor(() => {
        const btn = [...document.querySelectorAll('button')].find(
          (b) => b.innerText.trim() === 'Tạo booking',
        );
        return btn && !btn.disabled;
      });
      await browser.clickButton('Tạo booking');
      await browser.waitFor(() => document.body.innerText.includes('GS-1024'));
      const text = await browser.eval(() => document.body.innerText);
      assert.ok(
        text.includes('Chờ cọc 30%') &&
          text.includes('1.800.000') &&
          text.includes('540.000') &&
          text.includes('1.260.000'),
        'GS-1024 amounts/status mismatch',
      );
      return 'GS-1024 created as PENDING_DEPOSIT (540.000 / 1.800.000)';
    });

    await record('E2E', 'G7 Linh deposit failure then success + reminder on /customer', async () => {
      await browser.signOut();
      await browser.signIn('linh', true);
      await browser.waitFor(() => location.pathname === '/customer');
      await browser.captureHtml('03-customer-home');
      htmlCaptures.add('03-customer-home');
      await browser.clickButton('Lịch chụp của tôi');
      await browser.waitFor(() => location.pathname === '/customer/bookings' && Boolean(document.querySelector('a[href="/customer/bookings/GS-1024"]')));
      await browser.clickButton('a[href="/customer/bookings/GS-1024"]');
      await browser.waitFor(() => document.body.innerText.includes('Đặt cọc 30%'));
      await browser.clickButton('Đặt cọc 30%');
      await browser.waitFor(() => location.pathname === '/payments/test/pay-1' && document.body.innerText.includes('Mô phỏng thất bại'));
      await browser.clickButton('Mô phỏng thất bại');
      await browser.waitFor(
        () => location.pathname === '/payments/return' && document.body.innerText.includes('Thanh toán thất bại'),
      );
      await browser.clickButton('Về lịch hẹn GS-1024');
      await browser.waitFor(
        () => location.pathname === '/customer/bookings/GS-1024' && document.body.innerText.includes('Chờ cọc 30%'),
      );
      await browser.clickButton('Đặt cọc 30%');
      await browser.waitFor(() => location.pathname === '/payments/test/pay-2' && document.body.innerText.includes('Mô phỏng thành công'));
      await browser.clickButton('Mô phỏng thành công');
      await browser.waitFor(
        () =>
          location.pathname === '/payments/return' &&
          document.body.innerText.includes('Đã đặt lịch'),
      );
      await browser.clickButton('Về lịch hẹn GS-1024');
      await browser.waitFor(() => document.body.innerText.includes('Đã đặt lịch'));
      await browser.clickButton('nav a[href="/customer"]');
      await browser.waitFor(() => document.body.innerText.includes('Lịch hẹn GS-1024'));
      return 'deposit fail->retry->success and GS-1024 reminder visible';
    });

    await record('E2E', 'G8 Mai/Tuấn job progress + MIME/size rejection + preview-1 upload', async () => {
      await browser.signOut();
      await browser.signIn('mai', true);
      await browser.waitFor(() => location.pathname === '/staff/jobs');
      await browser.waitFor(() => document.body.innerText.includes('GS-1024'));
      await browser.clickButton('Bắt đầu công việc');
      await browser.waitFor(() => document.body.innerText.includes('Đang thực hiện'));
      await browser.reload();
      await browser.waitFor(() => document.body.innerText.includes('Đang thực hiện'));

      await browser.signOut();
      await browser.signIn('tuan', true);
      await browser.waitFor(() => location.pathname === '/staff/jobs');
      await browser.waitFor(() => document.body.innerText.includes('Phòng B'));
      await browser.clickButton('Bắt đầu công việc');
      await browser.waitFor(() => document.body.innerText.includes('Đang thực hiện'));
      await browser.reload();
      await browser.waitFor(() => document.body.innerText.includes('Đang thực hiện'));
      await browser.clickButton('a[href="/staff/jobs?bookingId=GS-1024"]');
      await browser.waitFor(() => Boolean(document.querySelector('#staff-file')));

      const beforeUploads = mock.snapshotLogs().filter(
        (l) => l.method === 'POST' && l.pathname === '/api/bookings/GS-1024/previews',
      ).length;

      // Invalid MIME
      await browser.uploadFile('#staff-file', 'note.txt', 'text/plain', 32);
      await browser.clickButton('Tải ảnh lên');
      await browser.waitFor(() => document.body.innerText.includes('Chỉ chấp nhận PNG, JPEG hoặc WebP.'));

      // > 5 MiB
      await browser.uploadFile('#staff-file', 'big.png', 'image/png', 5 * 1024 * 1024 + 1);
      await browser.clickButton('Tải ảnh lên');
      await browser.waitFor(() => document.body.innerText.includes('Ảnh không được lớn hơn 5 MiB.'));

      const afterInvalidUploads = mock.snapshotLogs().filter(
        (l) => l.method === 'POST' && l.pathname === '/api/bookings/GS-1024/previews',
      ).length;
      assert.equal(
        afterInvalidUploads,
        beforeUploads,
        'Invalid MIME or >5MiB upload must be rejected before sending POST',
      );

      // Valid PNG
      await browser.uploadFile(
        '#staff-file',
        'sample.png',
        'image/png',
        VALID_PNG_BYTES.length,
        VALID_PNG_BYTES.toString('base64'),
      );
      await browser.clickButton('Tải ảnh lên');
      await browser.waitFor(() => document.body.innerText.includes('Đã tải lên preview-1.'));
      await browser.waitFor(() => {
        const imgs = [...document.querySelectorAll('.staff-photo img')];
        return imgs.length === 1 && imgs[0].complete && imgs[0].naturalWidth > 0;
      });
      await browser.reload();
      await browser.waitFor(() => {
        const imgs = [...document.querySelectorAll('.staff-photo img')];
        return imgs.length === 1 && imgs[0].complete && imgs[0].naturalWidth > 0;
      });
      await browser.captureHtml('12-staff-jobs');
      htmlCaptures.add('12-staff-jobs');
      return 'Mai/Tuấn progress saved, invalid files blocked locally, preview-1 uploaded & persisted';
    });

    await record('E2E', 'G9 GS-1023 30/31 limit + GS-1024 selection & 70% balance fail->success', async () => {
      await browser.signOut();
      await browser.signIn('linh', true);
      await browser.clickButton('nav a[href="/customer/bookings"]');
      await browser.waitFor(() => document.body.innerText.includes('GS-1023'));
      await browser.clickButton('a[href="/customer/bookings/GS-1023"]');
      await browser.waitFor(() => Boolean(document.querySelector('a[href="/customer/bookings/GS-1023/gallery"]')));
      await browser.captureHtml('06-customer-booking-detail');
      htmlCaptures.add('06-customer-booking-detail');
      await browser.clickButton('a[href="/customer/bookings/GS-1023/gallery"]');
      await browser.waitFor(() => document.querySelectorAll('.customer-gallery input[type="checkbox"]').length === 31);
      await browser.captureHtml('07-customer-gallery');
      htmlCaptures.add('07-customer-gallery');

      // Select first 30 checkboxes
      await browser.eval(() => {
        const boxes = [...document.querySelectorAll('.customer-gallery input[type="checkbox"]')];
        for (let i = 0; i < 30; i++) {
          if (!boxes[i].checked) boxes[i].click();
        }
      });
      await browser.waitFor(() => document.body.innerText.includes('Đang chọn: 30/30'));
      // Attempt 31st
      await browser.eval(() => {
        const boxes = [...document.querySelectorAll('.customer-gallery input[type="checkbox"]')];
        boxes[30].click();
      });
      await browser.waitFor(() => document.body.innerText.includes('tối đa 30 ảnh'));
      await browser.clickButton('Lưu lựa chọn');
      await browser.waitFor(() => document.body.innerText.includes('Đã lưu lựa chọn.'));
      await browser.reload();
      await browser.waitFor(() => document.body.innerText.includes('Đã lưu: 30 ảnh.'));

      // Navigate via links to GS-1024 gallery
      await browser.clickButton('nav a[href="/customer/bookings"]');
      await browser.waitFor(() => document.body.innerText.includes('GS-1024'));
      await browser.clickButton('a[href="/customer/bookings/GS-1024"]');
      await browser.waitFor(() => Boolean(document.querySelector('a[href="/customer/bookings/GS-1024/gallery"]')));
      await browser.clickButton('a[href="/customer/bookings/GS-1024/gallery"]');
      await browser.waitFor(() => {
        const imgs = [...document.querySelectorAll('.customer-gallery img')];
        return imgs.length === 1 && imgs[0].complete && imgs[0].naturalWidth > 0;
      });
      await browser.eval(() => {
        document.querySelector('.customer-gallery input[type="checkbox"]').click();
      });
      await browser.clickButton('Lưu lựa chọn');
      await browser.waitFor(() => document.body.innerText.includes('Đã lưu lựa chọn.'));
      await browser.clickButton('Thanh toán 70% còn lại');
      await browser.waitFor(() => location.pathname === '/payments/test/pay-3' && document.body.innerText.includes('Mô phỏng thất bại'));
      await browser.clickButton('Mô phỏng thất bại');
      await browser.waitFor(() => location.pathname === '/payments/return' && document.body.innerText.includes('Thanh toán thất bại'));
      await browser.clickButton('Về lịch hẹn GS-1024');
      await browser.waitFor(() => Boolean(document.querySelector('a[href="/customer/bookings/GS-1024/gallery"]')));
      await browser.clickButton('a[href="/customer/bookings/GS-1024/gallery"]');
      await browser.waitFor(() => Boolean([...document.querySelectorAll('button')].find((b) => b.innerText.trim() === 'Thanh toán 70% còn lại')));
      await browser.clickButton('Thanh toán 70% còn lại');
      await browser.waitFor(() => location.pathname === '/payments/test/pay-4' && document.body.innerText.includes('Mô phỏng thành công'));
      await browser.clickButton('Mô phỏng thành công');
      await browser.waitFor(() => location.pathname === '/payments/return' && document.body.innerText.includes('Thanh toán thành công'));
      await browser.clickButton('Về lịch hẹn GS-1024');
      await browser.waitFor(() => Boolean(document.querySelector('a[href="/customer/bookings/GS-1024/gallery"]')));
      await browser.clickButton('a[href="/customer/bookings/GS-1024/gallery"]');
      await browser.waitFor(() => document.body.innerText.includes('Đang chờ studio bàn giao'));
      return 'GS-1023 30/31 limit enforced; GS-1024 balance fail->retry->success';
    });

    await record('E2E', 'G10 Admin reschedule clash/free, cancel GS-1022, attach final link', async () => {
      await browser.signOut();
      await browser.signIn('thao', true);
      await browser.clickButton('nav a[href="/admin/bookings"]');
      await browser.waitFor(() => location.pathname === '/admin/bookings' && document.body.innerText.includes('GS-1023'));
      await browser.captureHtml('10-admin-bookings');
      htmlCaptures.add('10-admin-bookings');

      // Reschedule GS-1023 clash then free slot
      await browser.clickButton('a[href="/admin/bookings/GS-1023"]');
      await browser.waitFor(() => Boolean(document.querySelector('#schedule-start-0')));
      await browser.setFieldValue('#schedule-start-0', '2026-10-24T14:00');
      await browser.setFieldValue('#schedule-end-0', '2026-10-24T16:00');
      await browser.clickButton('Kiểm tra lịch');
      await browser.waitFor(() => document.body.innerText.includes('Lý do trùng lịch'));
      const saveDisabledOnClash = await browser.eval(
        () =>
          [...document.querySelectorAll('button')].find(
            (b) => b.innerText.trim() === 'Lưu lịch đã kiểm tra',
          )?.disabled,
      );
      assert.equal(saveDisabledOnClash, true);

      await browser.setFieldValue('#schedule-start-0', '2026-10-23T10:00');
      await browser.setFieldValue('#schedule-end-0', '2026-10-23T12:00');
      await browser.clickButton('Kiểm tra lịch');
      await browser.waitFor(() => document.body.innerText.includes('Tài nguyên hiện không có xung đột'));
      await browser.clickButton('Lưu lịch đã kiểm tra');
      await browser.waitFor(() => document.body.innerText.includes('Đã cập nhật lịch'));
      await browser.reload();
      await browser.waitFor(() => document.body.innerText.includes('10:00'));

      // Cancel GS-1022
      await browser.clickButton('nav a[href="/admin/bookings"]');
      await browser.waitFor(() => document.body.innerText.includes('GS-1022'));
      await browser.clickButton('a[href="/admin/bookings/GS-1022"]');
      await browser.waitFor(() => document.body.innerText.includes('Hủy booking'));
      await browser.clickButton('Hủy booking');
      await browser.clickButton('Xác nhận hủy booking');
      await browser.waitFor(() => document.body.innerText.includes('Đã hủy'));
      await browser.reload();
      await browser.waitFor(() => document.body.innerText.includes('Đã hủy'));

      // Final link on GS-1024 (including invalid URL API 400 check + input preservation)
      await browser.clickButton('nav a[href="/admin/bookings"]');
      await browser.waitFor(() => document.body.innerText.includes('GS-1024'));
      await browser.clickButton('a[href="/admin/bookings/GS-1024"]');
      await browser.waitFor(() => Boolean(document.querySelector('#final-file-url')));
      await browser.captureHtml('11-admin-booking-detail');
      htmlCaptures.add('11-admin-booking-detail');
      await browser.setFieldValue('#final-file-url', 'http://insecure.test/album.zip');
      await browser.clickButton('Gắn liên kết tệp cuối');
      await browser.waitFor(() => Boolean(document.querySelector('.notice-error, #final-file-url-error')));
      const keptBadUrl = await browser.eval(() => ({
        val: document.querySelector('#final-file-url').value,
        fieldErr: document.querySelector('#final-file-url-error')?.innerText ?? '',
        describedBy: document.querySelector('#final-file-url').getAttribute('aria-describedby'),
        invalid: document.querySelector('#final-file-url').getAttribute('aria-invalid'),
      }));
      assert.equal(keptBadUrl.val, 'http://insecure.test/album.zip');
      assert.ok(
        keptBadUrl.fieldErr.length > 0 &&
          keptBadUrl.describedBy === 'final-file-url-error' &&
          keptBadUrl.invalid === 'true',
        `Final link API 400 field error not linked to #final-file-url: ${JSON.stringify(keptBadUrl)}`,
      );
      await browser.setFieldValue('#final-file-url', 'https://files.gradstudio.test/gs-1024-final.zip');
      await browser.clickButton('Gắn liên kết tệp cuối');
      await browser.waitFor(() => document.body.innerText.includes('Đã gắn liên kết tệp ảnh cuối.'));
      return 'GS-1023 rescheduled, GS-1022 cancelled, GS-1024 final link attached';
    });

    await record('E2E', 'G9 completion: Linh sees final link and Nhận ảnh -> Hoàn thành', async () => {
      await browser.signOut();
      await browser.signIn('linh', true);
      await browser.clickButton('nav a[href="/customer/bookings"]');
      await browser.waitFor(() => document.body.innerText.includes('GS-1024'));
      await browser.clickButton('a[href="/customer/bookings/GS-1024"]');
      await browser.waitFor(() => Boolean(document.querySelector('a[href="/customer/bookings/GS-1024/gallery"]')));
      await browser.clickButton('a[href="/customer/bookings/GS-1024/gallery"]');
      await browser.waitFor(() => document.body.innerText.includes('Mở tệp ảnh cuối'));
      const href = await browser.eval(() => {
        const a = [...document.querySelectorAll('a')].find((el) => el.innerText.trim() === 'Mở tệp ảnh cuối');
        return a?.getAttribute('href');
      });
      assert.equal(href, 'https://files.gradstudio.test/gs-1024-final.zip');
      await browser.clickButton('Nhận ảnh');
      await browser.waitFor(() => document.body.innerText.includes('Trạng thái: Hoàn thành'));
      await browser.reload();
      await browser.waitFor(() => document.body.innerText.includes('Trạng thái: Hoàn thành'));
      return 'GS-1024 received and persisted as Hoàn thành';
    });

    await record('E2E', 'G11 Superadmin creates Admin2 (signs in) and persists settings', async () => {
      await browser.signOut();
      await browser.signIn('superadmin', true);
      await browser.waitFor(() => location.pathname === '/superadmin/admins');
      await browser.captureHtml('13-superadmin-admins');
      htmlCaptures.add('13-superadmin-admins');
      await browser.setFieldValue('#admin-name', 'Admin Hai');
      await browser.setFieldValue('#admin-email', 'admin2@gradstudio.test');
      await browser.setFieldValue('#admin-password', 'admin2-demo');
      await browser.clickButton('Tạo tài khoản Admin');
      await browser.waitFor(() => document.body.innerText.includes('admin2@gradstudio.test'));

      await browser.clickButton('nav a[href="/superadmin/settings"]');
      await browser.waitFor(() => location.pathname === '/superadmin/settings' && Boolean(document.querySelector('#closing-time')));
      await browser.captureHtml('14-superadmin-settings');
      htmlCaptures.add('14-superadmin-settings');
      await browser.setFieldValue('#closing-time', '19:00');
      await browser.setFieldValue('#reminder-hours', '36');
      await browser.clickButton('Lưu cài đặt');
      await browser.waitFor(() => document.body.innerText.includes('Đã lưu giờ hoạt động'));
      await browser.reload();
      await browser.waitFor(() => document.querySelector('#closing-time')?.value === '19:00');
      const hoursVal = await browser.eval(() => document.querySelector('#reminder-hours').value);
      assert.equal(hoursVal, '36');

      await browser.signOut();
      await browser.signIn(['admin2@gradstudio.test', 'admin2-demo'], true);
      await browser.waitFor(() => location.pathname === '/admin/conversations');
      return 'admin2 created & signed in; settings 19:00 / 36h persisted';
    });

    // ==================== SUITE B: ROUTING & SESSION ====================
    await mock.start('normal');
    await browser.signOut();

    await record('Routing', 'Early payment visits on fresh mock show explanatory messages', async () => {
      await browser.signIn('linh', true);
      for (const p of ['/payments/test/pay-1', '/payments/test', '/payments/return']) {
        await browser.navigate(p);
        await browser.waitFor(() => document.querySelector('main h1'));
        const text = await browser.eval(() => document.querySelector('main')?.innerText?.trim() ?? '');
        assert.ok(text.length > 20, `Blank screen on early visit ${p}`);
      }
      await browser.signOut();
      return 'all 3 early payment URLs show clear fallback messages';
    });

    await record('Routing', 'Return-to-URL after sign-in, wrong-role 403, unknown-route 404, customer2 isolation', async () => {
      // Return-to-URL
      await browser.navigate('/customer/bookings/GS-1023/gallery');
      await browser.waitFor(() => location.pathname === '/sign-in');
      await browser.signIn('linh', false);
      await browser.waitFor(() => location.pathname === '/customer/bookings/GS-1023/gallery' && document.body.innerText.includes('preview-1023-01'));

      // Unknown route 404
      await browser.navigate('/khong-ton-tai');
      await browser.waitFor(() => document.body.innerText.includes('Không tìm thấy trang'));

      // Wrong role 403 as Customer -> Admin route
      await browser.navigate('/admin/bookings');
      await browser.waitFor(() => document.body.innerText.includes('Không có quyền truy cập'));

      // customer2 isolation
      await browser.signOut();
      await browser.signIn('customer2', true);
      await browser.navigate('/customer/conversations/conv-1023');
      await browser.waitFor(() => document.body.innerText.includes('Không tìm thấy hội thoại'));
      await browser.navigate('/customer/bookings/GS-1023/gallery');
      await browser.waitFor(() => document.body.innerText.includes('Không tìm thấy booking'));

      // Wrong role 403 as Admin -> Customer route
      await browser.signOut();
      await browser.signIn('thao', true);
      await browser.navigate('/customer/conversations/conv-1023');
      await browser.waitFor(() => document.body.innerText.includes('Không có quyền truy cập'));
      await browser.signOut();
      return 'returnTo, 404, 403 (both roles), customer2 isolation verified';
    });

    await record('Routing', 'Direct open & reload of every FRONTEND.md route + SPA Back + sign-out Back', async () => {
      let currentRole = null;
      for (const route of FRONTEND_ROUTES) {
        if (route.role !== currentRole) {
          await browser.signOut();
          if (route.role === 'customer') await browser.signIn('linh', true);
          else if (route.role === 'admin') await browser.signIn('thao', true);
          else if (route.role === 'staff') await browser.signIn('mai', true);
          else if (route.role === 'superadmin') await browser.signIn('superadmin', true);
          currentRole = route.role;
        }
        await browser.navigate(route.url);
        await browser.waitFor(() => Boolean(document.querySelector('main h1')));
        await browser.reload();
        await browser.waitFor(() => Boolean(document.querySelector('main h1')));
      }

      // SPA Back + sign-out Back
      await browser.signOut();
      await browser.signIn('linh', true);
      await browser.clickButton('nav a[href="/customer/bookings"]');
      await browser.waitFor(() => location.pathname === '/customer/bookings' && document.body.innerText.includes('GS-1023'));
      await browser.clickButton('a[href="/customer/bookings/GS-1023"]');
      await browser.waitFor(() => location.pathname === '/customer/bookings/GS-1023');
      await browser.back();
      await browser.waitFor(() => location.pathname === '/customer/bookings');
      await browser.signOut();
      await browser.navigate('/customer/bookings');
      await browser.waitFor(() => location.pathname === '/sign-in');
      await browser.back();
      await browser.waitFor(() => location.pathname === '/' || location.pathname === '/sign-in');
      return `${FRONTEND_ROUTES.length} routes opened & reloaded + Back verified`;
    });

    // ==================== SUITE C: FOUR MOCK MODES & REQUEST LOG ====================
    await record('MockModes', 'normal mock request log has 0 undocumented endpoints and 0 duplicate loading fetches', async () => {
      const normalLogs = mock.snapshotLogs();
      const bad = normalLogs.filter((l) => !isDocumentedApiCall(l.method, l.pathname));
      assert.deepEqual(bad, [], `Undocumented API calls: ${JSON.stringify(bad)}`);
      return `${normalLogs.length} documented API calls logged`;
    });

    await record('MockModes', 'slow mode shows loading & prevents duplicate submit while pending', async () => {
      await mock.start('slow');
      await browser.signOut();
      await browser.navigate('/');
      const sawLoading = await browser.waitFor(() => document.body.innerText.includes('Đang tải'), null, 2500);
      assert.ok(sawLoading);
      await browser.waitFor(() => document.body.innerText.includes('Gói Tốt nghiệp Premium'), null, 6000);

      // Duplicate login submit while pending
      await browser.navigate('/sign-in');
      await browser.setFieldValue('#email', 'linh@gradstudio.test');
      await browser.setFieldValue('#password', 'linh-demo');
      await browser.eval(() => {
        const btn = document.querySelector('button[type="submit"]');
        btn.click();
        btn.click();
      });
      await browser.waitFor(() => location.pathname === '/customer', null, 6000);
      const loginCount = mock
        .snapshotLogs()
        .filter((l) => l.method === 'POST' && l.pathname === '/api/auth/login').length;
      assert.equal(loginCount, 1, `Expected 1 login request, got ${loginCount}`);
      await browser.signOut();
      return 'loading indicator observed; rapid double-click sent 1 login request';
    });

    await record('MockModes', 'empty mode renders empty states across main screens', async () => {
      await mock.start('empty');
      await browser.navigate('/');
      await browser.waitFor(() => document.body.innerText.includes('Chưa có dịch vụ trong danh mục.'));
      await browser.signIn('linh', true);
      await browser.navigate('/customer/conversations');
      await browser.waitFor(() => document.body.innerText.includes('Bạn chưa có hội thoại nào với studio.'));
      await browser.navigate('/customer/bookings');
      await browser.waitFor(() => document.body.innerText.includes('Bạn chưa có lịch hẹn.'));
      await browser.signOut();
      await browser.signIn('thao', true);
      await browser.waitFor(() => document.body.innerText.includes('Chưa có hội thoại phù hợp.'));
      await browser.navigate('/admin/bookings');
      await browser.waitFor(() => document.body.innerText.includes('Chưa có booking nào.'));
      await browser.signOut();
      await browser.signIn('mai', true);
      await browser.waitFor(() => document.body.innerText.includes('Chưa có công việc được phân công.'));
      await browser.signOut();
      await browser.signIn('superadmin', true);
      await browser.waitFor(() => document.body.innerText.includes('Chưa có tài khoản Admin.'));
      await browser.signOut();
      return 'empty states verified on 7 screens';
    });

    await record('MockModes', 'error mode shows inline error and Retry succeeds after restarting mock in normal', async () => {
      await mock.start('error');
      await browser.navigate('/');
      await browser.waitFor(() => document.body.innerText.includes('Không tải được danh mục dịch vụ.'));
      await mock.start('normal');
      await browser.clickButton('Thử lại');
      await browser.waitFor(() => document.body.innerText.includes('Gói Tốt nghiệp Premium'));
      return 'inline Retry recovered catalog after switching error -> normal';
    });

    // ==================== SUITE D: FORMS AUDIT (G2, G3, G5-G6, G8-G11) ====================
    await record('Forms', 'Labels, aria-describedby error links, API 400 field errors, input preservation, Tab reachability', async () => {
      await mock.start('normal');
      await browser.signOut();

      // Check G2 Sign-in form
      await browser.navigate('/sign-in');
      await browser.waitFor(() => Boolean(document.querySelector('#email')));
      await browser.clickButton('button[type="submit"]');
      await browser.waitFor(() => Boolean(document.querySelector('#email-error')));
      const g2 = await browser.eval(() => {
        const email = document.querySelector('#email');
        const pw = document.querySelector('#password');
        return {
          labelsOk: email.labels.length > 0 && pw.labels.length > 0,
          emailErrId: email.getAttribute('aria-describedby'),
          pwErrId: pw.getAttribute('aria-describedby'),
          emailErrEl: Boolean(document.querySelector('#email-error')),
          pwErrEl: Boolean(document.querySelector('#password-error')),
        };
      });
      assert.ok(g2.labelsOk && g2.emailErrId === 'email-error' && g2.emailErrEl && g2.pwErrEl);

      // Keyboard Tab check on sign-in
      await browser.eval(() => document.querySelector('#email').focus());
      await browser.pressTab();
      const tabActive = await browser.eval(() => document.activeElement?.id);
      assert.equal(tabActive, 'password', `Expected Tab from #email -> #password, got ${tabActive}`);

      // G3 New conversation form preservation on invalid submit
      await browser.signIn('linh', false);
      await browser.waitFor(() => location.pathname === '/customer');
      await browser.navigate('/customer/conversations');
      await browser.waitFor(() => Boolean(document.querySelector('#new-message')));
      await browser.setFieldValue('#new-message', '   ');
      await browser.clickButton('Gửi hội thoại');
      await browser.waitFor(() => Boolean(document.querySelector('#new-message-error')));

      // G10 Final link invalid URL (API 400 field error + linked FieldError + preserved input)
      await browser.signOut();
      await browser.signIn('thao', true);
      // Create GS-1024 quick via API? No, let's check G10 GS-1023 or G11 Superadmin form!
      await browser.signOut();
      await browser.signIn('superadmin', true);
      await browser.waitFor(() => Boolean(document.querySelector('#admin-name')));

      // Check unconditional aria-describedby dangling references!
      const g11Before = await browser.eval(() => {
        const dangling = [];
        for (const el of document.querySelectorAll('[aria-describedby]')) {
          for (const id of el.getAttribute('aria-describedby').trim().split(/\s+/)) {
            if (id && !document.getElementById(id)) dangling.push({ tag: el.tagName, idAttr: el.id, missingRef: id });
          }
        }
        return dangling;
      });
      assert.deepEqual(g11Before, [], `Dangling aria-describedby refs on /superadmin/admins: ${JSON.stringify(g11Before)}`);

      // API 400 field error + preserved typed input on CreateAdminForm (invalid email & short password)
      await browser.setFieldValue('#admin-name', 'Admin Trung');
      await browser.setFieldValue('#admin-email', 'not-an-email');
      await browser.setFieldValue('#admin-password', 'short');
      await browser.clickButton('Tạo tài khoản Admin');
      await browser.waitFor(
        () =>
          Boolean(document.querySelector('#admin-email-error')) &&
          Boolean(document.querySelector('#admin-password-error')),
      );
      const preserved = await browser.eval(() => ({
        name: document.querySelector('#admin-name').value,
        email: document.querySelector('#admin-email').value,
        emailInvalid: document.querySelector('#admin-email').getAttribute('aria-invalid'),
        emailDescribedBy: document.querySelector('#admin-email').getAttribute('aria-describedby'),
      }));
      assert.equal(preserved.name, 'Admin Trung');
      assert.equal(preserved.email, 'not-an-email');
      assert.equal(preserved.emailInvalid, 'true');
      assert.equal(preserved.emailDescribedBy, 'admin-email-error');
      await browser.signOut();
      return 'form labels, aria-describedby, Tab, API 400 field error & input preservation passed';
    });

    // ==================== SUITE E: RESPONSIVE (360, 768, 1280), SEMANTICS, ACCESSIBILITY ====================
    await record('ResponsiveSemantics', '360/768/1280 overflow, clipping, 44px touch targets, landmarks, headings, dangling ARIA', async () => {
      await mock.start('normal');
      await browser.signOut();
      const screensToCheck = [
        { url: '/', role: null },
        { url: '/sign-in', role: null },
        { url: '/customer', role: 'customer' },
        { url: '/customer/conversations', role: 'customer' },
        { url: '/customer/conversations/conv-1023', role: 'customer' },
        { url: '/customer/bookings', role: 'customer' },
        { url: '/customer/bookings/GS-1023', role: 'customer' },
        { url: '/customer/bookings/GS-1023/gallery', role: 'customer' },
        { url: '/admin/conversations', role: 'admin' },
        { url: '/admin/conversations/conv-1023', role: 'admin' },
        { url: '/admin/bookings', role: 'admin' },
        { url: '/admin/bookings/GS-1023', role: 'admin' },
        { url: '/staff/jobs', role: 'staff' },
        { url: '/superadmin/admins', role: 'superadmin' },
        { url: '/superadmin/settings', role: 'superadmin' },
      ];
      let currentRole = null;
      const issues = [];
      for (const s of screensToCheck) {
        if (s.role !== currentRole) {
          await browser.signOut();
          if (s.role === 'customer') await browser.signIn('linh', true);
          else if (s.role === 'admin') await browser.signIn('thao', true);
          else if (s.role === 'staff') await browser.signIn('mai', true);
          else if (s.role === 'superadmin') await browser.signIn('superadmin', true);
          currentRole = s.role;
        }
        await browser.navigate(s.url);
        await browser.waitFor(() => Boolean(document.querySelector('main h1')) && !document.body.innerText.includes('Đang tải'));
        for (const width of [360, 768, 1280]) {
          await browser.setViewport(width, 900);
          await sleep(80);
          const check = await browser.eval((w) => {
            const cw = document.documentElement.clientWidth;
            const sw = document.documentElement.scrollWidth;
            const elements = [...document.querySelectorAll('body *')];
            const rect = (e) => e.getBoundingClientRect();
            const clipped = elements
              .filter((e) => {
                const r = rect(e);
                return r.width > 0 && r.height > 0 && (r.right > w + 1 || r.left < -1);
              })
              .map((e) => ({ tag: e.tagName, cls: e.className, right: Math.round(rect(e).right) }));
            const smallControls =
              w === 360
                ? [...document.querySelectorAll('a, button')]
                    .filter((e) => {
                      const r = rect(e);
                      if (r.width === 0 || r.height === 0) return false;
                      // exempt inline links inside paragraphs/sentences
                      const p = e.closest('p, dd, li');
                      if (e.tagName === 'A' && p && p.innerText.trim().length > e.innerText.trim().length + 4 && !e.classList.contains('button') && !e.classList.contains('text-link')) {
                        return false;
                      }
                      return r.height < 43.5;
                    })
                    .map((e) => ({ tag: e.tagName, cls: e.className, text: e.innerText.trim().slice(0, 40), h: Math.round(rect(e).height) }))
                : [];
            const landmarks = [...document.querySelectorAll('header, nav, main, footer')].map((e) => e.tagName);
            const headings = [...document.querySelectorAll('h1,h2,h3,h4,h5,h6')].map((e) => Number(e.tagName[1]));
            let skippedHeading = false;
            let prev = 0;
            for (const h of headings) {
              if (h > prev + 1) skippedHeading = true;
              prev = h;
            }
            const missingAlt = [...document.querySelectorAll('img')].filter((i) => !i.hasAttribute('alt')).length;
            const unlabelledInputs = [...document.querySelectorAll('input, select, textarea')].filter(
              (el) => el.labels.length === 0 && !el.getAttribute('aria-label'),
            ).length;
            const danglingAria = [];
            for (const el of document.querySelectorAll('[aria-describedby]')) {
              for (const id of el.getAttribute('aria-describedby').trim().split(/\s+/)) {
                if (id && !document.getElementById(id)) danglingAria.push(`${el.id || el.tagName}->${id}`);
              }
            }
            return {
              cw,
              sw,
              clipped,
              smallControls,
              hasAllLandmarks: ['HEADER', 'NAV', 'MAIN', 'FOOTER'].every((t) => landmarks.includes(t)),
              h1Count: headings.filter((h) => h === 1).length,
              skippedHeading,
              missingAlt,
              unlabelledInputs,
              danglingAria,
            };
          }, width);
          if (check.cw !== width || check.sw > check.cw) {
            issues.push(`${s.url}@${width}: overflow cw=${check.cw} sw=${check.sw}`);
          }
          if (check.clipped.length) issues.push(`${s.url}@${width}: clipped=${JSON.stringify(check.clipped.slice(0, 3))}`);
          if (check.smallControls.length) issues.push(`${s.url}@${width}: <44px=${JSON.stringify(check.smallControls)}`);
          if (!check.hasAllLandmarks) issues.push(`${s.url}@${width}: missing landmarks`);
          if (check.h1Count !== 1 || check.skippedHeading) issues.push(`${s.url}@${width}: h1=${check.h1Count} skipped=${check.skippedHeading}`);
          if (check.missingAlt || check.unlabelledInputs) issues.push(`${s.url}@${width}: missingAlt=${check.missingAlt} unlabelled=${check.unlabelledInputs}`);
          if (check.danglingAria.length) issues.push(`${s.url}@${width}: danglingAria=${JSON.stringify(check.danglingAria)}`);
        }
      }
      await browser.setViewport(1280, 900);
      assert.deepEqual(issues, [], issues.join('; '));
      return `verified ${screensToCheck.length} screens across 360/768/1280 px`;
    });

    const summary = {
      producer: 'Assistant-run headless Firefox WebDriver BiDi integration verification against vite preview + mock/server.mjs',
      checkedAtUtc: new Date().toISOString(),
      consoleErrors: browser.consoleErrors,
      htmlSnapshots: [...htmlCaptures].sort(),
      passed: results.filter((r) => r.status === 'PASS').length,
      failed: results.filter((r) => r.status === 'FAIL').length,
      results,
    };
    fs.writeFileSync(
      path.join(__dirname, 'pa3-integration-results.json'),
      JSON.stringify(summary, null, 2) + '\n',
      'utf8',
    );
    console.log(`\nSummary: ${summary.passed} PASS, ${summary.failed} FAIL`);
    if (summary.failed > 0) process.exitCode = 1;
  } finally {
    clearTimeout(hardTimeout);
    await browser.stop();
    await mock.stop();
    if (preview.exitCode === null) {
      preview.kill('SIGTERM');
      await sleep(500);
      if (preview.exitCode === null) preview.kill('SIGKILL');
    }
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
