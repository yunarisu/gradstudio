# GradStudio · PA#3 front end

## Team

| Full name | Student ID |
| --- | --- |
| Nguyễn Phạm Thái Tài | 24120434 |
| Vũ Lê Bá Phúc | 24120415 |
| Thái Hoàng | 24120316 |

## How to run it

Vite 8.3.5 requires Node 20.19+ on the 20.x line or Node 22.12+. The November 27 build used Node 26.13.1 and npm 11.20.0.

Start the integrated mock from the repository root (`gradstudio/`).

```sh
MOCK_MODE=normal node mock/server.mjs
```

From a second terminal, start the client. Both Vite servers proxy `/api` to `http://localhost:3001`.

```sh
cd client
npm ci
npm run dev
```

To verify the built app from `client/`, run `npm run build` and `npx vite preview`.

## Demo accounts

| Name in examples | Role | E-mail | Password |
| --- | --- | --- | --- |
| `linh` | customer | `linh@gradstudio.test` | `linh-demo` |
| `thao` | admin | `thao@gradstudio.test` | `thao-demo` |
| `mai` | staff | `mai@gradstudio.test` | `mai-demo` |
| `tuan` | staff | `tuan@gradstudio.test` | `tuan-demo` |
| `superadmin` | superadmin | `superadmin@gradstudio.test` | `superadmin-demo` |
| `customer2` | customer | `customer2@gradstudio.test` | `customer2-demo` |

## Routes

The client registers all G1–G11 routes in `client/src/app/AppRouter.jsx` across the public catalogue, sign-in, Customer, Admin, Staff, and Superadmin role groups. A protected URL opened while signed out is saved for return after sign-in with the appropriate role.

