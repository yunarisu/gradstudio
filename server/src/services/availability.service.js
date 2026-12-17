import { pool } from '../db/pool.js';
import { checkUnknownFields, isPlainObject, validateIsoTimestamp } from '../middleware/validate.js';
import { toStudioIso, toStudioTimeHHMM } from '../utils/clock.js';
import { notFound, validationError } from '../utils/errors.js';

const STUDIO_OFFSET_MS = 7 * 60 * 60 * 1000;
const SEGMENT_ALLOWED_KEYS = ['kind', 'startAt', 'endAt', 'staffId', 'roomId'];

function getStudioDayParts(input) {
  const date = input instanceof Date ? input : new Date(input);
  const shifted = new Date(date.getTime() + STUDIO_OFFSET_MS);
  return {
    year: shifted.getUTCFullYear(),
    month: shifted.getUTCMonth() + 1,
    day: shifted.getUTCDate(),
    minutes: shifted.getUTCHours() * 60 + shifted.getUTCMinutes(),
  };
}

function parseHHMMToMinutes(hhmm) {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

function buildStudioIsoForDay(year, month, day, totalMinutes) {
  const hh = String(Math.floor(totalMinutes / 60)).padStart(2, '0');
  const mm = String(totalMinutes % 60).padStart(2, '0');
  const mo = String(month).padStart(2, '0');
  const da = String(day).padStart(2, '0');
  return `${year}-${mo}-${da}T${hh}:${mm}:00+07:00`;
}

/**
 * List staff and rooms ordered for the Admin scheduling form.
 */
export async function listResources(dbClient = pool) {
  const [staffRes, roomRes] = await Promise.all([
    dbClient.query(
      `SELECT id, name, staff_kinds
       FROM users
       WHERE role = 'staff'
       ORDER BY sort_order ASC, id ASC`,
    ),
    dbClient.query(
      `SELECT id, name
       FROM rooms
       ORDER BY sort_order ASC, id ASC`,
    ),
  ]);

  return {
    staff: staffRes.rows.map((row) => ({
      id: row.id,
      name: row.name,
      kinds: row.staff_kinds,
    })),
    rooms: roomRes.rows.map((row) => ({
      id: row.id,
      name: row.name,
    })),
  };
}

/**
 * Validate and normalize schedule segments against staff capabilities and rooms.
 */
export async function validateSegments(dbClient, segments) {
  if (!Array.isArray(segments) || segments.length < 1 || segments.length > 2) {
    throw validationError({
      segments: 'Schedule must contain one SHOOT segment and at most one MAKEUP segment.',
    });
  }

  const { staff, rooms } = await listResources(dbClient);
  const staffById = new Map(staff.map((s) => [s.id, s]));
  const roomById = new Map(rooms.map((r) => [r.id, r]));

  const normalized = [];
  const fields = {};

  for (let i = 0; i < segments.length; i += 1) {
    const seg = segments[i];
    if (!isPlainObject(seg)) {
      fields[`segments[${i}]`] = 'Segment must be an object.';
      continue;
    }

    checkUnknownFields(seg, SEGMENT_ALLOWED_KEYS);

    const { kind, startAt, endAt, staffId, roomId } = seg;
    if (kind !== 'MAKEUP' && kind !== 'SHOOT') {
      fields[`segments[${i}].kind`] = 'Kind must be MAKEUP or SHOOT.';
    }

    const startCheck = validateIsoTimestamp(startAt, 'startAt');
    if (startCheck.error) {
      fields[`segments[${i}].startAt`] = startCheck.error;
    }
    const endCheck = validateIsoTimestamp(endAt, 'endAt');
    if (endCheck.error) {
      fields[`segments[${i}].endAt`] = endCheck.error;
    }
    if (!startCheck.error && !endCheck.error && endCheck.date <= startCheck.date) {
      fields[`segments[${i}].endAt`] = 'End time must be after start time.';
    }

    const staffMember = typeof staffId === 'string' ? staffById.get(staffId) : null;
    if (!staffMember) {
      fields[`segments[${i}].staffId`] = 'Unknown staffId.';
    } else if ((kind === 'MAKEUP' || kind === 'SHOOT') && !staffMember.kinds.includes(kind)) {
      fields[`segments[${i}].staffId`] = `Staff ${staffMember.name} cannot perform ${kind}.`;
    }

    if (kind === 'SHOOT') {
      if (typeof roomId !== 'string' || !roomById.has(roomId)) {
        fields[`segments[${i}].roomId`] = 'SHOOT segment requires a valid roomId.';
      }
    } else if (kind === 'MAKEUP') {
      if (roomId !== null && (typeof roomId !== 'string' || !roomById.has(roomId))) {
        fields[`segments[${i}].roomId`] = 'roomId must be null or a valid room.';
      }
    }

    if (Object.keys(fields).length === 0) {
      normalized.push({
        kind,
        startAt: toStudioIso(startCheck.date),
        endAt: toStudioIso(endCheck.date),
        startMs: startCheck.date.getTime(),
        endMs: endCheck.date.getTime(),
        staffId,
        roomId: roomId ?? null,
      });
    }
  }

  if (Object.keys(fields).length > 0) {
    throw validationError(fields);
  }

  const makeupCount = normalized.filter((s) => s.kind === 'MAKEUP').length;
  const shootCount = normalized.filter((s) => s.kind === 'SHOOT').length;
  if (shootCount !== 1 || makeupCount > 1) {
    throw validationError({
      segments: 'Schedule must contain one SHOOT segment and at most one MAKEUP segment.',
    });
  }
  if (makeupCount === 1 && normalized[0].kind !== 'MAKEUP') {
    throw validationError({
      segments: 'MAKEUP segment must be scheduled before SHOOT.',
    });
  }

  return { normalized, staffById, roomById };
}

async function findAlternativeSchedule(
  dbClient,
  normalized,
  excludeBookingId,
  openingTime,
  closingTime,
) {
  const openMin = parseHHMMToMinutes(openingTime);
  const closeMin = parseHHMMToMinutes(closingTime);
  const baseDay = getStudioDayParts(normalized[0].startMs);
  const firstStartMin = baseDay.minutes;
  const durations = normalized.map((s) => Math.round((s.endMs - s.startMs) / 60000));
  const gaps = normalized.map((s, idx) =>
    idx === 0 ? 0 : Math.round((s.startMs - normalized[idx - 1].endMs) / 60000),
  );
  const totalSpan =
    durations.reduce((acc, d) => acc + d, 0) + gaps.reduce((acc, g) => acc + Math.max(0, g), 0);

  const candidateStarts = [];
  for (let m = firstStartMin + 60; m + totalSpan <= closeMin; m += 30) {
    candidateStarts.push(m);
  }
  for (let m = openMin; m < firstStartMin && m + totalSpan <= closeMin; m += 30) {
    candidateStarts.push(m);
  }

  for (const startMin of candidateStarts) {
    let cursor = startMin;
    const candidate = normalized.map((seg, idx) => {
      if (idx > 0) {
        cursor += Math.max(0, gaps[idx]);
      }
      const segStart = cursor;
      const segEnd = segStart + durations[idx];
      cursor = segEnd;
      return {
        kind: seg.kind,
        startAt: buildStudioIsoForDay(baseDay.year, baseDay.month, baseDay.day, segStart),
        endAt: buildStudioIsoForDay(baseDay.year, baseDay.month, baseDay.day, segEnd),
        staffId: seg.staffId,
        roomId: seg.roomId,
      };
    });

    const check = await checkAvailability(dbClient, {
      segments: candidate,
      excludeBookingId,
      includeAlternative: false,
    });
    if (check.available) {
      return candidate;
    }
  }

  return null;
}

/**
 * Check availability for requested segments against studio hours, staff busy slots, and CONFIRMED bookings.
 * Pending-deposit bookings do NOT block availability (R1).
 */
export async function checkAvailability(
  dbClient,
  { segments, excludeBookingId = null, includeAlternative = true },
) {
  if (excludeBookingId !== null && excludeBookingId !== undefined) {
    if (typeof excludeBookingId !== 'string' || !excludeBookingId.trim()) {
      throw validationError({ excludeBookingId: 'excludeBookingId must be a non-empty string.' });
    }
    const existing = await dbClient.query('SELECT id FROM bookings WHERE id = $1', [
      excludeBookingId,
    ]);
    if (existing.rowCount === 0) {
      throw notFound('Booking not found.');
    }
  }

  const { normalized, staffById, roomById } = await validateSegments(dbClient, segments);

  const settingsRes = await dbClient.query(
    'SELECT opening_time, closing_time FROM studio_settings WHERE id = 1',
  );
  const openingTime = settingsRes.rows[0]?.opening_time ?? '08:00';
  const closingTime = settingsRes.rows[0]?.closing_time ?? '18:00';
  const openMin = parseHHMMToMinutes(openingTime);
  const closeMin = parseHHMMToMinutes(closingTime);

  const conflicts = [];

  for (let i = 0; i < normalized.length; i += 1) {
    const seg = normalized[i];
    const startParts = getStudioDayParts(seg.startMs);
    const endParts = getStudioDayParts(seg.endMs);
    const sameDay =
      startParts.year === endParts.year &&
      startParts.month === endParts.month &&
      startParts.day === endParts.day;

    if (!sameDay || startParts.minutes < openMin || endParts.minutes > closeMin) {
      conflicts.push({
        segmentIndex: i,
        resourceId: null,
        startAt: seg.startAt,
        endAt: seg.endAt,
        reason: `Ngoài giờ mở cửa (${openingTime}–${closingTime}).`,
      });
    }

    const busyRes = await dbClient.query(
      `SELECT start_at, end_at, reason
       FROM staff_busy_slots
       WHERE staff_id = $1 AND start_at < $3 AND end_at > $2
       ORDER BY start_at ASC`,
      [seg.staffId, seg.startAt, seg.endAt],
    );
    for (const row of busyRes.rows) {
      conflicts.push({
        segmentIndex: i,
        resourceId: seg.staffId,
        startAt: toStudioIso(row.start_at),
        endAt: toStudioIso(row.end_at),
        reason: row.reason,
      });
    }

    const staffBookingRes = await dbClient.query(
      `SELECT bs.start_at, bs.end_at
       FROM booking_segments bs
       JOIN bookings b ON b.id = bs.booking_id
       WHERE b.status = 'CONFIRMED'
         AND ($1::text IS NULL OR b.id <> $1)
         AND bs.staff_id = $2
         AND bs.start_at < $4
         AND bs.end_at > $3
       ORDER BY bs.start_at ASC`,
      [excludeBookingId ?? null, seg.staffId, seg.startAt, seg.endAt],
    );
    const staffName = staffById.get(seg.staffId)?.name ?? seg.staffId;
    for (const row of staffBookingRes.rows) {
      conflicts.push({
        segmentIndex: i,
        resourceId: seg.staffId,
        startAt: toStudioIso(row.start_at),
        endAt: toStudioIso(row.end_at),
        reason: `${staffName} đã có lịch ${toStudioTimeHHMM(row.start_at)}–${toStudioTimeHHMM(row.end_at)}.`,
      });
    }

    if (seg.roomId) {
      const roomBookingRes = await dbClient.query(
        `SELECT bs.start_at, bs.end_at
         FROM booking_segments bs
         JOIN bookings b ON b.id = bs.booking_id
         WHERE b.status = 'CONFIRMED'
           AND ($1::text IS NULL OR b.id <> $1)
           AND bs.room_id = $2
           AND bs.start_at < $4
           AND bs.end_at > $3
         ORDER BY bs.start_at ASC`,
        [excludeBookingId ?? null, seg.roomId, seg.startAt, seg.endAt],
      );
      const roomName = roomById.get(seg.roomId)?.name ?? seg.roomId;
      for (const row of roomBookingRes.rows) {
        conflicts.push({
          segmentIndex: i,
          resourceId: seg.roomId,
          startAt: toStudioIso(row.start_at),
          endAt: toStudioIso(row.end_at),
          reason: `${roomName} đã có lịch ${toStudioTimeHHMM(row.start_at)}–${toStudioTimeHHMM(row.end_at)}.`,
        });
      }
    }

    for (let j = 0; j < i; j += 1) {
      const prev = normalized[j];
      const overlaps = prev.startMs < seg.endMs && prev.endMs > seg.startMs;
      if (!overlaps) continue;
      if (prev.staffId === seg.staffId) {
        conflicts.push({
          segmentIndex: i,
          resourceId: seg.staffId,
          startAt: prev.startAt,
          endAt: prev.endAt,
          reason: `${staffName} bị trùng lịch giữa các phần.`,
        });
      }
      if (seg.roomId && prev.roomId === seg.roomId) {
        const roomName = roomById.get(seg.roomId)?.name ?? seg.roomId;
        conflicts.push({
          segmentIndex: i,
          resourceId: seg.roomId,
          startAt: prev.startAt,
          endAt: prev.endAt,
          reason: `${roomName} bị trùng lịch giữa các phần.`,
        });
      }
    }
  }

  if (conflicts.length === 0) {
    return {
      available: true,
      conflicts: [],
      alternative: null,
      normalizedSegments: normalized,
    };
  }

  const alternative = includeAlternative
    ? await findAlternativeSchedule(
        dbClient,
        normalized,
        excludeBookingId,
        openingTime,
        closingTime,
      )
    : null;

  return {
    available: false,
    conflicts,
    alternative,
    normalizedSegments: normalized,
  };
}
