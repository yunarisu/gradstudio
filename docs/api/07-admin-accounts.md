# Admin accounts

## `GET /api/admin-accounts`

**Access** superadmin. Return `{items: User[]}` containing only Admin accounts in creation order. Reuse the [authentication user shape](02-auth.md)

```http
GET /api/admin-accounts
Authorization: Bearer {{token:superadmin}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"items":[{"id":"u-thao","name":"Thảo","email":"thao@gradstudio.test","role":"admin"}]}
```

```http
GET /api/admin-accounts
Authorization: Bearer {{token:thao}}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error":{"code":"FORBIDDEN","message":"This role cannot perform the action.","fields":{}}}
```

## `POST /api/admin-accounts`

**Access** superadmin. Require `name` (trimmed 1–80 chars), `email` (valid email, at most 254 chars, normalized to lowercase), and `password` (8–128 chars). Role is always `admin` (any `role` field sent by the client is ignored or rejected). Invalid fields return `400 VALIDATION_ERROR` and duplicate email returns `409 EMAIL_IN_USE`. Return `{user}`; register the account with a hashed password in the PostgreSQL account store used by login

```http
POST /api/admin-accounts
Authorization: Bearer {{token:superadmin}}
Content-Type: application/json

{"name":"Admin 2","email":"admin2@gradstudio.test","password":"admin2-demo"}
```

```http
HTTP/1.1 201 Created
Content-Type: application/json

{"user":{"id":"u-admin2","name":"Admin 2","email":"admin2@gradstudio.test","role":"admin"}}
```

**Verify that the created Admin can sign in.**

```http
POST /api/auth/login
Content-Type: application/json

{"email":"admin2@gradstudio.test","password":"admin2-demo"}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"token":"…","user":{"id":"u-admin2","name":"Admin 2","email":"admin2@gradstudio.test","role":"admin"}}
```

## Changes

- 2026-11-24 · Initial PA#3 contract for mock and React integration.
- 2026-12-16 · PA#4: persist created Admin accounts in PostgreSQL with hashed passwords and always enforce role admin.
