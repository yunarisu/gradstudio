# GradStudio — PA#5 Harness

## 1. Team

| Member | Student ID | PA#2 | PA#3 | PA#4 | PA#5 | Evidence |
| --- | --- | --- | --- | --- | --- | --- |
| Nguyễn Phạm Thái Tài | 24120434 | Services/chat screen, shared CSS, and integration. | React shell, catalogue/auth and customer flows, Biome/CI tooling, routing, and integration. | PostgreSQL/server foundation, auth/security/reminders APIs, server CI, client `401` expiry and 2C2P return bridge, fresh-seed counter fix, and final verification/docs. | `AGENTS.md` updates, `HARNESS.md` Sections 3–4 and final assembly, clean-clone rehearsal (`checks/gates-final.txt`), `SELF_ASSESSMENT_REPORT.md`, `AI-LOG.md` PA#5 entry and ordering cleanup, and submission packaging. | [`AGENTS.md`](AGENTS.md), [`PROTOTYPE.md`](PROTOTYPE.md), [`FRONTEND.md`](FRONTEND.md), [`BACKEND.md`](BACKEND.md), [`AI-LOG.md`](AI-LOG.md), [`checks/gates-final.txt`](checks/gates-final.txt), [`SELF_ASSESSMENT_REPORT.md`](SELF_ASSESSMENT_REPORT.md) |
| Vũ Lê Bá Phúc | 24120415 | Admin screen and responsive pass. | API contracts, mock integration, and Admin conversation/booking flow. | Scheduling, availability, proposals, booking lifecycle, ownership checks, contracts, and initial `BACKEND.md` work. | `HARNESS.md` Sections 1, 5, and 7 (incident verification via `git show` and cross-references to Section 4) and PA#5 `AI-LOG.md` entry. | [`PROTOTYPE.md`](PROTOTYPE.md), [`BACKEND.md`](BACKEND.md), [`HARNESS.md`](HARNESS.md), [`AI-LOG.md`](AI-LOG.md), [`SELF_ASSESSMENT_REPORT.md`](SELF_ASSESSMENT_REPORT.md) |
| Thái Hoàng | 24120316 | Booking screen, accessibility, QA, and evidence review. | Payment/contracts, Staff jobs, Customer gallery, and delivery flows. | Payment gateway adapter (2C2P sandbox), secure upload middleware, jobs/gallery/delivery, and reconciliation/recovery regression suites. | `HARNESS.md` Sections 2 and 6 drafts, CI history screenshots, server formatter/linter negative controls, `marking.env` ignore rule, redacted Git secret audit, and PA#5 `AI-LOG.md` entries. | [`PROTOTYPE.md`](PROTOTYPE.md), [`BACKEND.md`](BACKEND.md), [`AI-LOG.md`](AI-LOG.md), [`checks/ci-runs.png`](checks/ci-runs.png), [`checks/ci-runs-page-2.png`](checks/ci-runs-page-2.png), [`checks/pa5-server-gate-evidence.txt`](checks/pa5-server-gate-evidence.txt), [`checks/pa5-secret-audit.txt`](checks/pa5-secret-audit.txt) |

## 2. The gates

The table describes every quality gate in GradStudio on the audited PA#4 baseline [`b8103fa`](https://github.com/yunarisu/gradstudio/commit/b8103fa605e57bf7f9188101b27d78b834322104). Server source code, database schema, seed data, server tests, API contracts, lockfiles, and `.github/workflows/ci.yml` remain unchanged through [`da34be9`](https://github.com/yunarisu/gradstudio/commit/da34be99a288dd1054058a34cf8b55b9d0f4bee6). The only post-`b8103fa` application change is [`da34be9`](https://github.com/yunarisu/gradstudio/commit/da34be99a288dd1054058a34cf8b55b9d0f4bee6), which unified the Admin conversation list retry action and added one regression unit test in `client/tests/client.test.mjs` (11 → 12 client tests) without weakening any gate. Commands are run inside the directory named in the Command column.

