import { nextId } from '../db/counters.js';
import { pool, withTransaction } from '../db/pool.js';
import { toStudioIso } from '../utils/clock.js';
import { conflict, notFound, validationError } from '../utils/errors.js';

function formatJob(row) {
  return {
    id: row.id,
    bookingId: row.booking_id,
    kind: row.kind,
    startAt: toStudioIso(row.start_at),
    endAt: toStudioIso(row.end_at),
    location: row.location,
    status: row.status,
  };
}

export async function listJobsForStaff(staffId) {
  const result = await pool.query(
    `SELECT id, booking_id, kind, start_at, end_at, location, status
     FROM jobs WHERE staff_id = $1 AND active = TRUE
     ORDER BY start_at ASC, id ASC`,
    [staffId],
  );
  return result.rows.map(formatJob);
}

export async function updateJobStatus(jobId, status, staffId) {
  if (status !== 'IN_PROGRESS' && status !== 'DONE') {
    throw validationError(
      { status: 'Trạng thái phải là IN_PROGRESS hoặc DONE.' },
      'Trạng thái công việc không hợp lệ.',
    );
  }
  return withTransaction(async (client) => {
    // Match lifecycle helpers' lock order: booking first, then its job rows.
    const owner = await client.query(
      `SELECT b.id FROM bookings b JOIN jobs j ON j.booking_id = b.id
       WHERE j.id = $1 AND j.staff_id = $2 AND j.active = TRUE
       FOR UPDATE OF b`,
      [jobId, staffId],
    );
    if (owner.rowCount === 0) throw notFound('Không tìm thấy công việc.');
    const result = await client.query(
      `SELECT * FROM jobs
       WHERE id = $1 AND staff_id = $2 AND active = TRUE FOR UPDATE`,
      [jobId, staffId],
    );
    if (result.rowCount === 0) throw notFound('Không tìm thấy công việc.');
    const job = result.rows[0];
    if (job.status === 'DONE' && status === 'IN_PROGRESS') {
      throw conflict('INVALID_JOB_STATUS', 'Không thể chuyển công việc về trạng thái trước.');
    }
    if (job.status === status) return formatJob(job);
    const updated = await client.query('UPDATE jobs SET status = $2 WHERE id = $1 RETURNING *', [
      jobId,
      status,
    ]);
    return formatJob(updated.rows[0]);
  });
}

async function lockBooking(dbClient, bookingId) {
  const result = await dbClient.query('SELECT id, status FROM bookings WHERE id = $1 FOR UPDATE', [
    bookingId,
  ]);
  if (result.rowCount === 0) throw notFound('Không tìm thấy lịch hẹn.');
  return result.rows[0];
}

async function activeJobs(dbClient, bookingId) {
  return (
    await dbClient.query(
      `SELECT * FROM jobs WHERE booking_id = $1 AND active = TRUE
       ORDER BY segment_index ASC, id ASC FOR UPDATE`,
      [bookingId],
    )
  ).rows;
}

async function assignedSegments(dbClient, bookingId) {
  return (
    await dbClient.query(
      `SELECT bs.segment_index, bs.staff_id, bs.kind, bs.start_at, bs.end_at,
              COALESCE(r.name, 'Tại studio') AS location
       FROM booking_segments bs LEFT JOIN rooms r ON r.id = bs.room_id
       WHERE bs.booking_id = $1 ORDER BY bs.segment_index ASC`,
      [bookingId],
    )
  ).rows;
}

async function insertMissingJobs(dbClient, bookingId, segments, existing) {
  const present = new Set(existing.map((job) => job.segment_index));
  for (const segment of segments) {
    if (present.has(segment.segment_index)) continue;
    const id = await nextId(dbClient, 'job', 'job-');
    await dbClient.query(
      `INSERT INTO jobs
       (id, booking_id, segment_index, staff_id, kind, start_at, end_at, location, status, active)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'ASSIGNED', TRUE)`,
      [
        id,
        bookingId,
        segment.segment_index,
        segment.staff_id,
        segment.kind,
        segment.start_at,
        segment.end_at,
        segment.location,
      ],
    );
    present.add(segment.segment_index);
  }
  return (await activeJobs(dbClient, bookingId)).map(formatJob);
}

/**
 * Call inside the settlement transaction, after verified deposit confirmation.
 * The caller owns BEGIN/COMMIT/ROLLBACK and must supply that same transaction client.
 * Locking the booking serializes replay/concurrent calls without a schema migration.
 * Segment identity links each job to its booking segment and room; location is snapshotted.
 */
export async function createJobsForBooking(dbClient, bookingOrId) {
  const bookingId = typeof bookingOrId === 'string' ? bookingOrId : bookingOrId.id;
  const booking = await lockBooking(dbClient, bookingId);
  if (booking.status !== 'CONFIRMED') {
    throw conflict('INVALID_BOOKING_STATUS', 'Chỉ phân công công việc cho lịch hẹn đã xác nhận.');
  }
  const segments = await assignedSegments(dbClient, bookingId);
  return insertMissingJobs(dbClient, bookingId, segments, await activeJobs(dbClient, bookingId));
}

/** Synchronize existing assignments inside the booking service's reschedule transaction. */
export async function syncJobsOnReschedule(dbClient, bookingId, normalizedSegments) {
  await lockBooking(dbClient, bookingId);
  const existing = await activeJobs(dbClient, bookingId);
  // A pending booking without jobs must not gain assignments before deposit settlement.
  if (existing.length === 0) return [];
  const roomIds = normalizedSegments.map((segment) => segment.roomId).filter(Boolean);
  const rooms = await dbClient.query('SELECT id, name FROM rooms WHERE id = ANY($1::text[])', [
    roomIds,
  ]);
  const names = new Map(rooms.rows.map((room) => [room.id, room.name]));
  const segments = normalizedSegments.map((segment, index) => ({
    segment_index: index,
    staff_id: segment.staffId,
    kind: segment.kind,
    start_at: segment.startAt,
    end_at: segment.endAt,
    location: segment.roomId ? names.get(segment.roomId) : 'Tại studio',
  }));
  for (const job of existing) {
    const segment = segments[job.segment_index];
    if (!segment) {
      await dbClient.query('UPDATE jobs SET active = FALSE WHERE id = $1', [job.id]);
      continue;
    }
    // Preserve progress for the same assignment; a different assignee/kind starts fresh.
    const status =
      job.staff_id === segment.staff_id && job.kind === segment.kind ? job.status : 'ASSIGNED';
    await dbClient.query(
      `UPDATE jobs SET staff_id = $2, kind = $3, start_at = $4, end_at = $5,
                      location = $6, status = $7 WHERE id = $1`,
      [
        job.id,
        segment.staff_id,
        segment.kind,
        segment.start_at,
        segment.end_at,
        segment.location,
        status,
      ],
    );
  }
  return insertMissingJobs(dbClient, bookingId, segments, await activeJobs(dbClient, bookingId));
}

/** Deactivate rather than erase job history inside the caller's cancellation transaction. */
export async function deactivateJobs(dbClient, bookingId) {
  await lockBooking(dbClient, bookingId);
  await dbClient.query('UPDATE jobs SET active = FALSE WHERE booking_id = $1 AND active = TRUE', [
    bookingId,
  ]);
}
