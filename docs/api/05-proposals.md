# Proposals

**Fresh-seed setup.** Create `conv-1024` and add an initial Admin reply so this file runs standalone on a fresh seed.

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

## `POST /api/conversations/:conversationId/proposals`

**Access** admin. Require `packageId` (existing catalogue package), `extraIds` (unique extras of its service), and `segments` as in [04-availability.md](04-availability.md). Recheck availability and return `409 SCHEDULE_CONFLICT` with a reason when blocked. Invalid fields return `400 VALIDATION_ERROR`. Replaces the current proposal when no booking is linked; otherwise `409 BOOKING_ALREADY_LINKED`. Set proposal to `PENDING` and conversation to `CONSULTING`. Return `{conversation}`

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

**Refuse booking creation before acceptance.**

```http
POST /api/bookings
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{"conversationId":"conv-1024","proposalId":"prop-1"}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{"error":{"code":"AGREEMENT_REQUIRED","message":"Khách chưa đồng ý với đề xuất.","fields":{}}}
```

## `POST /api/conversations/:conversationId/proposals/:proposalId/decision`

**Access** customer. Require `decision` of `ACCEPT` or `DECLINE`; invalid value returns `400 VALIDATION_ERROR`. The customer must own the conversation. Only the current pending proposal is actionable; a stale or already decided proposal returns `409 PROPOSAL_NOT_PENDING`. Acceptance sets `ACCEPTED` and conversation `SCHEDULED`; refusal sets `DECLINED` and keeps `CONSULTING`. Response is `{conversation}`. Agreement does not reserve resources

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

## Changes

- 2026-11-24 · Initial PA#3 contract for mock and React integration.
- 2026-12-17 · PA#4 fresh-seed: add `conv-1024` creation and initial Admin reply setup so `05-proposals.md` runs standalone on a fresh seed.
