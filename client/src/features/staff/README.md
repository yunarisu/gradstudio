# G8 Staff jobs handoff

Base: `ebc161974f6f54a5940284aa62758ec079991016`, identical to fetched `origin/main` on 2026-11-30. Feature branch: `tasks/pa3-hoang-g8-ui`.

## Integration for Tài

The shared router remains unchanged in this branch. Apply [the minimal router patch](../../../../checks/g8-router-handoff.patch) after review:

```sh
git apply --check checks/g8-router-handoff.patch
git apply checks/g8-router-handoff.patch
```

It imports `StaffJobsPage` and replaces the Staff home placeholder. The existing Staff role group, sign-in return destination, `/staff/jobs` path and shell navigation are reused. No additional route or shared layout change is needed. Gallery navigation uses `/staff/jobs?bookingId=GS-1024`; the booking must belong to the fetched jobs.

The tested temporary worktree was `C:/Users/Admin/AppData/Local/Temp/vscode-agent-codex-sandbox-uQDiuk/gradstudio-g8` at the same base, with identical feature files plus this patch. The component SHA256 was `AD76B17FA4776827AD0D497AD3D97DB257CF514E22A03FAC63ED44C9A0DC310F` in both copies. The feature branch alone still renders the placeholder until route integration.

## Implementation

- [StaffJobsPage.jsx](StaffJobsPage.jsx) uses the shared session, JSON query, submission guard, feedback and date formatting utilities. Jobs are not optimistically changed; PATCH responses supply the displayed state.
- Multipart uploads and binary images use a feature-local transport with the session Bearer token and shared `ApiError`. No manual multipart Content-Type is set. A protected 401 signs out the matching session. In-flight media requests are aborted on unmount; object URLs are revoked on gallery close, booking change or image unmount.
- File validation accepts nonempty PNG/JPEG/WebP up to and including 5,242,880 bytes. Validation errors are adjacent to the labeled input and linked by `aria-describedby`. Upload success re-fetches the gallery; a failed refresh has a separate retry to avoid asking the user to upload again.
- [staff.css](staff.css) contains only Staff layout rules and uses existing shared controls and focus styles.

## Local acceptance

Node v24.16.0; `npm.cmd ci` in the temporary worktree's `client/` exited 0, installed 22 packages, and did not change the lockfile. `npm.cmd run build` there exited 0 (55 modules). Vite emitted two existing React Router `use client` bundling warnings. Preview ran on `127.0.0.1:4173` with a fresh normal mock on port 3001. The task tool was unavailable (`No invocation context`), so the build used the project script directly.

Run [the browser check](../../../../checks/g8-browser-check.cjs) from the repository root with a fresh normal mock, integrated preview, and a separate headless Edge on CDP port 9236. It uses Node built-ins and an existing PNG screenshot fixture; it is Windows local QA, not a portable CI test.

Final command `node checks/g8-browser-check.cjs`: exit 0, 18 PASS, 0 FAIL. [Machine-readable evidence](../../../../checks/g8-browser-results.json) separates HTTP setup from browser checks and records API response statuses and sanitized request metadata, without tokens.

| Case                                                                                    | Result  | Evidence source                                                         |
| --------------------------------------------------------------------------------------- | ------- | ----------------------------------------------------------------------- |
| Fresh GS-1024 via conversation, accepted proposal, Admin booking and successful deposit | PASS    | HTTP setup only                                                         |
| Staff jobs empty before deposit                                                         | PASS    | Browser                                                                 |
| Mai: makeup 13:00–14:00; Tuấn: shoot 14:00–16:00, Phòng B; no other staff's task        | PASS    | Browser                                                                 |
| Stale Mai state rejected by real 409; previous state retained, reason visible           | PASS    | Browser; HTTP setup advanced the server state                           |
| Tuấn IN_PROGRESS; one PATCH while pending; persisted after reload                       | PASS    | Browser                                                                 |
| Upload first PNG as preview-1; real blob image visible, including reload                | PASS    | Browser                                                                 |
| Wrong type, empty file, 5 MiB + 1 byte                                                  | PASS    | Browser field error; no upload request; HTTP read confirms no new image |
| Exactly 5 MiB PNG                                                                       | PASS    | Browser upload preview-2 and successful image decode                    |
| 360/768/1280 layout and target sizes                                                    | PASS    | Browser measurements and visually reviewed screenshots                  |
| Keyboard Tab reaches upload button with visible focus                                   | PASS    | Browser                                                                 |
| Closing gallery revokes its object URLs                                                 | PASS    | Browser URL lifecycle instrumentation                                   |
| Failed PATCH retains IN_PROGRESS                                                        | PASS    | Browser network offline for the write                                   |
| GET jobs error → retry → loading → recovered current server state                       | PASS    | Browser blocks only the jobs read, then restores it                     |
| Bearer on private images; browser multipart boundary on upload                          | PASS    | Browser network evidence                                                |
| Customer denied Staff route                                                             | PASS    | Browser                                                                 |
| Feature route on the unpatched branch                                                   | BLOCKED | Tài must apply the router handoff                                       |

Screenshots: [360](../../../../screenshots/g8-360.png), [768](../../../../screenshots/g8-768.png), [1280](../../../../screenshots/g8-1280.png). The uploaded test image is the existing static booking-page screenshot, not a customer photograph. JavaScript was enabled for React acceptance; old PA2 JavaScript-disabled/static HTML checks do not describe this build.

No observed G8 failure remains in the exercised cases. Every keyboard path was not separately exercised. No GitHub Actions run is claimed. Mock, contracts, CI, package manifest, lockfile and shared router are unchanged. Nothing was staged, committed or pushed.

## Additional media checks — 2026-11-30

The initial 18 checks above ran in the temporary integration worktree, not against an integrated router on the feature branch. They are automated Edge CDP checks, not manual user testing.

Additional command: `node checks/g8-media-check.cjs`, exit 0, **2 PASS / 0 FAIL**. See [script](../../../../checks/g8-media-check.cjs) and [results](../../../../checks/g8-media-results.json). This run uses the same built temporary worktree and unchanged feature source. No source defect was found; no source fix or affected regression rerun was necessary. The original 18-case evidence is preserved, not relabeled as a new run.

Preparation: start the normal mock and integrated Vite preview as above, with Edge CDP on 9236. Tuấn signs in through the real mock login and real built UI. The fresh seed has no two assigned bookings for this check. A browser-only fetch wrapper therefore supplies two synthetic jobs belonging to the signed-in Staff, booking IDs `QA-A` and `QA-B`, their preview lists and PNG responses. These are contract-shaped fixtures, not bookings created or validated by the server. Existing screenshot bytes are used as the image payload. No mock file or API contract is changed.

1. Open A and wait until its file request is pending; click B and wait for B's image to decode. Then release A's response even though its AbortSignal has fired. This deliberately tests a response that arrives despite cancellation. A mutation observer watches for A's object URL under B. PASS: A signal aborted, late response delivered, no A object URL created, no cross-booking image observed; B remains visible.
2. Close the gallery, switch the browser fixture to the 401 case, and open B. Its list succeeds and one private image is visible; a second image request is held. Release that request with a **simulated HTTP 401** JSON error. PASS: the existing session sign-out path clears session storage; the Staff role guard redirects to `/sign-in`; no account bar, private image or loading indicator remains; all created object URLs are revoked. This validates the UI response to 401, not real server token expiry. The media path calls `signOut()`, so it does not claim the shared JSON client's separate `sessionExpired` banner.

All interactions and assertions were automated. No manual test execution or independent team review is claimed.
