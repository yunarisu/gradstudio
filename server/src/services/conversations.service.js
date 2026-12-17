import { nextId } from '../db/counters.js';
import { pool } from '../db/pool.js';
import {
  checkUnknownFields,
  isPlainObject,
  validateIsoTimestamp,
  validateString,
} from '../middleware/validate.js';
import { conflict, notFound, validationError } from '../utils/errors.js';

/**
 * Load and format a single conversation with its current proposal and messages.
 */
export async function getConversationDto(dbClient, conversationId) {
  const convRes = await dbClient.query(
    `SELECT c.id, c.customer_id, u.name AS customer_name, c.status,
            c.booking_request, c.current_proposal_id, c.booking_id
     FROM conversations c
     JOIN users u ON u.id = c.customer_id
     WHERE c.id = $1`,
    [conversationId],
  );
  if (convRes.rowCount === 0) {
    return null;
  }

  const row = convRes.rows[0];
  let proposal = null;
  if (row.current_proposal_id) {
    const propRes = await dbClient.query(
      `SELECT id, package_id, extra_ids, segments, status
       FROM proposals
       WHERE id = $1`,
      [row.current_proposal_id],
    );
    if (propRes.rowCount > 0) {
      const p = propRes.rows[0];
      proposal = {
        id: p.id,
        packageId: p.package_id,
        extraIds: p.extra_ids,
        segments: p.segments,
        status: p.status,
      };
    }
  }

  const msgRes = await dbClient.query(
    `SELECT id, sender_id, text
     FROM conversation_messages
     WHERE conversation_id = $1
     ORDER BY seq ASC, id ASC`,
    [conversationId],
  );

  return {
    id: row.id,
    customerId: row.customer_id,
    customerName: row.customer_name,
    status: row.status,
    bookingRequest: row.booking_request ?? null,
    proposal,
    bookingId: row.booking_id ?? null,
    messages: msgRes.rows.map((m) => ({
      id: m.id,
      senderId: m.sender_id,
      text: m.text,
    })),
  };
}

/**
 * List conversations visible to the caller in creation order.
 */
export async function listConversations(dbClient, user) {
  const convRes =
    user.role === 'admin'
      ? await dbClient.query('SELECT id FROM conversations ORDER BY seq ASC, id ASC')
      : await dbClient.query(
          'SELECT id FROM conversations WHERE customer_id = $1 ORDER BY seq ASC, id ASC',
          [user.id],
        );

  const items = [];
  for (const row of convRes.rows) {
    const dto = await getConversationDto(dbClient, row.id);
    if (dto) items.push(dto);
  }
  return items;
}

async function validateBookingRequest(dbClient, bookingRequest) {
  if (bookingRequest === undefined || bookingRequest === null) {
    return null;
  }
  if (!isPlainObject(bookingRequest)) {
    throw validationError({ bookingRequest: 'bookingRequest must be an object or null.' });
  }
  checkUnknownFields(bookingRequest, ['serviceId', 'preferredStartAt', 'extraIds']);

  const fields = {};
  if (typeof bookingRequest.serviceId !== 'string' || !bookingRequest.serviceId.trim()) {
    fields.serviceId = 'serviceId is required.';
  } else {
    const svcRes = await dbClient.query('SELECT id FROM catalog_services WHERE id = $1', [
      bookingRequest.serviceId,
    ]);
    if (svcRes.rowCount === 0) {
      fields.serviceId = 'Unknown serviceId.';
    }
  }

  const tsCheck = validateIsoTimestamp(bookingRequest.preferredStartAt, 'preferredStartAt');
  if (tsCheck.error) {
    fields.preferredStartAt = tsCheck.error;
  }

  if (!Array.isArray(bookingRequest.extraIds)) {
    fields.extraIds = 'extraIds must be an array.';
  } else {
    const unique = new Set(bookingRequest.extraIds);
    if (unique.size !== bookingRequest.extraIds.length) {
      fields.extraIds = 'extraIds must not contain duplicates.';
    } else if (!fields.serviceId && bookingRequest.extraIds.length > 0) {
      const extrasRes = await dbClient.query(
        'SELECT id FROM catalog_extras WHERE service_id = $1 AND id = ANY($2::text[])',
        [bookingRequest.serviceId, bookingRequest.extraIds],
      );
      if (extrasRes.rowCount !== bookingRequest.extraIds.length) {
        fields.extraIds = 'One or more extraIds do not belong to the selected service.';
      }
    }
  }

  if (Object.keys(fields).length > 0) {
    throw validationError(fields);
  }

  return {
    serviceId: bookingRequest.serviceId,
    preferredStartAt: bookingRequest.preferredStartAt,
    extraIds: bookingRequest.extraIds,
  };
}

/**
 * Create a new customer conversation with an initial message and optional booking request.
 */
export async function createConversation(user, body) {
  const msgCheck = validateString(body.message, {
    min: 1,
    max: 1000,
    trim: true,
    label: 'message',
  });
  if (msgCheck.error) {
    throw validationError({ message: msgCheck.error });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const normalizedRequest = await validateBookingRequest(client, body.bookingRequest);
    const convId = await nextId(client, 'conversation', 'conv-');
    const msgId = await nextId(client, 'message', 'msg-');

    await client.query(
      `INSERT INTO conversations (id, customer_id, status, booking_request)
       VALUES ($1, $2, 'NEW', $3::jsonb)`,
      [convId, user.id, normalizedRequest ? JSON.stringify(normalizedRequest) : null],
    );

    await client.query(
      `INSERT INTO conversation_messages (id, conversation_id, sender_id, text)
       VALUES ($1, $2, $3, $4)`,
      [msgId, convId, user.id, msgCheck.value],
    );

    const conversation = await getConversationDto(client, convId);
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
 * Get a single conversation by ID with customer ownership enforcement (S4).
 */
export async function getConversationForUser(conversationId, user) {
  const dto = await getConversationDto(pool, conversationId);
  if (!dto) {
    throw notFound('Record not found.');
  }
  if (user.role === 'customer' && dto.customerId !== user.id) {
    throw notFound('Record not found.');
  }
  return dto;
}

/**
 * Append a message to a conversation; first Admin reply transitions NEW -> CONSULTING.
 */
export async function addConversationMessage(conversationId, user, body) {
  const textCheck = validateString(body.text, {
    min: 1,
    max: 1000,
    trim: true,
    label: 'text',
  });
  if (textCheck.error) {
    throw validationError({ text: textCheck.error });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const convRes = await client.query(
      'SELECT id, customer_id, status FROM conversations WHERE id = $1 FOR UPDATE',
      [conversationId],
    );
    if (convRes.rowCount === 0) {
      throw notFound('Record not found.');
    }
    const conv = convRes.rows[0];
    if (user.role === 'customer' && conv.customer_id !== user.id) {
      throw notFound('Record not found.');
    }
    if (conv.status === 'COMPLETED') {
      throw conflict('CONVERSATION_CLOSED', 'Cuộc trò chuyện đã hoàn thành.');
    }

    if (user.role === 'admin' && conv.status === 'NEW') {
      await client.query(`UPDATE conversations SET status = 'CONSULTING' WHERE id = $1`, [
        conversationId,
      ]);
    }

    const msgId = await nextId(client, 'message', 'msg-');
    await client.query(
      `INSERT INTO conversation_messages (id, conversation_id, sender_id, text)
       VALUES ($1, $2, $3, $4)`,
      [msgId, conversationId, user.id, textCheck.value],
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
