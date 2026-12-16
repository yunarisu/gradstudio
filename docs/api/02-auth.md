# Authentication

## `POST /api/auth/login`

**Access** Public. Body requires `email` (1–254 chars, valid email, trimmed and case-insensitive) and `password` (1–128 chars, matched exactly against the stored password hash). Return `token` (an `HS256` JWT signed with `JWT_SECRET`, `exp` at most 24 hours ahead) and `user` (`id`, `name`, `email`, `role`), with no password. Return `400 VALIDATION_ERROR` for invalid fields and the same `401 INVALID_CREDENTIALS` for unknown email and wrong password. The client clears its session on sign-out

```http
POST /api/auth/login
Content-Type: application/json

{"email":"linh@gradstudio.test","password":"linh-demo"}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"token":"…","user":{"id":"u-linh","name":"Linh","email":"linh@gradstudio.test","role":"customer"}}
```

## Changes

- 2026-11-24 · Initial PA#3 contract for mock and React integration.
- 2026-12-16 · PA#4: clarify hashed password storage and HS256 JWT (exp <= 24h) signed with JWT_SECRET.
