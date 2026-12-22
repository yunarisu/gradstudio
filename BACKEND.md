# GradStudio — Express Back End (`PA#4`)

## 1. Team

| Member | Student ID | Primary PA#4 Ownership | Cross-Review |
| --- | --- | --- | --- |
| Nguyễn Phạm Thái Tài | 24120434 | Infrastructure, PostgreSQL 17 schema & seed, auth/JWT/CORS/errors, `01-catalog`, `02-auth`, `07-admin-accounts`, `08-settings`, `10-reminders`, CI, `client/` & `client/dist/`, fresh-seed counter fix, full contract verification, and final documentation | Reviews Phúc |
| Vũ Lê Bá Phúc | 24120415 | Scheduling, booking lifecycle & contracts (`README`, `03-conversations`, `04-availability`, `05-proposals`, `06-bookings`, `13-final-link`), `R1/R2/R3/R7/S4`, `BACKEND.md` | Reviews Hoàng |
| Thái Hoàng | 24120316 | Payment sandbox (`09-payments`, `marking.env`), upload magic bytes (`upload.js`, `12-gallery`), `11-jobs`, `14-delivery`, `R4/R5/R6/R8/S5`, E2E & clean-clone rehearsal | Reviews Tài |

## 2. How to run it

Prerequisites:
- **Node.js `>= 22`**
- **PostgreSQL 17** (reachable via `DATABASE_URL`)
- **Mailpit** (or any SMTP server reachable via `SMTP_HOST`/`SMTP_PORT` for `npm run reminders`)

Commands from `server/`:

```sh
npm ci --ignore-scripts
cp .env.example .env   # fill DATABASE_URL, JWT_SECRET, SMTP_*, and 2C2P vars from marking.env
npm run seed           # idempotent: applies sql/schema.sql, loads fixtures, writes 31 PNGs to UPLOAD_DIR
npm start              # starts Express on PORT (default 3001) serving /api/*
npm test               # runs all 8 test files sequentially against an empty gradstudio_test database
npm run reminders      # dispatches due CONFIRMED reminder emails via SMTP using APP_NOW
npm run format:check   # Biome formatting check
npm run lint           # Biome lint check (--error-on-warnings)
```

### Environment variables (`server/.env.example`)

| Variable | Description |
| --- | --- |
| `PORT` | TCP port Express listens on (default `3001`). |
| `DATABASE_URL` | PostgreSQL 17 connection URI (`postgres://user:pass@host:5432/dbname`); required, server fails fast if missing. |
| `JWT_SECRET` | HS256 signing secret for JWT tokens (use a random string `>= 32` chars); required, server fails fast if missing. |
| `CORS_ORIGIN` | Comma-separated allowlist of trusted browser origins (e.g., `http://localhost:4173`); never `*` or untrusted reflection. |
| `UPLOAD_DIR` | Directory path where uploaded preview images and the 31 seeded PNGs are stored (default `./uploads`, excluded from Git/zip). |
| `APP_NOW` | Fixed ISO 8601 clock override used for post-shoot balance eligibility and `npm run reminders` (e.g., `2026-10-25T12:00:00+07:00`). |
| `SMTP_HOST` | SMTP server hostname used by `npm run reminders` (e.g., `localhost` or Mailpit container host). |
| `SMTP_PORT` | SMTP server TCP port (default `1025` for Mailpit). |
| `SMTP_USER` | Optional SMTP username for authenticated relays (leave blank for Mailpit). |
| `SMTP_PASS` | Optional SMTP password for authenticated relays (leave blank for Mailpit). |
| `MAIL_FROM` | Sender address placed in outgoing reminder emails (`no-reply@gradstudio.test`). |
| `PAYMENT_PROVIDER` | Active payment gateway adapter name (`2c2p`). |
| `PAYMENT_RETURN_URL` | Browser return URL registered with 2C2P (`http://localhost:4173/api/payments/return`, zero-trust `303` redirect bridge to `/payments/return`). |
| `TWO_C2P_MERCHANT_ID` | 2C2P Sandbox Merchant ID (supplied in `marking.env` outside Git; never committed). |
| `TWO_C2P_SECRET_KEY` | 2C2P Sandbox HS256 JWT secret key (supplied in `marking.env` outside Git; never committed). |
| `TWO_C2P_BASE_URL` | 2C2P Sandbox API 4.5 base URL (`https://sandbox-pgw.2c2p.com/payment/4.5`). |

