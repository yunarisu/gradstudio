-- GradStudio PostgreSQL 17 Schema (PA#4)

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('customer', 'admin', 'staff', 'superadmin')),
  staff_kinds TEXT[] NOT NULL DEFAULT '{}',
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS rooms (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS staff_busy_slots (
  id SERIAL PRIMARY KEY,
  staff_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  start_at TIMESTAMPTZ NOT NULL,
  end_at TIMESTAMPTZ NOT NULL,
  reason TEXT NOT NULL,
  CHECK (end_at > start_at)
);

CREATE TABLE IF NOT EXISTS studio_settings (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  opening_time TEXT NOT NULL,
  closing_time TEXT NOT NULL,
  reminder_lead_hours INTEGER NOT NULL CHECK (reminder_lead_hours BETWEEN 1 AND 168)
);

CREATE TABLE IF NOT EXISTS catalog_services (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  summary TEXT NOT NULL,
  sample_images JSONB NOT NULL DEFAULT '[]'::jsonb,
  reviews JSONB NOT NULL DEFAULT '[]'::jsonb,
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS catalog_packages (
  id TEXT PRIMARY KEY,
  service_id TEXT NOT NULL REFERENCES catalog_services(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  price INTEGER NOT NULL CHECK (price >= 0),
  duration_minutes INTEGER NOT NULL CHECK (duration_minutes > 0),
  photo_limit INTEGER NOT NULL CHECK (photo_limit > 0),
  included_extra_ids TEXT[] NOT NULL DEFAULT '{}',
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS catalog_extras (
  id TEXT PRIMARY KEY,
  service_id TEXT NOT NULL REFERENCES catalog_services(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  price INTEGER NOT NULL CHECK (price >= 0),
  sort_order INTEGER NOT NULL DEFAULT 0
);

-- Note: current_proposal_id and booking_id intentionally omit hard FKs
-- to avoid circular dependencies with proposals.conversation_id and bookings.conversation_id during insert/seed.
CREATE TABLE IF NOT EXISTS conversations (
  id TEXT PRIMARY KEY,
  customer_id TEXT NOT NULL REFERENCES users(id),
  status TEXT NOT NULL CHECK (status IN ('NEW', 'CONSULTING', 'SCHEDULED', 'COMPLETED')),
  booking_request JSONB,
  current_proposal_id TEXT,
  booking_id TEXT,
  seq SERIAL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS conversation_messages (
  id TEXT PRIMARY KEY,
  conversation_id TEXT NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  sender_id TEXT NOT NULL REFERENCES users(id),
  text TEXT NOT NULL,
  seq SERIAL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS proposals (
  id TEXT PRIMARY KEY,
  conversation_id TEXT NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  package_id TEXT NOT NULL REFERENCES catalog_packages(id),
  extra_ids TEXT[] NOT NULL DEFAULT '{}',
  segments JSONB NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('PENDING', 'ACCEPTED', 'DECLINED')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS bookings (
  id TEXT PRIMARY KEY,
  conversation_id TEXT UNIQUE REFERENCES conversations(id),
  proposal_id TEXT REFERENCES proposals(id),
  customer_id TEXT NOT NULL REFERENCES users(id),
  package_id TEXT NOT NULL REFERENCES catalog_packages(id),
  package_name TEXT NOT NULL,
  photo_limit INTEGER NOT NULL CHECK (photo_limit > 0),
  total_vnd INTEGER NOT NULL CHECK (total_vnd >= 0),
  deposit_vnd INTEGER NOT NULL CHECK (deposit_vnd >= 0),
  balance_vnd INTEGER NOT NULL CHECK (balance_vnd >= 0),
  status TEXT NOT NULL CHECK (status IN ('PENDING_DEPOSIT', 'CONFIRMED', 'COMPLETED', 'CANCELLED')),
  payment_status TEXT NOT NULL CHECK (payment_status IN ('UNPAID', 'DEPOSIT_PAID', 'PAID')),
  final_file_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS booking_segments (
  id SERIAL PRIMARY KEY,
  booking_id TEXT NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
  segment_index INTEGER NOT NULL CHECK (segment_index >= 0),
  kind TEXT NOT NULL CHECK (kind IN ('MAKEUP', 'SHOOT')),
  start_at TIMESTAMPTZ NOT NULL,
  end_at TIMESTAMPTZ NOT NULL,
  staff_id TEXT NOT NULL REFERENCES users(id),
  room_id TEXT REFERENCES rooms(id),
  CHECK (end_at > start_at),
  UNIQUE (booking_id, segment_index)
);

CREATE INDEX IF NOT EXISTS idx_booking_segments_staff_time
  ON booking_segments (staff_id, start_at, end_at);

CREATE INDEX IF NOT EXISTS idx_booking_segments_room_time
  ON booking_segments (room_id, start_at, end_at)
  WHERE room_id IS NOT NULL;

CREATE TABLE IF NOT EXISTS payments (
  id TEXT PRIMARY KEY,
  booking_id TEXT NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('DEPOSIT', 'BALANCE')),
  amount INTEGER NOT NULL CHECK (amount > 0),
  status TEXT NOT NULL CHECK (status IN ('PENDING', 'SUCCEEDED', 'FAILED')),
  failure_reason TEXT,
  provider TEXT NOT NULL DEFAULT 'sandbox',
  provider_ref TEXT,
  provider_payload JSONB,
  settled_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS jobs (
  id TEXT PRIMARY KEY,
  booking_id TEXT NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
  segment_index INTEGER NOT NULL DEFAULT 0,
  staff_id TEXT NOT NULL REFERENCES users(id),
  kind TEXT NOT NULL CHECK (kind IN ('MAKEUP', 'SHOOT')),
  start_at TIMESTAMPTZ NOT NULL,
  end_at TIMESTAMPTZ NOT NULL,
  location TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('ASSIGNED', 'IN_PROGRESS', 'DONE')),
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS reminders (
  id TEXT PRIMARY KEY,
  booking_id TEXT NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
  customer_id TEXT NOT NULL REFERENCES users(id),
  due_at TIMESTAMPTZ NOT NULL,
  channels TEXT[] NOT NULL DEFAULT ARRAY['ACCOUNT', 'EMAIL'],
  email_status TEXT NOT NULL CHECK (email_status IN ('PENDING', 'SENT', 'FAILED')),
  suppressed BOOLEAN NOT NULL DEFAULT FALSE,
  sent_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS previews (
  id TEXT PRIMARY KEY,
  booking_id TEXT NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
  storage_key TEXT NOT NULL UNIQUE,
  mime_type TEXT NOT NULL,
  size_bytes INTEGER NOT NULL CHECK (size_bytes > 0),
  alt TEXT NOT NULL,
  seq SERIAL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS photo_selections (
  booking_id TEXT NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
  preview_id TEXT NOT NULL REFERENCES previews(id) ON DELETE CASCADE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (booking_id, preview_id)
);

CREATE TABLE IF NOT EXISTS id_counters (
  name TEXT PRIMARY KEY,
  next_val INTEGER NOT NULL
);
