import { rows, id, fail, missing, owned, route, syncJobs } from './jobs.mjs';
import { syncReminder } from './reminders.mjs';

// PA#3 fixed clock. Replace with Phuc's shared mock clock when available;
// no server clock or additional store field is required by these handlers.
const MOCK_PAYMENT_NOW_MS = Date.parse('2026-10-25T12:00:00+07:00');

const publicPayment = ({ id, bookingId, kind, amount, status, failureReason }) =>
  ({ id, bookingId, kind, amount, status, failureReason });
function allowed(store, booking, kind) {
  if (kind === 'DEPOSIT') return booking.status === 'PENDING_DEPOSIT' && booking.paymentStatus === 'UNPAID';
  const shoots = booking.segments?.filter(s => s.kind === 'SHOOT') ?? [];
  return booking.status === 'CONFIRMED' && booking.paymentStatus === 'DEPOSIT_PAID'
    && shoots.length > 0 && shoots.every(s => Date.parse(s.endAt) <= MOCK_PAYMENT_NOW_MS)
    && rows(store, 'selections').some(s => s.bookingId === booking.id && s.previewIds?.length > 0);
}
// Serialize callbacks per shared store, including the dynamic import boundary.
const locks = new WeakMap();
async function settle(context) {
  const { user, params, body, store } = context;
  const payment = rows(store, 'payments').find(p => p.id === params.paymentId);
  const booking = payment && owned(store, user, payment.bookingId);
  if (!booking) return missing();
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return fail(400, 'INVALID_PAYMENT_RESULT', 'Kết quả thanh toán không hợp lệ.');
  }
  if (Object.keys(body).some(key => key !== 'resultToken')) {
    return fail(400, 'VALIDATION_ERROR', 'Yêu cầu xác nhận thanh toán có trường không được hỗ trợ.',
      { body: 'Chỉ hỗ trợ trường resultToken.' });
  }
  const token = body?.resultToken;
  if (typeof token !== 'string' || token.length < 1 || token.length > 2048
    || ![`demo-${payment.id}-succeeded`, `demo-${payment.id}-failed`].includes(token))
    return fail(400, 'INVALID_PAYMENT_RESULT', 'Kết quả thanh toán không hợp lệ.');
  if (payment.status !== 'PENDING') return payment.resultToken === token
    ? { status: 200, body: { payment: publicPayment(payment), booking } }
    : fail(409, 'PAYMENT_ALREADY_SETTLED', 'Thanh toán đã được xử lý.');
  let reason = null;
  if (token.endsWith('-failed')) reason = 'Thanh toán thử thất bại.';
  else if (!allowed(store, booking, payment.kind)) reason = 'Booking không còn cho phép thanh toán này.';
  else {
    // No substitute booking mutations: Phuc owns resource checks and transitions.
    const transitions = await import('./bookings.mjs');
    const current = owned(store, user, payment.bookingId);
    const result = !current || !allowed(store, current, payment.kind)
      ? { ok: false, message: 'Booking không còn cho phép thanh toán này.' }
      : await transitions[payment.kind === 'DEPOSIT' ? 'confirmDeposit' : 'markBalancePaid'](store, booking.id);
    if (!result.ok) reason = result.message || result.code;
    else if (payment.kind === 'DEPOSIT') {
      syncJobs(store, result.booking);
      syncReminder(store, result.booking);
    }
  }
  payment.status = reason ? 'FAILED' : 'SUCCEEDED';
  payment.failureReason = reason;
  payment.resultToken = token;
  return { status: 200, body: { payment: publicPayment(payment),
    booking: owned(store, user, payment.bookingId) } };
}
export const routes = [
  route('POST', '/api/bookings/:bookingId/payments', ['customer'], ({ user, params, body, store }) => {
    const booking = owned(store, user, params.bookingId);
    if (!booking) return missing();
    if (!body || typeof body !== 'object' || Array.isArray(body)
      || Object.keys(body).some(key => key !== 'kind')) {
      return fail(400, 'VALIDATION_ERROR', 'Thông tin thanh toán không hợp lệ.', {
        body: 'Chỉ hỗ trợ trường kind.',
      });
    }
    if (!['DEPOSIT', 'BALANCE'].includes(body?.kind)) return fail(400, 'VALIDATION_ERROR', 'Loại thanh toán không hợp lệ.',
      { kind: 'Chọn loại thanh toán DEPOSIT hoặc BALANCE.' });
    if (!allowed(store, booking, body.kind)) return fail(409, 'PAYMENT_NOT_ALLOWED', 'Chưa thể thanh toán.');
    if (rows(store, 'payments').some(p => p.bookingId === booking.id && p.kind === body.kind && p.status === 'PENDING'))
      return fail(409, 'PAYMENT_PENDING', 'Đang có thanh toán chờ xử lý.');
    const payment = { id: id('pay', store), bookingId: booking.id, kind: body.kind,
      amount: booking.money[body.kind === 'DEPOSIT' ? 'deposit' : 'balance'], status: 'PENDING', failureReason: null };
    rows(store, 'payments').push(payment);
    return { status: 201, body: { payment: publicPayment(payment), checkoutUrl: `/payments/test/${payment.id}` } };
  }),
  route('GET', '/api/payments/:paymentId', ['customer'], ({ user, params, store }) => {
    const payment = rows(store, 'payments').find(p => p.id === params.paymentId);
    return payment && owned(store, user, payment.bookingId)
      ? { status: 200, body: { payment: publicPayment(payment) } } : missing();
  }),
  route('POST', '/api/payments/:paymentId/result', ['customer'], context => {
    const next = (locks.get(context.store) ?? Promise.resolve()).then(() => settle(context));
    locks.set(context.store, next.catch(() => {}));
    return next;
  }),
];
