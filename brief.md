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
