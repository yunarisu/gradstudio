# GradStudio — Express Back End (`PA#4`)

## 1. Team

| Member | Student ID | Primary PA#4 Ownership | Cross-Review |
| --- | --- | --- | --- |
| Nguyễn Phạm Thái Tài | 24120434 | Infrastructure, PostgreSQL 17 schema & seed, auth/JWT/CORS/errors, `01-catalog`, `02-auth`, `07-admin-accounts`, `08-settings`, `10-reminders`, CI & client updates | Reviews Phúc |
| Vũ Lê Bá Phúc | 24120415 | Scheduling, booking lifecycle & contracts (`README`, `03-conversations`, `04-availability`, `05-proposals`, `06-bookings`, `13-final-link`), `R1/R2/R3/R7/S4`, `BACKEND.md` | Reviews Hoàng |
| Thái Hoàng | 24120316 | Payment sandbox (`09-payments`, `marking.env`), upload magic bytes (`upload.js`, `12-gallery`), `11-jobs`, `14-delivery`, `R4/R5/R6/R8/S5`, E2E & submission zip | Reviews Tài |

## 2. How to run

Prerequisites: Node.js `>= 22`, PostgreSQL 17 (`DATABASE_URL`), and an SMTP server (e.g., Mailpit) for `npm run reminders`.

```sh
cd server
npm ci --ignore-scripts
cp .env.example .env   # configure DATABASE_URL, JWT_SECRET, CORS_ORIGIN, UPLOAD_DIR, SMTP_*, and payment gateway vars
npm run seed           # applies sql/schema.sql, loads deterministic fixtures, creates 31 PNGs in UPLOAD_DIR
npm start              # starts Express on PORT (default 3001) serving /api/*
```

Verification commands from `server/`:

```sh
npm run format:check
npm run lint
npm test               # runs offline HTTP & DB tests against empty DATABASE_URL
npm run reminders      # dispatches due reminder emails via SMTP using APP_NOW
```

## 3. Demo accounts

All 7 accounts are seeded idempotently by `npm run seed` with `bcryptjs`-hashed passwords:

| ID | Name | Email | Password | Role | Staff Kinds |
| --- | --- | --- | --- | --- | --- |
| `u-linh` | Linh | `linh@gradstudio.test` | `linh-demo` | `customer` | — |
| `u-customer2` | Khách hàng 2 | `customer2@gradstudio.test` | `customer2-demo` | `customer` | — |
| `u-thao` | Thảo | `thao@gradstudio.test` | `thao-demo` | `admin` | — |
| `u-mai` | Mai | `mai@gradstudio.test` | `mai-demo` | `staff` | `MAKEUP` |
| `u-tuan` | Tuấn | `tuan@gradstudio.test` | `tuan-demo` | `staff` | `SHOOT` |
| `u-staff3` | Nhân viên 3 | `staff3@gradstudio.test` | `staff3-demo` | `staff` | `SHOOT` |
| `u-superadmin` | Superadmin | `superadmin@gradstudio.test` | `superadmin-demo` | `superadmin` | — |

## 4. Data model

PostgreSQL 17 schema in [`server/sql/schema.sql`](server/sql/schema.sql) defines **18 tables**:

- **Users & resources:** `users`, `rooms`, `staff_busy_slots`, `studio_settings`
- **Catalogue:** `catalog_services`, `catalog_packages`, `catalog_extras`
- **Consultation & scheduling:** `conversations`, `conversation_messages`, `proposals`
- **Bookings & segments:** `bookings`, `booking_segments` (normalized per-segment rows with `segment_index`, `kind`, half-open `[start_at, end_at)`, `staff_id`, `room_id`)
- **Fulfilment & delivery:** `payments`, `jobs` (with `segment_index` and `active` flag), `reminders` (with `suppressed` flag), `previews`, `photo_selections`
- **ID allocation:** `id_counters` (atomic sequential IDs via `nextId`, seeded so the first new conversation is `conv-1024`, first proposal `prop-1`, first booking `GS-1024`)

## 5. Rules and checks

