# Preview gallery and selection

A preview has `id`, `url` (a private relative API path) and `alt`. A selection has `previewIds[]` and `limit` (from the booking package). Assigned Staff and the booking owner may read previews. For a private image, fetch `url` with the Bearer header and display the returned blob via an object URL; release that URL when no longer needed.

## `POST /api/bookings/:bookingId/previews`

**Access** staff. Require one multipart field `file`, MIME type image/png, image/jpeg or image/webp, nonempty, at most 5 MiB. Return `400 VALIDATION_ERROR` with a `file` message for a missing or unsupported file and `413 UPLOAD_TOO_LARGE` for excess size. Require an assignment on a confirmed booking; a non-confirmed booking with an assignment returns `409 UPLOAD_NOT_ALLOWED`. Conceal foreign bookings with `404 NOT_FOUND`. Return `{preview}`. The PA#3 integration example supplies an existing image fixture

```sh
curl -i http://localhost:3001/api/bookings/GS-1024/previews -H "Authorization: Bearer {{token:tuan}}" -F "file=@screenshots/booking-360.png;type=image/png"
```

```http
HTTP/1.1 201 Created
Content-Type: application/json

{"preview":{"id":"preview-1","url":"/api/bookings/GS-1024/previews/preview-1/file","alt":"Ảnh xem trước tốt nghiệp"}}
```

## `GET /api/bookings/:bookingId/previews`

**Access** customer, staff. Return `{items: Preview[], selection}`, with photos in insertion order and an empty selection when none has been saved. Conceal missing or unowned bookings

```http
GET /api/bookings/GS-1024/previews
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"items":[{"id":"preview-1","url":"/api/bookings/GS-1024/previews/preview-1/file","alt":"Ảnh xem trước tốt nghiệp"}],"selection":{"previewIds":[],"limit":30}}
```

## `GET /api/bookings/:bookingId/previews/:previewId/file`

**Access** customer, staff. Same access as the preview list. Return image bytes with the image Content-Type and `Cache-Control: private, no-store`. Unknown or foreign previews return `404 NOT_FOUND`. This binary example checks the response status in the course checker

```http
GET /api/bookings/GS-1024/previews/preview-1/file
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 200 OK
Content-Type: image/png
```

## `PUT /api/bookings/:bookingId/selection`

**Access** customer. Require unique `previewIds` from this booking, at least one and at most `photoLimit`. Return `400 VALIDATION_ERROR` with `previewIds` feedback for invalid selections. Require `CONFIRMED` and `DEPOSIT_PAID`; return `409 SELECTION_NOT_ALLOWED` while a balance attempt is pending, after full payment or on other booking states. Replace the selection and return `{selection}`

```http
PUT /api/bookings/GS-1024/selection
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{"previewIds":["preview-1"]}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"selection":{"previewIds":["preview-1"],"limit":30}}
```

**Start balance payment after the selection.**

```http
POST /api/bookings/GS-1024/payments
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{"kind":"BALANCE"}
```

```http
HTTP/1.1 201 Created
Content-Type: application/json

{"payment":{"id":"pay-3","bookingId":"GS-1024","kind":"BALANCE","amount":1260000,"status":"PENDING","failureReason":null},"checkoutUrl":"/payments/test/pay-3"}
```

**Settle balance before attaching the final link.**

```http
POST /api/payments/pay-3/result
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{"resultToken":"demo-pay-3-succeeded"}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"payment":{"id":"pay-3","bookingId":"GS-1024","kind":"BALANCE","amount":1260000,"status":"SUCCEEDED","failureReason":null},"booking":{"id":"GS-1024","conversationId":"conv-1024","customerId":"u-linh","packageId":"graduation-premium","packageName":"Gói Tốt nghiệp Premium","photoLimit":30,"segments":[{"kind":"MAKEUP","startAt":"2026-10-24T13:00:00+07:00","endAt":"2026-10-24T14:00:00+07:00","staffId":"u-mai","roomId":null},{"kind":"SHOOT","startAt":"2026-10-24T14:00:00+07:00","endAt":"2026-10-24T16:00:00+07:00","staffId":"u-tuan","roomId":"room-b"}],"money":{"currency":"VND","total":1800000,"deposit":540000,"balance":1260000},"status":"CONFIRMED","paymentStatus":"PAID","finalFileUrl":null}}
```

## Changes

- 2026-11-24 · Initial PA#3 contract for mock and React integration.
