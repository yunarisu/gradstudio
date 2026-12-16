import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcryptjs';
import { env } from '../config/env.js';
import { closePool, pool } from './pool.js';

const MODULE_DIR = path.dirname(fileURLToPath(import.meta.url));
const SCHEMA_PATH = path.resolve(MODULE_DIR, '../../sql/schema.sql');

export const SAMPLE_PNG_BUFFER = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a9XcAAAAASUVORK5CYII=',
  'base64',
);

const DEMO_USERS = [
  {
    id: 'u-linh',
    name: 'Linh',
    email: 'linh@gradstudio.test',
    password: 'linh-demo',
    role: 'customer',
    staffKinds: [],
    sortOrder: 1,
  },
  {
    id: 'u-customer2',
    name: 'Khách hàng 2',
    email: 'customer2@gradstudio.test',
    password: 'customer2-demo',
    role: 'customer',
    staffKinds: [],
    sortOrder: 2,
  },
  {
    id: 'u-thao',
    name: 'Thảo',
    email: 'thao@gradstudio.test',
    password: 'thao-demo',
    role: 'admin',
    staffKinds: [],
    sortOrder: 3,
  },
  {
    id: 'u-mai',
    name: 'Mai',
    email: 'mai@gradstudio.test',
    password: 'mai-demo',
    role: 'staff',
    staffKinds: ['MAKEUP'],
    sortOrder: 4,
  },
  {
    id: 'u-tuan',
    name: 'Tuấn',
    email: 'tuan@gradstudio.test',
    password: 'tuan-demo',
    role: 'staff',
    staffKinds: ['SHOOT'],
    sortOrder: 5,
  },
  {
    id: 'u-staff3',
    name: 'Nhân viên 3',
    email: 'staff3@gradstudio.test',
    password: 'staff3-demo',
    role: 'staff',
    staffKinds: ['SHOOT'],
    sortOrder: 6,
  },
  {
    id: 'u-superadmin',
    name: 'Superadmin',
    email: 'superadmin@gradstudio.test',
    password: 'superadmin-demo',
    role: 'superadmin',
    staffKinds: [],
    sortOrder: 7,
  },
];

const CATALOG_SERVICES = [
  {
    id: 'graduation',
    name: 'Tốt nghiệp',
    summary: 'Chụp ảnh tốt nghiệp cá nhân.',
    sampleImages: [{ url: '/assets/graduation.svg', alt: 'Minh họa Tốt nghiệp' }],
    reviews: [
      {
        name: 'Khách demo',
        rating: 5,
        text: 'Studio tư vấn rõ ràng.',
        fictional: true,
      },
    ],
    sortOrder: 1,
  },
  {
    id: 'yearbook',
    name: 'Kỷ yếu lớp',
    summary: 'Gói chụp tập thể tính theo người.',
    sampleImages: [{ url: '/assets/yearbook.svg', alt: 'Minh họa Kỷ yếu lớp' }],
    reviews: [
      {
        name: 'Khách demo',
        rating: 5,
        text: 'Studio tư vấn rõ ràng.',
        fictional: true,
      },
    ],
    sortOrder: 2,
  },
  {
    id: 'portrait',
    name: 'Chân dung/CV',
    summary: 'Chụp ảnh hồ sơ và chân dung.',
    sampleImages: [{ url: '/assets/portrait.svg', alt: 'Minh họa Chân dung/CV' }],
    reviews: [
      {
        name: 'Khách demo',
        rating: 5,
        text: 'Studio tư vấn rõ ràng.',
        fictional: true,
      },
    ],
    sortOrder: 3,
  },
];

const CATALOG_PACKAGES = [
  {
    id: 'graduation-premium',
    serviceId: 'graduation',
    name: 'Gói Tốt nghiệp Premium',
    price: 1800000,
    durationMinutes: 120,
    photoLimit: 30,
    includedExtraIds: ['makeup'],
    sortOrder: 1,
  },
  {
    id: 'yearbook-basic',
    serviceId: 'yearbook',
    name: 'Gói Kỷ yếu cơ bản',
    price: 350000,
    durationMinutes: 120,
    photoLimit: 20,
    includedExtraIds: [],
    sortOrder: 2,
  },
  {
    id: 'portrait-basic',
    serviceId: 'portrait',
    name: 'Gói Chân dung cơ bản',
    price: 690000,
    durationMinutes: 60,
    photoLimit: 8,
    includedExtraIds: [],
    sortOrder: 3,
  },
];