| Browser URL | Role | Flow | API calls and prerequisites |
| --- | --- | --- | --- |
| `/` | Public | G1 | `GET /api/catalog` |
| `/sign-in` | Public | G2 | `POST /api/auth/login` |
| `/customer` | Customer | G2/G7 | Customer home links to conversations and bookings, and loads `GET /api/reminders`. |
| `/customer/conversations` | Customer | G3 | `GET /api/catalog`, `GET /api/conversations`, `POST /api/conversations` |
| `/customer/conversations/conv-1023` | Customer | G3/G6 | `GET /api/conversations/:conversationId`, `GET /api/catalog` to display service and package names, `POST /api/conversations/:conversationId/messages`, `POST /api/conversations/:conversationId/proposals/:proposalId/decision` when a proposal is pending |
| `/customer/bookings` | Customer | G7 | `GET /api/bookings` |
| `/customer/bookings/GS-1023` | Customer | G7/G9 | `GET /api/bookings/:bookingId`, `POST /api/bookings/:bookingId/payments` when the charge is available, links to `/customer/bookings/:bookingId/gallery` |
| `/customer/bookings/GS-1023/gallery` | Customer | G9 | `GET /api/bookings/:bookingId`, `GET /api/bookings/:bookingId/previews`, `GET /api/bookings/:bookingId/previews/:previewId/file`, `PUT /api/bookings/:bookingId/selection`, `POST /api/bookings/:bookingId/payments`, `POST /api/bookings/:bookingId/receive` when ready |
| `/payments/test/pay-1` | Customer | G7/G9 | `GET /api/payments/:paymentId` (after G7). Requires an attempt created by the booking payment action; `/payments/test` (missing ID) or opening early shows a fallback message. |
| `/payments/return?paymentId=pay-1&resultToken=demo-pay-1-succeeded` | Customer | G7/G9 | `GET /api/payments/:paymentId`, `POST /api/payments/:paymentId/result` (after G7). Requires a checkout attempt and provider result; shows a fallback message when query parameters or prerequisites are missing. |
| `/admin/conversations` | Admin | G2/G4 | `GET /api/conversations`; filter by all four conversation statuses. |
| `/admin/conversations/conv-1023` | Admin | G4–G6 | `GET /api/conversations/:conversationId`, `GET /api/catalog`, `GET /api/resources`, `POST /api/availability/check`, `POST /api/conversations/:conversationId/messages`, `POST /api/conversations/:conversationId/proposals`, `POST /api/bookings` only after the current proposal is accepted |
| `/admin/bookings` | Admin | G10 | `GET /api/bookings` |
| `/admin/bookings/GS-1023` | Admin | G10 | `GET /api/bookings/:bookingId`, `GET /api/resources`, `POST /api/availability/check`, `PATCH /api/bookings/:bookingId/schedule`, `POST /api/bookings/:bookingId/cancel`, `PUT /api/bookings/:bookingId/final-link` when eligible |
| `/staff/jobs` | Staff | G8 | `GET /api/jobs`, `PATCH /api/jobs/:jobId`, `GET /api/bookings/:bookingId/previews`, `GET /api/bookings/:bookingId/previews/:previewId/file`, and `POST /api/bookings/:bookingId/previews` when assigned (optional `?bookingId=...` query opens that booking's gallery). |
| `/superadmin/admins` | Superadmin | G11 | `GET /api/admin-accounts`, `POST /api/admin-accounts` |
| `/superadmin/settings` | Superadmin | G11 | `GET /api/settings`, `PUT /api/settings` |

## Product owner decisions

No additional decision is recorded at contract handoff. Add the post and its effect if the team uses one.

## Libraries

React and React DOM render the app, Vite provides the dev server and build, and React Router's BrowserRouter handles direct URLs and role navigation. The app uses plain CSS and PA#2's local illustrations. For CI quality checks, `@biomejs/biome` (`2.6.9` in `devDependencies`) runs formatting verification (`format:check`) and recommended lint checks (`lint`) without runtime dependencies, and `test:ci` uses Node's built-in `node:test` runner with no extra test library.

## Shared client

- Register a protected screen in its role group in `client/src/app/AppRouter.jsx`. Use `paths.js` for shared navigation and `AppLayout.jsx` for the shell. Role checks and authorized return after sign-in use the same route registration.
- Import `useSession` from `client/src/shared/session/SessionProvider.jsx` to access `user`, `token`, `signOut`, and `request`. Call `request('/api/...', { protected: true, method: 'POST', body })` for a protected JSON write. The client attaches the Bearer token, serializes the body, and clears the stored session on a protected 401. Errors expose `status`, `code`, `message`, and `fields`.
- Use `useApiQuery('/api/...', { protected: true })` for a protected JSON read. Use its `loading`, `data`, `error`, and `retry` in the view. Use `setData` when a write returns the same response shape, or `retry` to read it again. Omit `protected` for public reads such as the catalogue.
- Build feature layouts with `shared/styles.css` tokens and primitives such as `.shell`, `.panel`, `.stack`, `.field`, and `.button`. Keep feature styles beside the screens that use them.

## Not done

All G1–G11 routes are integrated into `client/src/app/AppRouter.jsx`, verified end-to-end on the built app (`npx vite preview`) against `mock/server.mjs`, and checked with Biome, `node:test`, `contract-check.mjs`, and W3C Nu HTML Validator. Remaining PA#3 scope boundaries:

| Area | PA#3 boundary | Status |
| --- | --- | --- |
| Backend persistence & external services | `mock/server.mjs` holds an in-memory store seeded from `mock/data/*.json` on startup, uses simulated payment checkout/return (`PAYMENT_MODE`), and models reminder emails without sending real mail (`EMAIL_MODE`). | Expected PA#3 mock scope; real Express/database persistence belongs to PA#4. |
| Client unit test coverage | `npm run test:ci` runs 10 `node:test` cases against the shared API request layer (`client/src/shared/api/request.js`); full UI flows and responsive/HTML checks are covered by `checks/pa3-integration-check.mjs` and `checks/pa3-validate-html.py`. | `test:ci` passes 10/10; `pa3-integration-check.mjs` passes 19/19; W3C Nu passes 0 errors across 14 screens. |
| Remote GitHub Actions CI | `.github/workflows/ci.yml` executes `npm ci`, `npm run format:check`, `npm run lint`, and `npm run test:ci` on push/PR to `main`. | All workflow commands pass locally on the latest `main` build. |
