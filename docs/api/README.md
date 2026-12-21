# GradStudio API contract · PA#3

**Base path** `/api`. The SPA uses relative URLs. Vite proxies `/api` to `http://localhost:3001` in both dev and preview. Protected requests include `Authorization: Bearer <token>`. Use the role from the authenticated account. Roles are `customer`, `admin`, `staff` and `superadmin`.

JSON fields use camelCase. IDs are opaque strings. Amounts are integer VND. Timestamps are ISO 8601 with offsets, and studio operations use `Asia/Ho_Chi_Minh`. Use JSON booleans and integers as shown. Fields in examples are part of the response shape. An empty list is `[]`. A nullable field is present with `null` when absent. Endpoints take no extra query parameters. Send only documented request fields and reject unknown body fields with the shared `400` response.

### Responses

- `200` for reads and actions returning a body. `201` for newly created records. JSON responses use `application/json`. Private preview files are the binary exception.
- `400 VALIDATION_ERROR` for invalid JSON, missing or invalid fields. Include a field-to-message map for field errors. Other `400` codes are listed at the relevant endpoint.
- `401 UNAUTHENTICATED` for missing or invalid Bearer credentials. `403 FORBIDDEN` for a role that cannot use the endpoint. `404 NOT_FOUND` for unknown records and records outside the caller’s ownership or assignment. `409` for business conflicts. `413 UPLOAD_TOO_LARGE` for file size violations.
- In mock `error` mode, return `500 MOCK_ERROR` except for login. Other unexpected failures use `500 INTERNAL_ERROR`. Mock `empty` returns empty arrays at every depth, keeping single-record endpoints accessible. See the team plan for the four modes.
- Every API error has `error.code`, `error.message` and `error.fields`. A non-field error has `fields: {}`. Use meaningful business messages. For example, report the resource and reason when a slot clashes.

```json
{"error":{"code":"VALIDATION_ERROR","message":"Check the indicated fields.","fields":{"email":"Enter a valid email address."}}}
```

### Vietnamese status labels

| Resource | API code | UI label |
| --- | --- | --- |
| Conversation | `NEW` | Chưa trả lời |
| Conversation | `CONSULTING` | Đang tư vấn |
| Conversation | `SCHEDULED` | Đã chốt lịch |
| Conversation | `COMPLETED` | Hoàn thành |
| Booking | `PENDING_DEPOSIT` | Chờ cọc 30% |
| Booking | `CONFIRMED` | Đã đặt lịch |
| Booking | `COMPLETED` | Hoàn thành |
| Booking | `CANCELLED` | Đã hủy |
| Payment status on booking | `UNPAID`, `DEPOSIT_PAID`, `PAID` | Chưa thanh toán, Đã cọc, Đã thanh toán |
| Proposal | `PENDING`, `ACCEPTED`, `DECLINED` | Chờ phản hồi, Đã đồng ý, Đã từ chối |

### Example order and seed

Run the course checker against a fresh mock in `normal` mode. The numbered files are ordered to share state in one checker run. Code uses IDs returned by the API. Specific IDs in the examples define deterministic PA#3 fixture data.

