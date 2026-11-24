# Reminders

## `GET /api/reminders`

**Access** customer. Return `{items: Reminder[]}` for that customer, sorted by due time. Each reminder has `id`, `bookingId`, `dueAt`, `channels[]` (`ACCOUNT`, `EMAIL`) and `emailStatus` (`PENDING`, `SENT`, `FAILED`). Compute the due time by subtracting the configured lead time from the earliest segment. The mock reports email status and sends no email

```http
GET /api/reminders
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"items":[{"id":"rem-1","bookingId":"GS-1024","dueAt":"2026-10-23T13:00:00+07:00","channels":["ACCOUNT","EMAIL"],"emailStatus":"SENT"}]}
```

## Changes

- 2026-11-24 · Initial PA#3 contract for mock and React integration.
