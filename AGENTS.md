# Project instructions — GradStudio

## Stack and layout

- **`server/`**: Express (ESM) + PostgreSQL 17 (`pg` via `DATABASE_URL`), HS256 JWT (`exp <= 24h`, `JWT_SECRET`), `bcryptjs`, `multer` (`memoryStorage`, 5 MiB limit, magic-byte check, UUID filenames in `UPLOAD_DIR`), `nodemailer`, `dotenv`, Biome 2.6.9. Key paths: `sql/schema.sql`, `src/config/env.js` (sole `process.env` reader), `src/db/`, `src/middleware/`, `src/routes/`, `src/services/`, `src/scripts/`, `test/`.
- **`client/`**: React 19 + Vite 8 + React Router 7 + plain CSS (`src/shared/styles.css`). Calls relative `/api/...` paths and builds into `client/dist/`.
- **`docs/api/`**: 31 endpoints across G1–G11 (`customer`, `admin`, `staff`, `superadmin`). Every contract `.md` runs standalone on a fresh seed; contract edits require a `## Changes` entry committed before code.
- **`mock/`**: Retained PA#3 reference; not marked in PA#4–PA#5.
- **Language**: UI copy and user-facing errors stay Vietnamese (NFC). Technical docs (`AGENTS.md`, `HARNESS.md`, `BACKEND.md`, `FRONTEND.md`, `AI-LOG.md`, `SELF_ASSESSMENT_REPORT.md`) are English.

## Standard run and verification commands

Client (`client/`):

```sh
npm ci
npm run format:check
npm run lint
npm run test:ci
npm run build
npx vite preview
```

After any frontend edit, rebuild `client/dist/` and verify against the running Express server.

Server (`server/`, disposable PostgreSQL 17 test DB only):

```sh
npm ci --ignore-scripts
cp .env.example .env   # once; configure DATABASE_URL, JWT_SECRET, SMTP_*, payment vars
npm run format:check
npm run lint
set -a && . ./.env && set +a && npm test   # local export required before dotenv runs; CI injects env
npm run seed                                # idempotent schema + fixture setup
npm start                                   # listens on PORT, serves /api
npm run reminders                           # dispatches due SMTP reminders for APP_NOW
```

Local API contract check — two terminals, both starting from repository root (stop → seed → start per file):

```sh
# Terminal 1 — confirmed disposable DB only
(cd server && npm run seed && npm start)
```

```sh
# Terminal 2 — repo root, once server is ready
node contract-check.mjs --repo . --base http://localhost:3001 --only 10-reminders.md
```

Check `git diff -- server/test` after every implementation turn to ensure tests were not weakened.

## Team never list

- **Never commit `.env`, `marking.env`, `server/uploads/`, `node_modules/`, or real/fallback secrets.** `env.js` must fail fast without `JWT_SECRET` or `DATABASE_URL`.
- **Never add `server/` packages with install scripts.** `server/` passes `npm ci --ignore-scripts`; `client/` uses `npm ci` due to `fsevents` (`AI-LOG.md`, 2026-12-19).
- **Never drift `id_counters` keys from `INITIAL_COUNTERS` in `server/src/db/seed.js`** (`260f9f9`).
- **Never run PostgreSQL-backed `server/` tests in parallel** (keep `--test-concurrency=1`, `6e3f599`) or relax test DB guards beyond localhost/disposable names including `gradstudio_test` (`5d01f41`).
- **Never reset/seed an unconfirmed DB, send real emails, or call payment gateways outside their sandbox** during testing.
- **Never use open `cors()`/`*`, string-interpolated SQL** (use `$1, $2` + sort/filter allowlist), or leak stack traces/raw SQL (always return `{"error":{"code","message","fields"}}`).
- **Never edit/skip a test, loosen assertions, or alter contracts/seed to pass.** Commit red tests first and `## Changes` in `docs/api/` before code changes.
- **Never trust client `role`, amounts, or unsigned payment returns.** Verify HS256 JWTs (`exp <= 24h`), compute totals server-side, verify gateway signatures/inquiry, enforce `403`/`404` ownership, and validate 5 MiB + magic bytes in memory.
- **Never break client rules:** relative `/api/...`, rebuild `client/dist/`, single-action loading/error+Retry/empty states, 360/768/1280 px responsive layout, W3C Nu HTML validity, and teammate file ownership.
- **Never claim an unrun check passed**, or commit, push, or rewrite Git history without explicit approval.
