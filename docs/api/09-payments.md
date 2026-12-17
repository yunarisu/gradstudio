# Payments

Customers may access only attempts for their own bookings; unknown or unowned attempts return `404 NOT_FOUND`. All amounts are server-derived: total 1,800,000 VND, deposit 540,000 VND and balance 1,260,000 VND. Attempts contain `id`, `bookingId`, `kind`, `amount`, `status` (`PENDING`, `SUCCEEDED`, `FAILED`) and nullable `failureReason`.

Use a real sandbox checkout through the returned `checkoutUrl`. The server must verify the gateway signature and query status through the gateway API, binding the transaction to the attempt, booking, charge kind, currency VND and exact server-derived amount. Unsigned browser return parameters and demo tokens cannot prove payment.

**Provider pending:** the final provider, credentials, signature/callback format, transaction lookup and sandbox success/failure procedures are not confirmed. Provider-specific instructions and verified settlement examples remain pending; no verified transactions are fabricated.

## Fresh-seed setup

Run this file alone after reseeding. These requests reproduce the existing [conversation](03-conversations.md), [proposal](05-proposals.md) and [booking](06-bookings.md) contracts without executing other files. The checker obtains tokens through the shared login contract and seeded accounts.

```http
POST /api/conversations
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{"message":"Em muốn chụp tốt nghiệp có trang điểm lúc 09:00.","bookingRequest":{"serviceId":"graduation","preferredStartAt":"2026-10-24T09:00:00+07:00","extraIds":["makeup"]}}
```

```http
HTTP/1.1 201 Created
Content-Type: application/json

{"conversation":{"id":"conv-1024","customerId":"u-linh","customerName":"Linh","status":"NEW","bookingRequest":{"serviceId":"graduation","preferredStartAt":"2026-10-24T09:00:00+07:00","extraIds":["makeup"]},"proposal":null,"bookingId":null,"messages":[{"id":"msg-1","senderId":"u-linh","text":"Em muốn chụp tốt nghiệp có trang điểm lúc 09:00."}]}}
```

```http
POST /api/conversations/conv-1024/messages
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{"text":"Studio sẽ kiểm tra lịch và gửi giờ thay thế."}
```

```http
HTTP/1.1 201 Created
Content-Type: application/json

{"conversation":{"id":"conv-1024","customerId":"u-linh","customerName":"Linh","status":"CONSULTING","bookingRequest":{"serviceId":"graduation","preferredStartAt":"2026-10-24T09:00:00+07:00","extraIds":["makeup"]},"proposal":null,"bookingId":null,"messages":[{"id":"msg-1","senderId":"u-linh","text":"Em muốn chụp tốt nghiệp có trang điểm lúc 09:00."},{"id":"msg-2","senderId":"u-thao","text":"Studio sẽ kiểm tra lịch và gửi giờ thay thế."}]}}
```

```http
POST /api/conversations/conv-1024/proposals
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{"packageId":"graduation-premium","extraIds":["makeup"],"segments":[{"kind":"MAKEUP","startAt":"2026-10-24T13:00:00+07:00","endAt":"2026-10-24T14:00:00+07:00","staffId":"u-mai","roomId":null},{"kind":"SHOOT","startAt":"2026-10-24T14:00:00+07:00","endAt":"2026-10-24T16:00:00+07:00","staffId":"u-tuan","roomId":"room-b"}]}
```

```http
HTTP/1.1 201 Created
Content-Type: application/json

{"conversation":{"id":"conv-1024","customerId":"u-linh","customerName":"Linh","status":"CONSULTING","bookingRequest":{"serviceId":"graduation","preferredStartAt":"2026-10-24T09:00:00+07:00","extraIds":["makeup"]},"proposal":{"id":"prop-1","packageId":"graduation-premium","extraIds":["makeup"],"segments":[{"kind":"MAKEUP","startAt":"2026-10-24T13:00:00+07:00","endAt":"2026-10-24T14:00:00+07:00","staffId":"u-mai","roomId":null},{"kind":"SHOOT","startAt":"2026-10-24T14:00:00+07:00","endAt":"2026-10-24T16:00:00+07:00","staffId":"u-tuan","roomId":"room-b"}],"status":"PENDING"},"bookingId":null,"messages":[{"id":"msg-1","senderId":"u-linh","text":"Em muốn chụp tốt nghiệp có trang điểm lúc 09:00."},{"id":"msg-2","senderId":"u-thao","text":"Studio sẽ kiểm tra lịch và gửi giờ thay thế."}]}}
```

```http
POST /api/conversations/conv-1024/proposals/prop-1/decision
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{"decision":"ACCEPT"}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"conversation":{"id":"conv-1024","customerId":"u-linh","customerName":"Linh","status":"SCHEDULED","bookingRequest":{"serviceId":"graduation","preferredStartAt":"2026-10-24T09:00:00+07:00","extraIds":["makeup"]},"proposal":{"id":"prop-1","packageId":"graduation-premium","extraIds":["makeup"],"segments":[{"kind":"MAKEUP","startAt":"2026-10-24T13:00:00+07:00","endAt":"2026-10-24T14:00:00+07:00","staffId":"u-mai","roomId":null},{"kind":"SHOOT","startAt":"2026-10-24T14:00:00+07:00","endAt":"2026-10-24T16:00:00+07:00","staffId":"u-tuan","roomId":"room-b"}],"status":"ACCEPTED"},"bookingId":null,"messages":[{"id":"msg-1","senderId":"u-linh","text":"Em muốn chụp tốt nghiệp có trang điểm lúc 09:00."},{"id":"msg-2","senderId":"u-thao","text":"Studio sẽ kiểm tra lịch và gửi giờ thay thế."}]}}
```

