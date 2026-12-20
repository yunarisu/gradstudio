import { constants } from 'node:fs';
import { open, unlink } from 'node:fs/promises';
import path from 'node:path';
import { env } from '../config/env.js';
import { nextId } from '../db/counters.js';
import { pool, withTransaction } from '../db/pool.js';
import { persistUpload } from '../middleware/upload.js';
import { conflict, forbidden, notFound, validationError } from '../utils/errors.js';

function formatPreview(row) {
  return {
    id: row.id,
    url: `/api/bookings/${encodeURIComponent(row.booking_id)}/previews/${encodeURIComponent(row.id)}/file`,
    alt: row.alt,
  };
}

async function authorizedBooking(dbClient, bookingId, user, lock = false) {
  const sql = lock
    ? 'SELECT id, customer_id, status, payment_status, photo_limit FROM bookings WHERE id = $1 FOR UPDATE'
    : 'SELECT id, customer_id, status, payment_status, photo_limit FROM bookings WHERE id = $1';
  const result = await dbClient.query(sql, [bookingId]);
  if (result.rowCount === 0) throw notFound('Không tìm thấy lịch hẹn.');
  const booking = result.rows[0];
  if (user.role === 'customer') {
    if (booking.customer_id !== user.id) throw notFound('Không tìm thấy lịch hẹn.');
  } else if (user.role === 'staff') {
    const assignment = await dbClient.query(
      'SELECT id FROM jobs WHERE booking_id = $1 AND staff_id = $2 AND active = TRUE LIMIT 1',
      [bookingId, user.id],
    );
    if (assignment.rowCount === 0) throw notFound('Không tìm thấy lịch hẹn.');
  } else {
    throw forbidden('Bạn không có quyền truy cập thư viện ảnh.');
  }
  return booking;
}

async function uploadBooking(dbClient, bookingId, user, lock = false) {
  if (user.role !== 'staff') throw forbidden('Chỉ nhân viên được tải ảnh lên.');
  const booking = await authorizedBooking(dbClient, bookingId, user, lock);
  if (booking.status !== 'CONFIRMED') {
    throw conflict('UPLOAD_NOT_ALLOWED', 'Chỉ được tải ảnh lên lịch hẹn đã xác nhận.');
  }
  return booking;
}

export async function assertUploadAllowed(bookingId, user) {
  await uploadBooking(pool, bookingId, user);
}

export async function createPreview(bookingId, user, file) {
  let stored;
  let readyToCommit = false;
  try {
    return await withTransaction(async (client) => {
      // Recheck after multipart parsing; rescheduling/cancellation may have revoked assignment.
      await uploadBooking(client, bookingId, user, true);
      stored = await persistUpload(file);
      let result;
      do {
        // Imported records may have IDs ahead of the counter; never overwrite them.
        const id = await nextId(client, 'preview', 'preview-');
        result = await client.query(
          `INSERT INTO previews (id, booking_id, storage_key, mime_type, size_bytes, alt)
           VALUES ($1, $2, $3, $4, $5, $6) ON CONFLICT (id) DO NOTHING
           RETURNING id, booking_id, alt`,
          [
            id,
            bookingId,
            stored.storageKey,
            stored.mimeType,
            stored.sizeBytes,
            'Ảnh xem trước tốt nghiệp',
          ],
        );
      } while (result.rowCount === 0);
      // seq is allocated by PostgreSQL's SERIAL sequence, never by MAX(seq) + 1.
      const preview = formatPreview(result.rows[0]);
      readyToCommit = true;
      return preview;
    });
  } catch (error) {
    // Before the callback completes, withTransaction cannot have sent COMMIT.
    // Afterward, only explicit serialization/deadlock rollback diagnostics establish
    // failure; transport errors (and SQLSTATE 40003) leave completion ambiguous.
    const definitelyRolledBack = error.code === '40001' || error.code === '40P01';
    // Retain uncertain files even if a separate session sees no row or cannot connect.
    // This may leave orphans: future storage reconciliation must first establish the
    // original transaction's final outcome, never delete merely on temporary absence.
    if (stored && (!readyToCommit || definitelyRolledBack)) {
      try {
        await unlink(path.join(env.uploadDir, stored.storageKey));
      } catch (cleanupError) {
        if (cleanupError.code !== 'ENOENT') throw cleanupError;
      }
    }
    throw error;
  }
}

