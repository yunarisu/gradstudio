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
