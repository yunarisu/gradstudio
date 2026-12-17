# Final file link

## `PUT /api/bookings/:bookingId/final-link`

**Access** admin. Require `url` (1–2048 chars, absolute HTTPS or local `/assets/...` for the PA#3 fixture). Invalid URLs return `400 VALIDATION_ERROR`. Only a `CONFIRMED`, fully paid booking can attach or replace this link; otherwise return `409 FINAL_LINK_NOT_ALLOWED`. Return `{booking}`

```http
PUT /api/bookings/GS-1021/final-link
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{"url":"/assets/graduation.svg"}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"booking":{"id":"GS-1021","conversationId":null,"customerId":"u-linh","packageId":"graduation-premium","packageName":"Gói Tốt nghiệp Premium","photoLimit":30,"segments":[{"kind":"SHOOT","startAt":"2026-10-22T14:00:00+07:00","endAt":"2026-10-22T16:00:00+07:00","staffId":"u-tuan","roomId":"room-b"}],"money":{"currency":"VND","total":1800000,"deposit":540000,"balance":1260000},"status":"CONFIRMED","paymentStatus":"PAID","finalFileUrl":"/assets/graduation.svg"}}
```

## Changes

- 2026-11-24 · Initial PA#3 contract for mock and React integration.
- 2026-12-17 · PA#4 fresh-seed: switch example to seeded `CONFIRMED` + `PAID` booking `GS-1021` so `13-final-link.md` runs standalone on a fresh seed.
