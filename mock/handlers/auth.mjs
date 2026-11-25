import { readFileSync } from 'node:fs';

const SEED_ACCOUNTS = JSON.parse(
  readFileSync(new URL('../data/accounts.json', import.meta.url), 'utf8'),
);

const TOKEN_PREFIX = 'demo-token-';
const EMAIL_RE = /^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/;
const ALLOWED_LOGIN_FIELDS = new Set(['email', 'password']);

const fail = (status, code, message, fields = {}) => ({
  status,
  body: { error: { code, message, fields } },
});

const publicUser = ({ id, name, email, role }) => ({ id, name, email, role });
const tokenFor = account => `${TOKEN_PREFIX}${account.id}`;

function accounts(store) {
  if (!store || typeof store !== 'object') return [];
  if (!Array.isArray(store.accounts)) {
    store.accounts = structuredClone(SEED_ACCOUNTS);
  }
  return store.accounts;
}

function isValidEmail(value) {
  return typeof value === 'string'
    && value.length >= 1
    && value.length <= 254
    && EMAIL_RE.test(value);
}

export function resolveUser(store, token) {
  if (typeof token !== 'string' || !token.startsWith(TOKEN_PREFIX)) return null;
  const id = token.slice(TOKEN_PREFIX.length);
  if (!id) return null;
  const account = accounts(store).find(a => a.id === id);
  return account ? publicUser(account) : null;
}

export function addAdminAccount(store, input) {
  const list = accounts(store);
  const name = typeof input?.name === 'string' ? input.name.trim() : '';
  const email = typeof input?.email === 'string' ? input.email.trim().toLowerCase() : '';
  const password = typeof input?.password === 'string' ? input.password : '';
  if (list.some(a => a.email.toLowerCase() === email)) {
    return { ok: false, code: 'EMAIL_IN_USE', message: 'Email đã được sử dụng.' };
  }
  const usedIds = new Set(list.map(a => a.id));
  let sequence = 2;
  while (usedIds.has(`u-admin${sequence}`)) sequence += 1;
  const account = { id: `u-admin${sequence}`, name, email, role: 'admin', password };
  list.push(account);
  return { ok: true, user: publicUser(account) };
}

export const routes = [
  {
    method: 'POST',
    path: '/api/auth/login',
    roles: [],
    handle: ({ body, store } = {}) => {
      if (!body || typeof body !== 'object' || Array.isArray(body)) {
        return fail(400, 'VALIDATION_ERROR', 'Thông tin đăng nhập không hợp lệ.', {
          email: 'Vui lòng nhập email hợp lệ.',
          password: 'Vui lòng nhập mật khẩu.',
        });
      }

      const fields = {};
      for (const key of Object.keys(body)) {
        if (!ALLOWED_LOGIN_FIELDS.has(key)) {
          fields[key] = 'Trường không được hỗ trợ.';
        }
      }

      const trimmedEmail = typeof body.email === 'string' ? body.email.trim() : '';
      if (!isValidEmail(trimmedEmail)) {
        fields.email = 'Nhập địa chỉ email hợp lệ (1–254 ký tự).';
      }

      if (typeof body.password !== 'string' || body.password.length < 1 || body.password.length > 128) {
        fields.password = 'Mật khẩu phải từ 1 đến 128 ký tự.';
      }

      if (Object.keys(fields).length > 0) {
        return fail(400, 'VALIDATION_ERROR', 'Thông tin đăng nhập không hợp lệ.', fields);
      }

      const normalizedEmail = trimmedEmail.toLowerCase();
      const account = accounts(store).find(a => a.email.toLowerCase() === normalizedEmail);
      if (!account || account.password !== body.password) {
        return fail(401, 'INVALID_CREDENTIALS', 'Email hoặc mật khẩu không đúng.');
      }

      return {
        status: 200,
        body: {
          token: tokenFor(account),
          user: publicUser(account),
        },
      };
    },
  },
];