## 3. Demo accounts

All 7 accounts are seeded idempotently by `npm run seed` with `bcryptjs`-hashed passwords:

| Name in examples | ID | Name | Role | Email | Password | Staff Kinds |
| --- | --- | --- | --- | --- | --- | --- |
| `linh` | `u-linh` | Linh | `customer` | `linh@gradstudio.test` | `linh-demo` | — |
| `customer2` | `u-customer2` | Khách hàng 2 | `customer` | `customer2@gradstudio.test` | `customer2-demo` | — |
| `thao` | `u-thao` | Thảo | `admin` | `thao@gradstudio.test` | `thao-demo` | — |
| `mai` | `u-mai` | Mai | `staff` | `mai@gradstudio.test` | `mai-demo` | `MAKEUP` |
| `tuan` | `u-tuan` | Tuấn | `staff` | `tuan@gradstudio.test` | `tuan-demo` | `SHOOT` |
| `staff3` | `u-staff3` | Nhân viên 3 | `staff` | `staff3@gradstudio.test` | `staff3-demo` | `SHOOT` |
| `superadmin` | `u-superadmin` | Superadmin | `superadmin` | `superadmin@gradstudio.test` | `superadmin-demo` | — |

## 4. Data model

PostgreSQL 17 schema in [`server/sql/schema.sql`](server/sql/schema.sql) defines **18 tables**:

| Table | Main columns & constraints | Relationships |
| --- | --- | --- |
| `users` | `id` PK, `name`, `email` UNIQUE, `password_hash`, `role` (`customer`/`admin`/`staff`/`superadmin`), `staff_kinds` `TEXT[]`, `sort_order`, `created_at` | Referenced by `staff_busy_slots`, `conversations`, `conversation_messages`, `bookings`, `booking_segments`, `jobs`, `reminders` |
| `rooms` | `id` PK, `name`, `sort_order` | Referenced by `booking_segments.room_id` |
| `staff_busy_slots` | `id` SERIAL PK, `staff_id`, `start_at`, `end_at` (`CHECK end_at > start_at`), `reason` | FK `staff_id -> users(id) ON DELETE CASCADE` |
| `studio_settings` | `id` PK (`CHECK id = 1`), `opening_time`, `closing_time`, `reminder_lead_hours` (`1..168`) | Singleton studio configuration |
| `catalog_services` | `id` PK, `name`, `summary`, `sample_images` JSONB, `reviews` JSONB, `sort_order` | Parent of `catalog_packages`, `catalog_extras` |
| `catalog_packages` | `id` PK, `service_id`, `name`, `price >= 0`, `duration_minutes > 0`, `photo_limit > 0`, `included_extra_ids` `TEXT[]`, `sort_order` | FK `service_id -> catalog_services(id) ON DELETE CASCADE` |
| `catalog_extras` | `id` PK, `service_id`, `name`, `price >= 0`, `sort_order` | FK `service_id -> catalog_services(id) ON DELETE CASCADE` |
| `conversations` | `id` PK, `customer_id`, `status` (`NEW`/`CONSULTING`/`SCHEDULED`/`COMPLETED`), `booking_request` JSONB, `current_proposal_id`, `booking_id`, `seq` SERIAL, `created_at` | FK `customer_id -> users(id)` (`current_proposal_id` and `booking_id` omit circular FKs intentionally) |
| `conversation_messages` | `id` PK, `conversation_id`, `sender_id`, `text`, `seq` SERIAL, `created_at` | FK `conversation_id -> conversations(id) ON DELETE CASCADE`, `sender_id -> users(id)` |
| `proposals` | `id` PK, `conversation_id`, `package_id`, `extra_ids` `TEXT[]`, `segments` JSONB, `status` (`PENDING`/`ACCEPTED`/`DECLINED`), `created_at` | FK `conversation_id -> conversations(id) ON DELETE CASCADE`, `package_id -> catalog_packages(id)` |
| `bookings` | `id` PK, `conversation_id` UNIQUE, `proposal_id`, `customer_id`, `package_id`, `package_name`, `photo_limit > 0`, `total_vnd`, `deposit_vnd`, `balance_vnd`, `status` (`PENDING_DEPOSIT`/`CONFIRMED`/`COMPLETED`/`CANCELLED`), `payment_status` (`UNPAID`/`DEPOSIT_PAID`/`PAID`), `final_file_url`, `created_at` | FK `conversation_id -> conversations(id)`, `proposal_id -> proposals(id)`, `customer_id -> users(id)`, `package_id -> catalog_packages(id)` |
| `booking_segments` | `id` SERIAL PK, `booking_id`, `segment_index >= 0`, `kind` (`MAKEUP`/`SHOOT`), `start_at`, `end_at` (`CHECK end_at > start_at`), `staff_id`, `room_id`, `UNIQUE (booking_id, segment_index)` | FK `booking_id -> bookings(id) ON DELETE CASCADE`, `staff_id -> users(id)`, `room_id -> rooms(id)`. Indexed on `(staff_id, start_at, end_at)` and partial `(room_id, start_at, end_at)` |
| `payments` | `id` PK, `booking_id`, `kind` (`DEPOSIT`/`BALANCE`), `amount > 0`, `status` (`PENDING`/`SUCCEEDED`/`FAILED`), `failure_reason`, `provider`, `provider_ref`, `provider_payload` JSONB, `settled_at`, `created_at` | FK `booking_id -> bookings(id) ON DELETE CASCADE` |
| `jobs` | `id` PK, `booking_id`, `segment_index`, `staff_id`, `kind` (`MAKEUP`/`SHOOT`), `start_at`, `end_at`, `location`, `status` (`ASSIGNED`/`IN_PROGRESS`/`DONE`), `active`, `created_at` | FK `booking_id -> bookings(id) ON DELETE CASCADE`, `staff_id -> users(id)` |
| `reminders` | `id` PK, `booking_id`, `customer_id`, `due_at`, `channels` `TEXT[]`, `email_status` (`PENDING`/`SENT`/`FAILED`), `suppressed`, `sent_at`, `created_at` | FK `booking_id -> bookings(id) ON DELETE CASCADE`, `customer_id -> users(id)` |
| `previews` | `id` PK, `booking_id`, `storage_key` UNIQUE, `mime_type`, `size_bytes > 0`, `alt`, `seq` SERIAL, `created_at` | FK `booking_id -> bookings(id) ON DELETE CASCADE` |
| `photo_selections` | `(booking_id, preview_id)` PK, `sort_order` | FK `booking_id -> bookings(id) ON DELETE CASCADE`, `preview_id -> previews(id) ON DELETE CASCADE` |
| `id_counters` | `name` PK, `next_val` | Atomic counter table (`conv=1024`, `booking=1024`, `prop=1`, `msg=1`, `pay=1`, `job=1`, `rem=1`, `preview=1`, `admin=2`) |

