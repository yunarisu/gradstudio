# Project instructions — GradStudio (Express back end & React front end)

## Stack and repository layout

- **`server/`**: Express (`"type": "module"`) + PostgreSQL 17 (`pg`, reached only via `DATABASE_URL`), JWT (`jsonwebtoken`, `HS256`, `exp <= 24h` signed with `JWT_SECRET`), password hashing (`bcryptjs`), local uploads (`multer` `memoryStorage`, 5 MiB limit, magic-byte validation, UUID filenames under `UPLOAD_DIR`), SMTP reminders (`nodemailer` via `npm run reminders`), `dotenv`, and `@biomejs/biome` (`2.6.9`) for `format:check` and `lint`.
  - Directory split: `sql/schema.sql`, `src/config/env.js` (single module reading `process.env`), `src/db/`, `src/utils/`, `src/middleware/`, `src/routes/`, `src/services/`, `src/scripts/`, `src/app.js`, `src/index.js`, and `test/`.
- **`client/`**: React 19 + Vite 8 + React Router 7 (`BrowserRouter`) + plain CSS (`src/shared/styles.css` tokens and feature-local stylesheets). Local SVG illustrations live in `client/public/assets/`. Calls relative `/api/...` paths and builds into `client/dist/` (Vite proxies `/api` to `http://localhost:3001` in `dev` and `preview`).
- **`docs/api/`**: Source-of-truth API contracts covering 31 endpoints across flows G1–G11 and roles `customer`, `admin`, `staff`, and `superadmin`. Every contract `.md` file must run standalone on a fresh seed, and contract edits require a `## Changes` entry committed before implementing code.
- **`mock/`**: Retained from PA#3 for front-end reference; not marked in PA#4.
- **Language**: UI copy, labels, and user-facing errors stay in Vietnamese (NFC normalized); technical documentation (`AGENTS.md`, `HARNESS.md`, `BACKEND.md`, `FRONTEND.md`, `AI-LOG.md`, `SELF_ASSESSMENT_REPORT.md`) is written in English (retained prompts in `brief.md` stay in their original language).

## Standard run and verification commands

From `server/`:

```sh
npm ci --ignore-scripts
cp .env.example .env   # set DATABASE_URL, JWT_SECRET, SMTP_*, and payment gateway variables
npm run format:check
npm run lint
npm test               # runs offline against the empty database in DATABASE_URL
npm run seed           # idempotent schema + fixture setup (creates 31 PNGs in UPLOAD_DIR)
npm start              # listens on PORT across all interfaces, serving under /api
npm run reminders      # dispatches due reminder emails via SMTP using APP_NOW
```

From the repository root:

```sh
# Contract compliance per file on a fresh seed (stop server -> seed -> start before each file)
cd server && npm run seed && npm start
node contract-check.mjs --repo . --base http://localhost:3001 --only 10-reminders.md

# Confirm tests were not altered or weakened after an implementation turn
git diff -- server/test
```

From `client/`:

```sh
npm ci
npm run format:check
npm run lint
npm run test:ci
npm run build
npx vite preview
```

After any frontend edit, rebuild `client/dist/` (`npm run build`) and verify via `npx vite preview` against the running Express server (`401` redirects to `/sign-in` with a clear message, return URLs match the sandbox configuration, and server reasons appear in the UI).

## Team never list

- **Never commit `.env`, `marking.env`, `server/uploads/`, `node_modules/`, or any real/fallback secret** (such as `process.env.JWT_SECRET || 'secret'`). Without `JWT_SECRET` or `DATABASE_URL`, `env.js` must fail fast on startup.
- **Never add any `server/` dependency that requires an install script** (`bcrypt`, `sharp`, `better-sqlite3`, or ORMs that download binaries). `server/` must pass `npm ci --ignore-scripts` cleanly; `client/` uses `npm ci` because `client/package-lock.json` includes `fsevents` (`hasInstallScript: true`, recorded in `AI-LOG.md`, 2026-12-19).
- **Never drift `id_counters` key names from `INITIAL_COUNTERS` in `server/src/db/seed.js`** (`conv`, `msg`, `prop`, etc.); mismatched counter keys break fresh-seed contract IDs (`260f9f9`).
- **Never run PostgreSQL-backed server test suites in parallel against one shared database or relax test DB guards beyond local disposable names.** Keep `server/` tests serialized with `--test-concurrency=1` (`6e3f599`) and keep test DB guards restricted to localhost/disposable database names including CI's `gradstudio_test` (`5d01f41`).
- **Never use `cors()` with no options, `Access-Control-Allow-Origin: *`, or echo an untrusted `Origin`.** Only allow origins explicitly listed in `CORS_ORIGIN`.
- **Never build SQL queries from string concatenation or template interpolation.** Always use parameterized `$1, $2` queries and validate any sort or filter column name against a strict allowlist.
- **Never edit a test, contract, or seed to make a failing test pass.** Commit red HTTP tests first; after every implementation turn check `git diff -- server/test`. If a rule or endpoint needs adjustment, stop, report, and commit `## Changes` in `docs/api/` before changing code.
- **Never leak stack traces or raw SQL errors in HTTP responses.** Route all errors through the single error handler using `{"error":{"code","message","fields"}}` (returning `400 VALIDATION_ERROR` for malformed JSON, missing/invalid fields, or unknown body fields).
- **Never trust client-supplied `role`, prices/amounts, or unsigned payment return parameters.** Derive `req.user` strictly from verified `HS256` JWTs (`exp <= 24h`), compute money totals on the server, verify sandbox signatures/status via gateway API, enforce ownership checks (`403`/`404`), and validate upload magic bytes + 5 MiB limit in memory before writing UUID filenames to `UPLOAD_DIR`.
- **Never break client rules:** keep relative `/api/...` paths only, rebuild `client/dist/` after client changes, maintain loading/error+Retry/empty states, preserve 360/768/1280 px responsive layout and W3C Nu HTML validity, and keep teammates' files untouched outside your assigned ownership.
- **Never claim an unrun check passed**, never extrapolate unprinted output, and **never commit, push, or alter Git history/config** unless explicitly requested.
