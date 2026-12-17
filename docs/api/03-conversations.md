# Conversations

Customers may read and write only their own conversations. Admins handle all conversations. Use the current proposal in [05-proposals.md](05-proposals.md). A conversation contains the exact fields in the examples. `bookingRequest`, `proposal` and `bookingId` are nullable. Messages have `id`, `senderId`, and `text`.

## `GET /api/conversations`

**Access** customer, admin. List visible conversations in creation order, including their current status. Returns `{items: Conversation[]}`

```http
GET /api/conversations
Authorization: Bearer {{token:thao}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"items":[{"id":"conv-1023","customerId":"u-linh","customerName":"Linh","status":"SCHEDULED","bookingRequest":null,"proposal":null,"bookingId":"GS-1023","messages":[{"id":"msg-1023","senderId":"u-linh","text":"Em xem lại lịch hẹn của mình."}]}]}
```

## `POST /api/conversations`

**Access** customer. Create a conversation. Require `message` (trimmed 1–1000 chars). Optionally send `bookingRequest` with `serviceId` (catalogue ID), `preferredStartAt`, and `extraIds` (zero or more distinct extra IDs for that service). Invalid fields return `400 VALIDATION_ERROR`. Initial status is `NEW`; response is `{conversation}`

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

## `GET /api/conversations/:conversationId`

**Access** customer, admin. Return `{conversation}` including messages in insertion order. An unowned or missing conversation returns `404 NOT_FOUND`

```http
GET /api/conversations/conv-1024
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"conversation":{"id":"conv-1024","customerId":"u-linh","customerName":"Linh","status":"NEW","bookingRequest":{"serviceId":"graduation","preferredStartAt":"2026-10-24T09:00:00+07:00","extraIds":["makeup"]},"proposal":null,"bookingId":null,"messages":[{"id":"msg-1","senderId":"u-linh","text":"Em muốn chụp tốt nghiệp có trang điểm lúc 09:00."}]}}
```

```http
GET /api/conversations/conv-1024
Authorization: Bearer {{token:customer2}}
```

```http
HTTP/1.1 404 Not Found
Content-Type: application/json

{"error":{"code":"NOT_FOUND","message":"Record not found.","fields":{}}}
```

## `POST /api/conversations/:conversationId/messages`

**Access** customer, admin. Require `text` (trimmed 1–1000 chars). The first Admin reply changes `NEW` to `CONSULTING`. Derive `senderId` from the token. Return `{conversation}`. Invalid text returns `400 VALIDATION_ERROR`; completed conversations return `409 CONVERSATION_CLOSED`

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

## Changes

- 2026-11-24 · Initial PA#3 contract for mock and React integration.
- 2026-12-17 · PA#4 fresh-seed: verified all examples run standalone on a fresh seed (`conv-1023` present; `conv-1024` created in-file).
