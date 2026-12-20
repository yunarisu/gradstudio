import { withTransaction } from '../db/pool.js';
import { conflict, forbidden, notFound } from '../utils/errors.js';
import { getBookingDto } from './bookings.service.js';

/** Confirm receipt without changing payment, selection, schedule or final-link information. */
export async function receiveBooking(bookingId, user) {
  if (user.role !== 'customer') throw forbidden('Chỉ khách hàng được xác nhận nhận ảnh.');
  return withTransaction(async (client) => {
    // Use the same first lock as Gallery, Jobs and future payment settlement operations.
    const result = await client.query(
      `SELECT id, customer_id, conversation_id, status, payment_status, final_file_url
       FROM bookings WHERE id = $1 FOR UPDATE`,
      [bookingId],
    );
    if (result.rowCount === 0 || result.rows[0].customer_id !== user.id) {
      throw notFound('Không tìm thấy lịch hẹn.');
    }
    const booking = result.rows[0];
    // Ownership must be checked even on replay. Do not repeat completion writes/effects.
    if (booking.status === 'COMPLETED') return getBookingDto(client, bookingId, user.role);
    if (
      booking.status !== 'CONFIRMED' ||
      booking.payment_status !== 'PAID' ||
      typeof booking.final_file_url !== 'string' ||
      !booking.final_file_url.trim()
    ) {
      throw conflict('DELIVERY_NOT_READY', 'Lịch hẹn chưa đủ điều kiện xác nhận nhận ảnh.');
    }
    await client.query("UPDATE bookings SET status = 'COMPLETED' WHERE id = $1", [bookingId]);
    if (booking.conversation_id !== null) {
      await client.query("UPDATE conversations SET status = 'COMPLETED' WHERE id = $1", [
        booking.conversation_id,
      ]);
    }
    return getBookingDto(client, bookingId, user.role);
  });
}
