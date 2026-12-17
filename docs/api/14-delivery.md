# Delivery

Run alone after a fresh seed. Linh owns `GS-1021`, already `CONFIRMED` / `PAID`, with a null conversation and one SHOOT segment. First attach the fixture final URL through the existing [admin endpoint](13-final-link.md). That contract permits this local URL; no new payment is fabricated.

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

## `POST /api/bookings/:bookingId/receive`

**Access** customer. No request body. Require an owned `CONFIRMED` booking with payment status `PAID` and a final file URL. Otherwise return `409 DELIVERY_NOT_READY`; conceal unowned bookings. Set booking and any linked conversation to `COMPLETED`. A repeat by the owner returns the same completed booking. Response is `{booking}`

```http
POST /api/bookings/GS-1021/receive
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"booking":{"id":"GS-1021","conversationId":null,"customerId":"u-linh","packageId":"graduation-premium","packageName":"Gói Tốt nghiệp Premium","photoLimit":30,"segments":[{"kind":"SHOOT","startAt":"2026-10-22T14:00:00+07:00","endAt":"2026-10-22T16:00:00+07:00","staffId":"u-tuan","roomId":"room-b"}],"money":{"currency":"VND","total":1800000,"deposit":540000,"balance":1260000},"status":"COMPLETED","paymentStatus":"PAID","finalFileUrl":"/assets/graduation.svg"}}
```

**Owner replay:** return the same completed booking without duplicate completion effects. With `conversationId: null`, this fixture updates no conversation.

```http
POST /api/bookings/GS-1021/receive
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"booking":{"id":"GS-1021","conversationId":null,"customerId":"u-linh","packageId":"graduation-premium","packageName":"Gói Tốt nghiệp Premium","photoLimit":30,"segments":[{"kind":"SHOOT","startAt":"2026-10-22T14:00:00+07:00","endAt":"2026-10-22T16:00:00+07:00","staffId":"u-tuan","roomId":"room-b"}],"money":{"currency":"VND","total":1800000,"deposit":540000,"balance":1260000},"status":"COMPLETED","paymentStatus":"PAID","finalFileUrl":"/assets/graduation.svg"}}
```

## Changes

- 2026-12-17 · Attach the final link and receive seeded paid GS-1021 independently; match null conversation and single shoot and show replay.

- 2026-11-24 · Initial PA#3 contract for mock and React integration.
