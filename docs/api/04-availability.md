# Availability

A schedule contains one `SHOOT` segment and may contain one `MAKEUP` segment scheduled first. Each segment requires `kind`, `startAt`, `endAt`, `staffId` and `roomId`. An end must follow its start. A shoot requires a room ID, while make-up may use `null`. Staff must have the segment capability. Intervals are half-open, so a segment ending at 16:00 does not overlap one starting at 16:00.

## `GET /api/resources`

**Access** admin. List staff (`id`, `name`, `kinds[]`) and rooms (`id`, `name`) for the Admin scheduling form

```http
GET /api/resources
Authorization: Bearer {{token:thao}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"staff":[{"id":"u-mai","name":"Mai","kinds":["MAKEUP"]},{"id":"u-tuan","name":"Tuấn","kinds":["SHOOT"]},{"id":"u-staff3","name":"Nhân viên 3","kinds":["SHOOT"]}],"rooms":[{"id":"room-b","name":"Phòng B"}]}
```

## `POST /api/availability/check`

**Access** admin. Require `segments` as above. Optional `excludeBookingId` ignores an existing booking when checking a change to its own schedule; an unknown ID returns `404 NOT_FOUND`. Invalid schedule or unknown resource IDs return `400 VALIDATION_ERROR`. Return `{available,conflicts,alternative}` with conflicts in segment order and a verified alternate schedule or `null`. Each conflict identifies the zero-based `segmentIndex`, `resourceId` (nullable for opening hours), blocking `startAt`, `endAt` and textual `reason`. A conflict is a successful check (`200`). Staff busy intervals, confirmed reservations and studio hours block availability; pending deposits do not

```http
POST /api/availability/check
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{"segments":[{"kind":"MAKEUP","startAt":"2026-10-24T09:00:00+07:00","endAt":"2026-10-24T10:00:00+07:00","staffId":"u-mai","roomId":null},{"kind":"SHOOT","startAt":"2026-10-24T10:00:00+07:00","endAt":"2026-10-24T12:00:00+07:00","staffId":"u-tuan","roomId":"room-b"}]}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"available":false,"conflicts":[{"segmentIndex":0,"resourceId":"u-mai","startAt":"2026-10-24T08:00:00+07:00","endAt":"2026-10-24T12:00:00+07:00","reason":"Mai bận 08:00–12:00."}],"alternative":[{"kind":"MAKEUP","startAt":"2026-10-24T13:00:00+07:00","endAt":"2026-10-24T14:00:00+07:00","staffId":"u-mai","roomId":null},{"kind":"SHOOT","startAt":"2026-10-24T14:00:00+07:00","endAt":"2026-10-24T16:00:00+07:00","staffId":"u-tuan","roomId":"room-b"}]}
```

## Changes

- 2026-11-24 · Initial PA#3 contract for mock and React integration.
- 2026-12-17 · PA#4 fresh-seed: include seeded `u-staff3` (Nhân viên 3) in `GET /api/resources`.
