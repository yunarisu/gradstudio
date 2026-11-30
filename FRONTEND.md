# GradStudio · PA#3 front end

## Team

| Full name | Student ID |
| --- | --- |
| Nguyễn Phạm Thái Tài | 24120434 |
| Vũ Lê Bá Phúc | 24120415 |
| Thái Hoàng | 24120316 |

## How to run it

Vite 8.3.5 requires Node 20.19+ on the 20.x line or Node 22.12+. The November 27 build used Node 26.13.1 and npm 11.20.0.

After the integrated mock is available, start it from the repository root.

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

The client registers the catalogue, sign-in, the four role homes, Customer conversation routes, and Admin conversation list/detail routes. Remaining role-specific routes are listed as planned features. A protected URL opened while signed out is saved for return after sign-in with the appropriate role.

| Browser URL | Role | Flow | API calls and prerequisites |
| --- | --- | --- | --- |
| `/` | Public | G1 | `GET /api/catalog` |
| `/sign-in` | Public | G2 | `POST /api/auth/login` |
| `/customer` | Customer | G2/G7 | Customer home links to conversations. G7 adds `GET /api/reminders`. |
| `/customer/conversations` | Customer | G3 | `GET /api/catalog`, `GET /api/conversations`, `POST /api/conversations` |
| `/customer/conversations/conv-1023` | Customer | G3/G6 | `GET /api/conversations/:conversationId`, `GET /api/catalog` to display service and package names, `POST /api/conversations/:conversationId/messages`, `POST /api/conversations/:conversationId/proposals/:proposalId/decision` when a proposal is pending |
| `/customer/bookings` | Customer | G7 | `GET /api/bookings` |
| `/customer/bookings/GS-1023` | Customer | G7/G9 | `GET /api/bookings/:bookingId`, `POST /api/bookings/:bookingId/payments` when the charge is available |
| `/customer/bookings/GS-1023/gallery` | Customer | G9 | `GET /api/bookings/:bookingId`, `GET /api/bookings/:bookingId/previews`, `GET /api/bookings/:bookingId/previews/:previewId/file`, `PUT /api/bookings/:bookingId/selection`, `POST /api/bookings/:bookingId/payments`, `POST /api/bookings/:bookingId/receive` when ready |
| `/payments/test/pay-1` | Customer | G7/G9 | `GET /api/payments/:paymentId`. Requires an attempt created by the booking payment action. Show a message if opened before that action. |
| `/payments/return?paymentId=pay-1&resultToken=demo-pay-1-succeeded` | Customer | G7/G9 | `GET /api/payments/:paymentId`, `POST /api/payments/:paymentId/result`. Requires a checkout attempt and its provider result. Show a message when the prerequisites are missing. |
| `/admin/conversations` | Admin | G2/G4 | `GET /api/conversations`; filter by all four conversation statuses. |
| `/admin/conversations/conv-1023` | Admin | G4–G6 | `GET /api/conversations/:conversationId`, `GET /api/catalog`, `GET /api/resources`, `POST /api/availability/check`, `POST /api/conversations/:conversationId/messages`, `POST /api/conversations/:conversationId/proposals`, `POST /api/bookings` only after the current proposal is accepted |
| `/admin/bookings` | Admin | G10 | `GET /api/bookings` |
| `/admin/bookings/GS-1023` | Admin | G10 | `GET /api/bookings/:bookingId`, `GET /api/resources`, `POST /api/availability/check`, `PATCH /api/bookings/:bookingId/schedule`, `POST /api/bookings/:bookingId/cancel`, `PUT /api/bookings/:bookingId/final-link` when eligible |
| `/staff/jobs` | Staff | G2/G8 | Role landing for G2. G8 adds `GET /api/jobs`, `PATCH /api/jobs/:jobId`, `GET /api/bookings/:bookingId/previews`, `GET /api/bookings/:bookingId/previews/:previewId/file`, and `POST /api/bookings/:bookingId/previews` when assigned. |
| `/superadmin/admins` | Superadmin | G2/G11 | Role landing for G2. G11 adds `GET /api/admin-accounts` and `POST /api/admin-accounts`. |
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

## Browser checks for Hoàng

