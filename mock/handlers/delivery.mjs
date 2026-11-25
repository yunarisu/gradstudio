import { owned, missing, fail, route } from './jobs.mjs';
export const routes = [route('POST', '/api/bookings/:bookingId/receive', ['customer'], async ({ user, params, body, store }) => {
  const booking = owned(store, user, params.bookingId);
  if (!booking) return missing();
  if (body != null) return fail(400, 'VALIDATION_ERROR', 'Thao tác nhận ảnh không có request body.');
  if (booking.status === 'COMPLETED') return { status: 200, body: { booking } };
  if (booking.status !== 'CONFIRMED' || booking.paymentStatus !== 'PAID' || !booking.finalFileUrl)
    return fail(409, 'DELIVERY_NOT_READY', 'Chưa đủ điều kiện nhận ảnh.');
  const { completeBooking } = await import('./bookings.mjs');
  const result = await completeBooking(store, booking.id);
  return result.ok ? { status: 200, body: { booking: result.booking } }
    : fail(409, result.code, result.message);
})];
