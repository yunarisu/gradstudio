import { nextId } from '../db/counters.js';
import { pool } from '../db/pool.js';
import { getNow, toStudioIso, toStudioTimeHHMM } from '../utils/clock.js';
import { sendMail } from '../utils/mailer.js';

const DEFAULT_LEAD_HOURS = 24;

function formatReminder(row) {
  return {
    id: row.id,
    bookingId: row.booking_id,
    dueAt: toStudioIso(row.due_at),
    channels: Array.isArray(row.channels) ? row.channels : ['ACCOUNT', 'EMAIL'],
    emailStatus: row.email_status,
  };
}

async function loadLeadHours(dbClient) {
  const res = await dbClient.query('SELECT reminder_lead_hours FROM studio_settings WHERE id = 1');
  const raw = res.rows[0]?.reminder_lead_hours;
  return Number.isInteger(raw) && raw > 0 ? raw : DEFAULT_LEAD_HOURS;
}

async function loadBookingSegments(dbClient, bookingId) {
  const res = await dbClient.query(
    `SELECT bs.kind, bs.start_at, bs.end_at, COALESCE(r.name, 'Tại studio') AS location
     FROM booking_segments bs
     LEFT JOIN rooms r ON r.id = bs.room_id
     WHERE bs.booking_id = $1
     ORDER BY bs.segment_index ASC`,
    [bookingId],
  );
  return res.rows;
}

function getEarliestStartMs(segments) {
  if (!Array.isArray(segments) || segments.length === 0) {
    return null;
  }
  const timestamps = segments.map((seg) => {
    if (typeof seg.startMs === 'number' && Number.isFinite(seg.startMs)) {
      return seg.startMs;
    }
    const raw = seg.startAt ?? seg.start_at;
    return new Date(raw).getTime();
  });
  return Math.min(...timestamps);
}

function computeDueAtIso(segments, leadHours) {
  const earliestMs = getEarliestStartMs(segments);
  if (earliestMs === null || Number.isNaN(earliestMs)) {
    return null;
  }
  return toStudioIso(new Date(earliestMs - leadHours * 60 * 60 * 1000));
}

function formatSegmentLine(seg) {
  const startIso = toStudioIso(seg.start_at);
  const datePart = startIso.slice(0, 10);
  const startTime = toStudioTimeHHMM(seg.start_at);
  const endTime = toStudioTimeHHMM(seg.end_at);
  const location = seg.location || 'Tại studio';
  const kindLabel = seg.kind === 'MAKEUP' ? 'Trang điểm' : 'Chụp ảnh';
  return `- ${kindLabel}: ${datePart} ${startTime}–${endTime} (+07:00) tại ${location}`;
}

/**
 * List active (non-suppressed) reminders for the authenticated customer, sorted by due time.
 */
export async function listRemindersForCustomer(customerId) {
  const res = await pool.query(
    `SELECT id, booking_id, due_at, channels, email_status
     FROM reminders
     WHERE customer_id = $1 AND suppressed = FALSE
     ORDER BY due_at ASC, id ASC`,
    [customerId],
  );
  return {
    items: res.rows.map(formatReminder),
  };
}

/**
 * Create (or update if active) a booking's reminder inside the caller's DB transaction (R4).
 */
export async function createReminderForBooking(dbClient, booking) {
  const bookingId = booking?.id ?? booking?.bookingId;
  if (!bookingId) {
    throw new Error('Booking ID is required to create a reminder.');
  }

  let customerId = booking?.customerId ?? booking?.customer_id;
  if (!customerId) {
    const bookingRes = await dbClient.query('SELECT customer_id FROM bookings WHERE id = $1', [
      bookingId,
    ]);
    customerId = bookingRes.rows[0]?.customer_id;
  }
  if (!customerId) {
    throw new Error(`Booking not found for reminder creation: ${bookingId}`);
  }

  const segments =
    Array.isArray(booking?.segments) && booking.segments.length > 0
      ? booking.segments
      : await loadBookingSegments(dbClient, bookingId);
  const leadHours = await loadLeadHours(dbClient);
  const dueAt = computeDueAtIso(segments, leadHours);
  if (!dueAt) {
    throw new Error(`Cannot compute reminder due time for booking ${bookingId}.`);
  }

  const existing = await dbClient.query(
    `SELECT id, booking_id, due_at, channels, email_status
     FROM reminders
     WHERE booking_id = $1 AND suppressed = FALSE
     LIMIT 1`,
    [bookingId],
  );
  if (existing.rowCount > 0) {
    const updated = await dbClient.query(
      `UPDATE reminders
       SET due_at = $2
       WHERE id = $1
       RETURNING id, booking_id, due_at, channels, email_status`,
      [existing.rows[0].id, dueAt],
    );
    return formatReminder(updated.rows[0]);
  }

  const reminderId = await nextId(dbClient, 'rem', 'rem-');
  const inserted = await dbClient.query(
    `INSERT INTO reminders (
      id, booking_id, customer_id, due_at, channels, email_status, suppressed
    ) VALUES ($1, $2, $3, $4, ARRAY['ACCOUNT', 'EMAIL'], 'PENDING', FALSE)
    RETURNING id, booking_id, due_at, channels, email_status`,
    [reminderId, bookingId, customerId, dueAt],
  );
  return formatReminder(inserted.rows[0]);
}

