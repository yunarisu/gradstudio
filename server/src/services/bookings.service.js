import { nextId } from '../db/counters.js';
import { pool } from '../db/pool.js';
import { validateString } from '../middleware/validate.js';
import { toStudioIso } from '../utils/clock.js';
import { conflict, notFound, validationError } from '../utils/errors.js';
import { checkAvailability } from './availability.service.js';

async function loadOptionalService(modulePath) {
  try {
    return await import(modulePath);
  } catch {
    return null;
  }
}

async function syncJobsAndRemindersOnReschedule(dbClient, bookingId, normalizedSegments) {
  const jobsMod = await loadOptionalService('./jobs.service.js');
  if (jobsMod?.syncJobsOnReschedule) {
    await jobsMod.syncJobsOnReschedule(dbClient, bookingId, normalizedSegments);
  } else {
    const roomsRes = await dbClient.query('SELECT id, name FROM rooms');
    const roomNames = new Map(roomsRes.rows.map((r) => [r.id, r.name]));
    const activeJobs = await dbClient.query(
      'SELECT id FROM jobs WHERE booking_id = $1 AND active = TRUE',
      [bookingId],
    );
    if (activeJobs.rowCount > 0) {
      await dbClient.query('DELETE FROM jobs WHERE booking_id = $1 AND active = TRUE', [bookingId]);
      for (let i = 0; i < normalizedSegments.length; i += 1) {
        const seg = normalizedSegments[i];
        const jobId = await nextId(dbClient, 'job', 'job-');
        const location = seg.roomId ? (roomNames.get(seg.roomId) ?? 'Tại studio') : 'Tại studio';
        await dbClient.query(
          `INSERT INTO jobs (
            id, booking_id, segment_index, staff_id, kind, start_at, end_at, location, status, active
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'ASSIGNED', TRUE)`,
          [jobId, bookingId, i, seg.staffId, seg.kind, seg.startAt, seg.endAt, location],
        );
      }
    }
  }

  const remMod = await loadOptionalService('./reminders.service.js');
  if (remMod?.syncReminderOnReschedule) {
    await remMod.syncReminderOnReschedule(dbClient, bookingId, normalizedSegments);
  } else if (normalizedSegments.length > 0) {
    const settingsRes = await dbClient.query(
      'SELECT reminder_lead_hours FROM studio_settings WHERE id = 1',
    );
    const leadHours = settingsRes.rows[0]?.reminder_lead_hours ?? 24;
    const earliestMs = Math.min(...normalizedSegments.map((s) => s.startMs));
    const dueAt = toStudioIso(new Date(earliestMs - leadHours * 60 * 60 * 1000));
    await dbClient.query(
      `UPDATE reminders
       SET due_at = $2
       WHERE booking_id = $1 AND email_status = 'PENDING' AND suppressed = FALSE`,
      [bookingId, dueAt],
    );
  }
}

async function deactivateJobsAndSuppressReminders(dbClient, bookingId) {
  const jobsMod = await loadOptionalService('./jobs.service.js');
  if (jobsMod?.deactivateJobs) {
    await jobsMod.deactivateJobs(dbClient, bookingId);
  } else {
    await dbClient.query('UPDATE jobs SET active = FALSE WHERE booking_id = $1', [bookingId]);
  }

  const remMod = await loadOptionalService('./reminders.service.js');
  if (remMod?.suppressReminders) {
    await remMod.suppressReminders(dbClient, bookingId);
  } else {
    await dbClient.query(
      `UPDATE reminders
       SET suppressed = TRUE
       WHERE booking_id = $1 AND email_status = 'PENDING'`,
      [bookingId],
    );
  }
}

/**
 * Load a formatted Booking DTO, masking finalFileUrl as null for unpaid customer views (S4).
 */
export async function getBookingDto(dbClient, bookingId, callerRole) {
  const bookingRes = await dbClient.query(
    `SELECT id, conversation_id, customer_id, package_id, package_name, photo_limit,
            total_vnd, deposit_vnd, balance_vnd, status, payment_status, final_file_url
     FROM bookings
     WHERE id = $1`,
    [bookingId],
  );
  if (bookingRes.rowCount === 0) {
    return null;
  }
  const b = bookingRes.rows[0];

  const segRes = await dbClient.query(
    `SELECT kind, start_at, end_at, staff_id, room_id
     FROM booking_segments
     WHERE booking_id = $1
     ORDER BY segment_index ASC`,
    [bookingId],
  );

  const hideFinalLink = callerRole === 'customer' && b.payment_status !== 'PAID';

  return {
    id: b.id,
    conversationId: b.conversation_id ?? null,
    customerId: b.customer_id,
    packageId: b.package_id,
    packageName: b.package_name,
    photoLimit: b.photo_limit,
    segments: segRes.rows.map((s) => ({
      kind: s.kind,
      startAt: toStudioIso(s.start_at),
      endAt: toStudioIso(s.end_at),
      staffId: s.staff_id,
      roomId: s.room_id ?? null,
    })),
    money: {
      currency: 'VND',
      total: b.total_vnd,
      deposit: b.deposit_vnd,
      balance: b.balance_vnd,
    },
    status: b.status,
    paymentStatus: b.payment_status,
    finalFileUrl: hideFinalLink ? null : (b.final_file_url ?? null),
  };
}

