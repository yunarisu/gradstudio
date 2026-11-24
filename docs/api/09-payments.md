# Payments

Customers may access only payment attempts for their own bookings. All amounts are server-derived. The attempt shape has `id`, `bookingId`, `kind`, `amount`, `status` (`PENDING`, `SUCCEEDED`, `FAILED`) and nullable `failureReason`. After settlement, fetch or use the returned booking state. The PA#3 test checkout navigates to `/payments/return?paymentId=<id>&resultToken=<token>` with `demo-<id>-succeeded` or `demo-<id>-failed`. Those tokens are mock fixtures. In PA#4, the checkout adapter normalizes the provider callback to the same return URL and the API verifies the result. The frontend uses the returned `checkoutUrl` and submits the opaque result token through the same contract.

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

{"payment":{"id":"pay-1","bookingId":"GS-1024","kind":"DEPOSIT","amount":540000,"status":"PENDING","failureReason":null},"checkoutUrl":"/payments/test/pay-1"}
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

**Access** customer. Require `resultToken` (string, 1–2048 chars). Unknown or mismatched tokens return `400 INVALID_PAYMENT_RESULT` and leave state intact. Return `{payment,booking}`. A verified failure settles the attempt as `FAILED` and leaves the booking unchanged. Recheck the booking and charge preconditions at settlement, including cancellation. If the booking no longer permits the charge, settle the mock attempt as `FAILED` with a reason and keep the booking unchanged. A successful deposit checks resources again before setting `CONFIRMED` / `DEPOSIT_PAID`; a clash settles the attempt as `FAILED` with the clash reason and leaves the booking pending. Successful deposit creates assigned jobs and a reminder once. Successful balance sets `PAID` and leaves booking status `CONFIRMED`. Replaying the same result returns the settled attempt and current booking; a different result for an already settled attempt returns `409 PAYMENT_ALREADY_SETTLED`

```http
POST /api/payments/pay-1/result
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{"resultToken":"demo-pay-1-failed"}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"payment":{"id":"pay-1","bookingId":"GS-1024","kind":"DEPOSIT","amount":540000,"status":"FAILED","failureReason":"Thanh toán thử thất bại."},"booking":{"id":"GS-1024","conversationId":"conv-1024","customerId":"u-linh","packageId":"graduation-premium","packageName":"Gói Tốt nghiệp Premium","photoLimit":30,"segments":[{"kind":"MAKEUP","startAt":"2026-10-24T13:00:00+07:00","endAt":"2026-10-24T14:00:00+07:00","staffId":"u-mai","roomId":null},{"kind":"SHOOT","startAt":"2026-10-24T14:00:00+07:00","endAt":"2026-10-24T16:00:00+07:00","staffId":"u-tuan","roomId":"room-b"}],"money":{"currency":"VND","total":1800000,"deposit":540000,"balance":1260000},"status":"PENDING_DEPOSIT","paymentStatus":"UNPAID","finalFileUrl":null}}
```

**Retry deposit after failure.**

```http
POST /api/bookings/GS-1024/payments
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{"kind":"DEPOSIT"}
```

```http
HTTP/1.1 201 Created
Content-Type: application/json

{"payment":{"id":"pay-2","bookingId":"GS-1024","kind":"DEPOSIT","amount":540000,"status":"PENDING","failureReason":null},"checkoutUrl":"/payments/test/pay-2"}
```

```http
POST /api/payments/pay-2/result
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{"resultToken":"demo-pay-2-succeeded"}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"payment":{"id":"pay-2","bookingId":"GS-1024","kind":"DEPOSIT","amount":540000,"status":"SUCCEEDED","failureReason":null},"booking":{"id":"GS-1024","conversationId":"conv-1024","customerId":"u-linh","packageId":"graduation-premium","packageName":"Gói Tốt nghiệp Premium","photoLimit":30,"segments":[{"kind":"MAKEUP","startAt":"2026-10-24T13:00:00+07:00","endAt":"2026-10-24T14:00:00+07:00","staffId":"u-mai","roomId":null},{"kind":"SHOOT","startAt":"2026-10-24T14:00:00+07:00","endAt":"2026-10-24T16:00:00+07:00","staffId":"u-tuan","roomId":"room-b"}],"money":{"currency":"VND","total":1800000,"deposit":540000,"balance":1260000},"status":"CONFIRMED","paymentStatus":"DEPOSIT_PAID","finalFileUrl":null}}
```

## Changes

- 2026-11-24 · Initial PA#3 contract for mock and React integration.