## 5. Rules and checks

| Code | Rule / Security Requirement | Enforcement File(s) | Automated Test Name(s) | Check |
| --- | --- | --- | --- | --- |
| `R1` | Staff/room availability, half-open intervals, `PENDING_DEPOSIT` does not hold resources | `server/src/services/availability.service.js` (`checkAvailability`) | `R1: GET /api/resources includes u-staff3; availability detects busy staff, ignores PENDING_DEPOSIT, blocks CONFIRMED, and respects half-open intervals` | [Check R1](#r1--availability--half-open-intervals) |
| `R2` | Booking requires customer `ACCEPTED` proposal (`409 AGREEMENT_REQUIRED`) | `server/src/services/bookings.service.js` (`createBooking`) | `R2 & R3: booking fails with 409 AGREEMENT_REQUIRED before acceptance, and computes total/deposit/balance on server` | [Check R2](#r2--booking-requires-accepted-proposal) |
| `R3` | Server-side pricing (`total`, `deposit = 30%`, `balance = 70%`) ignores client amounts | `server/src/services/bookings.service.js` (`createBooking`) | `R2 & R3: booking fails with 409 AGREEMENT_REQUIRED before acceptance, and computes total/deposit/balance on server` | [Check R3](#r3--server-side-pricing) |
| `R4` | Deposit settlement rechecks availability inside locked transaction before `CONFIRMED` | `server/src/services/payments.service.js` (`processPaymentResult`, `settlePendingPayment`) | `R4: recheck availability after checkout; overlapping confirmed booking prevents confirmation`; `R4: verified deposit confirms booking and creates each segment job plus one reminder` | [Check R4](#r4--atomic-deposit-recheck) |
| `R5` | Photo selection capped at `photo_limit` (30 allowed, 31 rejected on `GS-1023`) | `server/src/services/gallery.service.js` (`saveSelection`) | `R5: owner saves 30 distinct booking-owned previews`; `R5: 31 previews selection rejected without replacing previous selection` | [Check R5](#r5--photo-selection-limit) |
| `R6` | Balance (70%) requires post-shoot + >= 1 selected photo; `/receive` requires `PAID` + `finalFileUrl` | `server/src/services/payments.service.js`, `server/src/services/delivery.service.js` | `R6: completed shoot and selection permit server-derived balance attempt`; `R6: owner receive completes linked booking and conversation; concurrent replay is safe` | [Check R6](#r6--balance--delivery-order) |
| `R7` | Reschedule/cancel only on `PENDING_DEPOSIT` / `CONFIRMED`; updates/deactivates jobs & reminders | `server/src/services/bookings.service.js` (`rescheduleBooking`, `cancelBooking`) | `R7: reschedule rejects conflicts, ignores own slot, and cancel releases resources & blocks terminal transitions` | [Check R7](#r7--reschedule--cancel-lifecycle) |
| `R8` | Verified 2C2P Sandbox inquiry, forged/tampered rejection (`400`), idempotent replay, failure no-op | `server/src/utils/paymentGateway.js`, `server/src/services/payments.service.js`, `server/src/routes/payments.routes.js` | `R8: actual signed 2002 placeholder stays pending and creates no business effects`; `R8: forged replay cannot bypass verification of an already settled payment`; `POST /api/payments/return discards form-urlencoded payload and redirects 303 to /payments/return` | [Check R8](#r8--payment-gateway-verification) |
| `R9` | `npm run reminders` sends due `CONFIRMED` emails via SMTP once using `APP_NOW` | `server/src/services/reminders.service.js`, `server/src/scripts/send-reminders.js` | `R9: send-reminders dispatches due CONFIRMED reminders via SMTP once and skips future, cancelled, or suppressed rows` | [Check R9](#r9--smtp-reminders) |
| `S1` | Parameterized SQL (`$1, $2`), allowlists, safe `400` on malformed JSON / unknown fields | All queries in `server/src/`, `server/src/middleware/validate.js`, `server/src/middleware/errorHandler.js` | `S1: SQL/NoSQL injection, malformed JSON, and unknown fields never return 500 or leak stack traces` | [Check S1](#s1--sql--nosql-injection) |
| `S2` | No secrets in Git history; fail fast when `JWT_SECRET` or `DATABASE_URL` is missing | `server/src/config/env.js` | `S2: server fails fast on startup when JWT_SECRET or DATABASE_URL is missing` | [Check S2](#s2--secrets--fail-fast-startup) |
| `S3` | Strict `CORS_ORIGIN` allowlist; no wildcard `*` or untrusted origin reflection | `server/src/middleware/cors.js` | `S3: CORS rejects untrusted origins without wildcard or reflection and allows configured origin` | [Check S3](#s3--strict-cors) |
| `S4` | `HS256` JWT (`<= 24h`), `requireRole`, ownership isolation (`404`/`403`), `finalFileUrl: null` until `PAID` | `server/src/middleware/auth.js`, `conversations.service.js`, `bookings.service.js`, `gallery.service.js`, `jobs.service.js` | `S4: rejects missing, wrong-secret, alg:none, expired, and tampered JWTs with 401`; `S4 & final-link: enforces 401/403/404 ownership, hides finalFileUrl until PAID, and requires CONFIRMED + PAID for final-link`; `S4: staff3 upload rejected before any persistence` | [Check S4](#s4--jwt-roles--ownership) |
| `S5` | `multer.memoryStorage()` 5 MiB max, magic-byte validation (`JPEG`/`PNG`/`WebP`), UUID filenames in `UPLOAD_DIR` | `server/src/middleware/upload.js`, `server/src/services/gallery.service.js` | `S5: PNG upload stored by UUID with matching bytes, metadata and private retrieval`; `normal upload commits the public DTO, UUID key and exact bytes without touching existing files` | [Check S5](#s5--upload-limits--magic-bytes) |

> **Additional regression test:** `Stage 8B regression: fresh-seed conversation, message, and proposal counters match seed.js` in `server/test/scheduling-bookings.test.js` verifies `POST /api/conversations` returns `conv-1024` (`msg-1`), reply returns `msg-2`, proposal returns `prop-1`, and `id_counters` has no stray `conversation`/`message`/`proposal` rows.

### R1 — Availability & half-open intervals

```http
POST /api/availability/check
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{"segments":[{"kind":"MAKEUP","startAt":"2026-10-24T09:00:00+07:00","endAt":"2026-10-24T10:00:00+07:00","staffId":"u-mai","roomId":null},{"kind":"SHOOT","startAt":"2026-10-24T10:00:00+07:00","endAt":"2026-10-24T12:00:00+07:00","staffId":"u-tuan","roomId":"room-b"}]}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"available":false,"conflicts":[{"segmentIndex":0,"resourceId":"u-mai","reason":"Mai bận 08:00–12:00."}],"alternative":[…]}
```

### R2 — Booking requires accepted proposal

```http
POST /api/conversations
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{"message":"Em muốn chụp tốt nghiệp.","bookingRequest":{"serviceId":"graduation","preferredStartAt":"2026-10-24T13:00:00+07:00","extraIds":["makeup"]}}
```

```http
HTTP/1.1 201 Created
Content-Type: application/json

{"conversation":{"id":"conv-1024",…}}
```

```http
POST /api/conversations/conv-1024/proposals
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{"packageId":"graduation-premium","extraIds":["makeup"],"segments":[{"kind":"MAKEUP","startAt":"2026-10-24T13:00:00+07:00","endAt":"2026-10-24T14:00:00+07:00","staffId":"u-mai","roomId":null},{"kind":"SHOOT","startAt":"2026-10-24T14:00:00+07:00","endAt":"2026-10-24T16:00:00+07:00","staffId":"u-tuan","roomId":"room-b"}]}
```

```http
HTTP/1.1 201 Created
Content-Type: application/json

{"conversation":{"id":"conv-1024","proposal":{"id":"prop-1","status":"PENDING",…},…}}
```

```http
POST /api/bookings
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{"conversationId":"conv-1024","proposalId":"prop-1"}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{"error":{"code":"AGREEMENT_REQUIRED","message":"…","fields":{}}}
```

### R3 — Server-side pricing

After Linh accepts `prop-1` (`POST /api/conversations/conv-1024/proposals/prop-1/decision`), creating the booking computes `total: 1800000`, `deposit: 540000`, `balance: 1260000` purely from `catalog_packages`/`catalog_extras` (unknown fields like `total` or `amount` are rejected with `400 VALIDATION_ERROR`):

```http
POST /api/bookings
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{"conversationId":"conv-1024","proposalId":"prop-1","total":1}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error":{"code":"VALIDATION_ERROR","message":"…","fields":{…}}}
```

### R4 — Atomic deposit recheck

Deposit verification acquires `LOCK TABLE bookings IN EXCLUSIVE MODE`, locks the booking and payment rows, re-runs `checkAvailability(dbClient, { segments, excludeBookingId: booking.id })`, and only on an available slot transitions `bookings` to `CONFIRMED`/`DEPOSIT_PAID` and creates segment jobs plus one reminder in the same transaction. Covered offline by `R4: recheck availability after checkout; overlapping confirmed booking prevents confirmation` and `R4: concurrent settlement of overlapping pending bookings confirms at most one`.

### R5 — Photo selection limit

Fresh seed provides `GS-1023` with 31 previews (`preview-1023-01`..`preview-1023-31`) and `photoLimit: 30`. Sending 31 IDs returns `400 VALIDATION_ERROR`:

```http
PUT /api/bookings/GS-1023/selection
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{"previewIds":["preview-1023-01","preview-1023-02","preview-1023-03","preview-1023-04","preview-1023-05","preview-1023-06","preview-1023-07","preview-1023-08","preview-1023-09","preview-1023-10","preview-1023-11","preview-1023-12","preview-1023-13","preview-1023-14","preview-1023-15","preview-1023-16","preview-1023-17","preview-1023-18","preview-1023-19","preview-1023-20","preview-1023-21","preview-1023-22","preview-1023-23","preview-1023-24","preview-1023-25","preview-1023-26","preview-1023-27","preview-1023-28","preview-1023-29","preview-1023-30","preview-1023-31"]}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error":{"code":"VALIDATION_ERROR","message":"…","fields":{"previewIds":"…"}}}
```

### R6 — Balance & delivery order

Calling `POST /api/bookings/GS-1023/receive` before `PAID` and `finalFileUrl` returns `409`; setting `final-link` on `GS-1021` (`CONFIRMED`/`PAID`) and calling `/receive` completes it:

```http
POST /api/bookings/GS-1023/receive
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{"error":{"code":"RECEIVE_NOT_ALLOWED","message":"…","fields":{}}}
```

### R7 — Reschedule & cancel lifecycle

```http
PATCH /api/bookings/GS-1022/schedule
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{"segments":[{"kind":"SHOOT","startAt":"2026-10-23T14:00:00+07:00","endAt":"2026-10-23T16:00:00+07:00","staffId":"u-tuan","roomId":"room-b"}]}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{"error":{"code":"SCHEDULE_CONFLICT","message":"…","fields":{}}}
```

```http
POST /api/bookings/GS-1022/cancel
Authorization: Bearer {{token:thao}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"booking":{"id":"GS-1022","status":"CANCELLED",…}}
```

### R8 — Payment gateway verification

Per the lecturer clarification (2026-12-14), automated grading tests three properties against 2C2P Sandbox API 4.5:
1. **Tampered amount / missing or forged signature rejected (`400`):** Amount is always computed server-side from the booking; `POST /api/payments/:paymentId/result` performs authoritative HS256-verified `paymentInquiry` and rejects forged/unmatched results with `400 INVALID_PAYMENT_RESULT`. Unsigned `POST`/`GET /api/payments/return` payloads are discarded by the `303` redirect bridge.
2. **Replay idempotency:** Sending the same verified result twice applies settlement once (`200` with identical DTO on matching outcome, `409 PAYMENT_ALREADY_SETTLED` on contradictory or legacy-missing evidence, never `500`, zero duplicate jobs/reminders).
3. **Cancelled or failed payment leaves booking unchanged:** Verified `FAILED`/`CANCELLED` or inconclusive `2002` keeps the booking untouched.

```http
POST /api/payments/return
Content-Type: application/x-www-form-urlencoded

paymentResponse=forged&respCode=0000&amount=1
```

```http
HTTP/1.1 303 See Other
Location: /payments/return
Cache-Control: no-store
```

(When `TWO_C2P_MERCHANT_ID` and `TWO_C2P_SECRET_KEY` are supplied from `marking.env`, create `GS-1024` via `09-payments.md`, call `POST /api/bookings/GS-1024/payments` to create `pay-1`, then send `POST /api/payments/pay-1/result` with `{"resultToken":"forged-payment-result"}` to confirm `400 INVALID_PAYMENT_RESULT`.)

### R9 — SMTP reminders

```sh
# With Mailpit running on localhost:1025 and APP_NOW=2026-10-25T12:00:00+07:00
cd server
npm run reminders   # dispatches due unsuppressed CONFIRMED reminders once
npm run reminders   # second run sends 0 duplicate emails
```

### S1 — SQL / NoSQL injection

```http
POST /api/auth/login
Content-Type: application/json

{"email":"' OR '1'='1","password":"x"}
```

```http
HTTP/1.1 401 Unauthorized
Content-Type: application/json

{"error":{"code":"INVALID_CREDENTIALS","message":"…","fields":{}}}
```

### S2 — Secrets & fail-fast startup

```sh
# 1. Verify server refuses to start without JWT_SECRET
cd server && env -u JWT_SECRET DATABASE_URL=postgres://postgres:postgres@localhost:5432/gradstudio node src/index.js
# Expected: non-zero exit with "Missing required environment variable: JWT_SECRET"

# 2. Verify no .env, marking.env, uploads/, or secrets were committed in Git history
git log --all --stat -- server/.env marking.env server/uploads
```

### S3 — Strict CORS

```sh
curl -i -H "Origin: http://attacker.example" http://localhost:3001/api/catalog
# Response must NOT contain Access-Control-Allow-Origin: * or http://attacker.example
```

### S4 — JWT, roles & ownership

```http
GET /api/bookings/GS-1022
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 404 Not Found
Content-Type: application/json

{"error":{"code":"NOT_FOUND","message":"…","fields":{}}}
```

```http
GET /api/jobs
Authorization: Bearer {{token:staff3}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"items":[]}
```

### S5 — Upload limits & magic bytes

```sh
# 1. Fake JPEG (HTML content) -> 400 VALIDATION_ERROR, nothing saved
printf '<html>bad</html>' > /tmp/fake.jpg
curl -i -X POST http://localhost:3001/api/bookings/GS-1023/previews \
  -H "Authorization: Bearer <tuan-token>" \
  -F "file=@/tmp/fake.jpg;type=image/jpeg"

# 2. Over 5 MiB -> 413 UPLOAD_TOO_LARGE, nothing saved
head -c 5242881 /dev/zero > /tmp/big.png
curl -i -X POST http://localhost:3001/api/bookings/GS-1023/previews \
  -H "Authorization: Bearer <tuan-token>" \
  -F "file=@/tmp/big.png;type=image/png"
```

## 6. Uploads

- **Accepted formats:** Verified by raw buffer **magic bytes** (not filename or declared MIME):
  - JPEG: `FF D8 FF`
  - PNG: `89 50 4E 47 0D 0A 1A 0A`
  - WebP: `RIFF` at bytes 0–3 and `WEBP` at bytes 8–11
- **Size limit:** `5 MiB` (`5 * 1024 * 1024` bytes) buffered in memory via `multer.memoryStorage()`. Oversized files return `413 UPLOAD_TOO_LARGE`; fake/mismatched files return `400 VALIDATION_ERROR` and nothing is written to disk.
- **Storage location:** Local directory configured by `UPLOAD_DIR` (defaults to `server/uploads`, excluded from Git and submission zip). Stored under generated `crypto.randomUUID() + ext` filenames — client filenames like `../../index.js` are never used as paths. `npm run seed` generates 31 deterministic 1×1 PNG files for `GS-1023`.
- **Who may open them:** Only the owning `customer` or the `staff` member actively assigned to the booking may call `GET /api/bookings/:bookingId/previews` and `GET /api/bookings/:bookingId/previews/:previewId/file` (served with the validated `image/*` `Content-Type` and `Cache-Control: private, no-store`). Unassigned staff (`staff3`) and other customers (`customer2`) receive `404`/`403`.

## 7. Sign-in

- **Back end:** `POST /api/auth/login` verifies passwords with `bcryptjs` and returns identical `401 INVALID_CREDENTIALS` responses for unknown emails and wrong passwords. Issues `HS256` JWTs signed with `JWT_SECRET` (`exp <= 24h`). Protected routes require `Authorization: Bearer <token>` and derive `req.user` exclusively from the verified token.
- **Front end token storage:** Stored in **`sessionStorage`** under key `gradstudio.session` in [`client/src/shared/session/SessionProvider.jsx`](client/src/shared/session/SessionProvider.jsx).
- **Why `sessionStorage`:**
  - Tab-scoped isolation allows testing multiple demo accounts (`customer`, `admin`, `staff`, `superadmin`) concurrently in separate tabs without overwriting each other.
  - Automatically cleared when the browser tab closes, reducing lingering token exposure compared to `localStorage`.
  - Avoids cross-site cookie CSRF complexity since all API calls use explicit `Authorization: Bearer <token>` headers over relative `/api/...` paths.
  - On any HTTP `401` (including after rotating `JWT_SECRET`), both JSON requests (`SessionProvider.jsx`) and media requests (`CustomerGalleryPage.jsx`, `StaffJobsPage.jsx`) call `expireSession()`, clearing `sessionStorage`, revoking object URLs, and redirecting to `/sign-in` with `"Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại."`.

## 8. Payments and reminders

- **Payment gateway:** **2C2P Sandbox API 4.5**
- **Sandbox hosts (required for grading network allowlist):**
  - `sandbox-pgw.2c2p.com` (server-to-server `paymentToken` and `paymentInquiry` APIs)
  - `sandbox-pgw-ui.2c2p.com` (browser hosted checkout UI)
- **Test card / OTP:** Use the official 2C2P Sandbox test cards documented on `developer.2c2p.com` (the legacy `/docs/testing-cards` URL now redirects/404s by region):
  - **Visa:** `4111111111111111`, any future expiry (e.g., `12/30`), CVV `123`, 3DS OTP `123456`.
  - **JCB:** `3562808775869340` (CVV `495`) or `3566111111111113` (CVV `123`), any future expiry (e.g., `12/30`), 3DS OTP `123456`.
  - Real merchant credentials are placed strictly in `marking.env` outside the Git repo and submission zip (Vietnam VND sandbox demo merchant ID `JT08` configured locally for verification).
- **How the server confirms payment:**
  1. Server generates a unique random `invoiceNo` (`provider_ref`) per attempt, persists it with the booking/amount in PostgreSQL, and calls `POST https://sandbox-pgw.2c2p.com/payment/4.5/paymentToken` signed with HS256 JWT.
  2. Browser completes hosted checkout and returns to `PAYMENT_RETURN_URL` (`http://localhost:4173/api/payments/return`). Express discards all untrusted return parameters and responds `303 See Other` to `/payments/return`.
  3. The React return page discovers the pending attempt via `GET /api/bookings/:bookingId/payments?kind=DEPOSIT|BALANCE` and triggers authenticated `POST /api/payments/:paymentId/result`.
  4. Express calls `POST https://sandbox-pgw.2c2p.com/payment/4.5/paymentInquiry`, verifies the HS256 JWT response signature, and confirms exact `merchantID`, `invoiceNo`, `currencyCode` (`VND`), server-computed `amount`, and `respCode` `0000` before settling atomically in PostgreSQL.
  5. Code `2002` (*Transaction not found*) normalizes to `UNCONFIRMED` (keeps `PENDING`, HTTP `200`, no business effects). Replays re-verify with `paymentInquiry` and never double-settle.
- **Reminders:** Run manually via `npm run reminders` from `server/` (`node src/scripts/send-reminders.js`). Uses `APP_NOW` (via `clock.js`) to find unsuppressed `PENDING` reminders with `due_at <= getNow()` belonging to `CONFIRMED` bookings, sends mail via `nodemailer` (`SMTP_HOST`/`SMTP_PORT`, e.g., Mailpit), and marks `email_status = 'SENT'` with `sent_at` so repeated runs send zero duplicates.

## 9. Product owner decisions

- **Studio timezone & intervals:** `Asia/Ho_Chi_Minh` (`+07:00`), half-open `[startAt, endAt)` overlap checks; `PENDING_DEPOSIT` does not hold resources.
- **Seeded staff isolation:** `GET /api/resources` includes `u-staff3` (`Nhân viên 3`, `["SHOOT"]`) alongside `u-mai` and `u-tuan` for `S4` unassigned-staff verification.
- **Fresh-seed standalone contracts:** Each `docs/api/*.md` file executes standalone after `stop server -> npm run seed -> npm start`.
- **Lecturer clarification on `R8` (Khánh Nguyễn Huy, 2026-12-14, course forum comment):** Either a signed Return URL **or** a server-to-server gateway inquiry API satisfies `R8` (GradStudio implements authoritative HS256-verified `paymentInquiry`). Grading checks three cases: (1) tampered amount or missing/forged signature is rejected (`400`, amount compared against server-computed booking total), (2) replaying the same result applies once (`200` or `409`, never `500`, no state change on replay), and (3) cancelled/failed payment leaves booking unchanged. Return URL must target `http://localhost:4173` in `.env.example`, and `marking.env` is submitted beside the zip outside Git.

## 10. Not done

- **Unattended Chromium automation of 3DS OTP checkout:** All 15/15 contract files (51/51 examples, including `09-payments.md` 10/10 against live 2C2P Sandbox `JT08`) pass fresh-seed `contract-check.mjs`, synthetic gateway/bridge/client tests pass offline (`317/317` server, `11/11` client), and the live 2C2P hosted checkout + `/api/payments/return` flow was exercised manually in the browser on `main`. Because the external 2C2P hosted page requires interactive 3DS OTP entry and `marking.env` credentials excluded from Git, it is not executed by unattended CI/Chromium automation.
- **Minor informational checker notes:** `04-availability.md` returns the earliest valid alternative slot `12:00–13:00` / `13:00–15:00` (example shows `13:00–14:00` / `14:00–16:00`; both valid after Mai's `08:00–12:00` busy block), and `12-gallery.md:42` prints a non-failing note because the PNG file endpoint returns raw binary image bytes.
