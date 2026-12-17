# Preview gallery and selection

Run alone after a fresh seed. `GS-1023` belongs to Linh, is `CONFIRMED` / `DEPOSIT_PAID`, and has 31 seeded previews (`preview-1023-01` through `preview-1023-31`) with no saved selection. Tuấn owns its job assignment. The upload below appends `preview-1`, giving 32 images in insertion order. The selection limit remains 30.

A preview has `id`, `url` (a private relative API path) and `alt`. A selection has `previewIds[]` and `limit` (from the booking package). Assigned Staff and the booking owner may read previews. For a private image, fetch `url` with the Bearer header and display the returned blob via an object URL; release that URL when no longer needed.

## `POST /api/bookings/:bookingId/previews`

**Access** staff. Require one multipart field `file`, MIME type image/png, image/jpeg or image/webp, nonempty, at most 5 MiB. Return `400 VALIDATION_ERROR` with a `file` message for a missing or unsupported file and `413 UPLOAD_TOO_LARGE` for excess size. Require an assignment on a confirmed booking; a non-confirmed booking with an assignment returns `409 UPLOAD_NOT_ALLOWED`. Conceal foreign bookings with `404 NOT_FOUND`. Return `{preview}`. Validate JPEG/PNG/WebP magic bytes in memory as well as declared MIME type before writing. Store new uploads under UUID filenames in `UPLOAD_DIR`, never client-supplied filenames. The example supplies an existing repository PNG fixture

```sh
curl -i http://localhost:3001/api/bookings/GS-1023/previews -H "Authorization: Bearer {{token:tuan}}" -F "file=@checks/validator-booking.png;type=image/png"
```

```http
HTTP/1.1 201 Created
Content-Type: application/json

{"preview":{"id":"preview-1","url":"/api/bookings/GS-1023/previews/preview-1/file","alt":"Ảnh xem trước tốt nghiệp"}}
```

## `GET /api/bookings/:bookingId/previews`

**Access** customer, staff. Return `{items: Preview[], selection}`, with photos in insertion order and an empty selection when none has been saved. Conceal missing or unowned bookings