/**
 * Recalculate pending reminder due times when a confirmed booking is rescheduled (R7).
 * Supports both (dbClient, bookingObj) and (dbClient, bookingId, normalizedSegments).
 */
export async function syncReminderOnReschedule(dbClient, bookingOrId, segmentsArg = null) {
  const bookingId =
    typeof bookingOrId === 'string'
      ? bookingOrId
      : (bookingOrId?.id ?? bookingOrId?.bookingId ?? null);
  if (!bookingId) {
    return;
  }

  const candidateSegments = segmentsArg ?? bookingOrId?.segments;
  const segments =
    Array.isArray(candidateSegments) && candidateSegments.length > 0
      ? candidateSegments
      : await loadBookingSegments(dbClient, bookingId);
  if (segments.length === 0) {
    return;
  }

  const leadHours = await loadLeadHours(dbClient);
  const dueAt = computeDueAtIso(segments, leadHours);
  if (!dueAt) {
    return;
  }

  await dbClient.query(
    `UPDATE reminders
     SET due_at = $2
     WHERE booking_id = $1 AND email_status = 'PENDING' AND suppressed = FALSE`,
    [bookingId, dueAt],
  );
}

/**
 * Suppress reminders when a booking is cancelled so they are neither listed nor emailed (R7, R9).
 */
export async function suppressReminders(dbClient, bookingId) {
  await dbClient.query('UPDATE reminders SET suppressed = TRUE WHERE booking_id = $1', [bookingId]);
}

/**
 * Dispatch all due CONFIRMED booking reminders via SMTP and mark SENT/FAILED idempotently (R9).
 */
export async function dispatchDueReminders({
  dbClient = pool,
  sendMailFn = sendMail,
  now = getNow(),
} = {}) {
  const nowIso = toStudioIso(now);
  const dueRes = await dbClient.query(
    `SELECT r.id, r.booking_id, r.customer_id, r.due_at,
            u.email AS customer_email, u.name AS customer_name,
            b.package_name
     FROM reminders r
     JOIN bookings b ON b.id = r.booking_id
     JOIN users u ON u.id = r.customer_id
     WHERE r.suppressed = FALSE
       AND r.email_status = 'PENDING'
       AND r.due_at <= $1
       AND b.status = 'CONFIRMED'
     ORDER BY r.due_at ASC, r.id ASC`,
    [nowIso],
  );

  let sent = 0;
  let failed = 0;

  for (const row of dueRes.rows) {
    const segments = await loadBookingSegments(dbClient, row.booking_id);
    const scheduleLines =
      segments.length > 0
        ? segments.map(formatSegmentLine).join('\n')
        : `- Thời gian hẹn: ${toStudioIso(row.due_at)} tại Tại studio`;

    const subject = `[GradStudio] Nhắc lịch hẹn ${row.booking_id}`;
    const text = [
      `Xin chào ${row.customer_name},`,
      '',
      `GradStudio nhắc bạn lịch hẹn cho đơn ${row.booking_id} (${row.package_name}):`,
      scheduleLines,
      '',
      'Vui lòng có mặt đúng giờ. Cảm ơn bạn!',
    ].join('\n');

    try {
      await sendMailFn({
        to: row.customer_email,
        subject,
        text,
      });
      await dbClient.query(
        `UPDATE reminders
         SET email_status = 'SENT', sent_at = $2
         WHERE id = $1 AND email_status = 'PENDING'`,
        [row.id, nowIso],
      );
      sent += 1;
    } catch {
      await dbClient.query(
        `UPDATE reminders
         SET email_status = 'FAILED'
         WHERE id = $1 AND email_status = 'PENDING'`,
        [row.id],
      );
      failed += 1;
    }
  }

  return {
    processed: dueRes.rowCount,
    sent,
    failed,
  };
}