1. Start a fresh normal mock and run `node ../Docs/pa3/contract-check.mjs --repo . --base http://localhost:3001` from the repository root. Read all `FAIL` and `note` lines. Restart the mock before the browser demo so that `GS-1024` is available.
2. Open the built app at `http://localhost:4173/`. Check the catalogue and the local illustrations while signed out, then follow **Trao đổi với studio**. In a signed-out tab, open `/customer/conversations/conv-1023` directly and sign in as Linh. Check that the detail opens and still loads after refresh. Open the list, use Back, sign out, and use Back to check that a protected page requires sign-in again.
3. Sign in separately as Linh, Thảo, Mai, and Superadmin. Confirm their home paths in the route table and sign out after each. While signed in as Thảo, open Linh's deep link and expect **Không có quyền truy cập**. Sign in as `customer2` and open the same URL to check **Không tìm thấy hội thoại**. Open `/khong-ton-tai` to check **Không tìm thấy trang**.
4. Run the catalogue, sign-in, conversation form, and detail at 360, 768, and 1280 px. Check keyboard access and visible field labels. Add a long unbroken message and verify it wraps in chat. Use `document.documentElement.scrollWidth === document.documentElement.clientWidth` and check that the page scrolls through the chat and form.
5. Restart the mock in `slow`, `empty`, and `error`. Check the catalogue, list, and detail for loading, empty lists or messages, and inline errors. Leave a failed screen open, restart in `normal`, and select **Thử lại**.

## Admin conversation and booking flow

1. Start a fresh normal mock and client. Sign in as Linh, open **Hội thoại**, and start a conversation with the message and booking request in [the conversation contract](docs/api/03-conversations.md): Tốt nghiệp, Trang điểm, 24/10/2026 at 09:00.
2. Sign in as Thảo and open **Hội thoại studio**. Select the new conversation, reply, then use **Kiểm tra lịch**. The UI should report Mai's 08:00–12:00 conflict and offer makeup 13:00–14:00 with the shoot 14:00–16:00 in Phòng B. Use **Gửi lý do trùng lịch cho khách**, apply the alternative, check again, and send the proposal.
3. Before Linh responds, confirm **Tạo booking** is disabled and explains that customer agreement is required. The server independently rejects a premature `POST /api/bookings` with `409 AGREEMENT_REQUIRED`.
4. Sign in as Linh, refresh the conversation, and choose **Đồng ý**. As Thảo, refresh it; the booking button should now be enabled. Create the booking and expect **GS-1024**, `PENDING_DEPOSIT`, total 1,800,000 VND, deposit 540,000 VND, and balance 1,260,000 VND.
5. To hand the pending booking to Hoàng for the deposit UI check, use the same running normal mock. The mock deposit endpoint is `POST /api/bookings/GS-1024/payments` with Linh's Bearer token and `{"kind":"DEPOSIT"}`. It creates a test attempt for 540,000 VND; this is not a real payment. The checkout return can be settled with the matching `demo-pay-<id>-succeeded` or `demo-pay-<id>-failed` token documented in [the payment contract](docs/api/09-payments.md). Do not settle the attempt before Hoàng tests the pending-payment UI.
6. To check stale decisions, have Thảo replace a pending proposal after Linh loaded it. Linh's next decision should return `409 PROPOSAL_NOT_PENDING`; the screen should explain the change and reload the current proposal.

## Not done

The integrated mock and Admin conversation flow are implemented on the PA#3 feature branches. `node --test mock/server.test.mjs` covers the fresh conversation-to-booking flow, the pre-agreement `409 AGREEMENT_REQUIRED` guard, payment attempts, and deposit resource rechecks. Hoàng's customer booking/payment UI remains a separate handoff; do not claim a browser payment check until that UI is integrated and exercised.

| Endpoint | Expected on the integrated mock | Observed at the branch baseline |
| --- | --- | --- |
| G7–G9 Customer booking and payment pages | Booking list/detail, mock deposit checkout and gallery flow | API contract and integrated mock are available; Hoàng's UI route integration and browser verification remain pending |
| Browser handoff | End-to-end Admin create → Customer accept → Admin booking → Customer deposit test | API tests pass; browser verification on the integrated UI remains to be run |

The Admin, Staff, and Superadmin features and G7–G9 routes are scheduled for the November 29 route integration.