async function readSelection(dbClient, booking) {
  const result = await dbClient.query(
    `SELECT preview_id FROM photo_selections WHERE booking_id = $1
     ORDER BY sort_order ASC, preview_id ASC`,
    [booking.id],
  );
  return { previewIds: result.rows.map((row) => row.preview_id), limit: booking.photo_limit };
}

export async function listPreviews(bookingId, user) {
  return withTransaction(async (client) => {
    const booking = await authorizedBooking(client, bookingId, user, true);
    const previews = await client.query(
      'SELECT id, booking_id, alt FROM previews WHERE booking_id = $1 ORDER BY seq ASC, id ASC',
      [bookingId],
    );
    return {
      items: previews.rows.map(formatPreview),
      selection: await readSelection(client, booking),
    };
  });
}

export async function getPreviewFile(bookingId, previewId, user) {
  return withTransaction(async (client) => {
    await authorizedBooking(client, bookingId, user, true);
    const result = await client.query(
      'SELECT storage_key, mime_type FROM previews WHERE booking_id = $1 AND id = $2',
      [bookingId, previewId],
    );
    if (result.rowCount === 0) throw notFound('Không tìm thấy ảnh xem trước.');
    const row = result.rows[0];
    if (
      !/^[a-zA-Z0-9][a-zA-Z0-9._-]*$/.test(row.storage_key) ||
      row.storage_key.includes('..') ||
      !['image/png', 'image/jpeg', 'image/webp'].includes(row.mime_type)
    ) {
      throw notFound('Không tìm thấy ảnh xem trước.');
    }
    let handle;
    try {
      // Persisted keys must be a single filename; refuse symlinks even inside UPLOAD_DIR.
      handle = await open(
        path.join(env.uploadDir, row.storage_key),
        constants.O_RDONLY | constants.O_NOFOLLOW,
      );
      if (!(await handle.stat()).isFile()) throw notFound('Không tìm thấy ảnh xem trước.');
      return { buffer: await handle.readFile(), mimeType: row.mime_type };
    } catch (error) {
      if (['ENOENT', 'ENOTDIR', 'ELOOP'].includes(error.code)) {
        throw notFound('Không tìm thấy ảnh xem trước.');
      }
      throw error;
    } finally {
      await handle?.close();
    }
  });
}

export async function saveSelection(bookingId, user, previewIds) {
  if (user.role !== 'customer') throw forbidden('Chỉ khách hàng được chọn ảnh.');
  return withTransaction(async (client) => {
    // Future balance creation/settlement must acquire this same booking row first.
    const booking = await authorizedBooking(client, bookingId, user, true);
    const pending = await client.query(
      "SELECT id FROM payments WHERE booking_id = $1 AND kind = 'BALANCE' AND status = 'PENDING' LIMIT 1",
      [bookingId],
    );
    if (
      booking.status !== 'CONFIRMED' ||
      booking.payment_status !== 'DEPOSIT_PAID' ||
      pending.rowCount > 0
    ) {
      throw conflict(
        'SELECTION_NOT_ALLOWED',
        'Không thể thay đổi lựa chọn ảnh ở trạng thái hiện tại.',
      );
    }
    const invalid = () =>
      validationError(
        { previewIds: `Chọn từ 1 đến ${booking.photo_limit} ảnh khác nhau thuộc lịch hẹn này.` },
        'Lựa chọn ảnh không hợp lệ.',
      );
    if (
      !Array.isArray(previewIds) ||
      previewIds.length < 1 ||
      previewIds.length > booking.photo_limit ||
      previewIds.some((id) => typeof id !== 'string' || !id.trim()) ||
      new Set(previewIds).size !== previewIds.length
    )
      throw invalid();
    const owned = await client.query(
      'SELECT id FROM previews WHERE booking_id = $1 AND id = ANY($2::text[])',
      [bookingId, previewIds],
    );
    if (owned.rowCount !== previewIds.length) throw invalid();
    await client.query('DELETE FROM photo_selections WHERE booking_id = $1', [bookingId]);
    await client.query(
      `INSERT INTO photo_selections (booking_id, preview_id, sort_order)
       SELECT $1, preview_id, (ordinal - 1)::int
       FROM unnest($2::text[]) WITH ORDINALITY AS selected(preview_id, ordinal)`,
      [bookingId, previewIds],
    );
    return { previewIds: [...previewIds], limit: booking.photo_limit };
  });
}
