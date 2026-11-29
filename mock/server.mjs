import { createServer as createHttpServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { resolveUser, routes as authRoutes } from './handlers/auth.mjs';
import { routes as catalogRoutes } from './handlers/catalog.mjs';
import { routes as conversationRoutes } from './handlers/conversations.mjs';
import { routes as availabilityRoutes } from './handlers/availability.mjs';
import { routes as bookingRoutes } from './handlers/bookings.mjs';
import { routes as adminAccountRoutes } from './handlers/admin-accounts.mjs';
import { routes as settingsRoutes } from './handlers/settings.mjs';
import { routes as paymentRoutes } from './handlers/payments.mjs';
import { routes as reminderRoutes } from './handlers/reminders.mjs';
import { routes as jobRoutes } from './handlers/jobs.mjs';
import { routes as galleryRoutes } from './handlers/gallery.mjs';
import { routes as deliveryRoutes } from './handlers/delivery.mjs';

const MODE_SET = new Set(['normal', 'slow', 'error', 'empty']);
const DATA = name => JSON.parse(readFileSync(new URL(`./data/${name}.json`, import.meta.url), 'utf8'));
const routeModules = [
  catalogRoutes,
  authRoutes,
  conversationRoutes,
  availabilityRoutes,
  bookingRoutes,
  adminAccountRoutes,
  settingsRoutes,
  paymentRoutes,
  reminderRoutes,
  jobRoutes,
  galleryRoutes,
  deliveryRoutes,
];
const routeTable = routeModules.flat();

export function createStore() {
  const resources = DATA('resources');
  return {
    accounts: DATA('accounts'),
    catalog: DATA('catalog'),
    conversations: DATA('conversations'),
    resources: [resources],
    rooms: resources.rooms,
    bookings: DATA('bookings'),
    settings: DATA('settings'),
    payments: [],
    reminders: [],
    jobs: [],
    previews: DATA('previews'),
    selections: [],
  };
}

function findRoute(method, pathname) {
  for (const route of routeTable) {
    if (route.method !== method) continue;
    const names = [];
    const pattern = route.path.split('/').map(part => {
      if (part.startsWith(':')) {
        names.push(part.slice(1));
        return '([^/]+)';
      }
      return part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    }).join('/');
    const match = new RegExp(`^${pattern}/?$`).exec(pathname);
    if (!match) continue;
    const params = {};
    try {
      names.forEach((name, index) => { params[name] = decodeURIComponent(match[index + 1]); });
    } catch {
      return { route, params: null };
    }
    return { route, params };
  }
  return null;
}

function error(status, code, message, fields = {}) {
  return { status, body: { error: { code, message, fields } } };
}

async function readJsonBody(req) {
  const contentType = req.headers['content-type'] ?? '';
  if (/^multipart\/form-data\s*;/i.test(contentType)) return { body: null };
  if (!contentType) return { body: null };
  if (!/^application\/json(?:\s*;|$)/i.test(contentType)) {
    return { response: error(400, 'VALIDATION_ERROR', 'Content-Type phải là application/json.') };
  }
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    const bytes = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    size += bytes.length;
    if (size > 1024 * 1024) return { response: error(413, 'UPLOAD_TOO_LARGE', 'Request vượt quá giới hạn 1 MiB.') };
    chunks.push(bytes);
  }
  if (size === 0) return { body: null };
  try {
    return { body: JSON.parse(Buffer.concat(chunks).toString('utf8')) };
  } catch {
    return { response: error(400, 'VALIDATION_ERROR', 'JSON không hợp lệ.') };
  }
}

function emptyArrays(value) {
  if (Array.isArray(value)) return [];
  if (!value || typeof value !== 'object' || Buffer.isBuffer(value)) return value;
  return Object.fromEntries(Object.entries(value).map(([key, child]) => [key, emptyArrays(child)]));
}

function send(res, result) {
  const status = result?.status ?? 500;
  const headers = { ...(result?.headers ?? {}) };
  let body = result?.body ?? null;
  if (Buffer.isBuffer(body)) {
    if (!headers['Content-Type'] && !headers['content-type']) headers['Content-Type'] = 'application/octet-stream';
    res.writeHead(status, headers);
    res.end(body);
    return status;
  }
  if (!headers['Content-Type'] && !headers['content-type']) headers['Content-Type'] = 'application/json; charset=utf-8';
  res.writeHead(status, headers);
  res.end(body === null ? '' : JSON.stringify(body));
  return status;
}

export function createServer({ mode = process.env.MOCK_MODE ?? 'normal', store = createStore() } = {}) {
  if (!MODE_SET.has(mode)) throw new Error(`Unknown MOCK_MODE "${mode}". Expected normal, slow, error, or empty.`);
  const server = createHttpServer(async (req, res) => {
    const url = new URL(req.url ?? '/', 'http://localhost');
    let result;
    let matched;
    try {
      matched = findRoute(req.method ?? 'GET', url.pathname);
      if (mode === 'error' && !(req.method === 'POST' && url.pathname === '/api/auth/login')) {
        result = error(500, 'MOCK_ERROR', 'Mock đang chạy ở chế độ lỗi.');
      } else if (url.search) {
        result = error(400, 'VALIDATION_ERROR', 'Endpoint không hỗ trợ query parameters.');
      } else if (!matched) {
        result = error(404, 'NOT_FOUND', 'Không tìm thấy endpoint.');
      } else if (!matched.params) {
        result = error(400, 'VALIDATION_ERROR', 'Tham số đường dẫn không hợp lệ.');
      } else {
        const parsed = await readJsonBody(req);
        if (parsed.response) {
          result = parsed.response;
        } else {
          const authorization = req.headers.authorization ?? '';
          const token = /^Bearer\s+(.+)$/i.exec(authorization)?.[1];
          const user = token ? resolveUser(store, token) : null;
          result = await matched.route.handle({
            user,
            params: matched.params,
            body: parsed.body,
            store,
            req,
          });
          if (mode === 'empty' && result?.body) result.body = emptyArrays(result.body);
        }
      }
    } catch (cause) {
      console.error(`[mock] ${req.method} ${url.pathname} failed`, cause);
      result = error(500, 'INTERNAL_ERROR', 'Đã xảy ra lỗi nội bộ.');
    }
    if (mode === 'slow') await new Promise(resolveDelay => setTimeout(resolveDelay, 2000));
    else if (mode === 'normal') await new Promise(resolveDelay => setTimeout(resolveDelay, 150));
    const status = send(res, result);
    console.log(`${req.method} ${url.pathname} ${status}`);
  });
  return server;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT ?? 3001);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('PORT must be an integer from 1 to 65535.');
  const server = createServer();
  server.listen(port, 'localhost', () => console.log(`GradStudio mock listening at http://localhost:${port}`));
}
