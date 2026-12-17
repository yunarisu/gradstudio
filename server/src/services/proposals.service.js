import { nextId } from '../db/counters.js';
import { pool } from '../db/pool.js';
import { conflict, notFound, validationError } from '../utils/errors.js';
import { checkAvailability } from './availability.service.js';
import { getConversationDto } from './conversations.service.js';

/**
 * Create or replace the current proposal on a conversation after verifying availability.
 */
export async function createProposal(conversationId, body) {
  if (typeof body.packageId !== 'string' || !body.packageId.trim()) {
    throw validationError({ packageId: 'packageId is required.' });
  }
  if (!Array.isArray(body.extraIds)) {
    throw validationError({ extraIds: 'extraIds must be an array.' });
  }
  const uniqueExtras = new Set(body.extraIds);
  if (
    uniqueExtras.size !== body.extraIds.length ||
    body.extraIds.some((e) => typeof e !== 'string')
  ) {
    throw validationError({ extraIds: 'extraIds must be unique strings.' });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const convRes = await client.query(
      'SELECT id, booking_id FROM conversations WHERE id = $1 FOR UPDATE',
      [conversationId],
    );
    if (convRes.rowCount === 0) {
      throw notFound('Record not found.');
    }
    if (convRes.rows[0].booking_id) {
      throw conflict('BOOKING_ALREADY_LINKED', 'Hội thoại đã có đơn đặt lịch.');
    }

    const pkgRes = await client.query('SELECT id, service_id FROM catalog_packages WHERE id = $1', [
      body.packageId,
    ]);
    if (pkgRes.rowCount === 0) {
      throw validationError({ packageId: 'Unknown packageId.' });
    }
    const pkg = pkgRes.rows[0];

    if (body.extraIds.length > 0) {
      const extrasRes = await client.query(
        'SELECT id FROM catalog_extras WHERE service_id = $1 AND id = ANY($2::text[])',
        [pkg.service_id, body.extraIds],
      );
      if (extrasRes.rowCount !== body.extraIds.length) {
        throw validationError({ extraIds: 'One or more extraIds are invalid for this package.' });
      }
    }

    const avail = await checkAvailability(client, {
      segments: body.segments,
      excludeBookingId: null,
      includeAlternative: false,
    });
    if (!avail.available) {
      throw conflict('SCHEDULE_CONFLICT', avail.conflicts[0].reason);
    }

    const storedSegments = avail.normalizedSegments.map((s) => ({
      kind: s.kind,
      startAt: s.startAt,
      endAt: s.endAt,
      staffId: s.staffId,
      roomId: s.roomId,
    }));

    const propId = await nextId(client, 'proposal', 'prop-');
    await client.query(
      `INSERT INTO proposals (id, conversation_id, package_id, extra_ids, segments, status)
       VALUES ($1, $2, $3, $4, $5::jsonb, 'PENDING')`,
      [propId, conversationId, body.packageId, body.extraIds, JSON.stringify(storedSegments)],
    );

    await client.query(
      `UPDATE conversations
       SET current_proposal_id = $1, status = 'CONSULTING'
       WHERE id = $2`,
      [propId, conversationId],
    );

    const conversation = await getConversationDto(client, conversationId);
    await client.query('COMMIT');
    return conversation;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

/**
 * Record customer ACCEPT or DECLINE decision on the current pending proposal.
 */
export async function decideProposal(conversationId, proposalId, user, body) {
  if (body.decision !== 'ACCEPT' && body.decision !== 'DECLINE') {
    throw validationError({ decision: 'Decision must be ACCEPT or DECLINE.' });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const convRes = await client.query(
      'SELECT id, customer_id, current_proposal_id FROM conversations WHERE id = $1 FOR UPDATE',
      [conversationId],
    );
    if (convRes.rowCount === 0) {
      throw notFound('Record not found.');
    }
    const conv = convRes.rows[0];
    if (conv.customer_id !== user.id) {
      throw notFound('Record not found.');
    }

    const propRes = await client.query(
      'SELECT id, status FROM proposals WHERE id = $1 AND conversation_id = $2 FOR UPDATE',
      [proposalId, conversationId],
    );
    if (propRes.rowCount === 0) {
      throw notFound('Record not found.');
    }
    const prop = propRes.rows[0];

    if (conv.current_proposal_id !== proposalId || prop.status !== 'PENDING') {
      throw conflict('PROPOSAL_NOT_PENDING', 'Đề xuất này không còn ở trạng thái chờ phản hồi.');
    }

    if (body.decision === 'ACCEPT') {
      await client.query(`UPDATE proposals SET status = 'ACCEPTED' WHERE id = $1`, [proposalId]);
      await client.query(`UPDATE conversations SET status = 'SCHEDULED' WHERE id = $1`, [
        conversationId,
      ]);
    } else {
      await client.query(`UPDATE proposals SET status = 'DECLINED' WHERE id = $1`, [proposalId]);
      await client.query(`UPDATE conversations SET status = 'CONSULTING' WHERE id = $1`, [
        conversationId,
      ]);
    }

    const conversation = await getConversationDto(client, conversationId);
    await client.query('COMMIT');
    return conversation;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}
