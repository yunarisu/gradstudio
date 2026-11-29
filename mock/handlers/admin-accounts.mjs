import { addAdminAccount } from './auth.mjs';
import { rows, fail, route } from './jobs.mjs';

const EMAIL_RE = /^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/;
const publicUser = ({ id, name, email, role }) => ({ id, name, email, role });

export const routes = [
  route('GET', '/api/admin-accounts', ['superadmin'], ({ store }) => ({
    status: 200,
    body: { items: rows(store, 'accounts').filter(account => account.role === 'admin').map(publicUser) },
  })),
  route('POST', '/api/admin-accounts', ['superadmin'], ({ body, store }) => {
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return fail(400, 'VALIDATION_ERROR', 'Thông tin tài khoản Admin không hợp lệ.', { body: 'Gửi một đối tượng JSON.' });
    }
    const fields = {};
    for (const key of Object.keys(body)) {
      if (!['name', 'email', 'password'].includes(key)) fields[key] = 'Trường không được hỗ trợ.';
    }
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    if (name.length < 1 || name.length > 80) fields.name = 'Tên phải từ 1 đến 80 ký tự.';
    if (email.length > 254 || !EMAIL_RE.test(email)) fields.email = 'Nhập email hợp lệ, tối đa 254 ký tự.';
    if (typeof body.password !== 'string' || body.password.length < 8 || body.password.length > 128) {
      fields.password = 'Mật khẩu phải từ 8 đến 128 ký tự.';
    }
    if (Object.keys(fields).length) {
      return fail(400, 'VALIDATION_ERROR', 'Thông tin tài khoản Admin không hợp lệ.', fields);
    }
    if (rows(store, 'accounts').some(account => account.email.toLowerCase() === email)) {
      return fail(409, 'EMAIL_IN_USE', 'Email đã được sử dụng.');
    }
    const result = addAdminAccount(store, { name, email, password: body.password });
    if (!result.ok) return fail(409, result.code, result.message);
    return { status: 201, body: { user: result.user } };
  }),
];
