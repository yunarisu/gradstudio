import { env } from '../config/env.js';
import { nextId } from '../db/counters.js';
import { pool, withTransaction } from '../db/pool.js';
import { getNow } from '../utils/clock.js';
import { conflict, forbidden, notFound, validationError } from '../utils/errors.js';
import { createPaymentGateway, generateProviderInvoice } from '../utils/paymentGateway.js';

/** Public DTO: never expose invoice references, provider payloads or credentials. */
export function formatPayment(row) {
  return {
    id: row.id,
    bookingId: row.booking_id,
    kind: row.kind,
    amount: row.amount,
    status: row.status,
    failureReason: row.failure_reason ?? null,
  };
}

function requireCustomer(user) {
  if (user.role !== 'customer') throw forbidden('Chỉ khách hàng được truy cập thanh toán.');
}

/** First lock for payment mutations; use the caller's existing transaction client. */
export async function lockOwnedBooking(dbClient, bookingId, user) {
  requireCustomer(user);
  const result = await dbClient.query(
    `SELECT id, customer_id, status, payment_status, deposit_vnd, balance_vnd
     FROM bookings WHERE id = $1 FOR UPDATE`,
    [bookingId],
  );
  if (result.rowCount === 0 || result.rows[0].customer_id !== user.id) {
    throw notFound('Không tìm thấy lịch hẹn.');
  }
  return result.rows[0];
}

/** Internal persisted attempt lookup. Mutating callers must lock its booking first. */
export async function loadOwnedPayment(dbClient, paymentId, user, { lock = false } = {}) {
  requireCustomer(user);
  const sql = lock
    ? `SELECT p.* FROM payments p JOIN bookings b ON b.id = p.booking_id
       WHERE p.id = $1 AND b.customer_id = $2 FOR UPDATE OF p`
    : `SELECT p.* FROM payments p JOIN bookings b ON b.id = p.booking_id
       WHERE p.id = $1 AND b.customer_id = $2`;
  const result = await dbClient.query(sql, [paymentId, user.id]);
  if (result.rowCount === 0) throw notFound('Không tìm thấy giao dịch thanh toán.');
  return result.rows[0];
}

/** Shared charge preconditions, using trusted booking data under its row lock. */
export async function assertPaymentEligible(dbClient, booking, kind) {
  if (kind !== 'DEPOSIT' && kind !== 'BALANCE') {
    throw validationError(
      { kind: 'Loại thanh toán phải là DEPOSIT hoặc BALANCE.' },
      'Dữ liệu thanh toán không hợp lệ.',
    );
  }
  const disallowed = () =>
    conflict('PAYMENT_NOT_ALLOWED', 'Lịch hẹn chưa đủ điều kiện thanh toán khoản này.');
  if (kind === 'DEPOSIT') {
    if (booking.status !== 'PENDING_DEPOSIT' || booking.payment_status !== 'UNPAID')
      throw disallowed();
  } else {
    if (booking.status !== 'CONFIRMED' || booking.payment_status !== 'DEPOSIT_PAID')
      throw disallowed();
    const shoot = await dbClient.query(
      "SELECT COUNT(*)::int AS count, MAX(end_at) AS end_at FROM booking_segments WHERE booking_id = $1 AND kind = 'SHOOT'",
      [booking.id],
    );
    const selected = await dbClient.query(
      'SELECT preview_id FROM photo_selections WHERE booking_id = $1 LIMIT 1',
      [booking.id],
    );
    if (shoot.rows[0].count === 0 || shoot.rows[0].end_at > getNow() || selected.rowCount === 0)
      throw disallowed();
  }
  const amount = kind === 'DEPOSIT' ? booking.deposit_vnd : booking.balance_vnd;
  if (!Number.isSafeInteger(amount) || amount <= 0) throw disallowed();
  return amount;
}

export async function getPaymentForUser(paymentId, user) {
  return formatPayment(await loadOwnedPayment(pool, paymentId, user));
}

export async function createPaymentAttempt(bookingId, user, kind) {
  let gateway;
  const attempt = await withTransaction(async (client) => {
    const booking = await lockOwnedBooking(client, bookingId, user);
    const amount = await assertPaymentEligible(client, booking, kind);
    const pending = await client.query(
      "SELECT id FROM payments WHERE booking_id = $1 AND kind = $2 AND status = 'PENDING' LIMIT 1",
      [bookingId, kind],
    );
    if (pending.rowCount > 0) {
      throw conflict(
        'PAYMENT_PENDING',
        'Khoản thanh toán đang chờ xác minh, vui lòng tiếp tục giao dịch hiện có.',
      );
    }
    if (env.payment.provider !== '2c2p') {
      throw validationError(
        { provider: 'Cổng thanh toán phải là 2c2p.' },
        'Cấu hình thanh toán không hợp lệ.',
      );
    }
    // Validate the existing adapter configuration before committing a new attempt.
    gateway = createPaymentGateway(env.payment);
    const providerRef = generateProviderInvoice();
    let inserted;
    do {
      const id = await nextId(client, 'pay', 'pay-');
      inserted = await client.query(
        `INSERT INTO payments (id, booking_id, kind, amount, status, provider, provider_ref)
         VALUES ($1, $2, $3, $4, 'PENDING', $5, $6)
         ON CONFLICT (id) DO NOTHING RETURNING *`,
        [id, bookingId, kind, amount, env.payment.provider, providerRef],
      );
    } while (inserted.rowCount === 0);
    return inserted.rows[0];
  });

  // The attempt and invoice are committed BEFORE transport. A timeout or lost response
  // may follow provider-side work: retain PENDING and this same reference on any error.
  // Do not automatically retry, delete, settle or release the pending charge.
  const checkout = await gateway.createCheckout({
    amount: attempt.amount,
    bookingId: attempt.booking_id,
    paymentId: attempt.id,
    providerRef: attempt.provider_ref,
    returnUrl: env.payment.returnUrl,
  });

  const current = await withTransaction(async (client) => {
    await lockOwnedBooking(client, attempt.booking_id, user);
    await loadOwnedPayment(client, attempt.id, user, { lock: true });
    const result = await client.query(
      `UPDATE payments SET provider_payload = COALESCE(provider_payload, '{}'::jsonb) || $2::jsonb
       WHERE id = $1 RETURNING *`,
      [attempt.id, JSON.stringify({ checkoutUrl: checkout.checkoutUrl })],
    );
    return result.rows[0];
  });
  // Retain only the verified checkout URL internally for operational recovery.
  // GET's public envelope intentionally remains {payment}; no recovery endpoint is invented.
  return { payment: formatPayment(current), checkoutUrl: checkout.checkoutUrl };
}
