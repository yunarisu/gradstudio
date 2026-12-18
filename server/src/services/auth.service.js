import bcrypt from 'bcryptjs';
import { pool } from '../db/pool.js';
import { signToken } from '../middleware/auth.js';
import {
  assertBodyObject,
  checkUnknownFields,
  validateEmail,
  validateString,
} from '../middleware/validate.js';
import { AppError, validationError } from '../utils/errors.js';

// Precomputed valid bcrypt hash so unknown emails execute comparable work to mismatches.
const DUMMY_BCRYPT_HASH = '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy';

/**
 * Authenticate a user by email and password, returning an HS256 JWT and public user profile.
 */
export async function login(body) {
  assertBodyObject(body);
  checkUnknownFields(body, ['email', 'password']);

  const emailCheck = validateEmail(body.email);
  const passwordCheck = validateString(body.password, {
    min: 1,
    max: 128,
    trim: false,
    label: 'Password',
  });

  const fields = {};
  if (emailCheck.error) {
    fields.email = emailCheck.error;
  }
  if (passwordCheck.error) {
    fields.password = passwordCheck.error;
  }
  if (Object.keys(fields).length > 0) {
    throw validationError(fields);
  }

  const res = await pool.query(
    `SELECT id, name, email, password_hash, role
     FROM users
     WHERE LOWER(email) = $1
     LIMIT 1`,
    [emailCheck.value],
  );

  const row = res.rows[0] ?? null;
  const hashToCheck = row ? row.password_hash : DUMMY_BCRYPT_HASH;
  const passwordMatched = await bcrypt.compare(passwordCheck.value, hashToCheck);

  if (!row || !passwordMatched) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password.');
  }

  const user = {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
  };

  return {
    token: signToken(user),
    user,
  };
}
