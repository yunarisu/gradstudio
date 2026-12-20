# PA#4 brief

Prompts used for PA#4 in chronological order. Earlier PA#2 and PA#3 prompts are preserved in Git history.

## 2026-12-16 — Milestone 1A: Server foundation, PostgreSQL 17 schema/seed, middleware, stub routers, test helpers, and contracts (Tài)

```text
Work on the current branch `tasks/pa4-tai-server-foundation` to complete PA#4 Milestone 1A (`PA4-01` through `PA4-05`). Keep changes strictly within Tài's Milestone 1A scope (do not modify `client/`, `mock/`, `.github/`, or teammates' `docs/api/` files) and do not run `git commit` or `git push`.

## References and constraints
- Read `AGENTS.md`, `docs/api/README.md`, and my owned contracts `docs/api/{01-catalog,02-auth,07-admin-accounts,08-settings,10-reminders}.md`.
- Enforce PA#4 rules `R1`–`R9` and security flaws `S1`–`S5` as server constraints: parameterized `$1, $2` SQL queries only and allowlisted sort/filter columns (`S1`), no real or fallback secrets in code/git and fail fast if `JWT_SECRET` or `DATABASE_URL` is missing (`S2`), strict `CORS_ORIGIN` allowlist without `*` or origin reflection (`S3`), `HS256` JWT (`exp <= 24h`) with server-side role/ownership enforcement (`S4`), and 5 MiB memory upload magic-byte validation (`S5`, implemented in Milestone 1B).
- Workflow order for feature implementation: write real HTTP tests first, observe them failing red, commit tests before implementation, and never change a test, contract, or seed to make something pass — stop and say so; verify `git diff -- server/test` after each turn. Commit `## Changes` contract updates before implementing code.