const CATALOG_EXTRAS = [
  {
    id: 'makeup',
    serviceId: 'graduation',
    name: 'Trang điểm',
    price: 150000,
    sortOrder: 1,
  },
  {
    id: 'costume',
    serviceId: 'graduation',
    name: 'Thuê trang phục',
    price: 100000,
    sortOrder: 2,
  },
];

const INITIAL_COUNTERS = [
  ['conv', 1024],
  ['booking', 1024],
  ['prop', 1],
  ['msg', 1],
  ['pay', 1],
  ['job', 1],
  ['rem', 1],
  ['preview', 1],
  ['admin', 2],
];

/**
 * Remove existing contents of uploadDir without deleting the directory itself.
 */
async function resetUploadDir(uploadDir) {
  await fs.mkdir(uploadDir, { recursive: true });
  const entries = await fs.readdir(uploadDir);
  await Promise.all(
    entries.map((entry) => fs.rm(path.join(uploadDir, entry), { recursive: true, force: true })),
  );
}

/**
 * Ensure schema is applied and load deterministic PA#4 fixtures idempotently.
 */
export async function seed(dbPool = pool) {
  const schemaSql = await fs.readFile(SCHEMA_PATH, 'utf8');
  await dbPool.query(schemaSql);

  const hashedUsers = await Promise.all(
    DEMO_USERS.map(async (user) => ({
      ...user,
      passwordHash: await bcrypt.hash(user.password, 10),
    })),
  );

  const client = await dbPool.connect();
  try {
    await client.query('BEGIN');

    await client.query(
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

    for (const user of hashedUsers) {
      await client.query(
        `INSERT INTO users (id, name, email, password_hash, role, staff_kinds, sort_order)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [
          user.id,
          user.name,
          user.email,
          user.passwordHash,
          user.role,
          user.staffKinds,
          user.sortOrder,
        ],
      );
    }

    await client.query('INSERT INTO rooms (id, name, sort_order) VALUES ($1, $2, $3)', [
      'room-b',
      'Phòng B',
      1,
    ]);

    await client.query(
      `INSERT INTO staff_busy_slots (staff_id, start_at, end_at, reason)
       VALUES ($1, $2, $3, $4)`,
      ['u-mai', '2026-10-24T08:00:00+07:00', '2026-10-24T12:00:00+07:00', 'Mai bận 08:00–12:00.'],
    );

    await client.query(
      `INSERT INTO studio_settings (id, opening_time, closing_time, reminder_lead_hours)
       VALUES (1, $1, $2, $3)`,
      ['08:00', '18:00', 24],
    );

    for (const svc of CATALOG_SERVICES) {
      await client.query(
        `INSERT INTO catalog_services (id, name, summary, sample_images, reviews, sort_order)
         VALUES ($1, $2, $3, $4::jsonb, $5::jsonb, $6)`,
        [
          svc.id,
          svc.name,
          svc.summary,
          JSON.stringify(svc.sampleImages),
          JSON.stringify(svc.reviews),
          svc.sortOrder,
        ],
      );
    }

    for (const pkg of CATALOG_PACKAGES) {
      await client.query(
        `INSERT INTO catalog_packages (
          id, service_id, name, price, duration_minutes, photo_limit, included_extra_ids, sort_order
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [
          pkg.id,
          pkg.serviceId,
          pkg.name,
          pkg.price,
          pkg.durationMinutes,
          pkg.photoLimit,
          pkg.includedExtraIds,
          pkg.sortOrder,
        ],
      );
    }

    for (const extra of CATALOG_EXTRAS) {
      await client.query(
        `INSERT INTO catalog_extras (id, service_id, name, price, sort_order)
         VALUES ($1, $2, $3, $4, $5)`,
        [extra.id, extra.serviceId, extra.name, extra.price, extra.sortOrder],
      );
    }

    await client.query(
      `INSERT INTO conversations (id, customer_id, status, booking_request, current_proposal_id, booking_id)
       VALUES ($1, $2, $3, NULL, NULL, $4)`,
      ['conv-1023', 'u-linh', 'SCHEDULED', 'GS-1023'],
    );

    await client.query(
      `INSERT INTO conversation_messages (id, conversation_id, sender_id, text)
       VALUES ($1, $2, $3, $4)`,
      ['msg-1023', 'conv-1023', 'u-linh', 'Em xem lại lịch hẹn của mình.'],
    );

    const seedBookings = [
      {
        id: 'GS-1021',
        conversationId: null,
        customerId: 'u-linh',
        status: 'CONFIRMED',
        paymentStatus: 'PAID',
        startAt: '2026-10-22T14:00:00+07:00',
        endAt: '2026-10-22T16:00:00+07:00',
      },
      {
        id: 'GS-1022',
        conversationId: null,
        customerId: 'u-customer2',
        status: 'PENDING_DEPOSIT',
        paymentStatus: 'UNPAID',
        startAt: '2026-10-24T09:00:00+07:00',
        endAt: '2026-10-24T11:00:00+07:00',
      },
      {
        id: 'GS-1023',
        conversationId: 'conv-1023',
        customerId: 'u-linh',
        status: 'CONFIRMED',
        paymentStatus: 'DEPOSIT_PAID',
        startAt: '2026-10-23T14:00:00+07:00',
        endAt: '2026-10-23T16:00:00+07:00',
      },
    ];

    for (const b of seedBookings) {
      await client.query(
        `INSERT INTO bookings (
          id, conversation_id, proposal_id, customer_id, package_id, package_name,
          photo_limit, total_vnd, deposit_vnd, balance_vnd, status, payment_status, final_file_url
        ) VALUES ($1, $2, NULL, $3, $4, $5, $6, $7, $8, $9, $10, $11, NULL)`,
        [
          b.id,
          b.conversationId,
          b.customerId,
          'graduation-premium',
          'Gói Tốt nghiệp Premium',
          30,
          1800000,
          540000,
          1260000,
          b.status,
          b.paymentStatus,
        ],
      );

      await client.query(
        `INSERT INTO booking_segments (booking_id, segment_index, kind, start_at, end_at, staff_id, room_id)
         VALUES ($1, 0, 'SHOOT', $2, $3, 'u-tuan', 'room-b')`,
        [b.id, b.startAt, b.endAt],
      );
    }

    await client.query(
      `INSERT INTO jobs (id, booking_id, segment_index, staff_id, kind, start_at, end_at, location, status, active)
       VALUES ($1, $2, 0, $3, 'SHOOT', $4, $5, $6, 'ASSIGNED', TRUE)`,
      [
        'job-1023',
        'GS-1023',
        'u-tuan',
        '2026-10-23T14:00:00+07:00',
        '2026-10-23T16:00:00+07:00',
        'Phòng B',
      ],
    );

    await client.query(
      `INSERT INTO reminders (id, booking_id, customer_id, due_at, channels, email_status, suppressed, sent_at)
       VALUES ($1, $2, $3, $4, ARRAY['ACCOUNT', 'EMAIL'], 'SENT', FALSE, $5)`,
      ['rem-1023', 'GS-1023', 'u-linh', '2026-10-22T14:00:00+07:00', '2026-10-22T14:00:00+07:00'],
    );

    const previewKeys = [];
    for (let i = 1; i <= 31; i += 1) {
      const padded = String(i).padStart(2, '0');
      const previewId = `preview-1023-${padded}`;
      const storageKey = `seed-preview-1023-${padded}.png`;
      const alt = `Ảnh mẫu giả lập ${i} — kiểm thử lựa chọn, không phải ảnh khách hàng`;
      previewKeys.push(storageKey);

      await client.query(
        `INSERT INTO previews (id, booking_id, storage_key, mime_type, size_bytes, alt)
         VALUES ($1, 'GS-1023', $2, 'image/png', $3, $4)`,
        [previewId, storageKey, SAMPLE_PNG_BUFFER.length, alt],
      );
    }

    for (const [name, nextVal] of INITIAL_COUNTERS) {
      await client.query('INSERT INTO id_counters (name, next_val) VALUES ($1, $2)', [
        name,
        nextVal,
      ]);
    }

    await client.query('COMMIT');

    await resetUploadDir(env.uploadDir);
    await Promise.all(
      previewKeys.map((key) => fs.writeFile(path.join(env.uploadDir, key), SAMPLE_PNG_BUFFER)),
    );
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

const isEntrypoint =
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isEntrypoint) {
  try {
    await seed();
    console.log('Seed completed cleanly.');
  } finally {
    await closePool();
  }
}
