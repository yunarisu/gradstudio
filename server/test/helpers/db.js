import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { createApp } from '../../src/app.js';
import { env } from '../../src/config/env.js';
import { closePool, pool } from '../../src/db/pool.js';
import { SAMPLE_PNG_BUFFER, seed } from '../../src/db/seed.js';

const MODULE_DIR = path.dirname(fileURLToPath(import.meta.url));
const SCHEMA_PATH = path.resolve(MODULE_DIR, '../../sql/schema.sql');

/**
 * Apply schema.sql, truncate all 18 tables, and empty UPLOAD_DIR for empty-DB tests.
 */
export async function resetEmptyDb() {
  const schemaSql = await fs.readFile(SCHEMA_PATH, 'utf8');
  await pool.query(schemaSql);
  await pool.query(
    `TRUNCATE TABLE
      photo_selections,
      previews,
      reminders,
      jobs,
      payments,
      booking_segments,
      bookings,
      proposals,
      conversation_messages,
      conversations,
      catalog_extras,
      catalog_packages,
      catalog_services,
      studio_settings,
      staff_busy_slots,
      rooms,
      users,
      id_counters
    RESTART IDENTITY CASCADE`,
  );

  await fs.mkdir(env.uploadDir, { recursive: true });
  const entries = await fs.readdir(env.uploadDir);
  await Promise.all(
    entries.map((entry) =>
      fs.rm(path.join(env.uploadDir, entry), { recursive: true, force: true }),
    ),
  );
}

/**
 * Populate deterministic PA#4 fixtures via the server seed module.
 */
export async function runSeed() {
  await seed(pool);
}

/**
 * Start the Express application on an ephemeral local port for real HTTP tests.
 */
export async function startTestServer() {
  const app = createApp();
  const server = await new Promise((resolve) => {
    const instance = app.listen(0, '127.0.0.1', () => resolve(instance));
  });
  const address = server.address();
  const baseUrl = `http://127.0.0.1:${address.port}`;

  return {
    baseUrl,
    server,
    close: () =>
      new Promise((resolve, reject) => {
        server.close((err) => (err ? reject(err) : resolve()));
      }),
  };
}

/**
 * Sign a JWT for test callers (allows overriding secret/algorithm/expiry for negative S4 checks).
 */
export function mintJwt(
  user,
  { secret = env.jwtSecret, algorithm = 'HS256', expiresIn = '24h' } = {},
) {
  const payload = {
    sub: user.id,
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
  };
  return jwt.sign(payload, secret, { algorithm, expiresIn });
}

export async function insertUser({
  id,
  name,
  email,
  password = 'demo-password',
  role = 'customer',
  staffKinds = [],
  sortOrder = 0,
}) {
  const passwordHash = await bcrypt.hash(password, 4);
  await pool.query(
    `INSERT INTO users (id, name, email, password_hash, role, staff_kinds, sort_order)
     VALUES ($1, $2, $3, $4, $5, $6, $7)`,
    [id, name, email.toLowerCase(), passwordHash, role, staffKinds, sortOrder],
  );
  return { id, name, email: email.toLowerCase(), role, staffKinds };
}

export async function insertRoom({ id, name, sortOrder = 0 }) {
  await pool.query('INSERT INTO rooms (id, name, sort_order) VALUES ($1, $2, $3)', [
    id,
    name,
    sortOrder,
  ]);
  return { id, name };
}

export async function insertSettings({
  openingTime = '08:00',
  closingTime = '18:00',
  reminderLeadHours = 24,
} = {}) {
  await pool.query(
    `INSERT INTO studio_settings (id, opening_time, closing_time, reminder_lead_hours)
     VALUES (1, $1, $2, $3)
     ON CONFLICT (id) DO UPDATE SET
       opening_time = EXCLUDED.opening_time,
       closing_time = EXCLUDED.closing_time,
       reminder_lead_hours = EXCLUDED.reminder_lead_hours`,
    [openingTime, closingTime, reminderLeadHours],
  );
}

