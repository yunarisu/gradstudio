# Bookings

The booking shape is the object in the examples. `conversationId` and `finalFileUrl` may be null. Customers can read their own bookings, with `finalFileUrl` hidden as null until paid. Admins can read all bookings. Booking status and payment status are separate. Booking transitions are owned by the booking module; see [09-payments.md](09-payments.md) and [14-delivery.md](14-delivery.md).

**Fresh-seed setup.** Create `conv-1024`, send proposal `prop-1`, and accept it so `06-bookings.md` runs standalone on a fresh seed.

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
POST /api/conversations/conv-1024/proposals
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{"packageId":"graduation-premium","extraIds":["makeup"],"segments":[{"kind":"MAKEUP","startAt":"2026-10-24T13:00:00+07:00","endAt":"2026-10-24T14:00:00+07:00","staffId":"u-mai","roomId":null},{"kind":"SHOOT","startAt":"2026-10-24T14:00:00+07:00","endAt":"2026-10-24T16:00:00+07:00","staffId":"u-tuan","roomId":"room-b"}]}
```

```http
HTTP/1.1 201 Created
Content-Type: application/json

{"conversation":{"id":"conv-1024","customerId":"u-linh","customerName":"Linh","status":"CONSULTING","bookingRequest":{"serviceId":"graduation","preferredStartAt":"2026-10-24T09:00:00+07:00","extraIds":["makeup"]},"proposal":{"id":"prop-1","packageId":"graduation-premium","extraIds":["makeup"],"segments":[{"kind":"MAKEUP","startAt":"2026-10-24T13:00:00+07:00","endAt":"2026-10-24T14:00:00+07:00","staffId":"u-mai","roomId":null},{"kind":"SHOOT","startAt":"2026-10-24T14:00:00+07:00","endAt":"2026-10-24T16:00:00+07:00","staffId":"u-tuan","roomId":"room-b"}],"status":"PENDING"},"bookingId":null,"messages":[{"id":"msg-1","senderId":"u-linh","text":"Em muốn chụp tốt nghiệp có trang điểm lúc 09:00."}]}}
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

{"conversation":{"id":"conv-1024","customerId":"u-linh","customerName":"Linh","status":"SCHEDULED","bookingRequest":{"serviceId":"graduation","preferredStartAt":"2026-10-24T09:00:00+07:00","extraIds":["makeup"]},"proposal":{"id":"prop-1","packageId":"graduation-premium","extraIds":["makeup"],"segments":[{"kind":"MAKEUP","startAt":"2026-10-24T13:00:00+07:00","endAt":"2026-10-24T14:00:00+07:00","staffId":"u-mai","roomId":null},{"kind":"SHOOT","startAt":"2026-10-24T14:00:00+07:00","endAt":"2026-10-24T16:00:00+07:00","staffId":"u-tuan","roomId":"room-b"}],"status":"ACCEPTED"},"bookingId":null,"messages":[{"id":"msg-1","senderId":"u-linh","text":"Em muốn chụp tốt nghiệp có trang điểm lúc 09:00."}]}}
```

## `POST /api/bookings`

**Access** admin. Require existing `conversationId` and its current accepted `proposalId`. Return `400 VALIDATION_ERROR` for invalid fields, `404 NOT_FOUND` for missing conversation, `409 AGREEMENT_REQUIRED` before acceptance, or `409 BOOKING_ALREADY_LINKED` for a duplicate. Use package price plus selected extras not already included. Compute `deposit = Math.round(total * 0.30)` and `balance = total - deposit` on the server. Copy the agreed schedule and start at `PENDING_DEPOSIT` / `UNPAID`. Return `{booking}`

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

## `GET /api/bookings`

**Access** customer, admin. Return `{items: Booking[]}` in booking ID order, filtered to the customer for customer calls. No query parameters

```http
GET /api/bookings
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"items":[{"id":"GS-1021","conversationId":null,"customerId":"u-linh","packageId":"graduation-premium","packageName":"Gói Tốt nghiệp Premium","photoLimit":30,"segments":[{"kind":"SHOOT","startAt":"2026-10-22T14:00:00+07:00","endAt":"2026-10-22T16:00:00+07:00","staffId":"u-tuan","roomId":"room-b"}],"money":{"currency":"VND","total":1800000,"deposit":540000,"balance":1260000},"status":"CONFIRMED","paymentStatus":"PAID","finalFileUrl":null},{"id":"GS-1023","conversationId":"conv-1023","customerId":"u-linh","packageId":"graduation-premium","packageName":"Gói Tốt nghiệp Premium","photoLimit":30,"segments":[{"kind":"SHOOT","startAt":"2026-10-23T14:00:00+07:00","endAt":"2026-10-23T16:00:00+07:00","staffId":"u-tuan","roomId":"room-b"}],"money":{"currency":"VND","total":1800000,"deposit":540000,"balance":1260000},"status":"CONFIRMED","paymentStatus":"DEPOSIT_PAID","finalFileUrl":null},{"id":"GS-1024","conversationId":"conv-1024","customerId":"u-linh","packageId":"graduation-premium","packageName":"Gói Tốt nghiệp Premium","photoLimit":30,"segments":[{"kind":"MAKEUP","startAt":"2026-10-24T13:00:00+07:00","endAt":"2026-10-24T14:00:00+07:00","staffId":"u-mai","roomId":null},{"kind":"SHOOT","startAt":"2026-10-24T14:00:00+07:00","endAt":"2026-10-24T16:00:00+07:00","staffId":"u-tuan","roomId":"room-b"}],"money":{"currency":"VND","total":1800000,"deposit":540000,"balance":1260000},"status":"PENDING_DEPOSIT","paymentStatus":"UNPAID","finalFileUrl":null}]}
```

## `GET /api/bookings/:bookingId`

**Access** customer, admin. Return `{booking}`. Requests for a missing booking or a booking of a different customer return `404 NOT_FOUND`

```http
GET /api/bookings/GS-1023
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"booking":{"id":"GS-1023","conversationId":"conv-1023","customerId":"u-linh","packageId":"graduation-premium","packageName":"Gói Tốt nghiệp Premium","photoLimit":30,"segments":[{"kind":"SHOOT","startAt":"2026-10-23T14:00:00+07:00","endAt":"2026-10-23T16:00:00+07:00","staffId":"u-tuan","roomId":"room-b"}],"money":{"currency":"VND","total":1800000,"deposit":540000,"balance":1260000},"status":"CONFIRMED","paymentStatus":"DEPOSIT_PAID","finalFileUrl":null}}
```

```http
GET /api/bookings/GS-1022
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 404 Not Found
Content-Type: application/json

