# Payments

Customers may access only attempts for their own bookings; unknown or unowned attempts return `404 NOT_FOUND`. All amounts are server-derived: total 1,800,000 VND, deposit 540,000 VND and balance 1,260,000 VND. Attempts contain `id`, `bookingId`, `kind`, `amount`, `status` (`PENDING`, `SUCCEEDED`, `FAILED`) and nullable `failureReason`.

**Selected provider: 2C2P Sandbox API 4.5.** The server requests hosted checkout through `POST https://sandbox-pgw.2c2p.com/payment/4.5/paymentToken`. Sign the request JWT with the merchant secret using HS256 and send it in the gateway's `payload` envelope. Verify the response JWT signature with the configured merchant secret and allow HS256 only before using its contents. Require a successful Payment Token response, a nonempty `paymentToken`, and a valid HTTPS hosted checkout URL on `sandbox-pgw-ui.2c2p.com`. Return the verified `webPaymentUrl` as GradStudio's existing `checkoutUrl`; token creation does not establish payment success. See the official [Payment Token API](https://developer.2c2p.com/docs/api-payment-token).

Generate a unique provider invoice number (`invoiceNo`) for each payment attempt, including across fresh database seeds. Use a random identifier independent of resettable booking/payment counters; persist the invoice reference against its server-owned attempt before contacting the gateway, and reuse it for retries of that same attempt and subsequent inquiries. A new attempt requires a new invoice. Never accept an invoice supplied by the browser as the trusted lookup reference.

Authenticated server-to-server [Payment Inquiry](https://developer.2c2p.com/docs/api-payment-inquiry) is authoritative: call `POST https://sandbox-pgw.2c2p.com/payment/4.5/paymentInquiry` with the configured `merchantID` and the attempt's persisted `invoiceNo`, using the same HS256-signed JWT request envelope and HS256-only response signature verification. Before reporting a successful settlement, require every returned `merchantID`, `invoiceNo`, `currencyCode` (`VND`) and `amount` to match the configured merchant and server-owned payment attempt exactly, and require transaction `respCode` `0000`. Missing or mismatched settlement fields cannot establish success. Bind the trusted attempt to its booking and charge kind on the server. Unsigned browser return data must never be trusted as proof of payment; the existing `resultToken` input cannot override inquiry verification.

Inquiry code `2002` means **Transaction not found** and normalizes internally to `UNCONFIRMED`, not successful settlement or a terminal failed payment. Keep the payment `PENDING` and booking unchanged while verification remains inconclusive; retry inquiry or reconcile server-side. Pending, unknown, transport-error and unverifiable outcomes likewise cannot establish success. `UNCONFIRMED` is an adapter outcome, not an additional public payment status or response field. See the official [payment response codes](https://developer.2c2p.com/docs/response-code-payment).

**Current sandbox evidence (reported for this milestone):** Payment Token creation and response signature verification passed. Live Payment Inquiry returned `2002 Transaction not found`. Real sandbox settlement remains unverified; no successful transaction result or demo payment token is supplied here. This evidence does not establish end-to-end GradStudio payment-service behavior. The existing GradStudio request/response shapes, fresh-seed examples and forged-result rejection remain unchanged.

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

- 2026-12-17 · Select 2C2P Sandbox API 4.5 hosted checkout and authoritative HS256-verified Payment Inquiry; require seed-independent invoice references and strict settlement matching, document 2002 as UNCONFIRMED, record actual sandbox evidence with settlement unverified, and retain correctly spaced reconciliation wording.

- 2026-12-17 · Add standalone booking setup, exact amounts, sandbox verification and forged-result rejection; provider-specific settlement checks pending.

- 2026-11-24 · Initial PA#3 contract for mock and React integration.
