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
export function forgetCheckout(userId, bookingId) {
  try {
    sessionStorage.removeItem(attemptKey(userId, bookingId));
  } catch {
    /* Optional refresh recovery. */
  }
}

export function checkoutDestination(value) {
  const url = new URL(value, window.location.origin);
  if (url.origin !== window.location.origin || !/^\/payments\/test\/[^/]+$/.test(url.pathname)) {
    throw new Error('Địa chỉ thanh toán trả về chưa được hỗ trợ. Vui lòng liên hệ studio.');
  }
  return url.pathname + url.search + url.hash;
}
