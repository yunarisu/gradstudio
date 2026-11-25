import { fail, route } from './jobs.mjs';

const validTime = value => typeof value === 'string' && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value);
const timeValue = value => Number(value.slice(0, 2)) * 60 + Number(value.slice(3, 5));

export const routes = [
  route('GET', '/api/settings', ['superadmin'], ({ store }) => ({
    status: 200,
    body: { settings: { ...store.settings } },
  })),
  route('PUT', '/api/settings', ['superadmin'], ({ body, store }) => {
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return fail(400, 'VALIDATION_ERROR', 'Cài đặt không hợp lệ.', { body: 'Gửi một đối tượng JSON.' });
    }
    const fields = {};
    for (const key of Object.keys(body)) {
      if (!['openingTime', 'closingTime', 'reminderLeadHours'].includes(key)) fields[key] = 'Trường không được hỗ trợ.';
    }
    if (!validTime(body.openingTime)) fields.openingTime = 'Nhập thời gian theo định dạng HH:mm.';
    if (!validTime(body.closingTime)) fields.closingTime = 'Nhập thời gian theo định dạng HH:mm.';
    if (validTime(body.openingTime) && validTime(body.closingTime)
      && timeValue(body.openingTime) >= timeValue(body.closingTime)) {
      fields.closingTime = 'Giờ đóng cửa phải sau giờ mở cửa.';
    }
    if (!Number.isInteger(body.reminderLeadHours) || body.reminderLeadHours < 1 || body.reminderLeadHours > 168) {
      fields.reminderLeadHours = 'Thời gian nhắc phải là số nguyên từ 1 đến 168 giờ.';
    }
    if (Object.keys(fields).length) return fail(400, 'VALIDATION_ERROR', 'Cài đặt không hợp lệ.', fields);
    store.settings = {
      openingTime: body.openingTime,
      closingTime: body.closingTime,
      reminderLeadHours: body.reminderLeadHours,
    };
    return { status: 200, body: { settings: { ...store.settings } } };
  }),
];
