# Studio settings

## `GET /api/settings`

**Access** superadmin. Return `{settings}` with times in local studio time and an integer reminder lead time

```http
GET /api/settings
Authorization: Bearer {{token:superadmin}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"settings":{"openingTime":"08:00","closingTime":"18:00","reminderLeadHours":24}}
```

## `PUT /api/settings`

**Access** superadmin. Require `openingTime` and `closingTime` in `HH:mm` between `00:00` and `23:59` (opening strictly before closing), and integer `reminderLeadHours` (1–168). Return `400 VALIDATION_ERROR` on invalid input and `{settings}` on success. Apply changes to future schedule checks and newly created reminders

```http
PUT /api/settings
Authorization: Bearer {{token:superadmin}}
Content-Type: application/json

{"openingTime":"08:00","closingTime":"19:00","reminderLeadHours":24}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"settings":{"openingTime":"08:00","closingTime":"19:00","reminderLeadHours":24}}
```

## Changes

- 2026-11-24 · Initial PA#3 contract for mock and React integration.
