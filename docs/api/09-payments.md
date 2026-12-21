# Payments

Customers may access only attempts for their own bookings; unknown or unowned attempts return `404 NOT_FOUND`. All amounts are server-derived: total 1,800,000 VND, deposit 540,000 VND and balance 1,260,000 VND. Attempts contain `id`, `bookingId`, `kind`, `amount`, `status` (`PENDING`, `SUCCEEDED`, `FAILED`) and nullable `failureReason`.

**Selected provider: 2C2P Sandbox API 4.5.** The server requests hosted checkout through `POST https://sandbox-pgw.2c2p.com/payment/4.5/paymentToken`. Sign the request JWT with the merchant secret using HS256 and send it in the gateway's `payload` envelope. Verify the response JWT signature with the configured merchant secret and allow HS256 only before using its contents. Require a successful Payment Token response, a nonempty `paymentToken`, and a valid HTTPS hosted checkout URL on `sandbox-pgw-ui.2c2p.com`. Return the verified `webPaymentUrl` as GradStudio's existing `checkoutUrl`; token creation does not establish payment success. See the official [Payment Token API](https://developer.2c2p.com/docs/api-payment-token).

Generate a unique provider invoice number (`invoiceNo`) for each payment attempt, including across fresh database seeds. Use a random identifier independent of resettable booking/payment counters; persist the invoice reference against its server-owned attempt before contacting the gateway, and reuse it for retries of that same attempt and subsequent inquiries. A new attempt requires a new invoice. Never accept an invoice supplied by the browser as the trusted lookup reference.

Authenticated server-to-server [Payment Inquiry](https://developer.2c2p.com/docs/api-payment-inquiry) is authoritative: call `POST https://sandbox-pgw.2c2p.com/payment/4.5/paymentInquiry` with the configured `merchantID` and the attempt's persisted `invoiceNo`, using the same HS256-signed JWT request envelope and HS256-only response signature verification. Before reporting a successful settlement, require every returned `merchantID`, `invoiceNo`, `currencyCode` (`VND`) and `amount` to match the configured merchant and server-owned payment attempt exactly, and require transaction `respCode` `0000`. Missing or mismatched settlement fields cannot establish success. Bind the trusted attempt to its booking and charge kind on the server. Unsigned browser return data must never be trusted as proof of payment; the existing `resultToken` input cannot override inquiry verification.

Inquiry code `2002` means **Transaction not found** and normalizes internally to `UNCONFIRMED`, not successful settlement or a terminal failed payment. For an authenticated, owned, correctly correlated result request with a valid signed `2002` inquiry response, return `200 OK` with the existing `{payment,booking}` envelope. An unsettled payment remains `PENDING` with null `failureReason`; leave the booking unchanged and create no jobs, reminders or other settlement effects. Retry inquiry or reconcile server-side. If the attempt was already settled, return its existing terminal status and current booking unchanged; an inconclusive inquiry must neither undo settlement nor count as a contradictory terminal outcome. The approved nonterminal rules below extend the unchanged-state HTTP 200 behavior without accepting invalid signatures or mismatched data. `UNCONFIRMED` is an adapter outcome, not an additional public payment status or response field. See the official [payment response codes](https://developer.2c2p.com/docs/response-code-payment).

**Approved Stage 7H inquiry outcome clarification:** After authentication, customer authorization, ownership, exact correlation and the existing adapter's signed-response and transaction-binding verification, every response classified by that adapter as `PENDING`, `UNCONFIRMED` or `UNKNOWN` returns `200 OK` with exactly the existing `{payment,booking}` envelope. These internal classifications add no public statuses or fields. Return the persisted payment DTO and current booking unchanged, whether the attempt is pending, already settled, requires reconciliation or lacks legacy provider evidence. Preserve the complete provider evidence, failure reason, settlement timestamp and reconciliation hold; create no payment, invoice, jobs, reminders, selection or other business effects. A valid nonterminal inquiry is neither proof of payment nor a contradictory terminal result.

Keep the adapter's existing provider-code mappings and placeholder rules. In particular, populated merchant, invoice, currency or amount contradictions remain invalid even on nonterminal responses; placeholder identity fields accepted by the existing adapter cannot establish success. Invalid signatures and transaction-binding mismatches remain `400 INVALID_PAYMENT_RESULT`. Malformed gateway envelopes, malformed signed response codes and other existing gateway protocol/transport failures remain `502 PAYMENT_GATEWAY_ERROR`; timeouts remain `502 PAYMENT_GATEWAY_TIMEOUT`. All use the existing error envelope and preserve state. Do not convert these errors into an inconclusive HTTP 200 response.

Customers may explicitly recheck a pending payment with its owned payment ID and persisted correlation value through the existing result endpoint, including values recovered through booking-scoped discovery. Each authorized, correlated request performs fresh verified inquiry. This clarification introduces no automatic polling, background retry, new endpoint or additional gateway call per request, and no checkout recreation, automatic refund or reconciliation resolution.

**Historical sandbox evidence (2026-12-17):** Payment Token creation and response signature verification passed, but earlier live Payment Inquiry attempts returned `2002 Transaction not found`; those attempts did not verify settlement. Retain these unsuccessful attempts as historical evidence, not as the latest sandbox outcome.

**New independent sandbox evidence (reported 2026-12-19):** An independent 2C2P Sandbox transaction using the JCB test card completed 3D Secure OTP, returned through a POST callback, and subsequently returned `SUCCEEDED` through Payment Inquiry. This records the reported independent sandbox success; it does not establish that end-to-end GradStudio settlement has passed. GradStudio integration, strict signed-response verification and atomic booking/payment effects still require their own validation. No reusable successful result token or demo settlement bypass is supplied here. The existing GradStudio request/response shapes, fresh-seed examples and forged-result rejection remain unchanged.

## Fresh-seed setup

Run this file alone after reseeding. These requests reproduce the existing [conversation](03-conversations.md), [proposal](05-proposals.md) and [booking](06-bookings.md) contracts without executing other files. The checker obtains tokens through the shared login contract and seeded accounts.

```http
POST /api/conversations
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{"message":"Em muốn chụp tốt nghiệp có trang điểm lúc 09:00.","bookingRequest":{"serviceId":"graduation","preferredStartAt":"2026-10-24T09:00:00+07:00","extraIds":["makeup"]}}
```

```http
HTTP/1.1 201 Created
Content-Type: application/json

{"conversation":{"id":"conv-1024","customerId":"u-linh","customerName":"Linh","status":"NEW","bookingRequest":{"serviceId":"graduation","preferredStartAt":"2026-10-24T09:00:00+07:00","extraIds":["makeup"]},"proposal":null,"bookingId":null,"messages":[{"id":"msg-1","senderId":"u-linh","text":"Em muốn chụp tốt nghiệp có trang điểm lúc 09:00."}]}}
```

```http
POST /api/conversations/conv-1024/messages
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{"text":"Studio sẽ kiểm tra lịch và gửi giờ thay thế."}
```

```http
HTTP/1.1 201 Created
Content-Type: application/json

{"conversation":{"id":"conv-1024","customerId":"u-linh","customerName":"Linh","status":"CONSULTING","bookingRequest":{"serviceId":"graduation","preferredStartAt":"2026-10-24T09:00:00+07:00","extraIds":["makeup"]},"proposal":null,"bookingId":null,"messages":[{"id":"msg-1","senderId":"u-linh","text":"Em muốn chụp tốt nghiệp có trang điểm lúc 09:00."},{"id":"msg-2","senderId":"u-thao","text":"Studio sẽ kiểm tra lịch và gửi giờ thay thế."}]}}
```

```http
POST /api/conversations/conv-1024/proposals
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{"packageId":"graduation-premium","extraIds":["makeup"],"segments":[{"kind":"MAKEUP","startAt":"2026-10-24T13:00:00+07:00","endAt":"2026-10-24T14:00:00+07:00","staffId":"u-mai","roomId":null},{"kind":"SHOOT","startAt":"2026-10-24T14:00:00+07:00","endAt":"2026-10-24T16:00:00+07:00","staffId":"u-tuan","roomId":"room-b"}]}
```

```http
HTTP/1.1 201 Created
Content-Type: application/json

{"conversation":{"id":"conv-1024","customerId":"u-linh","customerName":"Linh","status":"CONSULTING","bookingRequest":{"serviceId":"graduation","preferredStartAt":"2026-10-24T09:00:00+07:00","extraIds":["makeup"]},"proposal":{"id":"prop-1","packageId":"graduation-premium","extraIds":["makeup"],"segments":[{"kind":"MAKEUP","startAt":"2026-10-24T13:00:00+07:00","endAt":"2026-10-24T14:00:00+07:00","staffId":"u-mai","roomId":null},{"kind":"SHOOT","startAt":"2026-10-24T14:00:00+07:00","endAt":"2026-10-24T16:00:00+07:00","staffId":"u-tuan","roomId":"room-b"}],"status":"PENDING"},"bookingId":null,"messages":[{"id":"msg-1","senderId":"u-linh","text":"Em muốn chụp tốt nghiệp có trang điểm lúc 09:00."},{"id":"msg-2","senderId":"u-thao","text":"Studio sẽ kiểm tra lịch và gửi giờ thay thế."}]}}
```

```http
POST /api/conversations/conv-1024/proposals/prop-1/decision
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{"decision":"ACCEPT"}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"conversation":{"id":"conv-1024","customerId":"u-linh","customerName":"Linh","status":"SCHEDULED","bookingRequest":{"serviceId":"graduation","preferredStartAt":"2026-10-24T09:00:00+07:00","extraIds":["makeup"]},"proposal":{"id":"prop-1","packageId":"graduation-premium","extraIds":["makeup"],"segments":[{"kind":"MAKEUP","startAt":"2026-10-24T13:00:00+07:00","endAt":"2026-10-24T14:00:00+07:00","staffId":"u-mai","roomId":null},{"kind":"SHOOT","startAt":"2026-10-24T14:00:00+07:00","endAt":"2026-10-24T16:00:00+07:00","staffId":"u-tuan","roomId":"room-b"}],"status":"ACCEPTED"},"bookingId":null,"messages":[{"id":"msg-1","senderId":"u-linh","text":"Em muốn chụp tốt nghiệp có trang điểm lúc 09:00."},{"id":"msg-2","senderId":"u-thao","text":"Studio sẽ kiểm tra lịch và gửi giờ thay thế."}]}}
```

```http
POST /api/bookings
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{"conversationId":"conv-1024","proposalId":"prop-1"}
```

```http
HTTP/1.1 201 Created
Content-Type: application/json

{"booking":{"id":"GS-1024","conversationId":"conv-1024","customerId":"u-linh","packageId":"graduation-premium","packageName":"Gói Tốt nghiệp Premium","photoLimit":30,"segments":[{"kind":"MAKEUP","startAt":"2026-10-24T13:00:00+07:00","endAt":"2026-10-24T14:00:00+07:00","staffId":"u-mai","roomId":null},{"kind":"SHOOT","startAt":"2026-10-24T14:00:00+07:00","endAt":"2026-10-24T16:00:00+07:00","staffId":"u-tuan","roomId":"room-b"}],"money":{"currency":"VND","total":1800000,"deposit":540000,"balance":1260000},"status":"PENDING_DEPOSIT","paymentStatus":"UNPAID","finalFileUrl":null}}
```

## `POST /api/bookings/:bookingId/payments`

**Access** customer. Require `kind` of `DEPOSIT` or `BALANCE`; invalid values return `400 VALIDATION_ERROR`. Deposit requires `PENDING_DEPOSIT` / `UNPAID`. Balance requires `CONFIRMED` / `DEPOSIT_PAID`, a completed shoot time and a nonempty saved selection. While a balance attempt is pending, selection changes are refused. An invalid transition returns `409 PAYMENT_NOT_ALLOWED`. A second pending attempt for the same charge returns `409 PAYMENT_PENDING`. Return `{payment,checkoutUrl}`

**Reconciliation hold (approved team clarification):** The same booking charge means the same booking ID and payment `kind`, even if its outstanding amount or eligibility later changes. If any earlier attempt received verified provider success but failed local settlement and its reconciliation remains unresolved, refuse another attempt for that charge with `409 PAYMENT_NOT_ALLOWED`. Check the persisted provider outcome and reconciliation state, not merely the public `FAILED` status or the latest attempt. Existing internal metadata distinguishes this case (`settlementEvidence.status: SUCCEEDED` with failed local settlement and `reconciliationRequired: true`) from a genuine provider decline or terminal cancellation. Restored booking eligibility, an ordinary result replay, a verified inconclusive inquiry, or a later genuinely declined/cancelled attempt does not resolve the earlier hold.

Reject the held creation before allocating another attempt/invoice or contacting checkout creation, including for concurrent retries. Preserve the existing `{"error":{"code","message","fields"}}` envelope, with code `PAYMENT_NOT_ALLOWED`, a Vietnamese explanation that the previous payment requires reconciliation, and `fields: {}`; no public payment fields or statuses are added. For example: `Khoản thanh toán trước đang chờ đối soát; chưa thể tạo giao dịch mới.` Do not automatically refund, clear reconciliation flags, or create a replacement invoice. Reconciliation resolution requires a separately agreed audited process; this contract defines no resolution or refund endpoint.

```http
POST /api/bookings/GS-1024/payments
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{"kind":"DEPOSIT"}
```

```http
HTTP/1.1 201 Created
Content-Type: application/json

{"payment":{"id":"pay-1","bookingId":"GS-1024","kind":"DEPOSIT","amount":540000,"status":"PENDING","failureReason":null},"checkoutUrl":"…"}
```

## `GET /api/bookings/:bookingId/payments?kind=DEPOSIT|BALANCE`

**Access** authenticated customer owning the booking. Require exactly one `kind` query parameter, either `DEPOSIT` or `BALANCE`; missing, empty, repeated, invalid kinds or unknown query parameters return `400 VALIDATION_ERROR`. Missing authentication returns `401`; other roles return `403`; unknown or unowned bookings return `404 NOT_FOUND`, using the existing error envelope. Discovery does not require current charge-creation eligibility: a pending invoice remains discoverable after booking conditions change.

Return `200 OK` with exactly `{payment,checkoutUrl,resultToken}`. `payment` is the existing public payment DTO for the matching `PENDING` attempt for that booking and kind; `resultToken` is that attempt's persisted `providerRef`. Always return `checkoutUrl: null`, even if a URL is stored. If no matching pending attempt exists, return all three fields as null. Terminal attempts are not pending matches. Preserve the existing creation response and payment-ID retrieval envelope.

```http
GET /api/bookings/GS-1024/payments?kind=DEPOSIT
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"payment":{"id":"pay-1","bookingId":"GS-1024","kind":"DEPOSIT","amount":540000,"status":"PENDING","failureReason":null},"checkoutUrl":null,"resultToken":"…"}
```

The correlation value in this illustrative response is the actual persisted invoice, not the literal ellipsis. With no matching pending attempt the exact response is `{"payment":null,"checkoutUrl":null,"resultToken":null}`.

**Recovery limits and frontend coordination with Tài:** This enables pending-attempt discovery and inquiry recovery after a lost creation response, network failure, timeout or failure to persist checkout metadata after gateway token creation. It does not provide complete checkout resumption. The customer can use the recovered payment ID and correlation value with the existing authenticated, strictly verified result endpoint. The frontend must not interpret discovery or the correlation value as payment success, automatically create a replacement charge, or navigate to a stored checkout URL obtained elsewhere without an approved reuse policy.

Discovery must not mutate database or storage state, allocate a payment ID or invoice, create/recreate a checkout token, contact the gateway, replace `providerRef`, or expose stored checkout URLs, credentials or sensitive provider metadata. The existing creation flow durably persists the pending invoice before contacting the provider; losing its response or failing to save the checkout URL must retain that invoice. A timeout or signed `2002` does not prove that no funds were received. Checkout-token creation is not assumed idempotent, and provider-specific token expiry/reuse safety is not established. An inconclusive recovered attempt remains pending for further inquiry, reconciliation or a separately approved provider-specific recovery mechanism. Discovery and subsequent inquiry do not clear reconciliation holds; a held terminal attempt is not returned as pending, and creation remains blocked under the existing hold contract. No refund or reconciliation-resolution endpoint is introduced.

## `GET /api/payments/:paymentId`

**Access** customer. Return `{payment}` for checkout and return-route rendering. Return `404 NOT_FOUND` for an unknown or unowned attempt

```http
GET /api/payments/pay-1
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"payment":{"id":"pay-1","bookingId":"GS-1024","kind":"DEPOSIT","amount":540000,"status":"PENDING","failureReason":null}}
```

## `POST /api/payments/:paymentId/result`

**Access** customer. Require `resultToken` (string, 1–2048 chars). Under the proposed 2C2P mapping, this is an opaque correlation value that must exactly match the owned payment attempt's persisted `providerRef` (the 2C2P `invoiceNo`). Resolve the attempt from `:paymentId` and the authenticated customer first, compare the correlation value against that persisted reference, and use the persisted reference for Payment Inquiry. The value does not authorize settlement by itself and is not proof of payment or a signed gateway result. Forged, unknown, mismatched or unverifiable tokens return `400 INVALID_PAYMENT_RESULT` without changing state. Never trust client-supplied status, amount or unsigned return fields. Successful settlement requires authenticated Payment Inquiry, strict HS256-only signed-response verification and all merchant, invoice, currency, amount and transaction-code checks above. Return `{payment,booking}` for verified settlement; fetch or use the returned booking state afterward.

**Zero-trust browser return redirect bridge (`POST /api/payments/return`, `GET /api/payments/return`):** `PAYMENT_RETURN_URL` is configured as `http://localhost:4173/api/payments/return` so Vite's `/api` proxy forwards both `POST` and `GET` browser returns from 2C2P to Express. The bridge endpoint discards all incoming body/query parameters, performs zero authentication, database writes, or gateway calls, sets `Cache-Control: no-store`, and responds `303 See Other` with `Location: /payments/return`. Bridge data is completely untrusted and never settles a payment, authorizes a user, or creates proof of payment. After redirecting to `/payments/return`, the React page authenticates the customer, discovers the pending attempt through `GET /api/bookings/:bookingId/payments?kind=DEPOSIT|BALANCE`, and triggers authoritative verified inquiry via `POST /api/payments/:paymentId/result`.

A genuine verified provider decline or terminal cancellation settles the attempt as `FAILED` with a Vietnamese reason and leaves the booking unchanged. A new attempt may then be created only when booking eligibility still holds and no unresolved reconciliation hold exists for the same booking charge. A local `FAILED` after verified provider success is not a provider decline and must retain the hold described above. Closing checkout or an unsigned cancellation parameter cannot settle an attempt: retain `PENDING` until gateway verification establishes the outcome.

Recheck booking and charge preconditions at settlement, including cancellation and the exact outstanding amount. If the booking no longer permits the charge, settle the attempt as `FAILED` with a reason and leave the booking unchanged; never revive a cancelled booking. Successful deposit rechecks resources before setting `CONFIRMED` / `DEPOSIT_PAID`; a clash settles the attempt as `FAILED` with the clash reason and leaves the booking pending. Successful deposit creates assigned jobs and a reminder once. Successful balance sets `PAID` and leaves booking status `CONFIRMED`.

Every result request, including a replay, must validate authentication, role, ownership and correlation before consulting authenticated Payment Inquiry and verifying its signed response and transaction binding. A stored terminal payment is not a shortcut around fresh gateway verification. Invalid correlation or unverifiable evidence still returns `400 INVALID_PAYMENT_RESULT` without settlement effects; missing or invalid required input returns `400 VALIDATION_ERROR` under the shared validation rules. A matching verified terminal provider outcome returns `200 OK` with the settled attempt and current booking, without duplicate charges, jobs or reminders. A contradictory verified terminal provider outcome returns `409 PAYMENT_ALREADY_SETTLED` and leaves all settled business state unchanged. Compare the normalized verified provider outcome (`SUCCEEDED`, `FAILED` or `CANCELLED`) with the provider outcome that originally settled the attempt, rather than comparing token text or response-code text. A local `FAILED` caused by booking cancellation or a resource clash after verified provider success still replays idempotently when inquiry again confirms that same provider success. A verified inconclusive `2002` follows the unchanged-state rule above, not the terminal-conflict rule. Persist settlement atomically to prevent concurrent duplicate effects. Provider-confirmed funds received after booking cancellation or a resource clash require reconciliation; provider-specific refund/reconciliation procedures remain pending and no refund endpoint is defined here.

**Legacy terminal attempts:** If an already settled attempt lacks sufficient recorded provider evidence to compare safely with a freshly verified terminal inquiry, return `409 PAYMENT_ALREADY_SETTLED` with the existing error envelope, `fields: {}` and a Vietnamese reconciliation explanation, for example `Giao dịch đã quyết toán nhưng thiếu bằng chứng cổng thanh toán; cần đối soát trước khi xác minh lại kết quả.` Missing evidence includes absent/null settlement evidence or incomplete provider outcome/binding fields. Do not infer the original provider outcome from public `SUCCEEDED`/`FAILED`, assume a match, overwrite state or reconstruct historical evidence from the new response. This is an uncertainty/reconciliation conflict, not proof of a contradictory provider outcome. Fresh signatures and binding must still be verified before this decision. A valid nonterminal inquiry instead follows the unchanged-state HTTP 200 rule, even for these legacy attempts. Complete recorded evidence continues to use the existing matching/contradictory terminal replay rules.

**Forged result:** this invented token must leave `pay-1` pending and the booking at `PENDING_DEPOSIT` / `UNPAID`.

```http
POST /api/payments/pay-1/result
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{"resultToken":"forged-payment-result"}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error":{"code":"INVALID_PAYMENT_RESULT","message":"Kết quả thanh toán không hợp lệ.","fields":{}}}
```

```http
GET /api/payments/pay-1
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"payment":{"id":"pay-1","bookingId":"GS-1024","kind":"DEPOSIT","amount":540000,"status":"PENDING","failureReason":null}}
```

## Changes

- 2026-12-21 · Document zero-trust `/api/payments/return` (`POST`/`GET`) redirect bridge (`303 See Other` to `/payments/return` with `Cache-Control: no-store`, discarding all untrusted provider callback fields) and update `PAYMENT_RETURN_URL` to `http://localhost:4173/api/payments/return`. Customer settlement remains exclusively via authenticated `GET /api/bookings/:bookingId/payments?kind=DEPOSIT|BALANCE` discovery and `POST /api/payments/:paymentId/result` verified inquiry.

- 2026-12-20 · Approved Stage 7H.1 inquiry clarification: valid signed adapter-classified PENDING, UNCONFIRMED and UNKNOWN outcomes return the unchanged `{payment,booking}` envelope with HTTP 200, preserving terminal states and reconciliation holds. Preserve strict verification, existing gateway mappings/errors and explicit customer rechecks. Legacy terminal replay without sufficient recorded provider evidence returns `409 PAYMENT_ALREADY_SETTLED` with a Vietnamese reconciliation explanation; no inference, state overwrite, polling or new endpoint.

- 2026-12-20 · Approved Stage 7F.1 pending discovery: authenticated owner-only booking/kind lookup returning exactly `{payment,checkoutUrl,resultToken}`, with null checkout URL in every case and all-null empty response. Preserve existing creation/retrieval/result contracts; recover the persisted invoice for verified inquiry without mutation, replacement invoices, token recreation or assumed checkout resumption. Provider-specific safe reuse and reconciliation resolution remain separately agreed work.

- 2026-12-20 · Approved Stage 7E reconciliation clarification: block repeat attempts for the same booking charge while provider-confirmed funds remain unresolved after failed local settlement, using the existing `409 PAYMENT_NOT_ALLOWED` envelope and a Vietnamese reconciliation explanation. Distinguish genuine decline/cancellation retries, preserve holds across replays/inconclusive inquiries and restored eligibility, and require a separately agreed audited resolution process. No automatic refund, flag clearing, replacement invoice, or public shape change.

- 2026-12-19 · RED-suite review: specify verified 2002 as HTTP 200 with the existing payment/booking envelope and no settlement effects; require fresh authorization, correlation and signed inquiry verification on every replay; define matching versus contradictory verified terminal provider outcomes and preserve settled state on inconclusive inquiry. No public fields or endpoints change.

- 2026-12-19 · Record reported independent JCB/3D Secure OTP sandbox success with POST return and Payment Inquiry SUCCEEDED, preserve earlier unsuccessful inquiry evidence, clarify the proposed providerRef/invoiceNo correlation-only resultToken and mandatory verified inquiry, and flag the frontend POST-return bridge conflict for coordination with Tài. End-to-end GradStudio settlement remains unverified; public shapes and security requirements are unchanged.

- 2026-12-17 · Select 2C2P Sandbox API 4.5 hosted checkout and authoritative HS256-verified Payment Inquiry; require seed-independent invoice references and strict settlement matching, document 2002 as UNCONFIRMED, record actual sandbox evidence with settlement unverified, and retain correctly spaced reconciliation wording.

- 2026-12-17 · Add standalone booking setup, exact amounts, sandbox verification and forged-result rejection; provider-specific settlement checks pending.

- 2026-11-24 · Initial PA#3 contract for mock and React integration.
