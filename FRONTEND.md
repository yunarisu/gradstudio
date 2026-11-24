# GradStudio · PA#3 front end

## Team

| Full name | Student ID |
| --- | --- |
| Nguyễn Phạm Thái Tài | 24120434 |
| Vũ Lê Bá Phúc | 24120415 |
| Thái Hoàng | 24120316 |

## How to run it

Planned commands once the mock and React app are implemented. Start the mock with `node mock/server.mjs` from the repository root. In `client/`, run `npm ci` and `npm run dev`. To verify the build, run `npm run build` followed by `npx vite preview` in `client/`.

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

Planned paths for BrowserRouter. The token protects each role route. The role homes are `/customer`, `/admin/conversations`, `/staff/jobs` and `/superadmin/admins`. A protected URL opened while signed out is saved for return after authorized sign-in.

| Browser URL | Role | Flow | API calls and prerequisites |
| --- | --- | --- | --- |
| `/` | Public | G1 | `GET /api/catalog` |
| `/sign-in` | Public | G2 | `POST /api/auth/login` |
| `/customer` | Customer | G2/G7 | `GET /api/reminders` |
| `/customer/conversations` | Customer | G3 | `GET /api/catalog`, `GET /api/conversations`, `POST /api/conversations` |
| `/customer/conversations/conv-1023` | Customer | G3/G6 | `GET /api/conversations/:conversationId`, `POST /api/conversations/:conversationId/messages`, `POST /api/conversations/:conversationId/proposals/:proposalId/decision` when a proposal is pending |
| `/customer/bookings` | Customer | G7 | `GET /api/bookings` |
| `/customer/bookings/GS-1023` | Customer | G7/G9 | `GET /api/bookings/:bookingId`, `POST /api/bookings/:bookingId/payments` when the charge is available |
| `/customer/bookings/GS-1023/gallery` | Customer | G9 | `GET /api/bookings/:bookingId`, `GET /api/bookings/:bookingId/previews`, `GET /api/bookings/:bookingId/previews/:previewId/file`, `PUT /api/bookings/:bookingId/selection`, `POST /api/bookings/:bookingId/payments`, `POST /api/bookings/:bookingId/receive` when ready |
| `/payments/test/pay-1` | Customer | G7/G9 | `GET /api/payments/:paymentId`. Requires an attempt created by the booking payment action. Show a message if opened before that action. |
| `/payments/return?paymentId=pay-1&resultToken=demo-pay-1-succeeded` | Customer | G7/G9 | `GET /api/payments/:paymentId`, `POST /api/payments/:paymentId/result`. Requires a checkout attempt and its provider result. Show a message when the prerequisites are missing. |
| `/admin/conversations` | Admin | G4 | `GET /api/conversations` |
| `/admin/conversations/conv-1023` | Admin | G4–G6 | `GET /api/conversations/:conversationId`, `GET /api/catalog`, `GET /api/resources`, `POST /api/availability/check`, `POST /api/conversations/:conversationId/messages`, `POST /api/conversations/:conversationId/proposals`, `POST /api/bookings` when an accepted proposal exists |
| `/admin/bookings` | Admin | G10 | `GET /api/bookings` |
| `/admin/bookings/GS-1023` | Admin | G10 | `GET /api/bookings/:bookingId`, `GET /api/resources`, `POST /api/availability/check`, `PATCH /api/bookings/:bookingId/schedule`, `POST /api/bookings/:bookingId/cancel`, `PUT /api/bookings/:bookingId/final-link` when eligible |
| `/staff/jobs` | Staff | G8 | `GET /api/jobs`, `PATCH /api/jobs/:jobId`, `GET /api/bookings/:bookingId/previews`, `GET /api/bookings/:bookingId/previews/:previewId/file`, `POST /api/bookings/:bookingId/previews` when assigned |
| `/superadmin/admins` | Superadmin | G11 | `GET /api/admin-accounts`, `POST /api/admin-accounts` |
| `/superadmin/settings` | Superadmin | G11 | `GET /api/settings`, `PUT /api/settings` |

## Product owner decisions

No additional decision is recorded at contract handoff. Add the post and its effect if the team uses one.

## Libraries

Planned React and Vite for the app and build, React Router with BrowserRouter for direct URLs and role navigation, and plain CSS carried forward from PA#2.

## Not done

At the contract handoff, implementation and browser verification are pending. Update this section before submission.
