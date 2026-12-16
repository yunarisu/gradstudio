import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { forbidden, unauthenticated } from '../utils/errors.js';

const MAX_TTL_SECONDS = 24 * 60 * 60;

/**
 * Sign a short-lived HS256 JWT carrying only safe identity fields.
 */
export function signToken(user) {
  return jwt.sign(
    {
      sub: user.id,
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
    },
    env.jwtSecret,
    {
      algorithm: 'HS256',
      expiresIn: '24h',
    },
  );
}

/**
 * Verify an HS256 JWT and ensure required claims and max 24h lifetime hold.
 */
export function verifyToken(token) {
  const payload = jwt.verify(token, env.jwtSecret, {
    algorithms: ['HS256'],
  });

  if (
    !payload ||
    typeof payload !== 'object' ||
    typeof payload.id !== 'string' ||
    typeof payload.email !== 'string' ||
    typeof payload.name !== 'string' ||
    typeof payload.role !== 'string' ||
    typeof payload.exp !== 'number' ||
    typeof payload.iat !== 'number' ||
    payload.exp - payload.iat > MAX_TTL_SECONDS
  ) {
    throw new Error('Invalid token claims.');
  }

  return {
    id: payload.id,
    email: payload.email,
    name: payload.name,
    role: payload.role,
  };
}

/**
 * Require a valid Bearer token and attach req.user from the verified JWT.
 */
export function authenticate(req, _res, next) {
  const header = req.headers.authorization;
  if (typeof header !== 'string') {
    return next(unauthenticated());
  }

  const parts = header.split(' ');
  if (parts.length !== 2 || parts[0] !== 'Bearer' || !parts[1]) {
    return next(unauthenticated());
  }

  try {
    req.user = verifyToken(parts[1]);
    return next();
  } catch {
    return next(unauthenticated('Invalid or expired credentials.'));
  }
}

/**
 * Enforce role-based access using req.user populated by authenticate.
 */
export function requireRole(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(unauthenticated());
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(forbidden());
    }
    return next();
  };
}