export async function insertCatalogFixture({
  serviceId = 'graduation',
  packageId = 'graduation-premium',
  packageName = 'Gói Tốt nghiệp Premium',
  price = 1800000,
  durationMinutes = 120,
  photoLimit = 30,
  includedExtraIds = ['makeup'],
  extras = [
    { id: 'makeup', name: 'Trang điểm', price: 150000 },
    { id: 'costume', name: 'Thuê trang phục', price: 100000 },
  ],
} = {}) {
  await pool.query(
    `INSERT INTO catalog_services (id, name, summary, sample_images, reviews, sort_order)
     VALUES ($1, 'Tốt nghiệp', 'Chụp ảnh tốt nghiệp cá nhân.', '[]'::jsonb, '[]'::jsonb, 1)
     ON CONFLICT (id) DO NOTHING`,
    [serviceId],
  );
  await pool.query(
    `INSERT INTO catalog_packages (
      id, service_id, name, price, duration_minutes, photo_limit, included_extra_ids, sort_order
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, 1)
    ON CONFLICT (id) DO NOTHING`,
    [packageId, serviceId, packageName, price, durationMinutes, photoLimit, includedExtraIds],
  );
  for (let i = 0; i < extras.length; i += 1) {
    const extra = extras[i];
    await pool.query(
      `INSERT INTO catalog_extras (id, service_id, name, price, sort_order)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (id) DO NOTHING`,
      [extra.id, serviceId, extra.name, extra.price, i + 1],
    );
  }
}

export async function insertConversation({
  id,
  customerId,
  status = 'NEW',
  bookingRequest = null,
  currentProposalId = null,
  bookingId = null,
}) {
  await pool.query(
    `INSERT INTO conversations (
      id, customer_id, status, booking_request, current_proposal_id, booking_id
    ) VALUES ($1, $2, $3, $4::jsonb, $5, $6)`,
    [
      id,
      customerId,
      status,
      bookingRequest ? JSON.stringify(bookingRequest) : null,
      currentProposalId,
      bookingId,
    ],
  );
}

export async function insertProposal({
  id,
  conversationId,
  packageId = 'graduation-premium',
  extraIds = [],
  segments = [],
  status = 'PENDING',
}) {
  await pool.query(
    `INSERT INTO proposals (id, conversation_id, package_id, extra_ids, segments, status)
     VALUES ($1, $2, $3, $4, $5::jsonb, $6)`,
    [id, conversationId, packageId, extraIds, JSON.stringify(segments), status],
  );
}

export async function insertBooking({
  id,
  conversationId = null,
  proposalId = null,
  customerId,
  packageId = 'graduation-premium',
  packageName = 'Gói Tốt nghiệp Premium',
  photoLimit = 30,
  totalVnd = 1800000,
  depositVnd = 540000,
  balanceVnd = 1260000,
  status = 'PENDING_DEPOSIT',
  paymentStatus = 'UNPAID',
  finalFileUrl = null,
  segments = [],
}) {
  await pool.query(
    `INSERT INTO bookings (
      id, conversation_id, proposal_id, customer_id, package_id, package_name,
      photo_limit, total_vnd, deposit_vnd, balance_vnd, status, payment_status, final_file_url
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)`,
    [
      id,
      conversationId,
      proposalId,
      customerId,
      packageId,
      packageName,
      photoLimit,
      totalVnd,
      depositVnd,
      balanceVnd,
      status,
      paymentStatus,
      finalFileUrl,
    ],
  );

  for (let i = 0; i < segments.length; i += 1) {
    const seg = segments[i];
    await pool.query(
      `INSERT INTO booking_segments (
        booking_id, segment_index, kind, start_at, end_at, staff_id, room_id
      ) VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [id, i, seg.kind, seg.startAt, seg.endAt, seg.staffId, seg.roomId ?? null],
    );
  }
}

export async function insertPreview({
  id,
  bookingId,
  storageKey = `test-${id}.png`,
  mimeType = 'image/png',
  alt = 'Test preview image',
  buffer = SAMPLE_PNG_BUFFER,
}) {
  await fs.mkdir(env.uploadDir, { recursive: true });
  await fs.writeFile(path.join(env.uploadDir, storageKey), buffer);
  await pool.query(
    `INSERT INTO previews (id, booking_id, storage_key, mime_type, size_bytes, alt)
     VALUES ($1, $2, $3, $4, $5, $6)`,
    [id, bookingId, storageKey, mimeType, buffer.length, alt],
  );
}

export async function closeDb() {
  await closePool();
}
