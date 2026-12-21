export const bookingPaths = {
  list: '/customer/bookings',
  detail: '/customer/bookings/:bookingId',
  checkout: '/payments/test/:paymentId',
  paymentReturn: '/payments/return',
};

export const bookingPath = (id) => `${bookingPaths.list}/${encodeURIComponent(id)}`;
export const bookingEndpoint = (id) => `/api/bookings/${encodeURIComponent(id)}`;
export const paymentEndpoint = (id) => `/api/payments/${encodeURIComponent(id)}`;
export const bookingStatuses = {
  PENDING_DEPOSIT: 'Chờ cọc 30%',
  CONFIRMED: 'Đã đặt lịch',
  COMPLETED: 'Hoàn thành',
  CANCELLED: 'Đã hủy',
};
export const paymentStatuses = {
  UNPAID: 'Chưa thanh toán',
  DEPOSIT_PAID: 'Đã thanh toán cọc',
  PAID: 'Đã thanh toán đủ',
};
export const attemptStatuses = {
  PENDING: 'Chờ kết quả thanh toán',
  SUCCEEDED: 'Thanh toán thành công',
  FAILED: 'Thanh toán thất bại',
};
export const paymentKinds = { DEPOSIT: 'Tiền cọc 30%', BALANCE: 'Thanh toán 70% còn lại' };

// A refresh must not lose the checkout already created in this tab.
const attemptKey = (userId, bookingId) => `gradstudio.checkout.${userId}.${bookingId}`;
const pendingPaymentKey = (userId) => `gradstudio.pendingPayment.${userId}`;
export function rememberCheckout(userId, bookingId, checkoutUrl) {
  try {
    sessionStorage.setItem(attemptKey(userId, bookingId), checkoutUrl);
  } catch {
    /* Navigation still works without storage. */
  }
}
export function savedCheckout(userId, bookingId) {
  try {
    return sessionStorage.getItem(attemptKey(userId, bookingId));
  } catch {
    return null;
  }
}
export function rememberPendingPayment(userId, context) {
  try {
    sessionStorage.setItem(pendingPaymentKey(userId), JSON.stringify(context));
  } catch {
    /* Navigation still works without storage. */
  }
}
export function savedPendingPayment(userId) {
  try {
    const raw = JSON.parse(sessionStorage.getItem(pendingPaymentKey(userId)));
    if (
      raw &&
      typeof raw.bookingId === 'string' &&
      (raw.kind === 'DEPOSIT' || raw.kind === 'BALANCE')
    ) {
      return raw;
    }
    return null;
  } catch {
    return null;
  }
}
export function forgetPendingPayment(userId, bookingId = null) {
  try {
    if (!bookingId) {
      sessionStorage.removeItem(pendingPaymentKey(userId));
      return;
    }
    const existing = savedPendingPayment(userId);
    if (existing?.bookingId === bookingId) {
      sessionStorage.removeItem(pendingPaymentKey(userId));
    }
  } catch {
    /* Optional refresh recovery. */
  }
}
export function forgetCheckout(userId, bookingId) {
  try {
    sessionStorage.removeItem(attemptKey(userId, bookingId));
    forgetPendingPayment(userId, bookingId);
  } catch {
    /* Optional refresh recovery. */
  }
}

export function checkoutDestination(value, origin = window.location.origin) {
  const url = new URL(value, origin);
  if (url.username || url.password) {
    throw new Error('Địa chỉ thanh toán trả về chưa được hỗ trợ. Vui lòng liên hệ studio.');
  }
  if (url.origin === origin && /^\/payments\/test\/[^/]+$/.test(url.pathname)) {
    return { external: false, url: url.pathname + url.search + url.hash };
  }
  if (url.origin === 'https://sandbox-pgw-ui.2c2p.com') {
    return { external: true, url: url.href };
  }
  throw new Error('Địa chỉ thanh toán trả về chưa được hỗ trợ. Vui lòng liên hệ studio.');
}