{"error":{"code":"NOT_FOUND","message":"Record not found.","fields":{}}}
```

## `PATCH /api/bookings/:bookingId/schedule`

**Access** admin. Require replacement `segments` as in the availability contract. Accept for pending-deposit and confirmed bookings only. Return `400 VALIDATION_ERROR` for invalid fields, `409 SCHEDULE_CONFLICT` with the reason when blocked, or `409 INVALID_BOOKING_STATUS` when terminal. Ignore the booking’s existing reservation during this check. Update associated jobs and any pending reminder when applicable; return `{booking}`

```http
PATCH /api/bookings/GS-1022/schedule
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{"segments":[{"kind":"MAKEUP","startAt":"2026-10-24T09:00:00+07:00","endAt":"2026-10-24T10:00:00+07:00","staffId":"u-mai","roomId":null},{"kind":"SHOOT","startAt":"2026-10-24T10:00:00+07:00","endAt":"2026-10-24T12:00:00+07:00","staffId":"u-tuan","roomId":"room-b"}]}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{"error":{"code":"SCHEDULE_CONFLICT","message":"Mai bận 08:00–12:00.","fields":{}}}
```

```http
PATCH /api/bookings/GS-1022/schedule
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{"segments":[{"kind":"SHOOT","startAt":"2026-10-24T16:00:00+07:00","endAt":"2026-10-24T18:00:00+07:00","staffId":"u-tuan","roomId":"room-b"}]}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"booking":{"id":"GS-1022","conversationId":null,"customerId":"u-customer2","packageId":"graduation-premium","packageName":"Gói Tốt nghiệp Premium","photoLimit":30,"segments":[{"kind":"SHOOT","startAt":"2026-10-24T16:00:00+07:00","endAt":"2026-10-24T18:00:00+07:00","staffId":"u-tuan","roomId":"room-b"}],"money":{"currency":"VND","total":1800000,"deposit":540000,"balance":1260000},"status":"PENDING_DEPOSIT","paymentStatus":"UNPAID","finalFileUrl":null}}
```

## `POST /api/bookings/:bookingId/cancel`

**Access** admin. No request body. Cancel a pending-deposit or confirmed booking, release resources, remove active jobs and suppress unsent reminders. Preserve payment history; PA#3 has no refund operation. Terminal bookings return `409 INVALID_BOOKING_STATUS`. Return `{booking}` with `CANCELLED`

```http
POST /api/bookings/GS-1022/cancel
Authorization: Bearer {{token:thao}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"booking":{"id":"GS-1022","conversationId":null,"customerId":"u-customer2","packageId":"graduation-premium","packageName":"Gói Tốt nghiệp Premium","photoLimit":30,"segments":[{"kind":"SHOOT","startAt":"2026-10-24T16:00:00+07:00","endAt":"2026-10-24T18:00:00+07:00","staffId":"u-tuan","roomId":"room-b"}],"money":{"currency":"VND","total":1800000,"deposit":540000,"balance":1260000},"status":"CANCELLED","paymentStatus":"UNPAID","finalFileUrl":null}}
```

## Changes

- 2026-11-24 · Initial PA#3 contract for mock and React integration.
- 2026-12-17 · PA#4 fresh-seed: add `conv-1024` -> `prop-1` -> `ACCEPT` setup and include seeded `GS-1021` in `GET /api/bookings` so `06-bookings.md` runs standalone on a fresh seed.