| Code | Rule / Security Requirement | Enforcement & Verification |
| --- | --- | --- |
| `R1` | Staff/room availability & half-open intervals; `PENDING_DEPOSIT` does not hold resources | `availability.service.js` (`checkAvailability`), `scheduling-bookings.test.js` |
| `R2` | Booking requires customer `ACCEPTED` proposal (`409 AGREEMENT_REQUIRED`) | `bookings.service.js` (`createBooking`), `scheduling-bookings.test.js` |
| `R3` | Server-side pricing (`total = package + non-included extras`, `deposit = Math.round(total * 0.30)`, `balance = total - deposit`) | `bookings.service.js` (`createBooking`), `scheduling-bookings.test.js` |
| `R4` | Deposit payment re-checks availability inside DB transaction before `CONFIRMED` | `payments.service.js`, `payments-gallery-delivery.test.js` |
| `R5` | Photo selection capped at `booking.photo_limit` (30 vs 31 previews on `GS-1023`) | `gallery.service.js`, `payments-gallery-delivery.test.js` |
| `R6` | Balance payment (70%) + final link required before `POST /api/bookings/:bookingId/receive` (`409`) | `delivery.service.js`, `payments-gallery-delivery.test.js` |
| `R7` | Reschedule/cancel allowed only on `PENDING_DEPOSIT` / `CONFIRMED`; updates/deactivates jobs & reminders | `bookings.service.js` (`rescheduleBooking`, `cancelBooking`), `scheduling-bookings.test.js` |
| `R8` | Payment gateway return/result verified via sandbox signature/API; blocks forgery & replay | `payments.service.js`, `payments-gallery-delivery.test.js` |
| `R9` | `npm run reminders` sends due emails via SMTP (using `APP_NOW`), avoids duplicates & cancelled bookings | `reminders.service.js`, `send-reminders.js`, `auth-security-reminders.test.js` |
| `S1` | Parameterized SQL (`$1, $2`) & strict allowlists; no string concatenation | All DB queries across `server/src/`, `auth-security-reminders.test.js` |
| `S2` | No secrets in Git; `env.js` fails fast when `JWT_SECRET` or `DATABASE_URL` is missing | `server/src/config/env.js`, `auth-security-reminders.test.js` |
| `S3` | Strict CORS allowlist (`CORS_ORIGIN`); no wildcard `*` or untrusted origin reflection | `server/src/middleware/cors.js`, `auth-security-reminders.test.js` |
| `S4` | `HS256` JWT (`exp <= 24h`), `requireRole`, ownership checks (`404`/`403`), `finalFileUrl: null` until `PAID` | `auth.js`, `conversations.service.js`, `bookings.service.js`, `payments-gallery-delivery.test.js` |
| `S5` | Multer `memoryStorage` (5 MiB max), magic-byte validation (JPEG/PNG/WebP), UUID filenames in `UPLOAD_DIR` | `server/src/middleware/upload.js`, `payments-gallery-delivery.test.js` |

## 6. Uploads

- Configured via `UPLOAD_DIR` (defaults to `server/uploads`, excluded from Git and submission zip).
- `npm run seed` generates 31 deterministic 1×1 PNG files (`seed-preview-1023-01.png` .. `seed-preview-1023-31.png`) in `UPLOAD_DIR`.
- New uploads are buffered in memory (`multer.memoryStorage()`, 5 MiB limit), checked for JPEG/PNG/WebP magic bytes, and written to `UPLOAD_DIR` under a generated UUID filename only after validation passes. Files are served privately via authenticated `GET /api/bookings/:bookingId/previews/:previewId/file`.

## 7. Sign-in

- `POST /api/auth/login` verifies credentials with `bcryptjs` and returns identical `401` errors for unknown email vs. wrong password.
- Issues `HS256` JWT signed with `JWT_SECRET` (`exp <= 24h`).
- Protected routes require `Authorization: Bearer <token>` and enforce role/ownership on the server.

## 8. Payments and reminders

- **Payments:** Sandbox gateway configuration is stored in `marking.env` (submitted outside the zip) and documented in `server/.env.example`. *(Sandbox host, test card/account details, and exact gateway verification notes to be finalized in Mốc 3 after `PA4-08` / `PA4-22`.)*
- **Reminders:** Run `npm run reminders` from `server/` (uses `APP_NOW` when configured, e.g. `2026-10-25T12:00:00+07:00`, and delivers via `SMTP_HOST`/`SMTP_PORT` such as Mailpit).

## 9. PO clarifications and assumptions

- Studio operations use `Asia/Ho_Chi_Minh` (`+07:00`) and half-open `[startAt, endAt)` intervals.
- `GET /api/resources` includes seeded `u-staff3` (`Nhân viên 3`, `["SHOOT"]`) alongside `u-mai` and `u-tuan`.
- Each `docs/api/*.md` contract file runs standalone on a fresh seed (`stop server -> npm run seed -> npm start`).

## 10. Not done

- Payment gateway, gallery/jobs/delivery routes (`PA4-18`), full client 401/return-URL updates (`PA4-20`), and final `contract-check.mjs` / clean-clone E2E verification (`PA4-21`, `PA4-23`) are tracked in the remaining PA#4 milestones.
