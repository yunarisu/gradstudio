import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const MODULE_DIR = path.dirname(fileURLToPath(import.meta.url));
export const SERVER_ROOT = path.resolve(MODULE_DIR, '../..');

dotenv.config({ path: path.resolve(SERVER_ROOT, '.env') });

function requireNonEmpty(name) {
  const raw = process.env[name];
  if (typeof raw !== 'string' || raw.trim() === '') {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return raw.trim();
}

function parsePort(raw) {
  if (raw === undefined || raw.trim() === '') {
    return 3001;
  }
  const port = Number(raw);
  if (!Number.isInteger(port) || port < 0 || port > 65535) {
    throw new Error(`Invalid PORT environment variable: ${raw}`);
  }
  return port;
}

function parseCorsOrigins(raw) {
  if (typeof raw !== 'string' || raw.trim() === '') {
    return [];
  }
  return raw
    .split(',')
    .map((item) => item.trim())
    .filter((item) => item.length > 0 && item !== '*');
}

function parseAppNow(raw) {
  if (typeof raw !== 'string' || raw.trim() === '') {
    return null;
  }
  const parsed = new Date(raw.trim());
  if (Number.isNaN(parsed.getTime())) {
    throw new Error(`Invalid APP_NOW timestamp: ${raw}`);
  }
  return raw.trim();
}

/**
 * Validate and freeze runtime configuration from process.env.
 */
export function loadEnv() {
  const databaseUrl = requireNonEmpty('DATABASE_URL');
  const jwtSecret = requireNonEmpty('JWT_SECRET');
  const port = parsePort(process.env.PORT);
  const corsOrigins = parseCorsOrigins(process.env.CORS_ORIGIN);
  const uploadDirRaw = process.env.UPLOAD_DIR?.trim() || './uploads';
  const uploadDir = path.resolve(SERVER_ROOT, uploadDirRaw);
  const appNow = parseAppNow(process.env.APP_NOW);

  const smtpPortRaw = process.env.SMTP_PORT?.trim() || '1025';
  const smtpPort = Number(smtpPortRaw);
  if (!Number.isInteger(smtpPort) || smtpPort <= 0) {
    throw new Error(`Invalid SMTP_PORT environment variable: ${smtpPortRaw}`);
  }

  return Object.freeze({
    port,
    databaseUrl,
    jwtSecret,
    corsOrigins,
    uploadDir,
    appNow,
    smtp: Object.freeze({
      host: process.env.SMTP_HOST?.trim() || 'localhost',
      port: smtpPort,
      user: process.env.SMTP_USER?.trim() || '',
      pass: process.env.SMTP_PASS || '',
      from: process.env.MAIL_FROM?.trim() || 'no-reply@gradstudio.test',
    }),
    payment: Object.freeze({
      provider: process.env.PAYMENT_PROVIDER?.trim() || '2c2p',
      returnUrl:
        process.env.PAYMENT_RETURN_URL?.trim() || 'http://localhost:4173/api/payments/return',
      merchantId: process.env.TWO_C2P_MERCHANT_ID?.trim() || '',
      secretKey: process.env.TWO_C2P_SECRET_KEY?.trim() || '',
      baseUrl: process.env.TWO_C2P_BASE_URL?.trim() || 'https://sandbox-pgw.2c2p.com/payment/4.5',
    }),
  });
}

export const env = loadEnv();
