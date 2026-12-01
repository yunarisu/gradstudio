# Project instructions — PA#3 React front end

## Stack and repository layout

- **`client/`**: React 19 + Vite 8 + React Router 7 (`BrowserRouter`) + plain CSS (`src/shared/styles.css` tokens and feature-local stylesheets). Local SVG illustrations live in `client/public/assets/`. Vite proxies `/api` to `http://localhost:3001` in both `dev` and `preview`.
- **`mock/`**: `mock/server.mjs` and `mock/handlers/*.mjs` implemented with Node.js built-ins only, seeded from `mock/data/*.json` on startup, supporting four `MOCK_MODE` values (`normal`, `slow`, `error`, `empty`) and a fixed mock clock of `2026-10-25T12:00:00+07:00`.
- **`docs/api/`**: Source-of-truth API contracts covering 31 endpoints across flows G1–G11 and roles `customer`, `admin`, `staff`, and `superadmin`.
- **CI (`.github/workflows/ci.yml`)**: Runs in `client/` on Node 24 using `@biomejs/biome` (`format:check`, `lint`) and Node's built-in `node:test` runner (`test:ci`).
- **Language**: UI copy, labels, and user-facing errors stay in Vietnamese (NFC normalized); technical documentation (`AGENTS.md`, `FRONTEND.md`, `AI-LOG.md`, `SELF_ASSESSMENT_REPORT.md`) is written in English (retained prompts in `brief.md` stay in their original language).

## Standard run and verification commands

From the repository root (`gradstudio/`):

```sh
# Mock server tests
node --test mock/server.test.mjs

# Start a fresh mock server (normal | slow | error | empty)
MOCK_MODE=normal node mock/server.mjs

# Contract compliance check against a freshly started normal mock
node ../Docs/pa3/contract-check.mjs --repo . --base http://localhost:3001

# Confirm contracts and mock remain unmodified
git diff -- docs/api mock
```

From `gradstudio/client/`:

```sh
npm ci
npm run dev
npm run format:check
npm run lint
npm run test:ci
npm run build
npx vite preview
```

After any frontend edit, rebuild `client/dist/` (`npm run build`) and verify the built app via `npx vite preview` against the running mock across all four modes, direct routes/reloads/Back, 360/768/1280 px viewports, form accessibility, and W3C Nu HTML validation on rendered screens.

## Team never list

- **Never alter `docs/api/` or `mock/` to match UI code.** Treat them as read-only sources of truth. If a real contract or mock defect is found, stop, report the exact endpoint with expected vs. observed behavior, and record a `## Changes` entry in the contract file before making any agreed change.
- **Never use absolute backend URLs or external origins in API calls.** Use relative `/api/...` paths only.
- **Never hardcode business data into components.** Catalog items, prices, conversations, proposals, bookings, payment amounts/statuses, jobs, reminders, previews, admin accounts, and settings must come from API responses.
- **Never ship demo controls, debug shortcuts, or unapproved dependencies.** Do not add packages to `client/package.json` or modify `client/package-lock.json` without team agreement.
- **Never omit loading, error + inline Retry, or empty states** on API-backed screens, and never fire duplicate concurrent fetches while loading or duplicate write submissions while a request is pending.
- **Never ship unlabelled inputs, broken `aria-describedby` references, missing API `400` field error mapping, or forms that discard typed input on error.** Only reference error element IDs in `aria-describedby` when the error message is rendered in the DOM.
- **Never break 360/768/1280 px layout or HTML/accessibility rules.** Maintain `scrollWidth <= clientWidth`, no right-edge clipping, standalone buttons/links at least 44 px tall at 360 px, `<header>`/`<nav>`/`<main>`/`<footer>` landmarks, one `<h1>` per screen, unskipped heading levels, `alt` attributes on images, and 0 W3C Nu HTML Validator errors.
- **Never skip checking `git diff -- docs/api mock`** before handoff.
- **Never claim an unrun check passed**, never extrapolate unprinted output, and always distinguish automated script runs from manual human testing.
- **Never commit, push, or alter Git history/config** unless explicitly requested.
