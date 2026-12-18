import bcrypt from 'bcryptjs';
import { nextId } from '../db/counters.js';
import { pool } from '../db/pool.js';
import {
  assertBodyObject,
  checkUnknownFields,
  validateEmail,
  validateString,
} from '../middleware/validate.js';
import { conflict, validationError } from '../utils/errors.js';

/**
 * List all Admin accounts in deterministic creation order.
 */
export async function listAdminAccounts() {
  const res = await pool.query(
    `SELECT id, name, email, role
     FROM users
     WHERE role = 'admin'
     ORDER BY sort_order ASC, created_at ASC, id ASC`,
  );
  return {
    items: res.rows,
  };
}

/**
 * Create a new Admin account with a hashed password and enforced role='admin'.
 */
export async function createAdminAccount(body) {
  assertBodyObject(body);
  checkUnknownFields(body, ['name', 'email', 'password']);

  const nameCheck = validateString(body.name, {
    min: 1,
    max: 80,
    trim: true,
    label: 'Name',
  });
  const emailCheck = validateEmail(body.email);
  const passwordCheck = validateString(body.password, {
    min: 8,
    max: 128,
    trim: false,
    label: 'Password',
  });

  const fields = {};
  if (nameCheck.error) {
    fields.name = nameCheck.error;
  }
  if (emailCheck.error) {
    fields.email = emailCheck.error;
  }
  if (passwordCheck.error) {
    fields.password = passwordCheck.error;
  }
  if (Object.keys(fields).length > 0) {
    throw validationError(fields);
  }

  const passwordHash = await bcrypt.hash(passwordCheck.value, 10);

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const existing = await client.query('SELECT id FROM users WHERE LOWER(email) = $1 LIMIT 1', [
      emailCheck.value,
    ]);
    if (existing.rowCount > 0) {
      throw conflict('EMAIL_IN_USE', 'An account with this email already exists.', {
        email: 'Email is already in use.',
      });
    }

    const adminId = await nextId(client, 'admin', 'u-admin');
    const sortRes = await client.query(
      'SELECT COALESCE(MAX(sort_order), 0) + 1 AS next_sort_order FROM users',
    );
    const nextSortOrder = Number(sortRes.rows[0].next_sort_order);

    const inserted = await client.query(
      `INSERT INTO users (id, name, email, password_hash, role, staff_kinds, sort_order)
       VALUES ($1, $2, $3, $4, 'admin', '{}', $5)
       RETURNING id, name, email, role`,
      [adminId, nameCheck.value, emailCheck.value, passwordHash, nextSortOrder],
    );

    await client.query('COMMIT');
    return {
      user: inserted.rows[0],
    };
  } catch (err) {
    await client.query('ROLLBACK');
    if (err?.code === '23505') {
      throw conflict('EMAIL_IN_USE', 'An account with this email already exists.', {
        email: 'Email is already in use.',
      });
    }
    throw err;
  } finally {
    client.release();
  }
}