```http
GET /api/bookings/GS-1023/previews
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"items":[{"id":"preview-1023-01","url":"/api/bookings/GS-1023/previews/preview-1023-01/file","alt":"Ảnh mẫu giả lập 1 — kiểm thử lựa chọn, không phải ảnh khách hàng"},{"id":"preview-1023-02","url":"/api/bookings/GS-1023/previews/preview-1023-02/file","alt":"Ảnh mẫu giả lập 2 — kiểm thử lựa chọn, không phải ảnh khách hàng"},{"id":"preview-1023-03","url":"/api/bookings/GS-1023/previews/preview-1023-03/file","alt":"Ảnh mẫu giả lập 3 — kiểm thử lựa chọn, không phải ảnh khách hàng"},{"id":"preview-1023-04","url":"/api/bookings/GS-1023/previews/preview-1023-04/file","alt":"Ảnh mẫu giả lập 4 — kiểm thử lựa chọn, không phải ảnh khách hàng"},{"id":"preview-1023-05","url":"/api/bookings/GS-1023/previews/preview-1023-05/file","alt":"Ảnh mẫu giả lập 5 — kiểm thử lựa chọn, không phải ảnh khách hàng"},{"id":"preview-1023-06","url":"/api/bookings/GS-1023/previews/preview-1023-06/file","alt":"Ảnh mẫu giả lập 6 — kiểm thử lựa chọn, không phải ảnh khách hàng"},{"id":"preview-1023-07","url":"/api/bookings/GS-1023/previews/preview-1023-07/file","alt":"Ảnh mẫu giả lập 7 — kiểm thử lựa chọn, không phải ảnh khách hàng"},{"id":"preview-1023-08","url":"/api/bookings/GS-1023/previews/preview-1023-08/file","alt":"Ảnh mẫu giả lập 8 — kiểm thử lựa chọn, không phải ảnh khách hàng"},{"id":"preview-1023-09","url":"/api/bookings/GS-1023/previews/preview-1023-09/file","alt":"Ảnh mẫu giả lập 9 — kiểm thử lựa chọn, không phải ảnh khách hàng"},{"id":"preview-1023-10","url":"/api/bookings/GS-1023/previews/preview-1023-10/file","alt":"Ảnh mẫu giả lập 10 — kiểm thử lựa chọn, không phải ảnh khách hàng"},{"id":"preview-1023-11","url":"/api/bookings/GS-1023/previews/preview-1023-11/file","alt":"Ảnh mẫu giả lập 11 — kiểm thử lựa chọn, không phải ảnh khách hàng"},{"id":"preview-1023-12","url":"/api/bookings/GS-1023/previews/preview-1023-12/file","alt":"Ảnh mẫu giả lập 12 — kiểm thử lựa chọn, không phải ảnh khách hàng"},{"id":"preview-1023-13","url":"/api/bookings/GS-1023/previews/preview-1023-13/file","alt":"Ảnh mẫu giả lập 13 — kiểm thử lựa chọn, không phải ảnh khách hàng"},{"id":"preview-1023-14","url":"/api/bookings/GS-1023/previews/preview-1023-14/file","alt":"Ảnh mẫu giả lập 14 — kiểm thử lựa chọn, không phải ảnh khách hàng"},{"id":"preview-1023-15","url":"/api/bookings/GS-1023/previews/preview-1023-15/file","alt":"Ảnh mẫu giả lập 15 — kiểm thử lựa chọn, không phải ảnh khách hàng"},{"id":"preview-1023-16","url":"/api/bookings/GS-1023/previews/preview-1023-16/file","alt":"Ảnh mẫu giả lập 16 — kiểm thử lựa chọn, không phải ảnh khách hàng"},{"id":"preview-1023-17","url":"/api/bookings/GS-1023/previews/preview-1023-17/file","alt":"Ảnh mẫu giả lập 17 — kiểm thử lựa chọn, không phải ảnh khách hàng"},{"id":"preview-1023-18","url":"/api/bookings/GS-1023/previews/preview-1023-18/file","alt":"Ảnh mẫu giả lập 18 — kiểm thử lựa chọn, không phải ảnh khách hàng"},{"id":"preview-1023-19","url":"/api/bookings/GS-1023/previews/preview-1023-19/file","alt":"Ảnh mẫu giả lập 19 — kiểm thử lựa chọn, không phải ảnh khách hàng"},{"id":"preview-1023-20","url":"/api/bookings/GS-1023/previews/preview-1023-20/file","alt":"Ảnh mẫu giả lập 20 — kiểm thử lựa chọn, không phải ảnh khách hàng"},{"id":"preview-1023-21","url":"/api/bookings/GS-1023/previews/preview-1023-21/file","alt":"Ảnh mẫu giả lập 21 — kiểm thử lựa chọn, không phải ảnh khách hàng"},{"id":"preview-1023-22","url":"/api/bookings/GS-1023/previews/preview-1023-22/file","alt":"Ảnh mẫu giả lập 22 — kiểm thử lựa chọn, không phải ảnh khách hàng"},{"id":"preview-1023-23","url":"/api/bookings/GS-1023/previews/preview-1023-23/file","alt":"Ảnh mẫu giả lập 23 — kiểm thử lựa chọn, không phải ảnh khách hàng"},{"id":"preview-1023-24","url":"/api/bookings/GS-1023/previews/preview-1023-24/file","alt":"Ảnh mẫu giả lập 24 — kiểm thử lựa chọn, không phải ảnh khách hàng"},{"id":"preview-1023-25","url":"/api/bookings/GS-1023/previews/preview-1023-25/file","alt":"Ảnh mẫu giả lập 25 — kiểm thử lựa chọn, không phải ảnh khách hàng"},{"id":"preview-1023-26","url":"/api/bookings/GS-1023/previews/preview-1023-26/file","alt":"Ảnh mẫu giả lập 26 — kiểm thử lựa chọn, không phải ảnh khách hàng"},{"id":"preview-1023-27","url":"/api/bookings/GS-1023/previews/preview-1023-27/file","alt":"Ảnh mẫu giả lập 27 — kiểm thử lựa chọn, không phải ảnh khách hàng"},{"id":"preview-1023-28","url":"/api/bookings/GS-1023/previews/preview-1023-28/file","alt":"Ảnh mẫu giả lập 28 — kiểm thử lựa chọn, không phải ảnh khách hàng"},{"id":"preview-1023-29","url":"/api/bookings/GS-1023/previews/preview-1023-29/file","alt":"Ảnh mẫu giả lập 29 — kiểm thử lựa chọn, không phải ảnh khách hàng"},{"id":"preview-1023-30","url":"/api/bookings/GS-1023/previews/preview-1023-30/file","alt":"Ảnh mẫu giả lập 30 — kiểm thử lựa chọn, không phải ảnh khách hàng"},{"id":"preview-1023-31","url":"/api/bookings/GS-1023/previews/preview-1023-31/file","alt":"Ảnh mẫu giả lập 31 — kiểm thử lựa chọn, không phải ảnh khách hàng"},{"id":"preview-1","url":"/api/bookings/GS-1023/previews/preview-1/file","alt":"Ảnh xem trước tốt nghiệp"}],"selection":{"previewIds":[],"limit":30}}
```

## `GET /api/bookings/:bookingId/previews/:previewId/file`

**Access** customer, staff. Same access as the preview list. Return image bytes with the image Content-Type and `Cache-Control: private, no-store`. Never publicly serve the upload directory. Unknown or foreign previews return `404 NOT_FOUND`. This binary example checks the response status in the course checker

```http
GET /api/bookings/GS-1023/previews/preview-1/file
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 200 OK
Content-Type: image/png
Cache-Control: private, no-store
```

## `PUT /api/bookings/:bookingId/selection`

**Access** customer. Require unique `previewIds` from this booking, at least one and at most `photoLimit`. Return `400 VALIDATION_ERROR` with `previewIds` feedback for invalid selections. Require `CONFIRMED` and `DEPOSIT_PAID`; return `409 SELECTION_NOT_ALLOWED` while a balance attempt is pending, after full payment or on other booking states. Replace the selection and return `{selection}`

```http
PUT /api/bookings/GS-1023/selection
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{"previewIds":["preview-1"]}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"selection":{"previewIds":["preview-1"],"limit":30}}
```

## Changes

- 2026-12-17 · Use seeded GS-1023 and 31 previews plus the upload; specify secure storage and remove mock balance settlement.

- 2026-11-24 · Initial PA#3 contract for mock and React integration.
