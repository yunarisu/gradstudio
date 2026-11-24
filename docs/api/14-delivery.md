# Delivery

## `POST /api/bookings/:bookingId/receive`

**Access** customer. No request body. Require an owned `CONFIRMED` booking with payment status `PAID` and a final file URL. Otherwise return `409 DELIVERY_NOT_READY`; conceal unowned bookings. Set booking and linked conversation to `COMPLETED`. A repeat by the owner returns the same completed booking. Response is `{booking}`

```http
POST /api/bookings/GS-1024/receive
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"booking":{"id":"GS-1024","conversationId":"conv-1024","customerId":"u-linh","packageId":"graduation-premium","packageName":"Gói Tốt nghiệp Premium","photoLimit":30,"segments":[{"kind":"MAKEUP","startAt":"2026-10-24T13:00:00+07:00","endAt":"2026-10-24T14:00:00+07:00","staffId":"u-mai","roomId":null},{"kind":"SHOOT","startAt":"2026-10-24T14:00:00+07:00","endAt":"2026-10-24T16:00:00+07:00","staffId":"u-tuan","roomId":"room-b"}],"money":{"currency":"VND","total":1800000,"deposit":540000,"balance":1260000},"status":"COMPLETED","paymentStatus":"PAID","finalFileUrl":"/assets/graduation.svg"}}
```

## Changes

- 2026-11-24 · Initial PA#3 contract for mock and React integration.
