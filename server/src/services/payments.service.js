import { env } from '../config/env.js';
import { nextId } from '../db/counters.js';
import { pool, withTransaction } from '../db/pool.js';
import { getNow } from '../utils/clock.js';
import {
  AppError,
  conflict,
  forbidden,
  notFound,
  notImplemented,
  validationError,
} from '../utils/errors.js';
import { createPaymentGateway, generateProviderInvoice } from '../utils/paymentGateway.js';
import { checkAvailability } from './availability.service.js';
import { getBookingDto } from './bookings.service.js';
import { createJobsForBooking } from './jobs.service.js';
import { createReminderForBooking } from './reminders.service.js';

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

function requirePaymentKind(kind) {
  if (kind !== 'DEPOSIT' && kind !== 'BALANCE') {
    throw validationError(
      { kind: 'Loại thanh toán phải là DEPOSIT hoặc BALANCE.' },
      'Dữ liệu thanh toán không hợp lệ.',
    );
  }
}

/** Shared charge preconditions, using trusted booking data under its row lock. */
export async function assertPaymentEligible(dbClient, booking, kind) {
  requirePaymentKind(kind);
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

/** Read ownership and the pending attempt from one snapshot, without locks or gateway I/O. */
export async function discoverPendingPayment(bookingId, user, kind) {
  requireCustomer(user);
  requirePaymentKind(kind);
  const result = await pool.query(
    `SELECT p.id, p.booking_id, p.kind, p.amount, p.status, p.failure_reason, p.provider_ref
     FROM bookings b
     LEFT JOIN LATERAL (
       SELECT id, booking_id, kind, amount, status, failure_reason, provider_ref
       FROM payments
       WHERE booking_id = b.id AND kind = $3 AND status = 'PENDING'
       ORDER BY created_at DESC, id DESC
       LIMIT 1
     ) p ON true
     WHERE b.id = $1 AND b.customer_id = $2`,
    [bookingId, user.id, kind],
  );
  if (result.rowCount === 0) throw notFound('Không tìm thấy lịch hẹn.');
  const pending = result.rows[0];
  return {
    payment: pending.id === null ? null : formatPayment(pending),
    checkoutUrl: null,
    resultToken: pending.provider_ref ?? null,
  };
}

function invalidPaymentResult() {
  return new AppError(400, 'INVALID_PAYMENT_RESULT', 'Kết quả thanh toán không hợp lệ.');
}

const TERMINAL_PROVIDER_OUTCOMES = new Set(['SUCCEEDED', 'FAILED', 'CANCELLED']);
const NONTERMINAL_PROVIDER_OUTCOMES = new Set(['PENDING', 'UNCONFIRMED', 'UNKNOWN']);

function evidenceMatchesAttempt(attempt, evidence) {
  return (
    evidence?.paymentId === attempt.id &&
    evidence?.bookingId === attempt.booking_id &&
    evidence?.kind === attempt.kind &&
    evidence?.provider === attempt.provider &&
    evidence?.providerRef === attempt.provider_ref &&
    evidence?.amount === attempt.amount
  );
}

function assertEvidenceBinding(attempt, evidence) {
  if (!evidenceMatchesAttempt(attempt, evidence)) throw invalidPaymentResult();
}

/** No writes or independent transaction. Lookup uses the supplied client; inquiry is fresh.
 * Call outside a long-lived transaction, then recheck its binding under the booking lock.
 */
export async function verifyPaymentResult(dbClient, paymentId, user, resultToken) {
  const attempt = await loadOwnedPayment(dbClient, paymentId, user);
  if (typeof resultToken !== 'string' || resultToken.length < 1 || resultToken.length > 2048) {
    throw validationError({ resultToken: 'Mã đối chiếu phải là chuỗi từ 1 đến 2048 ký tự.' });
  }
  if (
    resultToken !== attempt.provider_ref ||
    attempt.provider !== '2c2p' ||
    typeof attempt.provider_ref !== 'string' ||
    !/^[a-zA-Z0-9]{1,50}$/.test(attempt.provider_ref)
  ) {
    throw invalidPaymentResult();
  }
  let verified;
  try {
    verified = await createPaymentGateway(env.payment).inquirePayment({
      providerRef: attempt.provider_ref,
      amount: attempt.amount,
    });
  } catch (error) {
    // The shared adapter uses a 502 for invalid evidence; the result API specifies 400.
    // Transport/timeout and other gateway errors retain the adapter's existing behavior.
    if (error instanceof AppError && error.code === 'INVALID_PAYMENT_RESULT') {
      throw invalidPaymentResult();
    }
    throw error;
  }
  return {
    paymentId: attempt.id,
    bookingId: attempt.booking_id,
    kind: attempt.kind,
    provider: attempt.provider,
    providerRef: verified.providerRef,
    amount: attempt.amount,
    status: verified.status,
    responseCode: verified.responseCode,
  };
}

/** Store under provider_payload.settlementEvidence in the SAME transaction as terminal
 * business settlement, even if verified funds fail local eligibility.
 * This deliberately differs from payment.status and contains no raw JWT/provider payload.
 */
export function formatSettlementEvidence(attempt, evidence) {
  assertEvidenceBinding(attempt, evidence);
  if (!TERMINAL_PROVIDER_OUTCOMES.has(evidence.status)) throw invalidPaymentResult();
  return {
    paymentId: evidence.paymentId,
    bookingId: evidence.bookingId,
    kind: evidence.kind,
    provider: evidence.provider,
    providerRef: evidence.providerRef,
    amount: evidence.amount,
    status: evidence.status,
    responseCode: evidence.responseCode,
  };
}

/** Settle only freshly verified terminal evidence, using the caller's locked transaction. */
async function settlePendingPayment(dbClient, attempt, evidence, user) {
  const booking = await lockOwnedBooking(dbClient, attempt.booking_id, user);
  let failureReason = null;
  if (evidence.status === 'FAILED') {
    failureReason = 'Cổng thanh toán đã từ chối giao dịch.';
  } else if (evidence.status === 'CANCELLED') {
    failureReason = 'Giao dịch đã được hủy tại cổng thanh toán.';
  } else {
    try {
      const outstanding = await assertPaymentEligible(dbClient, booking, attempt.kind);
      if (outstanding !== attempt.amount) {
        failureReason = 'Số tiền cần thanh toán đã thay đổi; khoản tiền đã nhận cần đối soát.';
      }
    } catch (error) {
      if (!(error instanceof AppError) || error.code !== 'PAYMENT_NOT_ALLOWED') throw error;
      failureReason =
        'Lịch hẹn không còn đủ điều kiện thanh toán; khoản tiền đã nhận cần đối soát.';
    }
    if (!failureReason && attempt.kind === 'DEPOSIT') {
      const segments = (await getBookingDto(dbClient, booking.id, user.role)).segments;
      try {
        const availability = await checkAvailability(dbClient, {
          segments,
          excludeBookingId: booking.id,
          includeAlternative: false,
        });
        if (!availability.available) {
          failureReason = `Không thể xác nhận lịch: ${availability.conflicts[0].reason} Khoản tiền đã nhận cần đối soát.`;
        }
      } catch (error) {
        if (!(error instanceof AppError) || error.code !== 'VALIDATION_ERROR') throw error;
        failureReason =
          'Lịch chụp hoặc tài nguyên không còn hợp lệ; khoản tiền đã nhận cần đối soát.';
      }
    }
    if (!failureReason) {
      if (attempt.kind === 'DEPOSIT') {
        await dbClient.query(
          "UPDATE bookings SET status = 'CONFIRMED', payment_status = 'DEPOSIT_PAID' WHERE id = $1",
          [booking.id],
        );
        await createJobsForBooking(dbClient, booking.id);
        await createReminderForBooking(dbClient, booking);
      } else {
        await dbClient.query("UPDATE bookings SET payment_status = 'PAID' WHERE id = $1", [
          booking.id,
        ]);
      }
    }
  }
  const metadata = {
    settlementEvidence: formatSettlementEvidence(attempt, evidence),
    reconciliationRequired: evidence.status === 'SUCCEEDED' && failureReason !== null,
  };
  const result = await dbClient.query(
    `UPDATE payments SET status = $2, failure_reason = $3, settled_at = NOW(),
       provider_payload = COALESCE(provider_payload, '{}'::jsonb) || $4::jsonb
     WHERE id = $1 RETURNING *`,
    [attempt.id, failureReason ? 'FAILED' : 'SUCCEEDED', failureReason, JSON.stringify(metadata)],
  );
  return {
    payment: formatPayment(result.rows[0]),
    booking: await getBookingDto(dbClient, booking.id, user.role),
  };
}

/** Caller holds booking lock (and the scheduling lock for successful deposits).
 * Acquire the payment lock next; all settlement writes use this same transaction.
 */
export async function resolveVerifiedPaymentResult(dbClient, evidence, user) {
  requireCustomer(user);
  // Recheck ownership through the supplied client, including for settled replays.
  const current = await loadOwnedPayment(dbClient, evidence.paymentId, user, { lock: true });
  assertEvidenceBinding(current, evidence);
  if (NONTERMINAL_PROVIDER_OUTCOMES.has(evidence.status)) {
    // Fresh verified uncertainty neither settles pending attempts nor alters terminal history.
    return {
      payment: formatPayment(current),
      booking: await getBookingDto(dbClient, current.booking_id, user.role),
    };
  }
  if (!TERMINAL_PROVIDER_OUTCOMES.has(evidence.status)) {
    throw notImplemented('Chưa có quy tắc xử lý kết quả xác minh chưa xác định này.');
  }
  if (current.status !== 'PENDING') {
    const original = current.provider_payload?.settlementEvidence;
    // Insufficient historical evidence is a reconciliation conflict, not forged current
    // evidence. Never infer it from public status or reconstruct it from this inquiry.
    if (
      !TERMINAL_PROVIDER_OUTCOMES.has(original?.status) ||
      !evidenceMatchesAttempt(current, original)
    ) {
      throw conflict(
        'PAYMENT_ALREADY_SETTLED',
        'Giao dịch đã quyết toán nhưng thiếu bằng chứng cổng thanh toán; cần đối soát trước khi xác minh lại kết quả.',
      );
    }
    if (original.status !== evidence.status) {
      throw conflict('PAYMENT_ALREADY_SETTLED', 'Giao dịch đã quyết toán với kết quả khác.');
    }
    return {
      payment: formatPayment(current),
      booking: await getBookingDto(dbClient, current.booking_id, user.role),
    };
  }
  return settlePendingPayment(dbClient, current, evidence, user);
}

export async function processPaymentResult(paymentId, user, resultToken) {
  const evidence = await verifyPaymentResult(pool, paymentId, user, resultToken);
  return withTransaction(async (client) => {
    if (evidence.kind === 'DEPOSIT' && evidence.status === 'SUCCEEDED') {
      // Existing lifecycle mutations take ROW SHARE via SELECT ... FOR UPDATE before
      // checking schedules. EXCLUSIVE conflicts with that implicit lock, so take it
      // BEFORE any booking/payment row lock. This also serializes competing deposits.
      // Plain readers remain allowed; no network I/O occurs while holding this lock.
      // Replace only with a resource-lock protocol adopted by every scheduling writer.
      await client.query('LOCK TABLE bookings IN EXCLUSIVE MODE');
    }
    await lockOwnedBooking(client, evidence.bookingId, user);
    return resolveVerifiedPaymentResult(client, evidence, user);
  });
}

export async function createPaymentAttempt(bookingId, user, kind) {
  let gateway;
  const attempt = await withTransaction(async (client) => {
    const booking = await lockOwnedBooking(client, bookingId, user);
    // Check every historical attempt under the shared booking lock, before allocation.
    // Invalid kinds retain the existing validation below; a hold is scoped to a valid charge.
    if (kind === 'DEPOSIT' || kind === 'BALANCE') {
      const held = await client.query(
        `SELECT id FROM payments
         WHERE booking_id = $1 AND kind = $2 AND status = 'FAILED'
           AND provider_payload->'settlementEvidence'->>'status' = 'SUCCEEDED'
           AND provider_payload->'reconciliationRequired' = 'true'::jsonb
         LIMIT 1`,
        [bookingId, kind],
      );
      if (held.rowCount > 0) {
        throw conflict(
          'PAYMENT_NOT_ALLOWED',
          'Khoản thanh toán trước đang chờ đối soát; chưa thể tạo giao dịch mới.',
        );
      }
    }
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
  // Payment-ID retrieval remains {payment}; discovery never exposes this stored URL.
  return { payment: formatPayment(current), checkoutUrl: checkout.checkoutUrl };
}
