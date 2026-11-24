# Authentication

## `POST /api/auth/login`

**Access** Public. Body requires `email` (1–254 chars, valid email, trimmed and case-insensitive) and `password` (1–128 chars, matched exactly). Return `token` and `user` (`id`, `name`, `email`, `role`), with no password. Return `400 VALIDATION_ERROR` for invalid fields and the same `401 INVALID_CREDENTIALS` for unknown email and wrong password. Keep PA#3 tokens valid across mock restarts for seed accounts. The client clears its session on sign-out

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
