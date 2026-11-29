import { rows, fail, missing, route, syncJobs } from './jobs.mjs';
import { checkAvailability, validateSegments } from './availability.mjs';
import { syncReminder } from './reminders.mjs';

const invalid = fields => fail(400, 'VALIDATION_ERROR', 'Thông tin booking không hợp lệ.', fields);
const stored = (store, bookingId) => rows(store, 'bookings').find(item => item.id === bookingId);
const publicBooking = (booking, user) => {
  const result = structuredClone(booking);
  if (user?.role === 'customer' && result.paymentStatus !== 'PAID') result.finalFileUrl = null;
  return result;
};
function nextBookingId(bookings) {
  return `GS-${bookings.reduce((max, booking) => {
    const number = /^GS-(\d+)$/.exec(booking.id)?.[1];
    return number ? Math.max(max, Number(number)) : max;
  }, 1021) + 1}`;
}
function packageFor(store, packageId) {
  for (const service of store.catalog?.services ?? []) {
    const item = service.packages?.find(value => value.id === packageId);
    if (item) return { service, item };
  }
  return null;
}
function normalizeFinalUrl(url) {
  if (typeof url !== 'string' || url.length < 1 || url.length > 2048) return false;
  if (/^\/assets\/[A-Za-z0-9._/-]+$/.test(url) && !url.includes('..')) return true;
  try {
    return new URL(url).protocol === 'https:';
  } catch {
    return false;
  }
}

export async function confirmDeposit(store, bookingId) {
  const booking = stored(store, bookingId);
  if (!booking) return { ok: false, code: 'NOT_FOUND', message: 'Không tìm thấy booking.' };
  if (booking.status !== 'PENDING_DEPOSIT' || booking.paymentStatus !== 'UNPAID') {
    return { ok: false, code: 'PAYMENT_NOT_ALLOWED', message: 'Booking không còn chờ đặt cọc.' };
  }
  const availability = checkAvailability(store, booking.segments, booking.id);
  if (!availability.available) {
    return { ok: false, code: 'SCHEDULE_CONFLICT', message: availability.conflicts[0]?.reason ?? 'Lịch đã có xung đột.' };
  }
  booking.status = 'CONFIRMED';
  booking.paymentStatus = 'DEPOSIT_PAID';
  return { ok: true, booking };
}

export async function markBalancePaid(store, bookingId) {
  const booking = stored(store, bookingId);
  if (!booking) return { ok: false, code: 'NOT_FOUND', message: 'Không tìm thấy booking.' };
  if (booking.status !== 'CONFIRMED' || booking.paymentStatus !== 'DEPOSIT_PAID') {
    return { ok: false, code: 'PAYMENT_NOT_ALLOWED', message: 'Booking chưa sẵn sàng thanh toán phần còn lại.' };
  }
  booking.paymentStatus = 'PAID';
  return { ok: true, booking };
}

export async function completeBooking(store, bookingId) {
  const booking = stored(store, bookingId);
  if (!booking) return { ok: false, code: 'NOT_FOUND', message: 'Không tìm thấy booking.' };
  if (booking.status === 'COMPLETED') return { ok: true, booking };
  if (booking.status !== 'CONFIRMED' || booking.paymentStatus !== 'PAID' || !booking.finalFileUrl) {
    return { ok: false, code: 'DELIVERY_NOT_READY', message: 'Chưa đủ điều kiện nhận ảnh.' };
  }
  booking.status = 'COMPLETED';
  const conversation = rows(store, 'conversations').find(item => item.id === booking.conversationId);
  if (conversation) conversation.status = 'COMPLETED';
  syncJobs(store, booking);
  return { ok: true, booking };
}