| Gate / What it checks | Tool | Command | Where it runs | Commit that added it | Red run or commit |
| --- | --- | --- | --- | --- | --- |
| Client formatter — source formatting against the checked-in config | Biome 2.6.9 | `cd client && npm run format:check` | Local; CI Client quality checks / Format (`biome format .`) | [`2fde9e9`](https://github.com/yunarisu/gradstudio/commit/2fde9e9) | [Client CI #1](https://github.com/yunarisu/gradstudio/actions/runs/46406671418), `6e31cad`: Format exited 1 (missing script). `2fde9e9` added the formatter and reformatted source files (`AI-LOG.md`, 2026-11-30). [CI #2](https://github.com/yunarisu/gradstudio/actions/runs/46409074992) and [#3](https://github.com/yunarisu/gradstudio/actions/runs/46409144474) passed afterwards. |
| Client linter — React/JS/CSS/SVG correctness, recommended rules and warnings | Biome 2.6.9 | `cd client && npm run lint` | Local; CI Client quality checks / Lint (`biome lint --error-on-warnings .`) | [`2fde9e9`](https://github.com/yunarisu/gradstudio/commit/2fde9e9) | [Client CI #1](https://github.com/yunarisu/gradstudio/actions/runs/46406671418): Lint exited 1 (missing script). `AI-LOG.md`, 2026-11-30, also records 19 actual Biome errors and 2 warnings resolved in `2fde9e9`. CI #2 and #3 passed afterwards. |
| Client tests — API request/error/cancellation behavior and checkout destination | Node.js built-in test runner | `cd client && npm run test:ci` | Local; CI Client quality checks / Test (`node --test tests/client.test.mjs`) | [`c95a911`](https://github.com/yunarisu/gradstudio/commit/c95a911) (suite); [`2fde9e9`](https://github.com/yunarisu/gradstudio/commit/2fde9e9) (npm script) | [Client CI #1](https://github.com/yunarisu/gradstudio/actions/runs/46406671418): Test exited 1 (missing script). The temporary-copy negative control recorded in [`1b269af`](https://github.com/yunarisu/gradstudio/commit/1b269af) (`.github/client-test-results.json`) also demonstrates an assertion failure: 9 pass, 1 fail, exit 1; the repository test was not modified. |
| Server formatter — server source/test formatting | Biome 2.6.9 | `cd server && npm run format:check` | Local; CI Server quality checks / Format (`biome format .`) | [`cb5f879`](https://github.com/yunarisu/gradstudio/commit/cb5f879) | Local failure recorded in [`f19136f`](https://github.com/yunarisu/gradstudio/commit/f19136f) (`AI-LOG.md`, 2026-12-16): formatting differences in `src/db/seed.js`, `src/middleware/validate.js`, and `test/helpers/db.js`, corrected before committing. PA#5 isolated negative control on `b8103fa`: a misformatted JS probe made the formatter exit 1 (baseline and clean rerun: 53 files, exit 0; probe run: 54 files, 1 error; [`checks/pa5-server-gate-evidence.txt`](checks/pa5-server-gate-evidence.txt), committed in [`e87f3bf`](https://github.com/yunarisu/gradstudio/commit/e87f3bf)). |
| Server linter — server JS correctness and warnings | Biome 2.6.9 | `cd server && npm run lint` | Local; CI Server quality checks / Lint (`biome lint --error-on-warnings .`) | [`cb5f879`](https://github.com/yunarisu/gradstudio/commit/cb5f879) | PA#5 isolated negative control on `b8103fa`: an unused-variable probe made `npm run lint` exit 1 with `lint/correctness/noUnusedVariables` (baseline and clean rerun: 53 files, exit 0; probe run: 54 files, 1 warning elevated to failure by `--error-on-warnings`; [`checks/pa5-server-gate-evidence.txt`](checks/pa5-server-gate-evidence.txt), [`e87f3bf`](https://github.com/yunarisu/gradstudio/commit/e87f3bf)). No historical server lint failure occurred; this intentional probe was not committed and is not a historical defect or red CI run. |
| Server tests — HTTP contracts, database-backed behavior, auth, payment, and gallery recovery | Node.js built-in test runner; disposable PostgreSQL 17 | `cd server && npm test` (locally export `.env` first; see Section 3) | Local; CI Server quality checks / Test (`node --test --test-concurrency=1 "test/*.test.js"`) | [`cb5f879`](https://github.com/yunarisu/gradstudio/commit/cb5f879) (script); [`214e738`](https://github.com/yunarisu/gradstudio/commit/214e738) (red HTTP tests); [`6e3f599`](https://github.com/yunarisu/gradstudio/commit/6e3f599) (sequential execution) | [CI #20](https://github.com/yunarisu/gradstudio/actions/runs/50620283263), `e90a8d6`: five suites rejected the CI database pathname at module load (`ERR_ASSERTION`); fixed in [`5d01f41`](https://github.com/yunarisu/gradstudio/commit/5d01f41), [CI #21](https://github.com/yunarisu/gradstudio/actions/runs/50628741740) passed. Independently, [`08d2a8b`](https://github.com/yunarisu/gradstudio/commit/08d2a8b) added the fresh-seed counter regression test (4 pass, 1 fail: `conv-1` instead of `conv-1024`), fixed by [`260f9f9`](https://github.com/yunarisu/gradstudio/commit/260f9f9); local red result recorded in [`7f169f0`](https://github.com/yunarisu/gradstudio/commit/7f169f0). |
| CI orchestration — enforce format, lint, and tests in separate jobs/steps | GitHub Actions | Workflow [`.github/workflows/ci.yml`](.github/workflows/ci.yml); runs on PRs targeting `main` and pushes to `main` | GitHub Actions: client Node 24; server Node 22 + PostgreSQL 17 | [`1b269af`](https://github.com/yunarisu/gradstudio/commit/1b269af) (client); [`d5566e8`](https://github.com/yunarisu/gradstudio/commit/d5566e8) (server) | PA#3 [#1 red](https://github.com/yunarisu/gradstudio/actions/runs/46406671418) → [#2 green](https://github.com/yunarisu/gradstudio/actions/runs/46409074992); PA#4 [#20 red](https://github.com/yunarisu/gradstudio/actions/runs/50620283263) → [#21 green](https://github.com/yunarisu/gradstudio/actions/runs/50628741740). Original Actions screenshots: [`checks/ci-runs.png`](checks/ci-runs.png) (runs #26 through #2) and [`checks/ci-runs-page-2.png`](checks/ci-runs-page-2.png) (PA#3 run #1), merged on `origin/main` via PR #30 ([`8e3c349`](https://github.com/yunarisu/gradstudio/commit/8e3c349)). |
| API contract checker — documented HTTP status, response shape, and endpoint coverage | Course-provided `contract-check.mjs` (Node.js) | From repo root: `node contract-check.mjs --repo . --base http://localhost:3001 --only <file.md>` | Local against the running API (fresh seed per contract file); not part of CI | [`7635dc8`](https://github.com/yunarisu/gradstudio/commit/7635dc8) (checker added to repository) | Local PA#4 run recorded in [`7f169f0`](https://github.com/yunarisu/gradstudio/commit/7f169f0): `09-payments.md` 5/10 PASS, 5 FAIL without sandbox credentials (400 on payment creation, subsequent 404). Final PA#4 baseline at [`b8103fa`](https://github.com/yunarisu/gradstudio/commit/b8103fa) passed 51/51 examples across 15/15 files (0 FAIL) with authorized 2C2P sandbox credentials. PA#5 clean-clone rerun at [`da34be9`](https://github.com/yunarisu/gradstudio/commit/da34be9): **41/41 examples PASS across 13/13 local-safe files** (0 FAIL, exit 0); `09-payments.md` marked **BLOCKED / NOT RUN** (requires external 2C2P sandbox credentials kept outside Git); `README.md` has 0 executable examples. See Section 3 and [`checks/gates-final.txt`](checks/gates-final.txt). |

### Gate integrity and justified changes

- Client and server run the exact same format, lint, and test commands locally and in GitHub Actions without `--if-present`, `continue-on-error`, or formatting autofix. Installation is `npm ci` in `client/` (because `client/package-lock.json` includes `fsevents` with `hasInstallScript: true`, documented in `AI-LOG.md`, 2026-12-19) and `npm ci --ignore-scripts` in `server/` (zero `hasInstallScript` packages in `server/package-lock.json`). **`AGENTS.md` is now synchronized with `.github/workflows/ci.yml` and Section 3.**
- [`5d01f41`](https://github.com/yunarisu/gradstudio/commit/5d01f41) updated only the database-name assertion in five payment/gallery test files to accept CI's disposable database `gradstudio_test` alongside explicitly named local disposable test databases. The localhost/`127.0.0.1` host allowlist remains intact, ordinary application database names are still refused, and no business assertion was weakened or skipped. This fixed the genuine module-load failure in CI #20; CI #21 passed.
- [`6e3f599`](https://github.com/yunarisu/gradstudio/commit/6e3f599) serialized Node test files via `--test-concurrency=1` because multiple test files reset one shared disposable PostgreSQL database. This prevents fixture races without disabling test cases or loosening assertions.
- [`b8a439d`](https://github.com/yunarisu/gradstudio/commit/b8a439d) corrected one authentication error-code expectation in `server/test/payments-checkout-recovery.test.js` from `UNAUTHORIZED` to the contract code `UNAUTHENTICATED`. The expected HTTP status remains `401`, and both exact error-code and role-denial assertions remain intact.
- [`2fde9e9`](https://github.com/yunarisu/gradstudio/commit/2fde9e9) added four targeted, commented `biome-ignore lint/correctness/useExhaustiveDependencies` directives in `AppLayout.jsx`, `CustomerGalleryPage.jsx`, `PaymentPages.jsx`, and `StaffJobsPage.jsx`. Route `pathname` triggers focus/scroll resets, retry counters trigger image reload/settlement retries, and omitting an unmemoized media callback prevents repeated fetches. Recommended rules remain enabled globally with `--error-on-warnings`. See `AI-LOG.md`, 2026-11-30.
- The contract checker is supplementary and local-only because `09-payments.md` depends on external 2C2P sandbox credentials kept outside Git.

### Evidence status

- [CI #26](https://github.com/yunarisu/gradstudio/actions/runs/51072718335) on `b8103fa` shows both jobs and all six quality steps green; the screenshots and server negative-control log (`e87f3bf`) are merged on `origin/main` via PR #30 ([`8e3c349`](https://github.com/yunarisu/gradstudio/commit/8e3c349)).
- In the PA#5 clean-clone rehearsal at [`da34be9`](https://github.com/yunarisu/gradstudio/commit/da34be9) (no working-tree copies, recorded verbatim in [`checks/gates-final.txt`](checks/gates-final.txt)), all client gates (`npm ci`, `format:check` 49 files, `lint` 53 files, `test:ci` 12/12, `build` 218 ms), all server gates (`npm ci --ignore-scripts`, `format:check` 53 files, `lint` 53 files, `npm test` 317/317 in 71.9 s against disposable PostgreSQL 17 `gradstudio_test`), and all 13/13 local-safe API contract files (41/41 examples, 0 FAIL) exited 0. `09-payments.md` was explicitly recorded as `BLOCKED / NOT RUN` because authorized 2C2P sandbox credentials stay outside Git.
- During Thái Hoàng's isolated server gate install (`checks/pa5-server-gate-evidence.txt`), npm reported one high-severity audit finding that was not remediated in that exercise; the offline `--offline` cache clean-clone install reported `0` vulnerabilities. Format and lint passes do not establish dependency security.

## 3. How to run them

### Prerequisites

- **Node.js** `>= 22.12` (recommended **Node 24 LTS**). `client/package.json` specifies `^20.19.0 || >=22.12.0` and `server/package.json` specifies `>=22.0.0`. CI uses Node `24` for `client/` and Node `22` for `server/`; the PA#5 clean-clone rehearsal ran on Node `v26.13.1` / npm `11.20.0`.
- **PostgreSQL 17** (local installation or disposable Docker container) hosting an empty disposable test database named `gradstudio_test` on `127.0.0.1:5432`. Confirm port `5432` has no conflict and never point tests at a database with real data.
- **GitHub Actions CI**: <https://github.com/yunarisu/gradstudio/actions> (runs automatically on PRs to `main` and pushes to `main`).

### Environment setup (`server/.env`)

From the **repository root** of a fresh clone, copy `server/.env.example` to `server/.env` **once** (do not overwrite an already configured `.env`):

```sh
cp server/.env.example server/.env
```

Variables in `server/.env.example` (16 total):

- **Required for `npm test` (disposable local test database):**
  - `DATABASE_URL` — PostgreSQL 17 connection URI pointing to a disposable localhost database, e.g. `postgres://postgres:postgres@127.0.0.1:5432/gradstudio_test`.
  - `JWT_SECRET` — any non-empty test-only HS256 secret (server fails fast if missing).
  - `CORS_ORIGIN` — allowed frontend origin, e.g. `http://localhost:4173`.
  - `UPLOAD_DIR` — local upload directory (tests create isolated temp directories; runtime default `./uploads`).
  - `APP_NOW` — fixed reference clock, e.g. `2026-10-25T12:00:00+07:00`.
  - `SMTP_HOST`, `SMTP_PORT`, `MAIL_FROM` — local SMTP values (e.g. `127.0.0.1`, `1025`, `no-reply@gradstudio.test`); `npm test` uses offline/mocked transport.
- **Runtime / optional variables (leave blank for offline `npm test`):**
  - `PORT` — Express listen port (default `3001`).
  - `SMTP_USER`, `SMTP_PASS` — optional; blank for local Mailpit.
  - `PAYMENT_PROVIDER`, `PAYMENT_RETURN_URL`, `TWO_C2P_BASE_URL` — sandbox configuration (`2c2p`, `http://localhost:4173/api/payments/return`, `https://sandbox-pgw.2c2p.com/payment/4.5`).
  - `TWO_C2P_MERCHANT_ID`, `TWO_C2P_SECRET_KEY` — optional for offline tests; live `09-payments.md` sandbox checks read them from an untracked external file (`marking.env` kept outside Git).

> **Important shell export note:** Five payment/gallery test files read `process.env.DATABASE_URL` at module load before `dotenv` runs in `server/src/config/env.js`. Locally, export `server/.env` into the shell before running `npm test` (GitHub Actions injects these env vars directly in `.github/workflows/ci.yml`). Only source an `.env` file you prepared and trust.

### Exact gate commands from a fresh clone

All blocks below start from the **repository root** and use subshells so they can be run in order without leaving your terminal in a subdirectory. When collecting evidence, capture each gate command's own output and exit code separately so individual failures remain visible.

```sh
# 1. Start a disposable PostgreSQL 17 database (Docker) and wait until ready
docker run --rm -d --name gradstudio-test-pg \
  -e POSTGRES_USER=postgres -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=gradstudio_test \
  -p 127.0.0.1:5432:5432 postgres:17
docker exec gradstudio-test-pg pg_isready -U postgres -d gradstudio_test

# 2. Create server/.env once (skip if already configured; never overwrite real values)
test -f server/.env || cp server/.env.example server/.env
# Edit server/.env to set disposable DATABASE_URL (gradstudio_test) and JWT_SECRET

# 3. Client gates (from repository root)
(
  cd client || exit 1
  npm ci
  npm run format:check
  npm run lint
  npm run test:ci
  npm run build            # verifies Vite production bundle into client/dist/
)

# 4. Server gates (from repository root; disposable test database only)
(
  cd server || exit 1
  npm ci --ignore-scripts
  npm run format:check
  npm run lint
  set -a && . ./.env && set +a && npm test
)
```

### Supplementary local API contract checker

Run against a freshly seeded disposable database (stop → `npm run seed` → `npm start` before **each** contract file). Both terminals start from the **repository root**:

```sh
# Terminal 1 — confirm disposable DB and safe local config first
(cd server && npm run seed && npm start)
```

```sh
# Terminal 2 — run from repository root once the server is ready
node contract-check.mjs --repo . --base http://localhost:3001 --only 10-reminders.md
```

Repeat per file across `docs/api/*.md`. Checking `09-payments.md` live requires authorized 2C2P sandbox credentials kept outside Git.

## 4. Rules file timeline

Full history from `git log --follow -p -- AGENTS.md` (line counts from `--numstat`):

| Date | Commit | Lines (+/−) | What changed | Why (linked cause) |
| --- | --- | --- | --- | --- |
| 2026-11-01 | [`ec8fbab`](https://github.com/yunarisu/gradstudio/commit/ec8fbab) | +28 / −0 | Created `AGENTS.md` for PA#2 static HTML/CSS prototype (`index.html`, plain HTML/CSS, no build step, 360/768/1280 px, 44 px touch targets, W3C Nu validation, `AI-LOG.md` & `brief.md` discipline). | Initial repository setup and PA#2 project rules (`PROTOTYPE.md`). |
| 2026-11-02 | [`75928f2`](https://github.com/yunarisu/gradstudio/commit/75928f2) | +1 / −1 | Specified shared `styles.css`, spacing scale (`4, 8, 12, 16, 24, 32 px`), breakpoints (`768, 1024 px`), and planned page filenames. | Team design-token decision for PA#2 Screen 1 (`PROTOTYPE.md`). |
| 2026-11-05 | [`67a8dc4`](https://github.com/yunarisu/gradstudio/commit/67a8dc4) | +13 / −6 | Switched project scope to GradStudio (`index.html`, `studio.html`, `booking.html`), added domain story/statuses, Vietnamese UI + English docs rule, member ownership, and clarified proposing `AI-LOG.md` content for review. | Team pivot from PA#1 prototype to GradStudio brief (`PROTOTYPE.md`, PA#2 `AI-LOG.md`). |
| 2026-11-10 | [`d7fc95a`](https://github.com/yunarisu/gradstudio/commit/d7fc95a) | +1 / −1 | Noted updated course announcement permitting static HTML/CSS or React provided brief features and fixes are met. | Course announcement update during PA#2 finalization (`PROTOTYPE.md`). |
| 2026-12-01 | [`e31d8be`](https://github.com/yunarisu/gradstudio/commit/e31d8be) | +54 / −35 | Rewrote `AGENTS.md` for PA#3 React/Vite/mock stack, CI commands (`client/` Biome + `test:ci`), API contract rules, and explicit UI/accessibility never-list (rendered field errors, valid `aria-describedby`, 44 px targets at 360 px, HTML landmarks/semantics, 0 W3C Nu errors). | Direct follow-up to PA#3 Incident 1 ([`a80487f`](https://github.com/yunarisu/gradstudio/commit/a80487f), direct parent of `e31d8be`) and PA#3 CI setup (`2fde9e9`); see **Section 5, Incident 1** and `AI-LOG.md` (2026-11-30 to 2026-12-01). |
| 2026-12-16 | [`2b1e509`](https://github.com/yunarisu/gradstudio/commit/2b1e509) | +36 / −29 | Rewrote `AGENTS.md` for PA#4 Express + PostgreSQL 17 stack, `server/` and `client/` commands, fail-fast env/no-secret rules, zero install scripts, parameterized SQL, strict CORS, red-first TDD (never edit tests/contracts/seed to pass), and server-side payment/JWT trust boundaries. | PA#4 architecture kickoff, `R1`–`R9`/`S1`–`S5` constraints, and TDD policy referenced by **Section 5, Incidents 3–5** (`AI-LOG.md`, 2026-12-16). |
| 2026-12-27 | [`eba1598`](https://github.com/yunarisu/gradstudio/commit/eba1598) | +6 / −4 | Updated title to GradStudio full-stack; added `HARNESS.md` to English docs; synced `client/` install from `npm ci --ignore-scripts` to `npm ci` (clarifying `server/` keeps `--ignore-scripts` while `client/` has `fsevents`); added rules forbidding `id_counters` key drift from `INITIAL_COUNTERS` (`260f9f9`), requiring sequential `--test-concurrency=1` (`6e3f599`), and keeping test DB guards restricted to localhost/disposable names including `gradstudio_test` (`5d01f41`). | Synchronized install command drift flagged in PA#4 `AI-LOG.md` (2026-12-19) and codified **Section 5, Incidents 3 & 4** plus CI #20 DB-guard fix (`5d01f41`). |
| 2026-12-28 | [`1481303`](https://github.com/yunarisu/gradstudio/commit/1481303) | +42 / −41 | Tightened `AGENTS.md` to ~540 words (under two minutes to read), added local `.env` shell export note before `npm test`, split `contract-check.mjs` instructions into two root-based terminals, and added concise operational safety rules (confirm disposable DB before reset/seed, no real emails or non-sandbox payments, single-action Retry). | PA#5 PR #32 review (R2) aligning `AGENTS.md` commands verbatim with **Section 3** and preserving every incident-traced rule. |

## 5. Self-review: incidents and fixes

These entries describe historical findings from PA#3 and PA#4 verified against Git commit contents (`git show` / `git cat-file`).

1. **PA#3 form errors, touch target, and HTML semantics — [`a80487f`](https://github.com/yunarisu/gradstudio/commit/a80487f) (2026-12-01).** The earlier UI did not consistently map API field errors to their inputs, the standalone booking link on the Admin list was below the 44 px target at 360 px, and gallery preview cards used `<article>` semantics without headings. The `Forms` and `ResponsiveSemantics` suites in `checks/pa3-integration-check.mjs` and the W3C Nu validator run exposed these issues. `a80487f` added inline error mapping/ARIA state, raised the link target to 44 px, and changed preview cards to `<figure>`. Its direct child commit [`e31d8be`](https://github.com/yunarisu/gradstudio/commit/e31d8be) updated `AGENTS.md` with explicit requirements for rendered field errors, valid `aria-describedby` references, 44 px mobile targets, and HTML semantics (**Section 4**, row 2026-12-01).

2. **PA#3 Biome dependency autofix risk — [`2fde9e9`](https://github.com/yunarisu/gradstudio/commit/2fde9e9) (2026-11-30).** Biome's `useExhaustiveDependencies` lint suggestions were unsafe to apply mechanically: changing route dependencies could break focus/scroll resets, and adding an unmemoized media callback could trigger repeated image fetches. The team reviewed all 21 Biome diagnostics, rejected those autofixes, and used narrowly scoped, commented `biome-ignore` directives; the behavior remained covered by the recorded Firefox integration checks. No global rule suppression or new broad `AGENTS.md` rule was needed; the rationale is recorded in `AI-LOG.md` (2026-11-30) and explained in **Section 2**'s gate integrity notes.

3. **PA#4 tests racing on one PostgreSQL database — [`6e3f599`](https://github.com/yunarisu/gradstudio/commit/6e3f599) (2026-12-18).** After a second test file was added, parallel `node --test` workers concurrently reset the same database, causing intermittent unique-key and foreign-key failures (5 of 12 tests failed). `6e3f599` serialized the test files with `--test-concurrency=1` in `server/package.json` without changing any assertion. In PA#5, the team explicitly codified this rule in `AGENTS.md` alongside the `gradstudio_test` DB-guard rule from `5d01f41` (**Section 4**, rows 2026-12-16 and 2026-12-27).

4. **PA#4 fresh-seed counter names differed from the seed — [`08d2a8b`](https://github.com/yunarisu/gradstudio/commit/08d2a8b) → [`260f9f9`](https://github.com/yunarisu/gradstudio/commit/260f9f9) (2026-12-21).** The red regression test (`08d2a8b`) ran `runSeed()` and expected the first conversation, messages, and proposal to be `conv-1024`, `msg-1`/`msg-2`, and `prop-1`; service counter keys instead used `'conversation'`, `'message'`, and `'proposal'`, mismatched against seed keys `'conv'`, `'msg'`, and `'prop'`. `260f9f9` corrected the service keys while leaving the seed and test intact. The earlier PA#4 rule (`2b1e509`) already forbade editing tests or seed data to make a failing test pass; in PA#5, the team added a direct rule in `AGENTS.md` requiring service `id_counters` keys to stay aligned with `INITIAL_COUNTERS` in `server/src/db/seed.js` (**Section 4**, rows 2026-12-16 and 2026-12-27).

5. **PA#4 ambiguous payment reconciliation allowed unsafe retries — [`a86363a`](https://github.com/yunarisu/gradstudio/commit/a86363a) → [`32835cd`](https://github.com/yunarisu/gradstudio/commit/32835cd) (2026-12-20).** The red reconciliation regression suite (`a86363a`) covered verified success with incomplete settlement evidence, resource conflicts, replay, and retry behavior. The payment service needed to hold a charge for reconciliation rather than allow another attempt that could double-charge. `32835cd` checks historical unresolved holds under the booking lock before allocating a new attempt, keeping the tests intact. No separate `AGENTS.md` rule was needed because the existing PA#4 rule from [`2b1e509`](https://github.com/yunarisu/gradstudio/commit/2b1e509) already enforces server-side gateway verification and prohibits trusting unsigned or client-supplied payment results (**Section 4**, row 2026-12-16).

## 6. Human gates

GradStudio separates automated checks from actions that require a human to authorize the target, understand the consequence, and verify the outcome. A green CI run never authorizes an irreversible action.

| Human gate | Who runs or authorizes it, and what stays under human control | Evidence in GradStudio |
| --- | --- | --- |
| PostgreSQL reset, migration, and seed | Thái Hoàng prepared and verified the local PostgreSQL/seed setup; Nguyễn Phạm Thái Tài performed the clean-clone verifications. Before any reset, migration, or seed, a human confirms the database target is disposable and never resets a shared or production database to force a test pass. | `AI-LOG.md` (2026-12-17, Hoàng setup/seed; 2026-12-21 & 2026-12-22, Tài isolated PostgreSQL checks; 2026-12-27 PA#5 clean-clone check); `AGENTS.md` forbids altering tests, contracts, or seed data to pass. |
| Push and PR merge into `main` | Each contributor reviews their own diff and a teammate cross-reviews; Tài coordinates integration into `main`. The assistant may prepare diffs and suggest commands but must never commit, push, merge, or rewrite history without explicit human approval. | `AGENTS.md` forbids autonomous commit, push, or history edits. [PR #28](https://github.com/yunarisu/gradstudio/pull/28) (merge [`d5dc554`](https://github.com/yunarisu/gradstudio/commit/d5dc554)), [PR #30](https://github.com/yunarisu/gradstudio/pull/30) (merge [`8e3c349`](https://github.com/yunarisu/gradstudio/commit/8e3c349)), and [PR #31](https://github.com/yunarisu/gradstudio/pull/31) (merge [`e81fddf`](https://github.com/yunarisu/gradstudio/commit/e81fddf)) record human merges into `main`. (This documents merge ancestry, not enforced branch protection.) |
| SMTP reminders | Tài verified reminder dispatch locally using Mailpit. A human must approve recipients, SMTP target, and actual execution before running `npm run reminders` against any real mail server because sent email cannot be recalled by Git revert. | `AI-LOG.md` (2026-12-21 & 2026-12-22 final verification entries: first run sent 1 email, second run sent 0 on local Mailpit); `BACKEND.md` documents the R9 local Mailpit flow. No real-recipient delivery is claimed. |
| 2C2P checkout, authentication, and settlement | Hoàng executed/reported authorized 2C2P sandbox checkout and inquiry work; Tài handled manual browser verification. Humans control checkout, interactive 3DS/OTP steps, and sandbox credentials. No live payment may be triggered or delegated during verification. | `AI-LOG.md` (2026-12-17 sandbox config; 2026-12-21 operator-reported lifecycle; 2026-12-22 manual browser walkthrough); `AGENTS.md` enforces server-side signature/status verification and forbids trusting client amounts or unsigned callbacks. |
| Secret handling and publication | Hoàng keeps local marking credentials outside Git and ran the Gitleaks history audit; Tài manages local environment files and final pre-submission verification. Humans control credential acquisition, sharing, and rotation. Real credentials must never be committed, printed, or copied into evidence. | `AGENTS.md` forbids committing `.env`, `marking.env`, `server/uploads/`, or fallback secrets; `server/.gitignore` ignores `.env`/`.env.*`/`uploads/`; root `.gitignore` ignores `marking.env` ([`e6b9fe4`](https://github.com/yunarisu/gradstudio/commit/e6b9fe4)); audit recorded in [`checks/pa5-secret-audit.txt`](checks/pa5-secret-audit.txt) ([`54c23fd`](https://github.com/yunarisu/gradstudio/commit/54c23fd)). |

### Work deliberately kept with a human

On 2026-12-22, Tài recorded **Manual browser verification on main (Tài)** with **`Tool: none`** in [`AI-LOG.md`](AI-LOG.md) (lines 672–686). He operated local Docker PostgreSQL 17 and Mailpit, configured the local 2C2P sandbox environment, and walked through the browser flow manually. We deliberately kept this task human-owned because the operator must confirm which database, mail, and payment targets are active, keep credential entry private, and visually judge real browser behavior rather than rely on a model's claim. No live payment or unrecorded AI rejection is claimed.

### Secret-history audit and environment template review

Thái Hoàng's PA#5 secret audit on 2026-12-26 is recorded in [`checks/pa5-secret-audit.txt`](checks/pa5-secret-audit.txt) (commit [`54c23fd`](https://github.com/yunarisu/gradstudio/commit/54c23fd)), and Tài re-verified sensitive paths on the clean-clone code snapshot ([`da34be9`](https://github.com/yunarisu/gradstudio/commit/da34be9), 2026-12-28; see [`checks/gates-final.txt`](checks/gates-final.txt)):

- **Current repository state (`da34be9`, 150 reachable commits):**
  - `git log --all --stat -- .env server/.env marking.env server/uploads .stage8c-restart.sh` returned **empty** (zero history entries).
  - `git check-ignore --no-index -v marking.env server/marking.env server/.env server/uploads` (verified with `server/uploads` present after seeding) exited `0`, confirming root `.gitignore` covers `marking.env` and `server/marking.env` ([`e6b9fe4`](https://github.com/yunarisu/gradstudio/commit/e6b9fe4)), while `server/.gitignore` covers `server/.env` and `server/uploads`.
  - `git ls-files | grep -E '(^|/)\.env|marking\.env|uploads/'` returned only the legitimate template `server/.env.example`.
  - `server/.env.example` lists **16 variable names** with placeholders or blank sensitive fields (`JWT_SECRET` is a placeholder; `SMTP_USER`, `SMTP_PASS`, `TWO_C2P_MERCHANT_ID`, and `TWO_C2P_SECRET_KEY` are empty). No real credentials are present.
- **Historical Gitleaks 8.30.1 scan on Hoàng's machine (`checks/pa5-secret-audit.txt`):**
  - Run with `--redact=100` across Hoàng's local Git graph (45 refs, 160 reachable commits: 36 merges, 124 non-merges). Because default Gitleaks skips merge-commit diffs (processing 105 commits), a separate merge-inclusive run was executed: `gitleaks git --log-opts="--all --diff-merges=separate" --redact=100 .` (141 commits processed, exit `1`, 2 findings, 0 additional merge findings).
  - Both findings were the same redacted `generic-api-key` match on line 24 of a disposable local test-restart script (`.stage8c-restart.sh`) present only on two unmerged/local commits in Hoàng's local ref graph (not reachable in this submitted repository at `da34be9`). Contextual review classified both as synthetic disposable test-fixture values rather than genuine credentials. No scanner rule was disabled and no values were copied into evidence.

**Disposition:** No genuine or unresolved secret was found in the reviewed template, ignore checks, current repository history (`150` commits at `da34be9`), or Hoàng's broader local Gitleaks scan (`checks/pa5-secret-audit.txt`). Because Gitleaks was not installed in the PA#5 clean-clone environment and Hoàng's local scan exited `1` on the synthetic fixture text, this represents a bounded audit conclusion rather than an absolute guarantee across all external machines or refs.

## 7. What we would change

In the next project, the first gate we would establish is a clean-database integration suite that runs the same command locally and in CI, starts from the real seed, and serializes tests that share a database. GradStudio exposed runner races, seed-vs-service counter drift, and test env-loading differences between CI and local shells; a repeatable fresh-seed gate established on day one would catch those failures before implementation is merged.