| Record | Initial fixture or creation rule |
| --- | --- |
| Demo accounts | Seed accounts from `FRONTEND.md` and `BACKEND.md`. IDs are `u-linh`, `u-thao`, `u-mai`, `u-tuan`, `u-staff3`, `u-superadmin` and `u-customer2`. `u-admin2` is created in the Admin account example. |
| Catalogue | Seed the exact entries from `01-catalog.md`. The reference package includes make-up and allows 30 photos. Keep referenced illustrations available offline. |
| Studio opening and reminders | Open 08:00–18:00. Reminder lead time 24 hours. Use a fixed mock clock of `2026-10-25T12:00:00+07:00` for sample post-shoot and reminder states. The PA#3 story permits booking this demo date. |
| Staff, room and clash | Mai is busy 08:00–12:00 on 24/10/2026. Tuấn and Phòng B are free for the agreed 14:00–16:00 shoot. The available alternative includes make-up with Mai from 13:00 to 14:00. |
| Navigation and ownership fixtures | `GS-1021` belongs to Linh (`CONFIRMED`, `PAID`, `finalFileUrl: null`). `GS-1023` belongs to Linh and is linked to `conv-1023`. It is confirmed with the deposit paid and has 31 sample previews (`preview-1023-01` through `preview-1023-31`) to test the 30-photo limit, plus seeded `job-1023` and `rem-1023`. `GS-1022` belongs to customer2, starts pending deposit and is used for ownership, rescheduling and cancellation. |
| Fresh-seed rule (PA#4) | Each numbered contract `.md` file must run standalone on a fresh seed (`stop server -> npm run seed -> npm start` before each file). |
| Main flow | Fresh seed has no `conv-1024` or `GS-1024`. The first conversation and proposal in the examples become `conv-1024` and `prop-1`. Creating its booking returns `GS-1024`. Initial payment attempts are `pay-1`, `pay-2` and `pay-3`. Assign `job-1` to Mai and `job-2` to Tuấn on successful deposit. Add `rem-1` and keep the main gallery empty until Staff uploads `preview-1`. |

### Endpoint index

| Method | Path | Access | Resource file | Flow |
| --- | --- | --- | --- | --- |
| `GET` | `/api/catalog` | Public | [01-catalog.md](01-catalog.md) | G1 |
| `POST` | `/api/auth/login` | Public | [02-auth.md](02-auth.md) | G2 |
| `GET` | `/api/conversations` | customer, admin | [03-conversations.md](03-conversations.md) | G3–G4 |
| `POST` | `/api/conversations` | customer | [03-conversations.md](03-conversations.md) | G3 |
| `GET` | `/api/conversations/:conversationId` | customer, admin | [03-conversations.md](03-conversations.md) | G3–G6 |
| `POST` | `/api/conversations/:conversationId/messages` | customer, admin | [03-conversations.md](03-conversations.md) | G3–G4 |
| `GET` | `/api/resources` | admin | [04-availability.md](04-availability.md) | G5/G10 |
| `POST` | `/api/availability/check` | admin | [04-availability.md](04-availability.md) | G5/G10 |
| `POST` | `/api/conversations/:conversationId/proposals` | admin | [05-proposals.md](05-proposals.md) | G5–G6 |
| `POST` | `/api/conversations/:conversationId/proposals/:proposalId/decision` | customer | [05-proposals.md](05-proposals.md) | G6 |
| `POST` | `/api/bookings` | admin | [06-bookings.md](06-bookings.md) | G6 |
| `GET` | `/api/bookings` | customer, admin | [06-bookings.md](06-bookings.md) | G7/G10 |
| `GET` | `/api/bookings/:bookingId` | customer, admin | [06-bookings.md](06-bookings.md) | G7/G10 |
| `PATCH` | `/api/bookings/:bookingId/schedule` | admin | [06-bookings.md](06-bookings.md) | G10 |
| `POST` | `/api/bookings/:bookingId/cancel` | admin | [06-bookings.md](06-bookings.md) | G10 |
| `GET` | `/api/admin-accounts` | superadmin | [07-admin-accounts.md](07-admin-accounts.md) | G11 |
| `POST` | `/api/admin-accounts` | superadmin | [07-admin-accounts.md](07-admin-accounts.md) | G11 |
| `GET` | `/api/settings` | superadmin | [08-settings.md](08-settings.md) | G11 |
| `PUT` | `/api/settings` | superadmin | [08-settings.md](08-settings.md) | G11 |
| `GET` | `/api/bookings/:bookingId/payments` | customer | [09-payments.md](09-payments.md) | G7/G9 |
| `POST` | `/api/bookings/:bookingId/payments` | customer | [09-payments.md](09-payments.md) | G7/G9 |
| `GET` | `/api/payments/return` | Public (redirect) | [09-payments.md](09-payments.md) | G7/G9 |
| `POST` | `/api/payments/return` | Public (redirect) | [09-payments.md](09-payments.md) | G7/G9 |
| `GET` | `/api/payments/:paymentId` | customer | [09-payments.md](09-payments.md) | G7/G9 |
| `POST` | `/api/payments/:paymentId/result` | customer | [09-payments.md](09-payments.md) | G7/G9 |
| `GET` | `/api/reminders` | customer | [10-reminders.md](10-reminders.md) | G7 |
| `GET` | `/api/jobs` | staff | [11-jobs.md](11-jobs.md) | G8 |
| `PATCH` | `/api/jobs/:jobId` | staff | [11-jobs.md](11-jobs.md) | G8 |
| `POST` | `/api/bookings/:bookingId/previews` | staff | [12-gallery.md](12-gallery.md) | G8 |
| `GET` | `/api/bookings/:bookingId/previews` | customer, staff | [12-gallery.md](12-gallery.md) | G8/G9 |
| `GET` | `/api/bookings/:bookingId/previews/:previewId/file` | customer, staff | [12-gallery.md](12-gallery.md) | G8/G9 |
| `PUT` | `/api/bookings/:bookingId/selection` | customer | [12-gallery.md](12-gallery.md) | G9 |
| `PUT` | `/api/bookings/:bookingId/final-link` | admin | [13-final-link.md](13-final-link.md) | G10 |
| `POST` | `/api/bookings/:bookingId/receive` | customer | [14-delivery.md](14-delivery.md) | G9 |

## Changes

- 2026-11-24 · Initial PA#3 contract for mock and React integration.
- 2026-12-17 · PA#4 fresh-seed: document `u-staff3`, `GS-1021`, `job-1023`, `rem-1023`, `BACKEND.md` demo accounts, and standalone per-file fresh-seed execution.
- 2026-12-21 · PA#4 contract sync: list `GET /api/bookings/:bookingId/payments` (pending payment discovery) and zero-trust `GET`/`POST /api/payments/return` redirect bridge in the endpoint index.