export const routes = [
  route('POST', '/api/bookings', ['admin'], ({ body, store }) => {
    if (!body || typeof body !== 'object' || Array.isArray(body)
      || Object.keys(body).some(key => !['conversationId', 'proposalId'].includes(key))) {
      return invalid({ body: 'Chỉ hỗ trợ conversationId và proposalId.' });
    }
    if (typeof body.conversationId !== 'string' || typeof body.proposalId !== 'string') {
      return invalid({ conversationId: 'conversationId và proposalId là bắt buộc.' });
    }
    const conversation = rows(store, 'conversations').find(item => item.id === body.conversationId);
    if (!conversation) return missing();
    const proposal = conversation.proposal;
    if (!proposal || proposal.id !== body.proposalId || proposal.status !== 'ACCEPTED') {
      return fail(409, 'AGREEMENT_REQUIRED', 'Khách chưa đồng ý với đề xuất.');
    }
    if (conversation.bookingId) return fail(409, 'BOOKING_ALREADY_LINKED', 'Hội thoại đã liên kết với booking.');
    const found = packageFor(store, proposal.packageId);
    if (!found) return invalid({ packageId: 'Gói chụp không còn tồn tại.' });
    const extras = proposal.extraIds.map(idValue => found.service.extras.find(extra => extra.id === idValue));
    if (extras.some(extra => !extra)) return invalid({ extraIds: 'Dịch vụ bổ sung không hợp lệ.' });
    const included = new Set(found.item.includedExtraIds ?? []);
    const total = found.item.price + extras.reduce((sum, extra) => sum + (included.has(extra.id) ? 0 : extra.price), 0);
    const deposit = Math.round(total * 0.3);
    const bookings = rows(store, 'bookings');
    const booking = {
      id: nextBookingId(bookings),
      conversationId: conversation.id,
      customerId: conversation.customerId,
      packageId: found.item.id,
      packageName: found.item.name,
      photoLimit: found.item.photoLimit,
      segments: structuredClone(proposal.segments),
      money: { currency: 'VND', total, deposit, balance: total - deposit },
      status: 'PENDING_DEPOSIT',
      paymentStatus: 'UNPAID',
      finalFileUrl: null,
    };
    bookings.push(booking);
    conversation.bookingId = booking.id;
    return { status: 201, body: { booking: publicBooking(booking, { role: 'admin' }) } };
  }),
  route('GET', '/api/bookings', ['customer', 'admin'], ({ user, store }) => {
    const items = rows(store, 'bookings')
      .filter(booking => user.role === 'admin' || booking.customerId === user.id)
      .sort((a, b) => a.id.localeCompare(b.id, undefined, { numeric: true }))
      .map(booking => publicBooking(booking, user));
    return { status: 200, body: { items } };
  }),
  route('GET', '/api/bookings/:bookingId', ['customer', 'admin'], ({ user, params, store }) => {
    const booking = stored(store, params.bookingId);
    if (!booking || (user.role === 'customer' && booking.customerId !== user.id)) return missing();
    return { status: 200, body: { booking: publicBooking(booking, user) } };
  }),
  route('PATCH', '/api/bookings/:bookingId/schedule', ['admin'], async ({ params, body, store }) => {
    const booking = stored(store, params.bookingId);
    if (!booking) return missing();
    if (!['PENDING_DEPOSIT', 'CONFIRMED'].includes(booking.status)) {
      return fail(409, 'INVALID_BOOKING_STATUS', 'Không thể đổi lịch booking đã kết thúc hoặc bị hủy.');
    }
    if (!body || typeof body !== 'object' || Array.isArray(body)
      || Object.keys(body).some(key => key !== 'segments')) return invalid({ body: 'Chỉ hỗ trợ segments.' });
    const validation = validateSegments(store, body.segments);
    if (Object.keys(validation.fields).length) return invalid(validation.fields);
    const availability = checkAvailability(store, body.segments, booking.id);
    if (!availability.available) {
      return fail(409, 'SCHEDULE_CONFLICT', availability.conflicts[0]?.reason ?? 'Lịch đã có xung đột.');
    }
    booking.segments = structuredClone(body.segments);
    syncJobs(store, booking);
    syncReminder(store, booking);
    return { status: 200, body: { booking: publicBooking(booking, { role: 'admin' }) } };
  }),
  route('POST', '/api/bookings/:bookingId/cancel', ['admin'], async ({ params, body, store }) => {
    const booking = stored(store, params.bookingId);
    if (!booking) return missing();
    if (body != null) return invalid({ body: 'Không gửi request body khi hủy booking.' });
    if (!['PENDING_DEPOSIT', 'CONFIRMED'].includes(booking.status)) {
      return fail(409, 'INVALID_BOOKING_STATUS', 'Booking không còn có thể hủy.');
    }
    booking.status = 'CANCELLED';
    syncJobs(store, booking);
    syncReminder(store, booking);
    return { status: 200, body: { booking: publicBooking(booking, { role: 'admin' }) } };
  }),
  route('PUT', '/api/bookings/:bookingId/final-link', ['admin'], ({ params, body, store }) => {
    const booking = stored(store, params.bookingId);
    if (!booking) return missing();
    if (!body || typeof body !== 'object' || Array.isArray(body)
      || Object.keys(body).some(key => key !== 'url') || !normalizeFinalUrl(body.url)) {
      return invalid({ url: 'Nhập URL HTTPS hoặc đường dẫn cục bộ /assets/... hợp lệ, tối đa 2048 ký tự.' });
    }
    if (booking.status !== 'CONFIRMED' || booking.paymentStatus !== 'PAID') {
      return fail(409, 'FINAL_LINK_NOT_ALLOWED', 'Chỉ booking đã thanh toán đủ mới nhận liên kết ảnh cuối.');
    }
    booking.finalFileUrl = body.url;
    return { status: 200, body: { booking: publicBooking(booking, { role: 'admin' }) } };
  }),
];