## Stack, environment, and Milestone 1A deliverables
1. **`PA4-01` (`server/` scaffold & Biome):** Create `server/package.json` (`"type": "module"`, `express`, `pg`, `jsonwebtoken`, `bcryptjs`, `multer`, `nodemailer`, `dotenv`; devDep `@biomejs/biome` `2.6.9`; scripts `start`, `dev`, `seed`, `reminders`, `test`, `format:check: "biome format ."`, `lint: "biome lint --error-on-warnings ."`). Add `server/biome.json`, `server/.gitignore` (`node_modules/`, `.env`, `uploads/`, `*.log`), `server/.env.example` (`PORT`, `DATABASE_URL`, `JWT_SECRET`, `CORS_ORIGIN`, `UPLOAD_DIR`, `APP_NOW=2026-10-25T12:00:00+07:00`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM`, `PAYMENT_PROVIDER`, `PAYMENT_RETURN_URL`), and `server/package-lock.json`. Never add any dependency with an install script (`npm ci --ignore-scripts` must pass).
2. **`PA4-02` (PostgreSQL 17 schema & idempotent seed):** Create `server/sql/schema.sql` (18 tables: `users`, `rooms`, `staff_busy_slots`, `studio_settings`, `catalog_*`, `conversations`, `conversation_messages`, `proposals`, `bookings`, `booking_segments` + indexes, `payments`, `jobs` with `segment_index`, `reminders`, `previews`, `photo_selections`, `id_counters`), `server/src/db/pool.js`, `server/src/db/counters.js`, and idempotent `server/src/db/seed.js` (`bcryptjs` hashes for all 7 demo accounts including `u-staff3`, catalog, `room-b`, Mai busy slot 08:00–12:00 on 2026-10-24, settings, `conv-1023`, `GS-1021` PAID, `GS-1022`, `GS-1023` with `job-1023` and `rem-1023`, counters, and 31 valid 1×1 PNG files written to `UPLOAD_DIR`).
3. **`PA4-03` (Express core & 31 stub routes):** Create `server/src/config/env.js` (only module reading `process.env`; fail fast without `JWT_SECRET` or `DATABASE_URL`), `server/src/utils/{errors,clock,mailer}.js`, `server/src/middleware/{auth,cors,validate,errorHandler}.js` (malformed JSON -> `400 VALIDATION_ERROR`, shared `{"error":{"code","message","fields"}}` without stack traces), 13 stub routers covering all 31 endpoints (`501 NOT_IMPLEMENTED`), `server/src/app.js`, `server/src/index.js`, and placeholder `server/src/scripts/send-reminders.js`.
4. **`PA4-04` (Test helper):** Create `server/test/helpers/db.js` with `resetEmptyDb()`, `runSeed()`, `startTestServer()`, `mintJwt()`, and parameterized SQL fixture helpers for offline empty-DB tests.
5. **`PA4-05` (Contracts & rules):** Update `AGENTS.md` with the `server/` stack, verification commands, and PA#4 never-list; update `docs/api/{02-auth,07-admin-accounts,10-reminders}.md` (using seeded `rem-1023` for `10-reminders.md`) with `## Changes`.

## Verification ("done" criteria)
Check zero install scripts in `server/package-lock.json`, run `rm -rf node_modules && npm ci --ignore-scripts`, `npm run format:check`, `npm run lint`, `node --check`, fail-fast startup without `JWT_SECRET`, all 31 stub endpoints + CORS + malformed JSON checks, and (once PostgreSQL 17 is running) idempotent `npm run seed`, empty-DB `npm test`, `BACKEND.md` checks, and per-file fresh-seed `contract-check.mjs`.
```

## 2026-12-17 — Milestone 1B (Thái Hoàng — 24120316)

The seven prompts below are copied from the available conversation in chronological order. They retain their original language. Prompt 4 was interrupted before any edit; prompt 6 completed that documentation request. User-reported manual baseline and sandbox work is distinguished from Codex verification in AI-LOG.md.

Missing original prompts requiring manual insertion: PostgreSQL 17 Docker setup/baseline and seed verification; local marking.env setup and live 2C2P investigation of both invoices; the original ChatGPT review that identified the three adapter defects. Their exact text is unavailable in this conversation and is not reconstructed here. The observed 2002 response and the subsequent Codex reproduction/fix prompt are available below. No credentials or checkout tokens are retained.

### 1. Fresh-seed contract preparation

```text
# PA4 — Milestone 1B: API contract fresh-seed preparation (Thái Hoàng — 24120316)
Read AGENTS.md, server/sql/schema.sql, server/src/db/seed.js, docs/api/README.md, contract-check.mjs and the relevant existing API contracts before editing.

The baseline is main commit aa7eec5, containing Tài's merged server foundation.

## Scope
Only modify these four files:

- docs/api/09-payments.md
- docs/api/11-jobs.md
- docs/api/12-gallery.md
- docs/api/14-delivery.md
Do not modify any backend implementation, tests, seed data, schema, mock server, frontend, dependencies, or teammates' contracts.

## Requirements

1. **09-payments.md**

- Make all executable examples independent of other contract files.
- Create conv-1024, prop-1, accept the proposal, and create GS-1024 through the existing API contracts.
- Preserve the actual booking amounts: total 1,800,000 VND, deposit 540,000 VND, balance 1,260,000 VND.
- Replace PA3 mock checkout descriptions with real sandbox payment requirements.
- Remove executable examples that use demo payment tokens to settle a payment successfully or unsuccessfully.
- Add an executable forged-result example expecting 400 INVALID_PAYMENT_RESULT.
- Document the required gateway verification, amount checks, cancellation, failure, and replay behavior.
- Use the contract checker's supported wildcard for a dynamic checkoutUrl where necessary.
- The final payment provider is not yet confirmed. Keep provider-specific instructions pending instead of inventing credentials or verified transactions.
2. **11-jobs.md**

- Use the actual seeded job-1023 belonging to GS-1023 and u-tuan.
- Match the seeded startAt, endAt, location and status values.
- Preserve the existing endpoint and response contracts.
- Document staff ownership restrictions, including staff3.
3. **12-gallery.md**

- Use GS-1023 instead of GS-1024.
- Account for the 31 seeded previews and any newly uploaded image.
- Preserve valid upload, preview listing, binary file access and selection examples.
- Document the 5 MiB limit, JPEG/PNG/WebP magic-byte validation, private image access, UUID storage filenames, and selection limits.
- Remove the old balance payment examples using demo-pay-3-succeeded.
- Do not introduce fabricated successful payment results.
4. **14-delivery.md**

- Use seeded GS-1021, which is CONFIRMED and PAID.
- First attach the final file URL through the existing admin endpoint, then call POST /api/bookings/GS-1021/receive as Linh.
- Match the actual seed, including conversationId being null and the single SHOOT segment.
- Preserve the completion and replay semantics.

## Verification

- Add a dated 2026-12-17 entry under the existing Changes section in every modified contract.
- Validate request/response example syntax against contract-check.mjs.
- Verify each file can start from a fresh seed without depending on another contract file.
- Do not claim runtime API checks passed: the backend routers are currently stubs.
- Report any contract ambiguity or cross-member dependency instead of silently changing another member's file.
- Show the changed files, a summary of changes, and remaining blockers.
Do not commit or push. Stop for my review after completing these four documentation files.
```

### 2. Secure upload middleware implementation

```text
# PA4-09 — Secure upload middleware (Milestone 1B)
Implement the secure upload middleware for Thái Hoàng (24120316).

Read AGENTS.md, server/src/config/env.js, server/src/utils/errors.js, server/src/middleware/errorHandler.js, server/src/routes/gallery.routes.js, and docs/api/12-gallery.md.

## Scope
Create only `server/src/middleware/upload.js`.

Do not modify app.js, schema.sql, seed.js, env.js, errorHandler.js, routes, services, package.json, package-lock.json, frontend, or existing tests. Do not commit or push.

## Requirements

- Use the existing multer dependency with memoryStorage().
- Accept exactly one multipart field named file.
- Enforce a maximum file size of 5 * 1024 * 1024 bytes.
- Reject missing or empty files with 400 VALIDATION_ERROR and an appropriate fields.file message.
- Validate the actual Buffer magic bytes:

- JPEG: FF D8 FF
- PNG: 89 50 4E 47 0D 0A 1A 0A
- WebP: RIFF at bytes 0–3 and WEBP at bytes 8–11.
- Reject unsupported content and MIME mismatches. Never rely on filename extensions or client MIME type alone.
- Map unsupported multipart fields and malformed upload errors into the project's existing error envelope. Preserve LIMIT_FILE_SIZE handling by the existing centralized error handler.
- Generate safe storage filenames with crypto.randomUUID() and the validated extension.
- Use env.uploadDir and safe filesystem operations.
- Never use a client-supplied filename as a filesystem path.
- Separate parsing/validation from persistence, so the future gallery service can verify staff assignment and booking authorization before writing a file.
- Return sufficient metadata for the future previews table: storageKey, mimeType and sizeBytes.
- Never write rejected files to disk.

## Verification
Use temporary isolated storage and noncommitted diagnostic checks to verify:

1. Valid JPEG, PNG and WebP magic bytes.
2. HTML renamed to .jpg is rejected.
3. Empty or missing file is rejected.
4. File larger than 5 MiB is rejected.
5. Filename ../../index.js cannot control the stored path.
6. Invalid uploads leave storage unchanged.
7. Valid stored files use UUID-based filenames.
Run syntax checking, Biome format checking, lint and git diff checks.

Do not claim the complete S5 HTTP endpoint passes: the gallery route is still a stub. The formal business HTTP tests will be written and committed red in Milestone 2.

Stop after implementing and verifying the middleware. Report the exported functions, actual test results, changed files and any remaining limitations.
```

### 3. Isolated upload re-verification

```text
Review and verify the existing server/src/middleware/upload.js without modifying any tracked files.

Use an isolated temporary directory for UPLOAD_DIR and an ephemeral Express test server wired to parseUpload, persistUpload and the existing errorHandler.

Run actual assertions for:

1. Valid JPEG, PNG and WebP signature fixtures.
2. HTML disguised as a JPEG returns 400 VALIDATION_ERROR.
3. Missing and empty files return 400.
4. MIME mismatch returns 400.
5. Exactly 5 MiB is accepted.
6. A file larger than 5 MiB returns 413.
7. Unexpected multipart field returns 400.
8. A filename such as ../../index.js cannot control the storage path.
9. Stored filenames match the UUID format.
10. Rejected files cause no changes in the temporary storage directory.
11. Returned metadata matches the stored bytes.
Delete only the isolated temporary test directory after verification.

Do not modify upload.js, add permanent tests, commit or push. If a test fails, report the exact failure and stop.

Return a PASS/FAIL table with actual evidence and git status. Do not claim the real gallery endpoint or S4 is implemented.
```

### 4. Initial provider-finalization request (interrupted)

```text
Update only docs/api/09-payments.md.

Finalize 2C2P Sandbox API 4.5 as the selected gateway. Document hosted checkout via paymentToken and server-side verification via paymentInquiry using HS256 JWT signatures.

Explain that authenticated server-to-server inquiry is authoritative, unsigned browser return data must never be trusted, and the merchant, invoice number, currency, amount and transaction status must match the server-owned payment attempt.

Use a unique provider invoice number per attempt, including across fresh database seeds.

Preserve the existing GradStudio API request and response shapes. Do not invent successful transaction results or restore demo payment tokens.

Record the actual current evidence: Payment Token creation and response signature verification succeeded; live Payment Inquiry returned 2002 Transaction not found. Real sandbox settlement remains unverified.

Add a dated Changes entry. Do not modify implementation files, tests or teammates' files. Do not commit or push.
```

### 5. Sandbox gateway adapter implementation

```text
# PA4 — 2C2P Sandbox Gateway Adapter (Milestone 1B)
Read AGENTS.md, docs/api/09-payments.md, server/src/config/env.js, server/src/utils/errors.js and server/sql/schema.sql.

Create only server/src/utils/paymentGateway.js.

Use these official 2C2P API references:

- [https://developer.2c2p.com/docs/api-payment-token](https://developer.2c2p.com/docs/api-payment-token)
- [https://developer.2c2p.com/docs/api-payment-inquiry](https://developer.2c2p.com/docs/api-payment-inquiry)
- [https://developer.2c2p.com/docs/api-payment-token-request-parameter](https://developer.2c2p.com/docs/api-payment-token-request-parameter)
- [https://developer.2c2p.com/docs/api-payment-inquiry-request-parameter](https://developer.2c2p.com/docs/api-payment-inquiry-request-parameter)
- [https://developer.2c2p.com/docs/response-code-payment](https://developer.2c2p.com/docs/response-code-payment)

## Adapter design
Implement a configurable gateway adapter using the existing jsonwebtoken library and native fetch.

Accept explicit configuration and injectable fetch for offline testing. Do not access process.env directly. Do not modify env.js or .env.example, which belong to Tài.

Support:

1. createCheckout

- Accept server-owned amount, booking/payment identifiers, a unique provider invoice number and return URL.
- Require valid positive integer VND amounts.
- Sign the 2C2P request using JWT HS256.
- Send it to the official sandbox paymentToken endpoint.
- Verify the signature and algorithm of the response.
- Require a successful gateway response and a valid HTTPS sandbox hosted checkout URL.
- Return the normalized checkout URL and provider invoice reference.
2. inquirePayment

- Query the official sandbox paymentInquiry endpoint using the trusted provider invoice reference.
- Verify the returned JWT signature with HS256 only.
- Verify merchantID, invoiceNo, amount, currencyCode and transaction response code before reporting success.
- Map pending, cancellation, failure and unknown statuses without incorrectly reporting settlement success.
- Explicitly handle 2002 Transaction not found as an unconfirmed result.
- Handle timeouts, network failures, malformed responses and signature failures safely.

## Security constraints

- Sandbox only; reject production gateway URLs.
- No hardcoded credentials, fallback secrets or logging of payment tokens.
- Never trust unsigned browser result data as proof of payment.
- Do not implement a fake successful payment fallback.
- Do not add dependencies.
- Do not update booking, jobs, reminders or PostgreSQL records. Those belong to the payment service in Milestone 2.
- Do not edit existing tests, routes, services, schema or teammates' files.

## Verification
Run temporary offline diagnostic checks with injected fetch responses to verify valid signed gateway responses, tampered signatures, mismatched amount/invoice/merchant/currency, missing payloads, timeouts and response code 2002.

Clearly distinguish simulated adapter checks from a real sandbox payment. The actual sandbox settlement is currently blocked by 2002 and must remain unverified.

Run syntax, Biome format, lint and git diff checks.

Do not commit or push. Return exported functions, test results, changed files and remaining integration requirements.
```

### 6. Provider contract finalization

```text
Update only docs/api/09-payments.md before making further implementation changes.

- Finalize 2C2P Sandbox API 4.5 as the selected payment provider.
- Replace the outdated Provider pending paragraph with the selected provider and the hosted checkout / server-side Payment Inquiry workflow.
- Document signed HS256 response verification, trusted provider invoice references, strict merchant/amount/currency checks on successful settlements, and UNCONFIRMED handling for 2002.
- Record actual evidence: sandbox Payment Token creation and signature verification passed, but Payment Inquiry returned 2002 Transaction not found.
- Keep real settlement unverified.
- Fix accidental joined words such as "atomicallyto", "cancellationor" and "remainpending".
- Preserve all endpoint shapes, existing fresh-seed examples and forged-result rejection.
- Add a dated Changes entry.
Do not modify implementation files or tests. Do not commit or push.
```

### 7. Gateway integration regression reproduction and fixes

```text
Review and fix the identified integration defects in server/src/utils/paymentGateway.js only.

Before fixing, reproduce the defects with temporary, noncommitted diagnostic assertions.

## Defect 1: Base URL configuration mismatch
Accept both exact official sandbox API base URLs with and without the trailing slash. Normalize to the canonical sandbox URL internally.

Continue rejecting production URLs, unrelated hosts, embedded credentials, query strings, fragments and unexpected paths.

## Defect 2: Merchant ID configuration mismatch
Use merchantId as the canonical internal configuration property, matching the planned env.payment configuration.

Map it to merchantID in outbound 2C2P API payloads.

## Defect 3: Real 2002 response incorrectly rejected
Add a regression diagnostic using a signed provider response containing:

{"invoiceNo":null,"amount":0,"currencyCode":null,"respCode":"2002","respDesc":"Transaction not found."}

The result must be UNCONFIRMED and must never be treated as SUCCEEDED or a terminal failed payment.

For non-success responses, distinguish missing or known placeholder transaction fields from contradictory populated identity or amount values.

For successful responses, require exact merchantID, invoiceNo, amount and currencyCode matches as before. Never weaken successful settlement verification.

For terminal failure or cancellation, require sufficient trustworthy transaction identity; otherwise return an unconfirmed status.

## Verification
Rerun all 34 existing offline diagnostic groups and the newly added regression scenarios.

Check that:

- The configured sandbox base URL works without a trailing slash.
- merchantId integrates with the agreed configuration.
- The actual observed 2002 response maps to UNCONFIRMED.
- Forged signatures and mismatched successful transaction data remain rejected.
- Existing tracked tests are unchanged.
Run syntax checks, Biome format, lint and git diff checks.

Do not modify env.js, .env.example, schema, routes, services or teammates' files. Do not commit or push. Stop for review and report real results.
```


## 2026-12-18 — Milestone 2: Auth, security, reminders, catalog, admin accounts, and settings (Tài)

### 1. PA4-11 — Red HTTP tests

```text
Work on the current branch `tasks/pa4-tai-auth-security-reminders` to complete PA#4 task `PA4-11` (TDD red HTTP tests for Tài). Do not run `git commit` or `git push`.

## References and scope
- Read `AGENTS.md`, `docs/api/README.md`, `docs/api/{01-catalog,02-auth,07-admin-accounts,08-settings,10-reminders}.md`, `server/sql/schema.sql`, `server/src/app.js`, `server/src/config/env.js`, `server/src/middleware/{auth,cors,validate,errorHandler}.js`, `server/src/scripts/send-reminders.js`, and `server/test/helpers/db.js`.
- Create ONLY `server/test/auth-security-reminders.test.js`. Do not modify any file under `server/src/`, `docs/api/`, `client/`, `mock/`, `.github/`, or teammates' tests (`server/test/scheduling-bookings.test.js`).

## Requirements for `server/test/auth-security-reminders.test.js`
Write real HTTP tests using `node:test`, `node:assert/strict`, `fetch`, and `server/test/helpers/db.js` (`resetEmptyDb()`, `startTestServer()`, SQL fixture helpers, `mintJwt()`). Every test suite must run completely offline against an empty database (`DATABASE_URL`) without relying on external network services or pre-seeded data.

Include both negative security/rule assertions AND positive assertions for every owned endpoint so `501 NOT_IMPLEMENTED` stubs cannot false-pass:
1. **`S1` (Safe SQL & input validation):**
   - Send SQL/NoSQL injection payloads (`' OR '1'='1`, `'; DROP TABLE users; --`, `{"$ne": null}`) to `POST /api/auth/login`, `POST /api/admin-accounts`, and unknown query parameters on owned endpoints; assert none ever return `500` and tables remain intact.
   - Verify malformed JSON and unknown body fields return `400 VALIDATION_ERROR` with the standard `{"error":{"code","message","fields"}}` envelope and no stack trace.
2. **`S2` (Secrets & fail-fast startup):**
   - Spawn `node src/index.js` as a child process with `JWT_SECRET` unset (and separately with `DATABASE_URL` unset); assert the process exits non-zero quickly with a clear error message.
3. **`S3` (Strict CORS):**
   - Send requests with `Origin: http://attacker.example` (including `OPTIONS` preflight); assert `Access-Control-Allow-Origin` is neither `*` nor echoed as `http://attacker.example`.
   - Send a request with the configured allowed `CORS_ORIGIN`; assert `Access-Control-Allow-Origin` matches it cleanly.
4. **`S4` (Auth, JWT, role & ownership enforcement) + owned endpoints (`01`, `02`, `07`, `08`, `10`):**
   - `GET /api/catalog`: public `200` returning ordered `services[]` with `packages[]`, `extras[]`, `sampleImages[]`, and `reviews[]`.
   - `POST /api/auth/login`: valid credentials return `200` with `HS256` JWT (`exp - iat <= 86400`) and `{id, name, email, role}` (never `passwordHash`/`password_hash`); wrong password and unknown email return the exact same `401 INVALID_CREDENTIALS`.
   - Reject missing Bearer token, wrong-secret token, `alg: none` token, expired token, and tampered payload token with `401 UNAUTHENTICATED` on protected endpoints.
   - `GET/POST /api/admin-accounts`: `superadmin` succeeds (`200` list in creation order; `201` creates `admin` with hashed password that can immediately log in via `POST /api/auth/login`, duplicate email -> `409 EMAIL_IN_USE`, client-supplied `role: "superadmin"` is rejected or forced to `admin`); non-superadmin (`admin`, `customer`, `staff`) receives `403 FORBIDDEN`.
   - `GET/PUT /api/settings`: `superadmin` reads and updates valid `{openingTime, closingTime, reminderLeadHours}`; invalid time order (`openingTime >= closingTime`) or out-of-range `reminderLeadHours` returns `400 VALIDATION_ERROR`; non-superadmin receives `403 FORBIDDEN`.
   - `GET /api/reminders`: authenticated `customer` receives only their own non-suppressed reminders sorted by `dueAt ASC`; another customer (`customer2`) does not see Linh's reminders; non-customer (`admin`, `staff`, `superadmin`) receives `403 FORBIDDEN`.
5. **`R9` (SMTP reminder dispatch & idempotency):**
   - Spin up an ephemeral in-process loopback SMTP listener (`node:net` on `127.0.0.1:0`) inside the test and run `node src/scripts/send-reminders.js` with `SMTP_HOST=127.0.0.1`, `SMTP_PORT=<ephemeral port>`, and `APP_NOW=2026-10-25T12:00:00+07:00`.
   - Seed fixtures directly in SQL: (a) a due `CONFIRMED` booking reminder (`PENDING`, `suppressed=FALSE`, `due_at <= APP_NOW`), (b) a future reminder (`due_at > APP_NOW`), (c) a `CANCELLED` booking reminder, and (d) a `suppressed=TRUE` reminder.
   - Assert the first run sends exactly 1 email containing the booking ID, time, and location, and updates the DB row to `email_status = 'SENT'` with non-null `sent_at`.
   - Assert running `send-reminders.js` a second time sends 0 additional emails (no duplicate sends) and cancelled/suppressed/future reminders are never sent.

## Verification
- Run `npm run format:check`, `npm run lint`, and `node --test test/auth-security-reminders.test.js` from `server/`.
- Observe and report the expected RED test failures against the current `501` stubs and placeholder `send-reminders.js`.
- Stop after writing and verifying the red test file so I can review and commit the red tests before any implementation starts.
```

### 2. PA4-14 — Reminders API, shared helpers, and SMTP dispatcher

```text
Work on the current branch `tasks/pa4-tai-auth-security-reminders` to complete PA#4 task `PA4-14` (Reminders API, shared reminder helpers for R4/R7, and SMTP reminder dispatcher). Do not run `git commit` or `git push`.

## References and strict scope
- Read `AGENTS.md`, `docs/api/10-reminders.md`, `server/sql/schema.sql`, `server/src/config/env.js`, `server/src/db/{pool,counters}.js`, `server/src/utils/{clock,errors,mailer}.js`, `server/src/middleware/{auth,validate}.js`, `server/src/services/bookings.service.js`, and `server/test/auth-security-reminders.test.js`.
- Modify/create ONLY:
  - `server/src/services/reminders.service.js`
  - `server/src/routes/reminders.routes.js`
  - `server/src/scripts/send-reminders.js`
- NEVER edit `server/test/`, `server/src/app.js`, `server/sql/schema.sql`, `docs/api/`, or any teammate's files.

## Implementation requirements
1. **`server/src/services/reminders.service.js`:**
   - Use parameterized `$1, $2` SQL queries exclusively (`S1`), formatting timestamps with `toStudioIso()` from `src/utils/clock.js`.
   - `listRemindersForCustomer(customerId)`: return `{ items }` of reminders where `customer_id = $1 AND suppressed = FALSE`, ordered by `due_at ASC`, each shaped `{ id, bookingId, dueAt, channels, emailStatus }`.
   - Export transaction-friendly shared helpers accepting `dbClient`:
     - `createReminderForBooking(dbClient, booking)`: load `reminder_lead_hours` from `studio_settings` (default `24` if absent), compute `dueAt = earliest(segment.startAt) - reminder_lead_hours`, allocate ID via `nextId(dbClient, 'rem', 'rem-')`, and insert a reminder with `channels = ['ACCOUNT', 'EMAIL']`, `email_status = 'PENDING'`, `suppressed = FALSE` (idempotent if an active reminder for that booking already exists).
     - `syncReminderOnReschedule(dbClient, bookingOrId, segments = null)`: support BOTH `(dbClient, bookingObj)` and `(dbClient, bookingId, normalizedSegments)` (the latter is how `bookings.service.js` currently invokes it). Recompute `dueAt` from the earliest segment minus `reminder_lead_hours` and update active `PENDING` reminders for that booking.
     - `suppressReminders(dbClient, bookingId)`: set `suppressed = TRUE` for reminders belonging to `bookingId`.
   - `dispatchDueReminders({ sendMailFn = sendMail, now = getNow() } = {})`: query reminders where `r.suppressed = FALSE`, `r.email_status = 'PENDING'`, `r.due_at <= $1`, and `b.status = 'CONFIRMED'`, joined with `users` (recipient email/name), `bookings`, and earliest/all `booking_segments` + `rooms` (fallback location `'Tại studio'` when `room_id IS NULL`). Send an email containing the booking ID, formatted studio time (`+07:00`), and location; on success update `email_status = 'SENT'`, `sent_at = $2`; on send error mark `email_status = 'FAILED'` without crashing the whole batch.
2. **`server/src/routes/reminders.routes.js`:**
   - Implement `GET /api/reminders` guarded by `authenticate`, `requireRole('customer')`, and `rejectExtraQueryParams([])`.
3. **`server/src/scripts/send-reminders.js`:**
   - Run `dispatchDueReminders()` using `getNow()` (`APP_NOW`) and `sendMail`, print a concise summary of processed/sent/failed counts, and always close the pool in `finally`.

## Verification
- From `server/`, run:
  - `npm run format:check`
  - `npm run lint`
  - `node --test test/scheduling-bookings.test.js` (must stay 100% green now that `bookings.service.js` dynamically loads `reminders.service.js`)
  - `node --test test/auth-security-reminders.test.js` (confirm `R9` and `GET /api/reminders` tests pass; remaining unimplemented endpoints stay red)
- Run `git diff -- server/test` and confirm it is completely empty.
- Stop and report exact command results and changed files.
```

### 3. PA4-16 — Catalog, auth, admin accounts, and settings APIs

```text
Work on the current branch `tasks/pa4-tai-auth-security-reminders` to complete PA#4 task `PA4-16` (Catalog, Auth, Admin Accounts, and Studio Settings APIs so all of `server/test/auth-security-reminders.test.js` passes). Do not run `git commit` or `git push`.

## References and strict scope
- Read `AGENTS.md`, `docs/api/{01-catalog,02-auth,07-admin-accounts,08-settings}.md`, `server/sql/schema.sql`, `server/src/db/{pool,counters}.js`, `server/src/middleware/{auth,validate}.js`, `server/src/utils/errors.js`, and `server/test/auth-security-reminders.test.js`.
- Create/modify ONLY:
  - `server/src/services/{catalog,auth,adminAccounts,settings}.service.js`
  - `server/src/routes/{catalog,auth,adminAccounts,settings}.routes.js`
- NEVER edit `server/test/`, `server/src/app.js`, `server/sql/schema.sql`, `docs/api/`, or teammates' files.

## Implementation requirements
Use parameterized `$1, $2` SQL queries exclusively (`S1`) and reuse `validate.js`, `auth.js`, and `errors.js` helpers:
1. **`01-catalog` (`GET /api/catalog`, Public):**
   - Reject extra query params (`rejectExtraQueryParams([])`).
   - Query `catalog_services`, `catalog_packages`, and `catalog_extras` ordered by `sort_order ASC` and return `{ services }` matching `docs/api/01-catalog.md` (`id`, `name`, `summary`, `packages[]` with `durationMinutes`, `photoLimit`, `includedExtraIds`, `extras[]`, `sampleImages[]`, `reviews[]`).
2. **`02-auth` (`POST /api/auth/login`, Public):**
   - Validate JSON body object with strict allowed keys `['email', 'password']`; validate `email` (1–254 chars, valid email, trimmed & lowercased) and `password` (string 1–128 chars, do not trim). Invalid fields -> `400 VALIDATION_ERROR`.
   - Look up user by lowercase email, verify password with `bcryptjs.compare`. For BOTH unknown email and wrong password, return the exact same `401 INVALID_CREDENTIALS`.
   - On success, issue `HS256` JWT (`exp <= 24h`) via `signToken(user)` and return `{ token, user: { id, name, email, role } }` (never expose `password_hash`).
3. **`07-admin-accounts` (`GET /api/admin-accounts`, `POST /api/admin-accounts`, `superadmin` only):**
   - Guard both routes with `authenticate`, `requireRole('superadmin')`, and `rejectExtraQueryParams([])`.
   - `GET`: return `{ items }` of users where `role = 'admin'` ordered by `sort_order ASC, created_at ASC, id ASC`, shaped `{ id, name, email, role }`.
   - `POST`: validate body object with allowed keys `['name', 'email', 'password']` (reject any `role` or unknown field with `400 VALIDATION_ERROR`), `name` trimmed 1–80 chars, valid lowercase `email` (<= 254 chars), `password` 8–128 chars. Always insert `role = 'admin'`, allocate ID via `nextId(client, 'admin', 'u-admin')`, hash password with `bcryptjs.hash`, map duplicate email (`23505` or pre-check) to `409 EMAIL_IN_USE`, and return `201` `{ user }`.
4. **`08-settings` (`GET /api/settings`, `PUT /api/settings`, `superadmin` only):**
   - Guard both routes with `authenticate`, `requireRole('superadmin')`, and `rejectExtraQueryParams([])`.
   - `GET`: read `studio_settings` (`id = 1`) and return `{ settings: { openingTime, closingTime, reminderLeadHours } }`.
   - `PUT`: validate allowed keys `['openingTime', 'closingTime', 'reminderLeadHours']`, `HH:mm` format with `openingTime < closingTime`, and integer `reminderLeadHours` in `1..168`; invalid input -> `400 VALIDATION_ERROR`. Upsert `studio_settings (id = 1)` and return `200` `{ settings }`.

## Verification
- From `server/`, run:
  - `npm run format:check`
  - `npm run lint`
  - `npm test` (both `auth-security-reminders.test.js` and `scheduling-bookings.test.js` must pass 100% offline on an empty DB)
- Run `git diff -- server/test` and confirm zero modifications to any test file.
- Run fresh-seed contract checks (`npm run seed`, start server, and run `node contract-check.mjs --repo . --base http://localhost:3001 --only <file>`) for `01-catalog.md`, `02-auth.md`, `07-admin-accounts.md`, `08-settings.md`, and `10-reminders.md` (with fresh `npm run seed` + restart before each file), and report exact results.
```


## 2026-12-19 — Milestone 2: Server & Client CI workflow (Tài)

### 1. PA4-19 — Expand GitHub Actions CI for `client/` and `server/`

```text
Work on the current branch `tasks/pa4-tai-ci` to complete PA#4 task `PA4-19` (expand GitHub Actions CI to run formatting, lint, and tests for both `client/` and `server/`). Do not run `git commit` or `git push`.

## References and strict scope
- Read `AGENTS.md`, `.github/workflows/ci.yml`, `client/package.json`, `server/package.json`, `server/.env.example`, `server/src/config/env.js`, and `server/test/helpers/db.js`.
- Modify ONLY:
  - `.github/workflows/ci.yml`
  - `brief.md` (append this prompt verbatim under a dated `2026-12-19` section)
  - `AI-LOG.md` (append a dated `2026-12-19` entry under `## PA#4` documenting actual changes and verified command outputs)
- NEVER edit `server/test/`, `server/src/`, `client/`, `docs/api/`, `mock/`, or teammates' files.

## Requirements for `.github/workflows/ci.yml`
1. Rename the workflow from `Client CI` to `CI`, keeping `pull_request` and `push` triggers on `main` and `permissions: contents: read`.
2. Preserve the existing `client` job (`Client quality checks` running `npm ci`, `npm run format:check`, `npm run lint`, and `npm run test:ci` under `client/`), removing the outdated PA#3 handoff comment.
3. Add a `server` job (`Server quality checks`) running on `ubuntu-latest` (`timeout-minutes: 15`, `working-directory: server`) with:
   - A `postgres:17` service container exposing port `5432` with a `pg_isready` health check (`POSTGRES_USER=postgres`, `POSTGRES_PASSWORD=postgres`, `POSTGRES_DB=gradstudio_test`).
   - CI-only non-production environment variables matching `server/src/config/env.js` (`DATABASE_URL`, test-only `JWT_SECRET`, `CORS_ORIGIN=http://localhost:4173`, `UPLOAD_DIR=./uploads`, `APP_NOW=2026-10-25T12:00:00+07:00`, `SMTP_HOST=127.0.0.1`, `SMTP_PORT=1025`, `MAIL_FROM=no-reply@gradstudio.test`).
   - Node.js `22` via `actions/setup-node@v7` with npm cache keyed on `server/package-lock.json`.
   - Dependency installation using `npm ci --ignore-scripts` (matching the PA#4 grading constraint).
   - Sequential quality gates matching `AGENTS.md`: `npm run format:check`, `npm run lint`, and `npm test` (gated on install success).

## Verification
- Validate `.github/workflows/ci.yml` YAML syntax and confirm no real secrets are committed.
- Run the exact CI commands locally:
  - From `client/`: `npm run format:check`, `npm run lint`, `npm run test:ci`.
  - From `server/`: `npm run format:check`, `npm run lint`, and `npm test` (report accurately if PostgreSQL is unreachable in the local sandbox).
- Confirm `git diff -- server/test` is empty and only `.github/workflows/ci.yml`, `brief.md`, and `AI-LOG.md` are modified.
```


## 2026-12-20 — Fix CI Server quality checks DB guard (Tài)

### 1. Allow `/gradstudio_test` in the 5 payment/gallery test DB guards

```text
Work on the current branch `tasks/pa4-hoang-payments-gallery-delivery` to fix the CI `Server quality checks` failure where 5 payment/gallery test files reject the CI PostgreSQL test database name `/gradstudio_test`. Do not run `git commit` or `git push`.

## Root cause
- `.github/workflows/ci.yml` provisions a disposable PostgreSQL 17 test database named `gradstudio_test` (`DATABASE_URL=postgres://postgres:postgres@127.0.0.1:5432/gradstudio_test`).
- Five test files on this branch currently enforce `assert.match(databaseUrl.pathname, /^\/gradstudio_http_red_test_[a-z0-9_]+$/)` at module load time, causing all 5 files to fail with `ERR_ASSERTION` before any test case executes on CI.

## Strict scope
- Modify ONLY:
  - `server/test/gallery-commit-recovery.test.js`
  - `server/test/payments-checkout-recovery.test.js`
  - `server/test/payments-gallery-delivery.test.js`
  - `server/test/payments-inquiry-outcomes.test.js`
  - `server/test/payments-reconciliation.test.js`
  - `brief.md` (append this prompt verbatim under a dated `2026-12-20` section)
  - `AI-LOG.md` (append a dated `2026-12-20` entry under `## PA#4` documenting the fix and actual verified command outputs)
- NEVER edit `.github/workflows/ci.yml`, `server/src/`, `server/test/auth-security-reminders.test.js`, `server/test/scheduling-bookings.test.js`, `client/`, `mock/`, or `docs/api/`.

## Requirements
1. In each of the 5 test files listed above, update ONLY the `databaseUrl.pathname` safety-guard regex from:
   `assert.match(databaseUrl.pathname, /^\/gradstudio_http_red_test_[a-z0-9_]+$/);`
   to:
   `assert.match(databaseUrl.pathname, /^\/gradstudio_(?:test|http_red_test_[a-z0-9_]+)$/);`
2. Keep the localhost/127.0.0.1 hostname guard intact and continue refusing normal application databases (such as `/gradstudio`).
3. Do NOT weaken, skip, or alter any test cases, fixtures, or behavioral assertions in any test file.

## Verification
- From `server/`, run:
  - `npm run format:check`
  - `npm run lint`
  - `npm test` with `DATABASE_URL` pointing to a disposable local `gradstudio_test` database (or report accurately if PostgreSQL is unreachable locally).
- Inspect `git diff -- server/test` to confirm only the 5 `databaseUrl.pathname` guard lines changed.
```
