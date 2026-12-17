# Staff jobs

Run alone after a fresh seed. Active `job-1023` belongs to `GS-1023`, assigned to `u-tuan`. Only assigned staff may list or update it. `staff3` (`u-staff3`) has SHOOT capability but no assignment: their list is empty and updating `job-1023` returns `404 NOT_FOUND`. Capability alone grants no ownership.

## `GET /api/jobs`

**Access** staff. Return `{items: Job[]}` for the signed-in Staff member in start time order. A job has `id`, `bookingId`, `kind` (`MAKEUP` or `SHOOT`), `startAt`, `endAt`, `location` and `status` (`ASSIGNED`, `IN_PROGRESS`, `DONE`)

```http
GET /api/jobs
Authorization: Bearer {{token:tuan}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"items":[{"id":"job-1023","bookingId":"GS-1023","kind":"SHOOT","startAt":"2026-10-23T14:00:00+07:00","endAt":"2026-10-23T16:00:00+07:00","location":"Phòng B","status":"ASSIGNED"}]}
```

## `PATCH /api/jobs/:jobId`

**Access** staff. Require `status` of `IN_PROGRESS` or `DONE`; reject unknown values with `400 VALIDATION_ERROR` and backwards transitions with `409 INVALID_JOB_STATUS`. Allow setting the same status again. Return `{job}`; unassigned or missing jobs are `404 NOT_FOUND`

```http
PATCH /api/jobs/job-1023
Authorization: Bearer {{token:tuan}}
Content-Type: application/json

{"status":"IN_PROGRESS"}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"job":{"id":"job-1023","bookingId":"GS-1023","kind":"SHOOT","startAt":"2026-10-23T14:00:00+07:00","endAt":"2026-10-23T16:00:00+07:00","location":"Phòng B","status":"IN_PROGRESS"}}
```

## Changes

- 2026-12-17 · Match seeded active job, schedule and owner; clarify staff3 ownership restrictions.

- 2026-11-24 · Initial PA#3 contract for mock and React integration.
