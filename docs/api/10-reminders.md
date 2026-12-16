# Reminders

## `GET /api/reminders`

**Access** customer. Return `{items: Reminder[]}` for that customer, sorted by due time. Each reminder has `id`, `bookingId`, `dueAt`, `channels[]` (`ACCOUNT`, `EMAIL`) and `emailStatus` (`PENDING`, `SENT`, `FAILED`). Compute the due time by subtracting the configured lead time from the earliest segment. The server sends due reminder emails via SMTP using `npm run reminders` (against `APP_NOW` when set), marks them `SENT` without duplicating sends, and suppresses reminders for cancelled bookings

```http
GET /api/reminders
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"items":[{"id":"rem-1023","bookingId":"GS-1023","dueAt":"2026-10-22T14:00:00+07:00","channels":["ACCOUNT","EMAIL"],"emailStatus":"SENT"}]}
```

## Changes

- 2026-11-24 · Initial PA#3 contract for mock and React integration.
- 2026-12-16 · PA#4 fresh-seed: switch example to seeded fixture rem-1023 (GS-1023) so 10-reminders.md runs standalone after npm run seed; document SMTP delivery via npm run reminders.