/**
 * Create a booking from an accepted proposal with server-side pricing (R2, R3).
 */
export async function createBooking(body, callerRole) {
  if (typeof body.conversationId !== 'string' || !body.conversationId.trim()) {
    throw validationError({ conversationId: 'conversationId is required.' });
  }
  if (typeof body.proposalId !== 'string' || !body.proposalId.trim()) {
    throw validationError({ proposalId: 'proposalId is required.' });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const convRes = await client.query(
      'SELECT id, customer_id, current_proposal_id, booking_id FROM conversations WHERE id = $1 FOR UPDATE',
      [body.conversationId],
    );
    if (convRes.rowCount === 0) {
      throw notFound('Record not found.');
    }
    const conv = convRes.rows[0];
    if (conv.booking_id) {
      throw conflict('BOOKING_ALREADY_LINKED', 'Hội thoại đã có đơn đặt lịch.');
    }

    const propRes = await client.query(
      `SELECT id, package_id, extra_ids, segments, status
       FROM proposals
       WHERE id = $1 AND conversation_id = $2
       FOR UPDATE`,
      [body.proposalId, body.conversationId],
    );
    if (propRes.rowCount === 0) {
      throw notFound('Record not found.');
    }
    const prop = propRes.rows[0];
    if (conv.current_proposal_id !== prop.id || prop.status !== 'ACCEPTED') {
      throw conflict('AGREEMENT_REQUIRED', 'Khách chưa đồng ý với đề xuất.');
    }

    const pkgRes = await client.query(
      `SELECT id, name, price, photo_limit, included_extra_ids
       FROM catalog_packages
       WHERE id = $1`,
      [prop.package_id],
    );
    const pkg = pkgRes.rows[0];
    const includedSet = new Set(pkg.included_extra_ids ?? []);
    const chargeableIds = (prop.extra_ids ?? []).filter((id) => !includedSet.has(id));

    let extrasTotal = 0;
    if (chargeableIds.length > 0) {
      const extrasRes = await client.query(
        'SELECT COALESCE(SUM(price), 0) AS total FROM catalog_extras WHERE id = ANY($1::text[])',
        [chargeableIds],
      );
      extrasTotal = Number(extrasRes.rows[0].total);
    }

    const totalVnd = pkg.price + extrasTotal;
    const depositVnd = Math.round(totalVnd * 0.3);
    const balanceVnd = totalVnd - depositVnd;

    const bookingId = await nextId(client, 'booking', 'GS-');
    await client.query(
      `INSERT INTO bookings (
        id, conversation_id, proposal_id, customer_id, package_id, package_name,
        photo_limit, total_vnd, deposit_vnd, balance_vnd, status, payment_status, final_file_url
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, 'PENDING_DEPOSIT', 'UNPAID', NULL)`,
      [
        bookingId,
        conv.id,
        prop.id,
        conv.customer_id,
        pkg.id,
        pkg.name,
        pkg.photo_limit,
        totalVnd,
        depositVnd,
        balanceVnd,
      ],
    );

    const segments = Array.isArray(prop.segments) ? prop.segments : [];
    for (let i = 0; i < segments.length; i += 1) {
      const seg = segments[i];
      await client.query(
        `INSERT INTO booking_segments (
          booking_id, segment_index, kind, start_at, end_at, staff_id, room_id
        ) VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [bookingId, i, seg.kind, seg.startAt, seg.endAt, seg.staffId, seg.roomId ?? null],
      );
    }

    await client.query(
      `UPDATE conversations SET booking_id = $1, status = 'SCHEDULED' WHERE id = $2`,
      [bookingId, conv.id],
    );

    const booking = await getBookingDto(client, bookingId, callerRole);
    await client.query('COMMIT');
    return booking;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

/**
 * List bookings visible to the caller in booking ID order.
 */
export async function listBookings(user) {
  const res =
    user.role === 'admin'
      ? await pool.query('SELECT id FROM bookings ORDER BY id ASC')
      : await pool.query('SELECT id FROM bookings WHERE customer_id = $1 ORDER BY id ASC', [
          user.id,
        ]);

  const items = [];
  for (const row of res.rows) {
    const dto = await getBookingDto(pool, row.id, user.role);
    if (dto) items.push(dto);
  }
  return items;
}

/**
 * Get a single booking by ID with customer ownership enforcement (S4).
 */
export async function getBookingForUser(bookingId, user) {
  const dto = await getBookingDto(pool, bookingId, user.role);
  if (!dto) {
    throw notFound('Record not found.');
  }
  if (user.role === 'customer' && dto.customerId !== user.id) {
    throw notFound('Record not found.');
  }
  return dto;
}

/**
 * Reschedule a PENDING_DEPOSIT or CONFIRMED booking after re-checking availability (R7).
 */
export async function rescheduleBooking(bookingId, body, callerRole) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const res = await client.query('SELECT id, status FROM bookings WHERE id = $1 FOR UPDATE', [
      bookingId,
    ]);
    if (res.rowCount === 0) {
      throw notFound('Record not found.');
    }
    const { status } = res.rows[0];
    if (status !== 'PENDING_DEPOSIT' && status !== 'CONFIRMED') {
      throw conflict(
        'INVALID_BOOKING_STATUS',
        'Không thể đổi lịch cho đơn đã hoàn thành hoặc đã hủy.',
      );
    }

    const avail = await checkAvailability(client, {
      segments: body.segments,
      excludeBookingId: bookingId,
      includeAlternative: false,
    });
    if (!avail.available) {
      throw conflict('SCHEDULE_CONFLICT', avail.conflicts[0].reason);
    }

    await client.query('DELETE FROM booking_segments WHERE booking_id = $1', [bookingId]);
    for (let i = 0; i < avail.normalizedSegments.length; i += 1) {
      const seg = avail.normalizedSegments[i];
      await client.query(
        `INSERT INTO booking_segments (
          booking_id, segment_index, kind, start_at, end_at, staff_id, room_id
        ) VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [bookingId, i, seg.kind, seg.startAt, seg.endAt, seg.staffId, seg.roomId ?? null],
      );
    }

    await syncJobsAndRemindersOnReschedule(client, bookingId, avail.normalizedSegments);

    const booking = await getBookingDto(client, bookingId, callerRole);
    await client.query('COMMIT');
    return booking;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

/**
 * Cancel a PENDING_DEPOSIT or CONFIRMED booking, releasing resources, jobs, and reminders (R7).
 */
export async function cancelBooking(bookingId, callerRole) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const res = await client.query('SELECT id, status FROM bookings WHERE id = $1 FOR UPDATE', [
      bookingId,
    ]);
    if (res.rowCount === 0) {
      throw notFound('Record not found.');
    }
    const { status } = res.rows[0];
    if (status !== 'PENDING_DEPOSIT' && status !== 'CONFIRMED') {
      throw conflict('INVALID_BOOKING_STATUS', 'Không thể hủy đơn đã hoàn thành hoặc đã hủy.');
    }

    await client.query(`UPDATE bookings SET status = 'CANCELLED' WHERE id = $1`, [bookingId]);
    await deactivateJobsAndSuppressReminders(client, bookingId);

    const booking = await getBookingDto(client, bookingId, callerRole);
    await client.query('COMMIT');
    return booking;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

function isValidFinalLinkUrl(url) {
  if (url.startsWith('/assets/') && !url.includes('..') && !url.includes('\\')) {
    return true;
  }
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

/**
 * Attach or replace the final delivery link on a CONFIRMED, PAID booking (13-final-link.md).
 */
export async function attachFinalLink(bookingId, body, callerRole) {
  const urlCheck = validateString(body.url, { min: 1, max: 2048, trim: true, label: 'url' });
  if (urlCheck.error || !isValidFinalLinkUrl(urlCheck.value)) {
    throw validationError({
      url: urlCheck.error ?? 'URL must be an absolute HTTPS URL or /assets/... path.',
    });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const res = await client.query(
      'SELECT id, status, payment_status FROM bookings WHERE id = $1 FOR UPDATE',
      [bookingId],
    );
    if (res.rowCount === 0) {
      throw notFound('Record not found.');
    }
    const row = res.rows[0];
    if (row.status !== 'CONFIRMED' || row.payment_status !== 'PAID') {
      throw conflict(
        'FINAL_LINK_NOT_ALLOWED',
        'Chỉ có thể gắn link ảnh hoàn chỉnh khi đơn đã xác nhận và thanh toán đủ.',
      );
    }

    await client.query('UPDATE bookings SET final_file_url = $1 WHERE id = $2', [
      urlCheck.value,
      bookingId,
    ]);

    const booking = await getBookingDto(client, bookingId, callerRole);
    await client.query('COMMIT');
    return booking;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}
