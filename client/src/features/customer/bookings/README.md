# G7 Customer handoff

Base: `d4777385bdfed0d719b0350a0e1270342472abd9`, branch `tasks/pa3-hoang-g7-ui`.

## Router integration owned by Tài

The feature files are implemented on this branch. The shared router is deliberately unchanged. Apply [the handoff patch](../../../../../checks/g7-router-handoff.patch) from the repository root after reviewing it:

```sh
git apply --check checks/g7-router-handoff.patch
git apply checks/g7-router-handoff.patch
```

The patch imports `g7CustomerScreens`, spreads it into `roleScreens.customer` in place of the old home entry, and removes the unused `CustomerHome` import. Existing conversation entries remain. The existing `ProtectedScreen` and `signInDestination` logic then enforce Customer role and preserve authorized deep links, including payment return query parameters. Do not add a second `BrowserRouter` or duplicate the home route.

The home wrapper renders the existing `CustomerHome` unchanged, adds the real booking-list link, and fetches reminders. No change to the shared layout is required for the main flow. If Tài wants a header shortcut, add a Customer-only `NavLink` to `bookingPaths.list` beside the existing conversation link. It is optional and was not included in the tested patch.

| Route                           | Component                          |
| ------------------------------- | ---------------------------------- |
| `/customer`                     | `CustomerBookingHome`              |
| `/customer/bookings`            | `CustomerBookingsPage`             |
| `/customer/bookings/:bookingId` | `CustomerBookingPage`              |
| `/payments/test/:paymentId`     | `PaymentTestPage`                  |
| `/payments/test`                | `PaymentTestPage` missing-ID state |
| `/payments/return`              | `PaymentReturnPage`                |

## Reuse for G9

The payment screens read `payment.kind`, `amount`, `bookingId`, and status from the API; both DEPOSIT and BALANCE use the same checkout/return flow. G9 should create its BALANCE attempt only after its own eligibility/selection flow, validate the returned checkout URL with `checkoutDestination`, call `rememberCheckout(user.id, bookingId, destination)`, and navigate to that destination. Do not calculate or hardcode payment amounts in the client.

Return processing first reads the owned payment, then submits the opaque `resultToken`. Reload replays the same callback and relies on the API's idempotency; it never creates another attempt. Query-string text alone does not imply success. Failure renders the API reason and links to the booking so the Customer can try again when eligible.

Checkout recovery is per user and booking in sessionStorage. The existing in-flight submission hook prevents repeated requests. If creation succeeds but its response is lost before the client learns the checkout URL, the current contract has no pending-payment lookup by booking. A later PAYMENT_PENDING response therefore explains how to resume a known checkout or contact the studio; no endpoint was invented to hide that limitation.

Booking segments expose staff/room IDs only. The Customer view labels them as codes rather than inventing names or calling the Admin-only resources endpoint.

## Verification

The temporary QA worktree uses the same base plus these feature files and the exact router patch. See [browser results](../../../../../checks/g7-browser-results.json) and [reproducible browser check](../../../../../checks/g7-browser-check.cjs). Run that check against a fresh normal mock; it creates GS-1024 through real HTTP login, conversation, proposal, acceptance and Admin booking endpoints, then exercises deposits in the browser. It also prepares a BALANCE attempt via HTTP to check payment-screen reuse; it does not implement G9 gallery UI.

These are PA#3 React checks with JavaScript enabled. PA#2 static HTML validation and JavaScript-disabled screenshots do not verify these React routes. API contracts, mock source, dependency manifests/lockfile, and AI-LOG are unchanged.