```http
POST /api/bookings
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{"conversationId":"conv-1024","proposalId":"prop-1"}
```

```http
HTTP/1.1 201 Created
Content-Type: application/json

{"booking":{"id":"GS-1024","conversationId":"conv-1024","customerId":"u-linh","packageId":"graduation-premium","packageName":"Gói Tốt nghiệp Premium","photoLimit":30,"segments":[{"kind":"MAKEUP","startAt":"2026-10-24T13:00:00+07:00","endAt":"2026-10-24T14:00:00+07:00","staffId":"u-mai","roomId":null},{"kind":"SHOOT","startAt":"2026-10-24T14:00:00+07:00","endAt":"2026-10-24T16:00:00+07:00","staffId":"u-tuan","roomId":"room-b"}],"money":{"currency":"VND","total":1800000,"deposit":540000,"balance":1260000},"status":"PENDING_DEPOSIT","paymentStatus":"UNPAID","finalFileUrl":null}}
```

## `POST /api/bookings/:bookingId/payments`

**Access** customer. Require `kind` of `DEPOSIT` or `BALANCE`; invalid values return `400 VALIDATION_ERROR`. Deposit requires `PENDING_DEPOSIT` / `UNPAID`. Balance requires `CONFIRMED` / `DEPOSIT_PAID`, a completed shoot time and a nonempty saved selection. While a balance attempt is pending, selection changes are refused. An invalid transition returns `409 PAYMENT_NOT_ALLOWED`. A second pending attempt for the same charge returns `409 PAYMENT_PENDING`. Return `{payment,checkoutUrl}`

```http
POST /api/bookings/GS-1024/payments
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{"kind":"DEPOSIT"}
```

```http
HTTP/1.1 201 Created
Content-Type: application/json

{"payment":{"id":"pay-1","bookingId":"GS-1024","kind":"DEPOSIT","amount":540000,"status":"PENDING","failureReason":null},"checkoutUrl":"…"}
```

## `GET /api/payments/:paymentId`

**Access** customer. Return `{payment}` for checkout and return-route rendering. Return `404 NOT_FOUND` for an unknown or unowned attempt

```http
GET /api/payments/pay-1
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"payment":{"id":"pay-1","bookingId":"GS-1024","kind":"DEPOSIT","amount":540000,"status":"PENDING","failureReason":null}}
```

## `POST /api/payments/:paymentId/result`

**Access** customer. Require `resultToken` (string, 1–2048 chars). Forged, unknown, mismatched or unverifiable tokens return `400 INVALID_PAYMENT_RESULT` without changing state. Verify gateway status, signature and amount as described above. Return `{payment,booking}` for verified settlement; fetch or use the returned booking state afterward.

A verified gateway failure settles the attempt as `FAILED` with a Vietnamese reason and leaves the booking unchanged; a new attempt may then be created. Closing checkout or an unsigned cancellation parameter cannot settle an attempt: retain `PENDING` until gateway verification establishes the outcome. A provider-confirmed terminal cancellation is a failed attempt with a reason.

Recheck booking and charge preconditions at settlement, including cancellation and the exact outstanding amount. If the booking no longer permits the charge, settle the attempt as `FAILED` with a reason and leave the booking unchanged; never revive a cancelled booking. Successful deposit rechecks resources before setting `CONFIRMED` / `DEPOSIT_PAID`; a clash settles the attempt as `FAILED` with the clash reason and leaves the booking pending. Successful deposit creates assigned jobs and a reminder once. Successful balance sets `PAID` and leaves booking status `CONFIRMED`.

Replaying the same verified result returns the settled attempt and current booking without duplicate charges, jobs or reminders. A different result for an already settled attempt returns `409 PAYMENT_ALREADY_SETTLED`; forged results cannot bypass verification as replays. Persist settlement atomically to prevent concurrent duplicate effects. Provider-confirmed funds received after booking cancellation or a resource clash require reconciliation; provider-specific refund/reconciliation procedures remain pending and no refund endpoint is defined here.

**Forged result:** this invented token must leave `pay-1` pending and the booking at `PENDING_DEPOSIT` / `UNPAID`.

```http
POST /api/payments/pay-1/result
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{"resultToken":"forged-payment-result"}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error":{"code":"INVALID_PAYMENT_RESULT","message":"Kết quả thanh toán không hợp lệ.","fields":{}}}
```

```http
GET /api/payments/pay-1
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"payment":{"id":"pay-1","bookingId":"GS-1024","kind":"DEPOSIT","amount":540000,"status":"PENDING","failureReason":null}}
```

## Changes

- 2026-12-17 · Add standalone booking setup, exact amounts, sandbox verification and forged-result rejection; provider-specific settlement checks pending.

- 2026-11-24 · Initial PA#3 contract for mock and React integration.
