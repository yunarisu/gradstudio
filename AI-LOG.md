# AI log

## 2026-11-02 — Screen 1: CareerBlog feed

Tool: Codex, GPT-6.1 Terra

Asked for: Build the CareerBlog feed from PA1 screen 1 as a responsive
HTML/CSS page, link it to the planned job and activity pages, and document
member A's work according to the PA2 rubric.

Kept: Pending team review.

Changed: The assistant implemented the feed with shared plain CSS and documented
the agreed spacing and breakpoints. During testing, the initial desktop-emulated
viewport included a 15 px scrollbar; the assistant repeated the measurements
with viewport widths of exactly 360, 768 and 1280 px.

Rejected: None recorded yet.

By hand: The user confirmed the CSS choices, page filenames and treatment of
controls that are not yet available.


## 2026-11-05 — GradStudio PA2 implementation

Tool: Codex, GPT-6.1 Sol

Asked for: Implement index.html, studio.html and booking.html
according to the approved GradStudio plan and project brief.

Kept: The three static pages, shared plain CSS, local SVG
illustrations and relative navigation that works without JavaScript.

Changed: Removed an inappropriate aria-label from the calendar
after Nu reported a warning and used a semantic time element.
Revalidation returned zero errors and warnings.

Rejected: None.

By hand: Confirmed the scope, CSS choices and A/B/C responsibilities.
The assistant generated the implementation and ran the automated checks.

## 2026-11-08 — GradStudio PA2 manual QA and evidence verification

Tool: ChatGPT (GPT-6).

Asked for: Guide member C through manual verification of the three GradStudio pages, including responsive behavior, accessibility, HTML validation, CSS design checks, and evidence consistency.

Kept: The DevTools inspection procedures, PowerShell verification commands, and QA checklist used to review index.html, studio.html, and booking.html.

Changed: The existing index.html validator evidence referenced a SHA256 hash that did not match the current file. I uploaded the current index.html to the W3C Nu HTML Checker, confirmed zero errors and warnings, and updated checks/validator-index.txt with the current file hash and validation result.

Rejected: Treating the older index.html validation record as proof for the current version. Also avoided copying different-hash HTML/CSS files into the team repository before checking their contents.

By hand: Used Microsoft Edge DevTools to inspect responsive layouts at 360, 768, and 1280 px; checked selected semantic elements, accessible names, keyboard interactions, touch-target heights, typography, and text contrast. Ran PowerShell commands to inspect CSS, confirm evidence files, and compare SHA256 hashes. Performed the updated W3C validation for index.html.


## 2026-11-10 — Final PA2 requirement check, screenshot regeneration, and self-assessment report

Tool: Antigravity (Gemini)

Asked for: Check whether the team has completed all PA2 requirements under the updated announcement and brief, regenerate the responsive evidence after commit 701e1c2, and complete the remaining documentation including SELF_ASSESSMENT_REPORT.md.

Kept: The rubric-aligned self-assessment table in SELF_ASSESSMENT_REPORT.md (claiming 92/100 with line-level and artifact-level evidence), the updated GradStudio brief PDF in docs/gradstudio/GradStudio-final-project-brief.pdf, the regenerated nine screenshots in screenshots/ and checks/browser-results.json, and the synchronized documentation in PROTOTYPE.md, README.md, AGENTS.md, checks/README.md, and docs/gradstudio/SOURCES.md.

Changed: Re-ran checks/browser-check.cjs with headless Chrome for Testing 157.0.8103.38 (JavaScript disabled) after Member B's commit 701e1c2 updated the heading font stack in styles.css, replacing the older November 5 screenshots and browser-results.json so that all nine screenshots and recorded SHA-256 hashes match the final CSS (5396505b...). Replaced the older GradStudio brief PDF in docs/gradstudio/ with the updated version (233c3e8a...) and removed outdated pending-status statements from checks/README.md, PROTOTYPE.md, and SELF_ASSESSMENT_REPORT.md.

Rejected: Keeping the November 5 responsive screenshots and browser-results.json whose styles.css hash no longer matched after the typography fix in commit 701e1c2.

By hand: Reviewed the claimed scores for each of the seven rubric criteria, verified the updated brief and rubric PDFs, confirmed the student IDs and responsibilities, and verified the final commit and submission zip archive.

## PA#3

### 2026-11-24 — Catalogue & auth API contracts and FRONTEND.md draft

Tool: Antigravity (Gemini)

Asked for: Guide and create the PA#3 contract handoff files (`FRONTEND.md`, `docs/api/01-catalog.md`, `docs/api/02-auth.md`) on a separate branch, verify the JSON payloads and `Demo accounts` table structure against `contract-check.mjs`, and outline the conversation/proposal fields required by the customer screens.

Kept: The `tasks/pa3-tai-api-contracts` branch and the three files (`FRONTEND.md`, `docs/api/01-catalog.md`, `docs/api/02-auth.md`) matching the team's agreed PA#3 specification and `contract-check.mjs` format requirements.

Changed: None — the generated contracts, JSON examples, and `Demo accounts` table passed validation as written.

Rejected: None.

By hand: Reviewed the staged diff, confirmed the agreed conversation and proposal fields for the customer screens with teammates, and committed/pushed the contract handoff branch for review.

### 2026-11-24 — Phúc API contracts

Tool: Copilot SDK in VS Code

Asked for: Complete Phúc’s API-contract handoff for conversations, availability, proposals, bookings, Admin accounts, settings, and final delivery links; keep the contract work separate from the mock work.

Kept: The endpoint index and seven API contracts on `tasks/pa3-phuc-api-contract` (commit `23b9779`).

Changed: Added the contract documentation and recorded the PA#3 task prompt in `brief.md`.

Rejected: None.

By hand: The user chose separate contract and mock commits after reviewing the proposed file breakdown. The branch remains local; it was not pushed.

### Thái Hoàng (24120316) — 2026-11-24

#### API contracts and Git checkpoint

- Tool: ChatGPT; PowerShell and Git for local verification.
- Asked for: Help preparing the five assigned API contracts from section 8 of the team plan.
- Kept: The team's English contract text for payments, reminders, jobs, gallery/selection and delivery (11 endpoints).
- Changed: The first PowerShell extraction attempt could not locate the payments block. Used the five files extracted from the uploaded plan instead.
- Rejected: The failed extraction produced no usable contract files.
- By hand: Checked the staged diff and committed the five documents on the contract branch. Evidence: `2b9c6da`, five new files, 280 insertions.

#### Mock implementation and review

- Tool: Codex in VS Code; ChatGPT for review.
- Asked for: Implement the five resource handlers and preview fixture using Node built-ins, then exercise the eleven routes before integration.
- Kept: Separate handler modules, booking-transition calls delegated to the booking owner, and isolated handler tests. The first reported suite passed 94 assertions using temporary booking stubs.
- Changed: Isolated the handler tests from the missing server and booking module using a temporary copy. The temporary test script lived outside the repository.
- Rejected: Treating these results as end-to-end HTTP or course-checker evidence.
- By hand: Reviewed the assistant's test transcript and checked the generated preview fixture in the local repository.

#### Defect 1 — Preview seed occupied the new booking

- Tool: ChatGPT for cross-checking; Codex for repair.
- Asked for: Separate the 31-photo limit fixture from the booking created in the main flow. Verify both bookings in the same store.
- Kept: The 31 preview images and the selection limit of 30.
- Changed: The generated fixture initially placed all 31 images on GS-1024 and already used preview-1. A direct Node inspection returned “Total: 31”, “GS-1024: 31” and “First ID: preview-1”. Asked Codex to move them to GS-1023 and reserve preview-1 for the first upload. A second review against the seed table corrected the IDs to preview-1023-01 through preview-1023-31 and updated their URLs.
- Rejected: Accepting a passing 31-photo test on GS-1024 as proof that a newly created booking starts empty.
- By hand: Ran the Node inspection in PowerShell. Reviewed the subsequent test output: empty GS-1024 gallery, first upload preview-1, second preview-2; GS-1023 accepted 30 and rejected 31 without losing the saved selection.
- Git evidence: af0f396 — mock/data/previews.json.

#### Defect 2 — Incomplete JSON error responses

- Tool: Codex for route-level tests; ChatGPT for comparison with the shared contract.
- Asked for: Check whether both generic errors and field-specific validation errors include code, message and fields.
- Kept: Field feedback for invalid selections and missing uploads.
- Changed: The audit reproduced a 404 without error.fields. Asked Codex to repair the shared helper and replace the old assertion with route checks for a 404 with an empty fields object and a 400 with a field map.
- Rejected: Counting an audit assertion that expected the missing key as a compliance pass.
- By hand: Compared the test transcript with the API rules. A subsequent review also flagged UNAUTHORIZED versus UNAUTHENTICATED and missing feedback on invalid payment kind. A correction was requested; the final assertion count for that follow-up was not recorded in the shared transcript.
- Git evidence: af0f396 — mock/handlers/jobs.mjs.

#### Defect 3 — Balance eligibility depended on the machine clock

- Tool: Codex for implementation and regression tests; ChatGPT for review.
- Asked for: Use the agreed mock instant for both payment creation and settlement. Recheck eligibility when the callback arrives.
- Kept: The booking owner's transition helpers and the requirement for a completed shoot and saved selection.
- Changed: The audit demonstrated that changing Date.now() changed the same booking's eligibility. With no shared clock available on the branch, the payment module used 2026-10-25T12:00:00+07:00. Tests with host clocks in 2020 and 2099 agreed: an 11:00 shoot end allowed payment, while a 13:00 end blocked it. Rescheduling past the cutoff between creation and callback failed the attempt and preserved DEPOSIT_PAID.
- Rejected: Using the workstation's current date for a deterministic course fixture.
- By hand: Reviewed the reported 169 handler assertions and five successful Node syntax checks. Three booking transitions still used stubs; routing, real booking transitions and the course checker await team integration.
- Git evidence: af0f396 — mock/handlers/payments.mjs.

#### G7 frontend readiness

- Tool: Codex in VS Code.
- Asked for: Connect the customer booking, deposit and reminder screens to the documented API.
- Kept: A separate G7 branch and the plan to reuse the team's React scaffold, router, session and API client.
- Changed: Deferred frontend implementation after the branch inspection found the shared dependencies unavailable.
- Rejected: Creating a second React application or hardcoding bookings to simulate integration.
- By hand: Coordinated the next steps while waiting for the frontend baseline. No G7 implementation or browser acceptance result is claimed here.

### 2026-11-25 — Catalogue & auth mock handlers and seed data

Tool: Antigravity (Gemini)

Asked for: Create branch `tasks/pa3-tai-mock` from `main` and implement the PA#3 catalogue and auth mock (`mock/handlers/catalog.mjs`, `mock/handlers/auth.mjs`, `mock/data/catalog.json`, `mock/data/accounts.json`) using Node.js built-ins only, exporting `routes`, `resolveUser(store, token)` with deterministic restart-safe tokens for all 6 demo accounts, and `addAdminAccount(store, input)` starting at `u-admin2` with duplicate email checks, then verify with `node --check` and an in-memory Node test.

Kept: All four files (`mock/data/catalog.json`, `mock/data/accounts.json`, `mock/handlers/catalog.mjs`, `mock/handlers/auth.mjs`) matching `docs/api/01-catalog.md`, `docs/api/02-auth.md`, `FRONTEND.md`, and the team's `mock/handlers/` interface.

Changed: None — `node --check` and the in-memory verification covering all 6 demo accounts, restart-safe token resolution, validation/auth error cases, and `addAdminAccount` passed on the first run.

Rejected: None.

By hand: Specified the exact contract requirements, branch scope, and verification checks; reviewed the generated files and test output before preparing the branch for review.

### 2026-11-25 — Phúc mock integration

Tool: Copilot SDK in VS Code

Asked for: Integrate the team’s mock handlers, run the contract checker against a fresh normal mock, and verify the booking-to-delivery flow.

Kept: The integrated mock implementation on `tasks/pa3-phuc-mock` (commit `ba183b1`). `node --test mock/server.test.mjs` passed 4/4 tests; the contract checker answered 41/41 examples with 0 FAIL and covered 31/31 endpoints.

Changed: Added Phúc’s mock handlers and seed data; aligned the shared G7–G9 handlers for integration, including request validation, predictable mock IDs, and reminder/delivery state handling.

Rejected: None.

By hand: The user selected separate commits for the contract and mock branches. The checker’s informational note for a PNG response was reviewed; it was not a failure. No browser UI check was performed for this mock task.

### 2026-11-27 — PA#3 frontend milestone (Tài)

Tool: Codex (GPT-6)

Asked for: Deliver the public catalogue (G1), sign-in and sign-out for all four roles (G2), Customer conversations and booking requests (G3), and Customer proposal decisions (G6). Build the shared React shell, router, session, API client, CSS, and Vite proxy for Phúc and Hoàng. Run the available checks against the documented contracts. The original prompt is in `brief.md`.

Kept: The contract-backed React client in commit `db82330`, with role guards, session restoration and expiry handling, the PA#2 illustrations, and Customer forms that retain input on failed writes. The conversation shows the proposal status and explains that the studio holds a slot after the deposit and resource recheck.

Changed: Fixed a race found in Firefox where the route guard sent a signed-out user to sign-in. Clearing the session and navigating to the catalogue now share a React transition. `npm ci` and `npm run build` passed. Firefox checks in Vite dev and preview exercised the client against a temporary local fixture, including 360, 768, and 1280 px layouts, ownership, validation, and stale proposal decisions. The catalogue and auth contract examples passed against the existing handlers. The full contract check and booking handoff with Phúc’s integrated mock remain pending because `mock/server.mjs` and the required conversation, proposal, and booking handlers were absent.

Rejected: None recorded.

By hand: Manual review and verification.

### 2026-11-27 — Phúc Admin conversation and booking flow

Tool: Copilot SDK in VS Code

Asked for: Hoàn tất danh sách hội thoại, trả lời, báo lý do trùng lịch và gửi đề xuất. Kiểm tra Tạo booking bị khóa và có lời giải thích trước khi khách đồng ý. Tạo được GS-1024 ở trạng thái Chờ cọc 30% và bàn giao cho Hoàng thử cọc.

Kept: The Admin conversation and booking flow on `tasks/pa3-phuc-conversation-booking`, with GS-1024 created as a pending-deposit booking for Hoàng's deposit test.

Changed: Added the Admin conversation list and detail screens, replies, availability checks, conflict explanations, proposal sending, and agreement-gated booking creation. Updated `FRONTEND.md` with the flow and deposit-test handoff.

Rejected: None.

By hand: Browser-tested the Linh and Thảo flow, including the 09:00 conflict (Mai busy 08:00–12:00), the alternative schedule, customer acceptance, and booking creation. Verified GS-1024 is `PENDING_DEPOSIT` / `UNPAID` with a total of 1,800,000 VND, deposit of 540,000 VND, and balance of 1,260,000 VND. `npm run build` passed; `node --test mock/server.test.mjs` passed 4/4 tests. Checked for horizontal overflow at 360, 768, and 1280 px. No payment attempt was created; the running mock was left ready for Hoàng.

### 2026-11-29 — Admin operations and final-flow integration

Tool: Codex (GPT-6)

Asked for: Hoàn tất xem trạng thái thanh toán, kiểm tra trùng khi đổi lịch, hủy booking và gắn liên kết tệp cuối. Hoàn tất tạo tài khoản Admin, sửa giờ mở cửa và thời gian nhắc lịch. Thử tài khoản mới với Tài và luồng nhận ảnh với Hoàng.

Kept: The Admin booking and Superadmin account/settings screens on `tasks/pa3-final-flow-integration`. Booking details show payment states, and the schedule editor checks availability before save and shows resource-specific conflicts. Superadmins can create Admin accounts and update studio hours and reminder lead time.

Changed: Added the Admin booking list/detail routes and navigation, plus the Superadmin accounts and settings pages. The pages call the existing documented mock endpoints.

Rejected: None.

By hand: `npm run build` passed with non-blocking React Router module-directive warnings. `node --test mock/server.test.mjs` passed 4/4 tests, including Admin account creation and sign-in, booking cancellation and rescheduling conflict checks, image upload/selection, balance payment, final-link attachment, and delivery receipt. In the local browser, created and signed in as a new mock Admin; saved closing time 19:00 and reminder lead time 36 hours; checked payment status, the conflict with Tuấn and Phòng B, and cancellation of fixture GS-1022. No horizontal overflow was found at 360, 768, or 1280 px, and the browser console had no errors or warnings. These were local mock checks, not a live cross-check with Tài or Hoàng; the Customer/Staff photo-flow UI was not present on this branch.

### 2026-11-30 — Hoàng G9 Customer gallery, balance and delivery

Tool: Codex (GPT-6), automated Edge CDP checks

Asked for: Implement Customer gallery access from booking detail, private images, saved selections with server limits, G7 BALANCE checkout reuse, and API-confirmed delivery on tasks/pa3-hoang-g9-ui. Preserve mock/contracts and hand the shared router registration to Tài.

Kept: G9 component/CSS, the booking-detail gallery link, router patch and reproducible browser evidence. Base ebc161974f6f54a5940284aa62758ec079991016. Existing G7 checkout/return and shared API/session code were reused unchanged. See [G9 handoff](client/src/features/customer/gallery/README.md), [main results](checks/g9-browser-results.json), and [media results](checks/g9-media-results.json).

Changed: Built and tested in the temporary gradstudio-g9 worktree with G7/G9 router registration. npm ci and build exited 0; build reported two React Router directive warnings. Final automated runs recorded 14 PASS and 0 FAIL: 12 browser checks plus HTTP setup and Admin-link items. GS-1023 preserved 30 saved IDs and blocked the 31st; failed saves retained edits. GS-1024 was prepared through real login/conversation/proposal/acceptance/booking/deposit endpoints and Tuấn HTTP upload because G8 was not integrated. Customer selection, save, BALANCE failure/retry/success and receive were exercised through the UI. Thảo attached the final link over HTTP. Reload preserved completion. Additional checks covered image retry, blob cleanup, customer2 concealment, keyboard and three widths.

Rejected: An initial test-harness assertion expected a 31st unchecked photo to toggle using Space while already at the limit. The UI correctly rejected it. The harness was corrected to uncheck a selected photo, and the complete main flow was rerun successfully. No source assertion or business rule was weakened. G8-specific media-race/401 results were not reused as G9 evidence.

By hand: No manual browser execution or independent teammate review is evidenced. All UI interactions/assertions were assistant-driven automation; screenshots were inspected by the assistant. Router integration remains for Tài. No API issue requiring Phúc was identified. No stage, commit or push was performed.

### 2026-11-30 — Hoàng G8 Staff jobs and media acceptance

Tool: Codex (GPT-6), automated Edge CDP checks

Asked for: Implement G8 Staff jobs, progress updates and private preview upload/view on `tasks/pa3-hoang-g8-ui`; hand the shared router change to Tài. Then add checks for switching between two assigned bookings while an image is pending and handling an image-file 401 after the preview list succeeds.

Kept: The G8 feature component and CSS, minimal router handoff patch, automated check scripts and recorded results. Base commit `ebc161974f6f54a5940284aa62758ec079991016`. The initial 18 checks (17 browser checks plus one HTTP setup item) ran in a temporary worktree with the router patch applied, not in an already integrated feature-branch router. Build exited 0 with two React Router directive warnings. Detailed evidence: [G8 handoff](client/src/features/staff/README.md), [initial results](checks/g8-browser-results.json), [additional media results](checks/g8-media-results.json).

Changed: Added two automated media checks; both passed, command exit 0. Real mock login and the built React/session/role guard were used. Two assigned bookings QA-A/QA-B, their preview lists and image responses were simulated at the browser fetch boundary because the fresh seed did not provide two assigned bookings. The test deliberately delivered A's response after cancellation and verified it never appeared under B. A separate simulated image-file 401, after the list and another private image succeeded, cleared the session, redirected to sign-in, removed images/loading and revoked object URLs. No G8 source defect was found and no source fix was needed. The original 18-case results were retained; they were not rerun or claimed as a new run for this documentation/test-only change.

Rejected: Claims that the synthetic bookings were real server data, that the 401 demonstrated real token expiry, or that automated browser actions were manual testing.

By hand: No manual browser execution or independent teammate review is evidenced for this G8 entry. The user supplied the requirements and authorized this log update; implementation, browser interaction, assertions and evidence updates were performed by the assistant. No stage, commit or push was performed.

### 2026-11-30 — Tài CI tooling handoff (@biomejs/biome and npm scripts)

Tool: Antigravity (Gemini)

Asked for: Create branch `tasks/pa3-tai-ci-tooling` from `tasks/pa3-hoang-ci`, install `@biomejs/biome` as the shared formatter/linter in `client/`, add `format:check`, `lint`, and `test:ci` scripts to `client/package.json` for `.github/workflows/ci.yml`, fix reported lint/format issues without altering runtime behavior or touching `docs/api/`, `mock/`, or workflow files, and document the change.

Kept: The existing `client/tests/client.test.mjs` suite, Vite config, G1–G11 runtime behavior, and `client/biome.json` configuration (`2.6.9`) excluding `dist`, `node_modules`, and `package-lock.json` while formatting source files with 2-space indentation, single quotes, semicolons, and line width 100.

Changed: Installed `@biomejs/biome@2.6.9` in `client/package.json` and `client/package-lock.json` (with `@biomejs/cli-linux-x64` for Ubuntu CI), added `format:check` (`biome format .`), `lint` (`biome lint --error-on-warnings .`), and `test:ci` (`node --test tests/client.test.mjs`), and updated `FRONTEND.md` (`## Libraries`), `brief.md`, and `AI-LOG.md`. Resolved all 19 lint errors and 2 warnings reported by Biome: reordered selectors in `src/shared/styles.css` and `src/features/admin/conversations/admin-conversations.css` (`noDescendingSpecificity`), added `<title>` elements to the three static SVGs in `public/assets/` (`noSvgWithoutTitle`), replaced array-index keys with data-derived keys in `AdminBookings.jsx`, `AdminConversations.jsx`, and `CustomerBookings.jsx` (`noArrayIndexKey`), renamed `useAlternative` to `applyAlternative` in `AdminConversations.jsx` (`noComponentHookFactories`), added explicit `type="button"` / `type="submit"` attributes in `CustomerGalleryPage.jsx` and `StaffJobsPage.jsx` (`useButtonType`), and formatted 40 client source/doc files cleanly.

Rejected: Removing `pathname` (`AppLayout.jsx`), `attempt` (`CustomerGalleryPage.jsx`, `PaymentPages.jsx`, `StaffJobsPage.jsx`), or adding the unmemoized `media` function (`StaffJobsPage.jsx`) as naive `useExhaustiveDependencies` autofixes, which would break route-change focus/scroll resets, manual retry buttons, or trigger repeated image fetches; used targeted single-line `biome-ignore` explanations instead while preserving behavior. Rejected adding `--write` in `format:check` or relaxing recommended rules globally.

By hand: Reviewed all 21 Biome lint diagnostics, approved `@biomejs/biome` single-tool setup over Prettier + ESLint, and verified every CI step cleanly from `client/` (`npm ci`, `npm run format:check` across 49 files, `npm run lint` across 53 files with 0 errors/0 warnings, `npm run test:ci` passing 10/10, `npm run build` transforming 53 modules with existing non-blocking React Router `"use client"` warnings) plus `node --test mock/server.test.mjs` passing 4/4 and empty `git diff -- docs/api mock .github/workflows`. Kept `AppRouter.jsx` free of G7–G9 route handoffs so this branch stays scoped strictly to CI tooling.

### 2026-11-30 — Tài G7–G9 route integration

Tool: Antigravity (Gemini)

Asked for: Create branch `tasks/pa3-tai-route-integration` from latest `main`, integrate the G7–G9 router handoffs (`checks/g8-router-handoff.patch` and `checks/g9-router-handoff.patch`) into `client/src/app/AppRouter.jsx`, remove unused home placeholders, sync `client/src/app/paths.js` and `client/src/app/AppLayout.jsx` without dead links or horizontal overflow at 360 px, keep `docs/api/` and `mock/` untouched, verify direct URLs, reload, browser Back, wrong-role 403, unknown-route 404, and return-to-URL after sign-in against `MOCK_MODE=normal node mock/server.mjs` alongside `format:check`, `lint`, `test:ci`, and `build` in `client/`, finalize `Routes` and `Not done` in `FRONTEND.md`, and record the prompt and actual results in `brief.md` and `AI-LOG.md` in a separate documentation commit.

Kept: `docs/api/` and `mock/` untouched (`git diff -- docs/api mock` empty), `FRONTEND.md`'s `Demo accounts` table intact for `contract-check.mjs`, `CustomerHome` in `client/src/features/home/RoleHome.jsx` (still imported by `CustomerBookingHome`), and all G7–G9 feature components unmodified.

Changed: Integrated `g7CustomerScreens` and `CustomerGalleryPage` under `roleScreens.customer` and `StaffJobsPage` under `roleScreens.staff` in `client/src/app/AppRouter.jsx`; added `customerBookings`, `customerBooking`, `customerBookingGallery`, `paymentTest`, `paymentTestMissing`, and `paymentReturn` plus `customerBookingPath` and `customerBookingGalleryPath` to `client/src/app/paths.js`; added the Customer `Lịch chụp` (`paths.customerBookings`) `NavLink` in `client/src/app/AppLayout.jsx`; removed the unused `RoleHome` placeholder component and unused `roleLabels` import from `client/src/features/home/RoleHome.jsx`; committed the 4 client files (`1c128bc`), then updated `FRONTEND.md` (`## Routes` and `## Not done`), `brief.md`, and `AI-LOG.md` in a separate documentation commit.

Rejected: Applying `checks/g8-router-handoff.patch` and `checks/g9-router-handoff.patch` verbatim with `git apply` (their import context predated Biome formatting in `2fde9e9`, so the exact route registrations were integrated directly) and deleting `RoleHome.jsx` (since `CustomerHome` is still rendered by `CustomerBookingHome`). Also noted during automated Firefox testing that cross-document browser Back after full-document `browsingContext.navigate` triggers Firefox bfcache, whereas SPA navigation + sign-out + Back properly redirects to `/sign-in`.

By hand: No manual browser click-through was performed; live browser verification ran via an automated headless Mozilla Firefox 161.0 WebDriver BiDi script (used because Chrome/Chromium and `chrome_devtools` MCP were unavailable in the environment) against `MOCK_MODE=normal node mock/server.mjs` and `vite preview` (`http://localhost:4173`). From `client/` (Node v26.13.1): `npm run format:check` checked 49 files (exit 0), `npm run lint` checked 53 files with 0 errors/0 warnings (exit 0), `npm run test:ci` passed 10/10 (exit 0), and `npm run build` transformed 62 modules (exit 0, with the two existing React Router `"use client"` warnings). Automated headless Firefox BiDi checks exited 0 with 18/18 PASS: `/` (catalog + 4 images + signed-out nav), return-to-URL after sign-in for Customer (`/customer/bookings/GS-1023/gallery`) and Staff (`/staff/jobs?bookingId=GS-1023`), direct URLs and reloads across `/customer`, `/customer/conversations`, `/customer/conversations/conv-1023`, `/customer/bookings`, `/customer/bookings/GS-1023`, `/customer/bookings/GS-1023/gallery`, `/payments/test`, `/payments/return`, `/staff/jobs`, `/admin/conversations`, `/admin/bookings`, `/admin/bookings/GS-1023`, `/superadmin/admins`, `/superadmin/settings`, Customer header links (4) and SPA browser Back (`/customer/bookings/GS-1023/gallery` -> `/customer/bookings/GS-1023` -> `/customer/bookings`) plus sign-out + Back -> `/sign-in`, wrong-role 403 (`Không có quyền truy cập`) as Customer and Admin, unknown-route 404 (`Không tìm thấy trang`) at `/khong-ton-tai`, `360/360` px `scrollWidth/clientWidth` (zero horizontal overflow) across all tested role routes, and 0 page error console entries.

### 2026-12-01 — Final PA#3 integration verification, frontend fixes, AGENTS.md, and doc sync

Tool: Antigravity (Gemini); automated Node `node:test`, `Docs/pa3/contract-check.mjs`, `@biomejs/biome`, headless Mozilla Firefox 161.0 WebDriver BiDi (`checks/pa3-integration-check.mjs`), and W3C Nu HTML Validator (`checks/pa3-validate-html.py`).

Asked for: Complete final PA#3 integration verification on `main`, sync missed `421d39a` entries and fix unclosed code fences in `brief.md`, fix any confirmed frontend defects without altering `docs/api/` or `mock/`, update `AGENTS.md` for PA#3, finalize `FRONTEND.md`, `brief.md`, and `AI-LOG.md`, and leave changes uncommitted in logical commit groups.

Kept: `docs/api/` and `mock/` unmodified (`git diff -- docs/api mock` empty), `client/package.json` and `client/package-lock.json` unchanged, `FRONTEND.md`'s seven rubric sections and `Demo accounts` table, and all prior PA#2 and PA#3 entries.

Changed:
- Synced Hoàng's `421d39a` entries into `AI-LOG.md` and `brief.md` chronologically under `## PA#3` and closed the two unclosed code fences in `brief.md`.
- Defect 1 (caught by `checks/pa3-integration-check.mjs` `Forms` and `ResponsiveSemantics` suites): `CreateAdminForm` and `SettingsForm` in `client/src/features/superadmin/SuperadminPages.jsx` unconditionally referenced `admin-name-error`, `admin-email-error`, `admin-password-error`, `opening-error`, `closing-error`, and `reminder-error` in `aria-describedby` even when `<FieldError>` was `null`, and omitted `aria-invalid` and `noValidate`. Fixed to conditionally reference error IDs only when errors are present and added `aria-invalid` + `noValidate`.
- Defect 2 (caught by `checks/pa3-integration-check.mjs` `G10` invalid-URL check): `attachFinalLink` in `client/src/features/admin/bookings/AdminBookings.jsx` did not map API `400 VALIDATION_ERROR` `fields.url` to `#final-file-url-error` with `aria-describedby`/`aria-invalid`/`noValidate`, and `ScheduleEditor` did not map `error.fields` or link `#schedule-field-error`. Added `urlError` state, `noValidate`, `aria-invalid`, conditional `aria-describedby`, `#final-file-url-error`, and `ScheduleEditor` field-error mapping.
- Defect 3 (caught by `checks/pa3-integration-check.mjs` `ResponsiveSemantics` at `360 px`): standalone booking-ID links `.admin-booking-card h2 a` on `/admin/bookings` measured 29 px tall (`< 44 px`). Added `display: inline-flex; align-items: center; min-height: 44px;` in `client/src/features/admin/bookings/adminBookings.css`.
- Defect 4 (code audit + `checks/pa3-validate-html.py` against `https://validator.w3.org/nu/?out=json`): mapped `error.fields?.text` in `AdminConversations.jsx` `sendMessage`, normalized decomposed `Chọn` to NFC `Chọn và nhận ảnh` in `CustomerBookings.jsx` (fixing 1 W3C Nu Unicode warning on `06-customer-booking-detail.html`), and changed preview cards in `CustomerGalleryPage.jsx`/`gallery.css` from `<article>` to `<figure>` (fixing 31 W3C Nu "Article lacks heading" warnings on `07-customer-gallery.html`).
- Replaced PA#2 static-prototype rules in `AGENTS.md` with PA#3 stack, run/verification commands, and team never list; updated `FRONTEND.md` (`How to run it`, clean `Routes` column 1 paths with `(after G7)` and fallback notes in column 4, and `Not done`); saved evidence in `checks/pa3-contract-check.json`, `checks/pa3-integration-check.mjs`, `checks/pa3-integration-results.json`, `checks/pa3-validate-html.py`, `checks/pa3-html-validation.json`, and `checks/pa3-html-validation.txt`.

Rejected: Editing `docs/api/` or `mock/` to bypass frontend defects, relaxing accessibility/44 px assertions, committing or pushing before team review, or presenting automated browser/validator runs as manual click-through testing.

By hand: No manual browser click-through was performed; all runtime and validation checks were assistant-automated runs after rebuilding `client/dist/`: `node --test mock/server.test.mjs` passed 4/4; `node ../Docs/pa3/contract-check.mjs --repo . --base http://localhost:3001 --json checks/pa3-contract-check.json` passed 41/41 with 0 FAIL and 31/31 endpoints covered (1 informational `note` on binary PNG response in `12-gallery.md:40`); from `client/`, `npm ci`, `npm run format:check` (49 files), `npm run lint` (53 files, 0 errors/0 warnings), `npm run test:ci` (10/10), and `npm run build` (62 modules) all exited 0; `node checks/pa3-integration-check.mjs` passed 19/19 with 0 FAIL and 0 console errors (covering G1–G11 E2E, all 18 `FRONTEND.md` routes + reload/Back/403/404/return-to-URL/early payment fallbacks/`customer2` isolation, all 4 mock modes + inline Retry + 0 undocumented endpoints, forms, and 360/768/1280 px responsive/semantics); `python3 checks/pa3-validate-html.py` against `https://validator.w3.org/nu/?out=json` reported 0 errors and 0 warnings across all 14 rendered HTML screens.

### 2026-12-01 — PA#3 self-assessment report

Tool: Antigravity (Gemini).

Asked for: Read the PA#3 rubric and template PDFs, repository docs (`FRONTEND.md`, `AGENTS.md`, `brief.md`, `AI-LOG.md`), `checks/` verification outputs, and `git log` on `main`, then replace `SELF_ASSESSMENT_REPORT.md` with the calibrated PA#3 self-assessment report in English, append concise records to `brief.md` and `AI-LOG.md` without modifying other files, and leave changes uncommitted.

Kept: All existing `client/`, `mock/`, `docs/api/`, `checks/`, `AGENTS.md`, `FRONTEND.md`, and prior `brief.md`/`AI-LOG.md` entries untouched.

Changed: Replaced `SELF_ASSESSMENT_REPORT.md` with the 9-criterion PA#3 report claiming `90 / 100` (`23 + 9 + 9 + 9 + 14 + 5 + 8 + 9 + 4`) with ascending student IDs (`24120316 — Thái Hoàng`, `24120415 — Vũ Lê Bá Phúc`, `24120434 — Nguyễn Phạm Thái Tài`), commit/file/artifact evidence, `## Team members and responsibilities`, `## What we did not manage`, and `## What we would do differently`. Appended this prompt to `brief.md` and added this log entry under `## PA#3` in `AI-LOG.md`.

Rejected: Claiming uncalibrated 100/100 scores, citing unrun checks or non-existent component names, or modifying application/contract files outside the three requested documents.

By hand: Verified cited source symbol names (`Loading`, `LoadError`, `useApiQuery`, `useSubmission`, `SessionProvider`, `useSession`, `AppRouter`, `BrowserRouter`), git commit hashes/timestamps, and table arithmetic (`90 / 100`, max `100`) directly against disk and git history; no new browser or validator runs were executed in this documentation-only step, and all three modified files remain uncommitted for review.

## PA#4

### 2026-12-16 — Milestone 1A: Server foundation, PostgreSQL 17 schema/seed, middleware, stub routers, test helpers, and contracts (Tài)

Tool: Antigravity; Node.js `v26.13.1`, `@biomejs/biome` `2.6.9`.

Asked for: Complete PA#4 Milestone 1A (`PA4-01`–`PA4-05`) on `tasks/pa4-tai-server-foundation`: update `AGENTS.md` and Tài's `docs/api/{02,07,10}.md` contracts with `## Changes`; scaffold `server/` (`package.json`, `package-lock.json`, `biome.json`, `.gitignore`, `.env.example`) with zero install-script dependencies; write `sql/schema.sql` (18 PostgreSQL 17 tables), `pool.js`, `counters.js`, idempotent `seed.js` (7 demo accounts including `u-staff3`, `GS-1021`, `GS-1022`, `GS-1023`, `job-1023`, `rem-1023`, and 31 PNG files generated into `UPLOAD_DIR`); build Express foundation (`env.js` fail-fast, `auth.js`, `cors.js`, `validate.js`, `errorHandler.js`, `clock.js`, `mailer.js`, 13 stub routers covering all 31 endpoints, `app.js`, `index.js`, `send-reminders.js`) and `test/helpers/db.js`; update `brief.md` and `AI-LOG.md` without committing or touching `client/`, `mock/`, or teammates' files.

Kept: Existing `client/`, `mock/`, `.github/`, `FRONTEND.md`, `SELF_ASSESSMENT_REPORT.md`, teammates' `docs/api/` files, and all PA#2/PA#3 entries in `AI-LOG.md` untouched (`git diff -- client mock .github` clean).

Changed:
- Updated `docs/api/02-auth.md`, `docs/api/07-admin-accounts.md`, and `docs/api/10-reminders.md` (`rem-1023` fresh-seed fixture) with `## Changes` entries, and updated `AGENTS.md` for PA#4 stack, commands, and team never-list.
- Created `server/package.json`, `server/package-lock.json` (106 packages, verified 0 `hasInstallScript` entries), `server/biome.json`, `server/.gitignore`, `server/.env.example`, `server/sql/schema.sql`, `server/src/{app,index}.js`, `server/src/config/env.js`, `server/src/db/{pool,counters,seed}.js`, `server/src/utils/{errors,clock,mailer}.js`, `server/src/middleware/{auth,cors,validate,errorHandler}.js`, all 13 stub route modules in `server/src/routes/`, `server/src/scripts/send-reminders.js`, and `server/test/helpers/db.js`.
- Replaced `brief.md` with the PA#4 brief and opened `## PA#4` in `AI-LOG.md`.
- Initial `npm run format:check` failed on 3 formatting differences (`src/db/seed.js`, `src/middleware/validate.js`, `test/helpers/db.js`); ran `npx biome format --write .`, after which `npm run format:check` and `npm run lint` both passed cleanly (0 errors, 0 warnings across 30 files).

Rejected: Any package requiring install scripts, any fallback secret in `env.js`, wildcard or reflected `Origin` headers in `cors.js`, and editing files outside Milestone 1A ownership.

By hand: Executed and verified cleanly in `server/`: `package-lock.json` `hasInstallScript` scan (`0` packages), `rm -rf node_modules && npm ci --ignore-scripts` (offline, 106 packages), `npm run format:check` (30 files, exit 0), `npm run lint` (30 files, exit 0), `node --check` on every `.js` file under `src/` and `test/`, S2 fail-fast checks (exited non-zero when `JWT_SECRET` or `DATABASE_URL` was omitted), and an ephemeral HTTP/unit verification run confirming `clock.js` (`APP_NOW=2026-10-25T12:00:00+07:00` -> `2026-10-25T12:00:00+07:00`), `auth.js` (`HS256` verification and rejection of `alg: none`, wrong secret, tampered payload, and expired tokens), `501 NOT_IMPLEMENTED` on all 31 endpoints, `404 NOT_FOUND` on unknown paths, malformed JSON -> `400 VALIDATION_ERROR`, and strict S3 CORS rejection of `http://attacker.example`. Live PostgreSQL `npm run seed` idempotency verification remains pending because no `psql` / Docker PostgreSQL 17 daemon is running in this environment. Committed in ordered Milestone 1A groups on `tasks/pa4-tai-server-foundation` (contracts before server code).

### 2026-12-17 — Milestone 1B: baseline verification (Thái Hoàng — 24120316)

Tool: Hoàng's local Docker/PostgreSQL 17 and Git; Codex for the later repository/evidence review. Original baseline-assistance prompt and command transcript are unavailable in this conversation.

Asked for: Continue from main baseline `aa7eec5`, Tài's merged server foundation, without treating stub routers as implemented business APIs.

Kept: The existing schema, seed, dependencies, middleware and stub routers. Git confirms `aa7eec5` is the foundation merge; no baseline implementation changes are attributed to Hoàng here.

Changed: No baseline code changes. Hoàng reports setting up PostgreSQL 17 with Docker and verifying the seed locally. This is subsequent Hoàng-reported verification, not a retroactive change to Tài's Milestone 1A entry, which correctly recorded its own pending database verification.

Rejected: No additional rejected suggestion is evidenced. Seed success is not presented as proof that the business endpoints work.

By hand: Hoàng reports performing the Docker/PostgreSQL setup and seed verification. Original commands, output, container identity and repeat-seed results are not available here; attach the original transcript if those details are needed. Codex did not rerun Docker or seed for this documentation task. Existing server routers remain stubs; no runtime contract-compliance pass is claimed.

### 2026-12-17 — Milestone 1B: fresh-seed contracts and provider finalization (Thái Hoàng — 24120316)

Tool: Codex for edits and static verification; official 2C2P documentation for provider references; Git for commit evidence.

Asked for: Update only Hoàng's four owned contracts for standalone fresh-seed use, remove mock settlement examples, then finalize 2C2P Sandbox API 4.5 in the payments contract. Original prompts are retained in [brief.md](brief.md), prompts 1, 4 and 6; prompt 4 was interrupted after reading/searching, before an edit.

Kept: Existing endpoint request/response shapes, Vietnamese user-facing messages, booking total 1,800,000 VND, deposit 540,000 VND and balance 1,260,000 VND. The forged-result example remains `400 INVALID_PAYMENT_RESULT`.

Changed: Commit `de9e148` updates only [09-payments.md](docs/api/09-payments.md), [11-jobs.md](docs/api/11-jobs.md), [12-gallery.md](docs/api/12-gallery.md) and [14-delivery.md](docs/api/14-delivery.md). Payments creates its own conversation/proposal/acceptance/booking; jobs uses seeded job-1023; gallery uses GS-1023 with 31 seeded images plus the upload; delivery attaches a link and receives paid GS-1021 with its null conversation and single SHOOT segment. Demo success/failure settlement examples were removed. Static checks parsed 18 paired examples using unchanged checker parser functions offline, validated JSON, and confirmed the 49,993-byte PNG upload fixture. Fresh-seed dependency review was static, not a runtime API pass. Later commit `52eacba` selects 2C2P Sandbox API 4.5, documents hosted checkout, HS256-only response verification, authoritative server-to-server inquiry, persistent seed-independent invoice references, exact successful-settlement matching and `2002` as internal `UNCONFIRMED`. The finalization check confirmed all 18 fenced request/response blocks and endpoint headings unchanged and no reported joined-word patterns remaining.

Rejected: Executable demo-token settlement was removed as requested. No fabricated successful transaction or runtime contract-checker result was accepted as evidence. Outdated shared README/final-link setup dependencies were reported rather than editing teammates' contracts.

By hand: Hoàng supplied the scope, booking amounts and provider evidence and selected 2C2P. Git records the two documentation commits under Hoàng's account; Codex performed the documented edits/checks and did not commit or push in these turns. No independent manual execution of these API examples is evidenced. Initial Git checks were blocked by missing command-line tools in the sandbox; later authorized Git checks ran successfully.

### 2026-12-17 — Milestone 1B: live 2C2P sandbox investigation (Thái Hoàng — 24120316)

Tool: Hoàng's local sandbox investigation; ChatGPT review/coordination as reported by Hoàng. The original investigation prompt, commands and full ChatGPT transcript are unavailable here.

Asked for: Establish real sandbox checkout and inquiry evidence without treating unsigned browser data or mock tokens as payment proof.

Kept: 2C2P Sandbox API 4.5 as the selected gateway. Hoàng reports configuring `marking.env` outside Git. No environment contents, credentials, signed payloads or checkout tokens are reproduced in this log.

Changed: The milestone evidence records that sandbox Payment Token creation and signed response verification succeeded, but live Payment Inquiry returned `2002 Transaction not found` for both attempted invoices. Token creation is not settlement evidence. The supplied observed inquiry body contains `invoiceNo: null`, `amount: 0`, `currencyCode: null`, `respCode: "2002"` and `respDesc: "Transaction not found."`; it motivated the subsequent offline regression. Real sandbox settlement remains unverified.

Rejected: No separate rejected human suggestion is recorded. A successful token request or a `2002` inquiry is not counted as a paid transaction, a terminal failed payment, or an end-to-end GradStudio pass.

By hand: Hoàng reports the local secret-file configuration and the live sandbox investigation of two invoices. Codex did not perform those live requests in the visible turns; its later adapter tests used injected fetch responses. Raw evidence for the two live invoice attempts is missing from this conversation and should be supplied separately with secrets/tokens redacted. No new live gateway investigation was run for this documentation task.

### 2026-12-17 — Milestone 1B: secure upload middleware and isolated verification (Thái Hoàng — 24120316)

Tool: Codex; Node.js assertions, ephemeral Express server, native fetch/FormData, Multer, temporary filesystem storage, Biome and Git.

Asked for: Create only [upload.js](server/src/middleware/upload.js), then verify it without source changes using isolated UPLOAD_DIR storage, an ephemeral Express server wired to parseUpload/persistUpload and the existing errorHandler. Original prompts 2 and 3 are in [brief.md](brief.md).

Kept: Memory-only parsing/validation, separate persistence after future service authorization, 5 MiB maximum, JPEG/PNG/WebP signature and MIME validation, UUID filenames, exclusive writes, metadata and centralized size-error handling. Commit `1049eb5` adds only the middleware.

Changed: Codex generated the middleware and temporary noncommitted diagnostics. The initial implementation run reported 15 diagnostic checks (including direct validation of the exact size boundary). The separate read-only Express re-verification actually sent the exact 5 MiB file over multipart HTTP and covered all 11 requested groups below. These are group summaries of executed assertions, not 11 permanent tests or a new formal suite.

| Requested diagnostic group | Actual isolated evidence |
| --- | --- |
| 1. JPEG, PNG and WebP signatures | All returned HTTP 200; stored 3-, 8- and 12-byte signature fixtures matched byte-for-byte. These are signature fixtures, not image-decoder validation. |
| 2. HTML disguised as JPEG | HTTP 400 VALIDATION_ERROR with fields.file. |
| 3. Missing and empty files | Both returned HTTP 400 VALIDATION_ERROR with fields.file. |
| 4. MIME mismatch | HTTP 400 VALIDATION_ERROR with fields.file. |
| 5. Exactly 5 MiB | HTTP 200; sizeBytes 5,242,880; stored bytes matched. |
| 6. Larger than 5 MiB | HTTP 413 UPLOAD_TOO_LARGE. |
| 7. Unexpected multipart field | HTTP 400 VALIDATION_ERROR. |
| 8. Traversal filename | ../../index.js could not change the storage directory or generated filename. |
| 9. UUID filenames | Stored keys matched UUID v4 with the validated jpg/png/webp extension. |
| 10. Rejected uploads leave storage unchanged | Directory-name and SHA-256 snapshots were unchanged after rejected requests. |
| 11. Returned metadata | storageKey, mimeType, sizeBytes and actual stored contents matched assertions. |

Rejected: No extra rejected suggestion is evidenced. Isolated middleware checks were not treated as implementation of the real gallery endpoint, complete S5 business flow, or S4 authorization. No formal test was edited or weakened.

By hand: Hoàng supplied the requirements and requested re-verification. Codex wrote the code, executed the diagnostics, and deleted only the isolated temporary directory after the re-verification. No human-written middleware/test code or manual HTTP execution is claimed. Syntax, Biome format and lint passed on the implementation turn; the re-verification Git status remained the pre-existing untracked middleware, and git diff --check passed. Git records the later `1049eb5` commit; the Codex turns did not commit/push.

### 2026-12-17 — Milestone 1B: gateway adapter, review and regression fixes (Thái Hoàng — 24120316)

Tool: ChatGPT for the review findings as attributed by Hoàng; Codex for implementation, reproduction, fixes and temporary offline assertions; existing jsonwebtoken, native fetch, Biome and Git. Original ChatGPT review text is unavailable; the subsequent exact Codex prompts 5 and 7 are preserved in [brief.md](brief.md).

Asked for: Implement only [paymentGateway.js](server/src/utils/paymentGateway.js) using explicit configuration and injected fetch, then reproduce and fix the three reported integration defects before making further changes.

Kept: Sandbox-only endpoints, HS256 signing/verification, safe timeout/network/malformed-response errors, no process.env access, no fallback payment success, no new dependencies and no database/business updates. createPaymentGateway returns createCheckout/inquirePayment; generateProviderInvoice uses randomness independent of resettable database counters. The service must persist and reuse each invoice for its own attempt.

Changed: The initial 34 offline diagnostic groups passed against injected signed gateway fixtures, covering checkout, successful inquiry, tampering, wrong algorithms, missing payloads, mismatched/missing settlement fields, status mapping, network/HTTP/JSON errors, transport/body timeouts, checkout URL restrictions, amount validation and 1,000 distinct random invoice values. This did not prove the real response shape was handled. Subsequent AI-assisted review identified (1) rejection of the official sandbox base URL without a trailing slash, (2) merchantID configuration naming inconsistent with planned merchantId, and (3) rejection of signed `2002` placeholder fields. Codex reproduced all three before editing: the first two threw VALIDATION_ERROR; the actual-shaped signed 2002 fixture threw INVALID_PAYMENT_RESULT.

Codex then accepted the two exact official base URL forms and normalized internally; used merchantId configuration mapped to outbound merchantID; allowed missing/null/empty non-success fields and numeric zero amount placeholders while rejecting contradictory populated fields; and required complete matching transaction identity for terminal cancellation/failure. Successful settlement still requires every merchantID, invoiceNo, amount and currencyCode to match exactly. Final verification passed all 59 offline groups: the original 34 rerun with canonical merchantId plus 25 additional regression groups. The added groups cover both base forms, seven invalid base URLs, the exact observed 2002 response, success placeholders, non-success contradictions, identity requirements for seven terminal codes, and signature verification on 2002. Commit `3ef7d78` contains the final adapter including these fixes; Git does not show a separate committed initial defective version. Biome initially reported formatting differences; Codex applied whitespace corrections and the final syntax, format and lint checks passed. Tracked test diffs were empty.

Rejected: The three defective behaviors were replaced after reproduction; no invented human rejection is claimed. Forged signatures and mismatched successful transactions remain rejected, and unsigned browser results are never settlement proof. Unknown or insufficiently identified terminal results are not treated as successful or terminal failed payments.

By hand: Hoàng supplied the integration constraints and relayed the review findings/observed provider response. Codex implemented and executed the temporary assertions; no human-authored code, manual offline test execution or independent live-settlement pass is claimed. Git records `3ef7d78` under Hoàng's account; Codex did not commit/push during these turns. All 59 groups were simulated adapter checks; no live gateway settlement was verified.

### 2026-12-17 — Milestone 1B: documentation evidence and remaining work (Thái Hoàng — 24120316)

Tool: Codex, available conversation history and read-only Git inspection.

Asked for: Append actual prompts and evidence to brief.md and AI-LOG.md only, preserving Tài's Milestone 1A material and all previous entries.

Kept: All existing content as an unchanged prefix in both documents. No code, contracts, tests, teammate entries or self-assessment claims were changed.

Changed: Appended seven available original prompts chronologically, marked the interrupted provider request, and separated Hoàng-reported manual work, ChatGPT review attribution and Codex implementation/automation. Confirmed commit evidence for baseline aa7eec5, contracts de9e148, upload 1049eb5, provider finalization 52eacba and adapter 3ef7d78. Missing original prompts/evidence are explicitly identified rather than fabricated as quotations or command results.

Rejected: No additional rejected suggestion is recorded. Commit titles and passing offline checks are not used to infer a live settlement or business/API completion.

By hand: Hoàng requested this record and identified the manual baseline/sandbox work and ChatGPT review attribution. The original Docker/baseline, marking.env/live inquiry and ChatGPT review prompts/transcripts require manual insertion or redacted evidence. No manual code, test, score or new verification result is invented. This documentation task does not rerun the earlier middleware/adapter checks or live API checks and performs no commit or push.

Remaining blockers and decisions:

- Live 2C2P settlement verification is blocked by the reported 2002 Transaction not found results for both attempted invoices. Do not declare a real paid transaction verified.
- Tài must integrate agreed environment configuration, including merchantId and sandbox credentials, without committing secrets. Existing environment defaults/configuration are not changed by this milestone's adapter work.
- Payment, gallery, jobs and delivery business implementation and authorization remain Milestone 2 work; the server routers are still stubs.
- Formal business HTTP tests must be written, observed failing red and committed before implementation in Milestone 2. Temporary diagnostics do not replace these tests or establish S4/gallery integration.


### 2026-12-18 — Milestone 2: Auth, security, reminders, catalog, admin accounts, and settings (Tài)

Tool: Antigravity; Node.js `v26.13.1`, Docker `postgres:17`, `@biomejs/biome` `2.6.9`, `contract-check.mjs`.

Asked for: Execute PA#4 Milestone 2 tasks `PA4-11`, `PA4-14`, and `PA4-16` on `tasks/pa4-tai-auth-security-reminders` in strict TDD order: write and commit red HTTP tests in `server/test/auth-security-reminders.test.js` (`S1`–`S4`, `R9`, and endpoints `01, 02, 07, 08, 10`), implement and commit `10-reminders` + shared R4/R7 helpers + `send-reminders.js` SMTP dispatcher, then implement and commit `01-catalog`, `02-auth`, `07-admin-accounts`, and `08-settings` without altering `server/test/`, `client/`, `mock/`, `docs/api/`, or teammates' files. The three prompts are recorded verbatim in [brief.md](brief.md).

Kept: Existing `client/`, `mock/`, `.github/`, `docs/api/`, `server/sql/schema.sql`, `server/src/app.js`, teammates' services/routes and `server/test/scheduling-bookings.test.js`, and all prior entries in `brief.md` and `AI-LOG.md`.

Changed:
- Commit `214e738`: Created `server/test/auth-security-reminders.test.js` (8 offline empty-DB HTTP/CLI tests covering `S1`, `S2`, `S3`, `S4`, `R9` via an in-process `node:net` loopback SMTP server, `01-catalog`, `02-auth`, `07-admin-accounts`, `08-settings`, and `10-reminders`). Observed expected red run before implementation: `1` pass (`S2`), `7` fail against `501` stubs and the placeholder `send-reminders.js`.
- Commit `8c712d8`: Implemented `server/src/services/reminders.service.js`, `server/src/routes/reminders.routes.js`, and `server/src/scripts/send-reminders.js` using parameterized `$1, $2` SQL, `toStudioIso()`/`getNow()`, and `createReminderForBooking` / `syncReminderOnReschedule` (supporting both `(dbClient, bookingObj)` and `(dbClient, bookingId, normalizedSegments)` as called by `bookings.service.js`) / `suppressReminders` helpers. Verified `scheduling-bookings.test.js` stayed 4/4 green and `10-reminders` + `R9` turned green while `git diff -- server/test` remained empty.
- Commit `6a4f969`: Implemented `server/src/services/{catalog,auth,adminAccounts,settings}.service.js` and `server/src/routes/{catalog,auth,adminAccounts,settings}.routes.js` with `bcryptjs` verification, `HS256` JWT issuance (`<= 24h`), strict `superadmin` guards, `nextId(client, 'admin', 'u-admin')` with `MAX(sort_order) + 1` creation ordering, duplicate-email `409 EMAIL_IN_USE`, and `studio_settings` validation.
- Defect caught & fixed (commit `6e3f599`): Running `npm test` (`node --test "test/*.test.js"`) after adding the second test file triggered intermittent PostgreSQL `23505` duplicate-key and `23503` foreign-key failures (5/12 failed) because `node --test` ran both test files concurrently against the same `DATABASE_URL` while each called `resetEmptyDb()` (`TRUNCATE TABLE ...`). Updated `server/package.json` `"test"` script to `node --test --test-concurrency=1 "test/*.test.js"`, keeping `server/test/` untouched (`git diff 214e738..HEAD -- server/test` empty).

Rejected: Weakening or editing `server/test/` after committing `214e738`, relaxing `S1`–`S4` checks, or leaving `npm test` flaky under multi-file execution.

By hand: Verified locally against Docker `postgres:17` (`gradstudio-pg17`) and an untracked local `server/.env`: `npm run format:check` (43 files, exit 0), `npm run lint` (43 files, 0 errors, 0 warnings), `npm test` (12/12 pass: 8/8 in `auth-security-reminders.test.js` and 4/4 in `scheduling-bookings.test.js`), consecutive `npm run seed` runs (both exited 0 idempotently), `git diff 214e738..HEAD -- server/test` (empty), and per-file fresh-seed `node contract-check.mjs --repo . --base http://127.0.0.1:3001 --only <file>` runs across `01-catalog.md` (1/1), `02-auth.md` (1/1), `07-admin-accounts.md` (4/4), `08-settings.md` (2/2), and `10-reminders.md` (1/1), all passing with 0 FAIL.


### 2026-12-19 — Milestone 2: Server & Client CI workflow (Tài)

Tool: Antigravity; Node.js `v26.13.1`, `@biomejs/biome` `2.6.9`, Python `yaml.safe_load`, Git.

Asked for: Complete PA#4 task `PA4-19` on `tasks/pa4-tai-ci` by expanding `.github/workflows/ci.yml` to run formatting, lint, and tests for both `client/` and `server/`, and recording the verbatim English prompt in [brief.md](brief.md) and a dated entry in `AI-LOG.md`. No edits to `server/test/`, `server/src/`, `client/`, `docs/api/`, `mock/`, or teammates' files, and no commit or push.

Kept: Existing `client/` quality-check job (`node-version: '24'`, `npm ci` because `client/package-lock.json` contains a dependency with `hasInstallScript: true`, `format:check`, `lint`, and `test:ci`), `pull_request` and `push` triggers on `main`, `permissions: contents: read`, and all prior entries in `brief.md` and `AI-LOG.md`.

Changed:
- `.github/workflows/ci.yml`: Renamed workflow from `Client CI` to `CI`, removed the outdated PA#3 client handoff comment, and added a `server` job (`Server quality checks`) running on `ubuntu-latest` (`timeout-minutes: 15`, `working-directory: server`) with a `postgres:17` service container (`pg_isready` health check, `gradstudio_test` database on port `5432`), CI-only non-production environment variables matching `server/src/config/env.js` (`DATABASE_URL`, test-only `JWT_SECRET`, `CORS_ORIGIN`, `UPLOAD_DIR`, `APP_NOW`, `SMTP_HOST`, `SMTP_PORT`, `MAIL_FROM`), Node.js `22` with npm cache keyed on `server/package-lock.json`, `npm ci --ignore-scripts` (matching the PA#4 grading constraint), and gated `npm run format:check`, `npm run lint`, and `npm test` steps.
- `brief.md`: Appended the verbatim English prompt under `2026-12-19 — Milestone 2: Server & Client CI workflow (Tài)`.
- `AI-LOG.md`: Appended this entry with actual observed check results.

Rejected: Using `npm ci --ignore-scripts` on `client/` (kept `npm ci` to avoid breaking its install-script dependency), committing any real secret in `.github/workflows/ci.yml`, modifying `server/test/`, or claiming `server` `npm test` passed when PostgreSQL was unreachable in the local sandbox.

By hand: Verified locally on `tasks/pa4-tai-ci` before committing:
- YAML validation (`python3` `yaml.safe_load`): valid (`name: CI`, jobs `['client', 'server']`, `postgres:17` service image, 6 steps each).
- `client/`: `npm run format:check` (49 files, exit 0), `npm run lint` (53 files, 0 errors, 0 warnings), `npm run test:ci` (10/10 pass).
- `server/`: `npm run format:check` (43 files, exit 0), `npm run lint` (43 files, 0 errors, 0 warnings).
- `server/`: `npm test` failed with `ECONNREFUSED` connecting to PostgreSQL on `127.0.0.1:5432` / `::1:5432` inside the sandbox (0 pass, 4 fail, 8 cancelled in `before` hooks); requires a reachable PostgreSQL 17 instance (outside the sandbox or on GitHub Actions).
- Scope checks: `git diff -- server/test` empty; `git diff --check` clean; only `.github/workflows/ci.yml`, `brief.md`, and `AI-LOG.md` modified.
- Pending: Review `git diff`, commit/push `tasks/pa4-tai-ci` and open a PR to verify the live GitHub Actions run, and cross-review/merge Hoàng's remaining `PA4-18` PR.


### 2026-12-20 — Fix CI Server quality checks DB guard (Tài)

Tool: Antigravity; Node.js `v26.13.1`, `@biomejs/biome` `2.6.9`, Git.

Asked for: On branch `tasks/pa4-hoang-payments-gallery-delivery`, fix the CI `Server quality checks` failure where 5 payment/gallery test files reject the CI PostgreSQL test database name `/gradstudio_test` (`ERR_ASSERTION` at module load time) without editing `.github/workflows/ci.yml`, `server/src/`, other test files, `client/`, `mock/`, or `docs/api/`, and without running `git commit` or `git push`. The verbatim prompt is recorded in [brief.md](brief.md).

Kept: `.github/workflows/ci.yml` (`gradstudio_test`), the `localhost`/`127.0.0.1` hostname guard and normal-database rejection (e.g. `/gradstudio`, `/gradstudio_prod`), all test cases, fixtures, and behavioral assertions, `server/src/`, `server/test/auth-security-reminders.test.js`, `server/test/scheduling-bookings.test.js`, `client/`, `mock/`, `docs/api/`, and all prior entries in `brief.md` and `AI-LOG.md`.

Changed:
- Updated ONLY the `databaseUrl.pathname` guard regex from `/^\/gradstudio_http_red_test_[a-z0-9_]+$/` to `/^\/gradstudio_(?:test|http_red_test_[a-z0-9_]+)$/` in:
  - `server/test/gallery-commit-recovery.test.js` (line 11)
  - `server/test/payments-checkout-recovery.test.js` (line 10)
  - `server/test/payments-gallery-delivery.test.js` (line 13)
  - `server/test/payments-inquiry-outcomes.test.js` (line 11)
  - `server/test/payments-reconciliation.test.js` (line 12)
- `brief.md`: Appended the verbatim English prompt under `2026-12-20 — Fix CI Server quality checks DB guard (Tài)`.
- `AI-LOG.md`: Appended this entry with actual observed check results.

Rejected: Changing `POSTGRES_DB` in `.github/workflows/ci.yml`, weakening the hostname check, allowing arbitrary database names such as `/gradstudio`, or editing any test assertions/fixtures.

By hand: Verified locally on `tasks/pa4-hoang-payments-gallery-delivery` (Node.js via `/home/yunie/.nvm/versions/node/v26.13.1/bin`):
- `npm --prefix gradstudio/server run format:check`: `Checked 52 files in 24ms. No fixes applied.` (exit 0).
- `npm --prefix gradstudio/server run lint`: `Checked 52 files in 25ms. No fixes applied.` (exit 0).
- `npm --prefix gradstudio/server test` with `DATABASE_URL=postgres://postgres:postgres@127.0.0.1:5432/gradstudio_test` and CI-only test env vars: all 7 test files passed module-load guards (0 `ERR_ASSERTION` errors; 312 tests, 4 suites discovered). All 134 error entries were `Error: connect ECONNREFUSED 127.0.0.1:5432` because PostgreSQL is unreachable inside the local sandbox (`pass 0`, `fail 131`, `cancelled 181`, `skipped 0`, `todo 0`).
- Direct Node regex check: `/gradstudio_test` -> `true`, `/gradstudio_http_red_test_abc123` -> `true`, `/gradstudio` -> `false`, `/gradstudio_prod` -> `false`.
- Scope check: `git diff -- server/test` shows only the 5 single-line regex updates.
- Pending: Review `git diff`, commit/push to `tasks/pa4-hoang-payments-gallery-delivery` so GitHub Actions `Server quality checks` runs all 7 test files against the live `postgres:17` service container.

### 2026-12-21 — Hoàng PA#4 final verification record: evidence boundaries and recovered milestones

Tool: Codex, the available conversation transcript, repository files, disposable PostgreSQL 17 containers, the real Express server, Vite preview, Mailpit, and read-only Git/working-tree inspection. No application, test, contract, or teammate file was changed for the verification work recorded below.

Asked for: Complete Hoàng's PA#4 documentation chronologically, preserve existing PA1–PA4 material, use the AI-LOG template fields, and distinguish AI-generated implementation/verification from direct operator work, synthetic gateway tests, and real 2C2P sandbox transactions. The exact Stage 8 prompts are appended to [brief.md](brief.md) when they are available in the conversation; unavailable original prompts are explicitly marked missing.

Kept: All existing entries above this section, the existing claims and caveats about Tài's work, the 2C2P contract's strict signed-inquiry rules, the distinction between `UNAUTHORIZED` and `UNAUTHENTICATED`, and the prohibition on reproducing secrets, JWTs, checkout tokens, card details, or private environment contents.

Changed: Added the following evidence-backed records without claiming unavailable work:

1. **Initial backend RED/GREEN and secure implementation.** The available evidence records Tài's 8-test red HTTP commit `214e738`, the reminder implementation `8c712d8`, catalog/auth/admin/settings implementation `6a4f969`, and the sequential test-run fix `6e3f599`. The requested 151-test Hoàng RED/GREEN commit and exact transcript are not recoverable from the current checkout/conversation; no hash is invented. The available record also does not expose a separate Hoàng commit for the combined jobs/gallery/delivery/payment-settlement implementation, so that commit reference is missing.

2. **Stage 7D review and synthetic regression.** The available record documents the reproduced adapter defects: official sandbox base URL form, merchant-ID configuration naming, and signed `2002` placeholder handling. Commit `3ef7d78` records the adapter fixes, and the final injected/offline adapter evidence is 59 passing groups. These are synthetic adapter checks, not a real settlement.

3. **Reconciliation, pending discovery, gallery recovery, inquiry outcomes, and the 312 baseline.** The repository contains the red regression suites and their assertions for reconciliation holds, pending-payment discovery, ambiguous gallery `COMMIT` recovery, and inquiry outcomes. The requested 185-, 218-, 233-, and 312-test milestone commit hashes are not recoverable from the available visible history, except that the later CI record reports the 312-test suite baseline. No missing hash is fabricated. The final CI record reports 312 tests discovered with 312 intended passes after the database service was available; the local CI-guard repair run itself was blocked by unreachable PostgreSQL and did not claim a pass.

4. **Authentication assertion correction.** The available test sources and documentation use `401 UNAUTHENTICATED` for missing/invalid authentication. The earlier `UNAUTHORIZED` assertion was explicitly corrected/documented as `UNAUTHENTICATED`; the exact correction commit hash is not recoverable from the available history.

5. **CI database-name guards.** The later CI repair changed only the pathname guard in five payment/gallery test files from `^/gradstudio_http_red_test_[a-z0-9_]+$` to `^/gradstudio_(?:test|http_red_test_[a-z0-9_]+)$`, retaining the localhost guard and rejecting normal application databases. The record explicitly does not claim those frozen tests remained byte-for-byte unchanged afterward: five guard lines changed by design. The local guard-only run found 312 tests but was unable to execute them because PostgreSQL was unreachable.

6. **PR, merged main, clean clone, and client/server verification.** The available Stage 8 record identifies PR #28 and merged main commit `d5dc5542365067f8cad429bf2f212fc6b82053d3`. The recorded GitHub Actions result is 312 PASS, 0 FAIL, 0 SKIP. Clean-clone verification recorded server `npm ci --ignore-scripts`, format/lint, 312/312 server tests, client format/lint/test:ci (10/10), and client build success, with no tracked build changes. Exact PR metadata beyond that hash is not available in this transcript.

7. **Browser integration.** Against the real Express server and built client, the recorded Stage 8B result was eight complete flows and three partial flows: public catalog/images; login/logout/protected role behavior; admin scheduling; proposal acceptance/booking; staff jobs/status/upload/private image; admin reschedule/cancel/final link; and superadmin accounts/settings completed. Payment-dependent checkout and gallery/delivery paths were partial. The known conversation counter defect remains: new conversation IDs were `conv-1` because seeded counter names and service counter names differ. The frontend 2C2P POST-return bridge remains unimplemented; no full frontend sandbox journey is claimed.

8. **Mailpit first-send and duplicate-send.** In a new isolated Stage 8C.1 database, the committed `createReminderForBooking` helper created an explicit `PENDING` reminder for eligible seeded `GS-1021`; the real SMTP transport sent exactly one Mailpit message containing `GS-1021`, `2026-10-22 14:00`, and `Phòng B`. The reminder became `SENT` with a timestamp. A second dispatcher run processed zero and Mailpit remained at one. The earlier seeded `rem-1023` was preserved and never reset.

9. **Persistence after restart.** Using the same isolated database and temporary upload directory, conversation, booking, jobs, previews/selection, and settings matched exactly before and after restarting Express without reseeding. Private image retrieval remained HTTP 200 with `image/png` and `Cache-Control: private, no-store`; the SHA-256 hash matched before and after restart. The sent reminder remained sent and was not dispatched again.

10. **Real 2C2P sandbox and final GS-1022 state.** No actual GradStudio Payment API transaction is evidenced in the available conversation. The record only contains synthetic gateway tests, a reported independent 2C2P sandbox transaction, and historical `2002 Transaction not found` inquiries. Therefore this log does **not** claim a genuine GradStudio deposit of 540000 VND, balance of 1260000 VND, or `GS-1022` reaching `COMPLETED/PAID` with `job-1`, a selected photo, and a final-file link. The exact operator transcript, gateway evidence, and commit references for those requested claims are missing and must be supplied before documenting them as completed.

Rejected: Inventing the missing 151/185/218/233 milestone hashes, treating synthetic gateway fixtures or an independent reported sandbox transaction as Hoàng's GradStudio settlement, claiming manual browser execution where only automation is recorded, claiming full frontend 2C2P completion, or reproducing secrets/tokens/card data.

By hand: The available evidence distinguishes direct operator reports (local marking.env setup and reported external sandbox activity), AI-generated implementation and verification scripts, automated HTTP/browser/database checks, and the real Mailpit transport run. The exact original prompts for the missing manual baseline, live invoices, and ChatGPT review are not available; they remain missing rather than paraphrased as originals. No commit or push was made for this documentation update.

### 2026-12-21 — Hoàng-reported Stage 9A.2 genuine 2C2P sandbox supplement

Tool: Thái Hoàng's manually executed Terminal commands and browser sandbox interactions guided by ChatGPT. Codex transcribed the supplied report and did not independently observe these actions.

Asked for: Supplement the missing genuine GradStudio 2C2P sandbox evidence while preserving the historical uncertainty, the synthetic-test distinction, and the frontend POST-return limitation. No new payment transaction was initiated by Codex.

Kept: The previous entry's uncertainty about independently available gateway evidence, the 312 automated tests as synthetic signed-gateway fixtures, the unresolved React frontend POST-return bridge, and the prohibition on exposing secrets, JWTs, checkout tokens, card details, raw gateway transcripts, screenshots, or invoice numbers.

Changed: Added the following evidence as Hoàng-reported manual evidence only:

1. The reported environment was main commit `d5dc5542365067f8cad429bf2f212fc6b82053d3`, real Express on port 3002, isolated PostgreSQL 17.12 container `gradstudio-stage8c2a-pg17-20261221`, isolated database `gradstudio_stage8c2a_demo_20261221`, booking `GS-1022`, and customer `u-customer2`.
2. The initial booking was reported as `PENDING_DEPOSIT` / `UNPAID` with a 540000 VND deposit. Hoàng reported a real 2C2P sandbox hosted-checkout flow using a test JCB card, with payment `pay-1` of kind `DEPOSIT`, status `SUCCEEDED`, recorded provider outcome `SUCCEEDED`, and Payment Inquiry response code `0000`. The booking then became `CONFIRMED` / `DEPOSIT_PAID`; `job-1` was created for `u-tuan` as an assigned `SHOOT` job; and `rem-1` was created as `PENDING` and unsuppressed. Hoàng reported that replay verification produced no duplicate settlement effects.
3. Hoàng reported progressing `job-1` through `IN_PROGRESS` to `DONE`, uploading a preview, and saving a selection containing one photo. Express was restarted against the same isolated database without reseeding, `APP_NOW` was advanced beyond the appointment, and Hoàng manually completed the remaining 1260000 VND payment through the 2C2P sandbox. The reported expected total of successful sandbox charges was 1800000 VND.
4. The supplied final SQL evidence reported `GS-1022` as `COMPLETED` with `payment_status` `PAID`, `final_file_url` `/assets/graduation.svg`, `job-1` as `DONE`, and one selected photo. Hoàng also reported that the customer completed the receive operation.
5. This supplements the prior historical gap but does not convert operator-supplied evidence into independent Codex observation. The reported backend lifecycle used the authenticated result API and fresh Payment Inquiry; it is not claimed as an automated React browser-return integration.

Rejected: Claiming that Codex independently observed the sandbox checkout; inventing raw gateway responses, screenshots, transcripts, invoice numbers, or checkout details; treating the synthetic 312-test gateway fixtures as real sandbox transactions; claiming full frontend sandbox end-to-end completion; or reproducing credentials and payment data.

By hand: Hoàng supplied the evidence from manual Terminal commands and browser sandbox interactions on 2026-12-21. Codex did not run a new payment, did not contact the gateway, and did not modify application code, tests, contracts, or environment files. The exact original Stage 7 prompts remain only where already present in [brief.md](brief.md); no additional Stage 7 prompt was recoverable from the accessible history, so the remaining gaps are still reported rather than reconstructed.


### 2026-12-21 — Stage 8B fresh-seed counter bug fix and PA4-21 contract check (Tài for Phúc)

Tool: Antigravity; Node.js `v26.13.1`, Docker `postgres:17` (isolated `gradstudio_test` on `127.0.0.1:5439`), `@biomejs/biome` `2.6.9`, `Docs/pa4/contract-check.mjs`, Git.

Asked for: Execute the Stage 8B fresh-seed counter mismatch bug fix using strict TDD (`red` test committed before implementation) and run PA#4 task `PA4-21` (per-file fresh-seed contract check across all 15 files in `docs/api/*.md`) on branch `tasks/pa4-phuc-fix-counters-and-contract-check`.

Kept: `server/sql/schema.sql`, `server/src/db/seed.js` (`INITIAL_COUNTERS`), `server/src/db/counters.js`, `client/`, `mock/`, and all existing test cases in `server/test/`. No secrets from `server/.env` or `marking.env` were printed or committed.

Changed:
- **Red regression test (`08d2a8b`):** Added `Stage 8B regression: fresh-seed conversation, message, and proposal counters match seed.js` in `server/test/scheduling-bookings.test.js`. Verified RED before fixing: `4 pass, 1 fail` (`AssertionError: actual 'conv-1', expected 'conv-1024'`).
- **Counter fix (`260f9f9`):** Updated `server/src/services/conversations.service.js` (lines 164, 165, 242: `'conversation'` -> `'conv'`, `'message'` -> `'msg'`) and `server/src/services/proposals.service.js` (line 74: `'proposal'` -> `'prop'`). Audited all other `nextId(...)` calls across `server/src/services/` (`job`, `booking`, `admin`, `rem`, `preview`, `pay`) and confirmed exact parity with `INITIAL_COUNTERS`.
- **Full suite after fix:** `npm run format:check` (52 files, exit 0), `npm run lint` (52 files, exit 0), `npm test` against `gradstudio_test` (`313 pass, 0 fail, 0 skipped`, 4 suites, `78.1s`), and `git diff 08d2a8b..HEAD -- server/test` empty.
- **PA4-21 per-file fresh-seed `contract-check.mjs` results** (`stop -> seed -> start` before each file, temporary `UPLOAD_DIR`):
  - `README.md`: 0/0, 0 FAIL
  - `01-catalog.md`: 1/1 PASS, 0 FAIL
  - `02-auth.md`: 1/1 PASS, 0 FAIL
  - `03-conversations.md`: 5/5 PASS, 0 FAIL
  - `04-availability.md`: 2/2 PASS, 0 FAIL (non-failing `note`: alternative slot returned `12:00–13:00` / `13:00–15:00` vs example `13:00–14:00` / `14:00–16:00`; both are valid after Mai's busy slot)
  - `05-proposals.md`: 5/5 PASS, 0 FAIL
  - `06-bookings.md`: 10/10 PASS, 0 FAIL
  - `07-admin-accounts.md`: 4/4 PASS, 0 FAIL
  - `08-settings.md`: 2/2 PASS, 0 FAIL
  - `09-payments.md`: 5/10 PASS, 5 FAIL (all 5 setup examples through `POST /api/bookings` PASS; `POST /api/bookings/GS-1024/payments` returned `400` because `TWO_C2P_MERCHANT_ID` and `TWO_C2P_SECRET_KEY` are intentionally absent from local `server/.env`, causing subsequent `pay-1` examples to return `404`; checker also flagged `GET /api/bookings/:bookingId/payments` as missing from the endpoint table in `docs/api/README.md`)
  - `10-reminders.md`: 1/1 PASS, 0 FAIL
  - `11-jobs.md`: 2/2 PASS, 0 FAIL
  - `12-gallery.md`: 4/4 PASS, 0 FAIL (non-failing binary PNG preview body note)
  - `13-final-link.md`: 1/1 PASS, 0 FAIL
  - `14-delivery.md`: 3/3 PASS, 0 FAIL

Rejected: Weakening any existing test or claiming `09-payments.md` live payment creation passed without `TWO_C2P_*` credentials.

By hand: Verified `TWO_C2P_MERCHANT_ID` and `TWO_C2P_SECRET_KEY` were empty via boolean grep without echoing values, and flagged the missing `GET /api/bookings/:bookingId/payments` row in `docs/api/README.md` to be updated contract-first in the next step alongside the `/api/payments/return` redirect bridge.


### 2026-12-21 — PA4-20: Client 401 expiry handling, zero-trust 2C2P return bridge, and dist rebuild (Tài)

Tool: Antigravity; Node.js `v26.13.1`, Docker `postgres:17`, `@biomejs/biome` `2.6.9`, Vite `v8.3.5`, Git.

Asked for: Complete PA#4 task `PA4-20` on `tasks/pa4-tai-client-build`: unify `401` session-expiry handling across JSON and media requests, resolve the 2C2P `POST` browser-return conflict with a zero-trust redirect bridge, add pending-payment discovery/recheck UI, update unit tests, and rebuild `client/dist/`.

Kept: Zero-trust payment verification rules (no untrusted return parameters settle a payment or bypass `paymentInquiry`), all existing server tests (`git diff 77b9e82..HEAD -- server/test` empty), `client/dist/` ignored by `.gitignore` (rebuilt locally on disk), and PA#3 responsive/Vietnamese UI conventions.

Changed:
- **Contract-first (`67cbe7a`):** Updated `docs/api/09-payments.md` with the zero-trust `GET`/`POST /api/payments/return` redirect bridge contract and updated `docs/api/README.md` endpoint index with `GET /api/bookings/:bookingId/payments` and `GET`/`POST /api/payments/return`.
- **Red HTTP test (`77b9e82`):** Added `server/test/payment-return-bridge.test.js` (4 tests). Observed RED before implementation: `1 pass, 3 fail` (`404`, `404`, `401` vs expected `303`).
- **Server bridge (`6345c4d`):** Added `redirectPaymentReturn` (`Cache-Control: no-store`, `303 See Other` to `/payments/return`) before `/payments/:paymentId` in `server/src/routes/payments.routes.js`, and updated `PAYMENT_RETURN_URL` in `server/src/config/env.js` and `server/.env.example` to `http://localhost:4173/api/payments/return`. Verified `npm run format:check` (53 files), `npm run lint` (53 files), and full `npm test` (`317 pass, 0 fail, 0 skipped`, 5 suites, `64.1s`).
- **Client updates:** Exposed `expireSession` in `SessionProvider.jsx` and wired `CustomerGalleryPage.jsx` and `StaffJobsPage.jsx` media `401` handlers to `expireSession()`; updated `bookings.js` `checkoutDestination()` and pending-payment helpers; updated `CustomerBookings.jsx`, `CustomerGalleryPage.jsx`, and `PaymentPages.jsx` for trusted 2C2P hosted checkout redirection, pending-payment discovery on bare `/payments/return`, and explicit `PENDING` recheck button; added `checkoutDestination` test in `client/tests/client.test.mjs`. Verified `client/`: `npm run format:check` (49 files), `npm run lint` (53 files), `npm run test:ci` (`11 pass, 0 fail`), and `npm run build` (`dist/index.html`, `dist/assets/index-2mBi2A2A.css`, `dist/assets/index-DN1UoJDM.js` built in `164ms`).

Rejected: Trusting 2C2P POST return fields, bypassing `paymentInquiry`, forcing gitignored `client/dist/` into Git, or altering any pre-existing server test.

By hand: Reviewed route ordering so `/payments/return` precedes `/payments/:paymentId` without shadowing auth checks on missing IDs, and confirmed `client/dist/` stays fresh on disk for packaging and `PA4-23` preview checks.


### 2026-12-21 — PA4-22: Complete all 10 sections of BACKEND.md (Tài for Phúc)

Tool: Antigravity; repository inspection (`server/sql/schema.sql`, `server/.env.example`, `server/test/*.test.js`, `client/src/shared/session/SessionProvider.jsx`), Git.

Asked for: Finalize all 10 rubric-required sections of `BACKEND.md` on `tasks/pa4-phuc-backend-md`, incorporating the lecturer's 2026-12-14 R8 clarification, exact test names, all 18 DB tables, every `.env.example` variable, frontend `sessionStorage` rationale, and exact 2C2P sandbox hosts.

Kept: Zero real secrets/credentials/private card numbers in `BACKEND.md`, zero edits to `server/src/`, `server/test/`, `client/`, or `docs/api/`.

Changed:
- Updated `BACKEND.md` with all 10 complete sections (team, run instructions + 16-variable `.env.example` table, 7-row `Demo accounts` with `Name in examples`, 18-table data model with constraints/FKs, 14-row `Rules and checks` table + standalone checks for `R1`–`R9`/`S1`–`S5`, uploads, sign-in with `sessionStorage` rationale, 2C2P Sandbox hosts + `paymentInquiry` + `/api/payments/return` + `npm run reminders`, lecturer 2026-12-14 R8 decision, and candid `Not done` items).
- Appended the prompt to `brief.md` and this log entry to `AI-LOG.md`.

Rejected: Printing or embedding `marking.env` credentials or claiming unrun live `09-payments.md` sandbox checkout automation passed without credentials.

By hand: Cross-checked every variable in `server/.env.example` (16/16), every table in `server/sql/schema.sql` (18/18), and every cited test name against `server/test/*.test.js`.


### 2026-12-21 — PA4-23 clean-clone rehearsal & PA4-24 AI dossier audit (Tài for Hoàng & Team)

Tool: Antigravity; Node.js `v26.13.1`, Docker `postgres:17` (`127.0.0.1:5439`) and `axllent/mailpit` (`127.0.0.1:1026` / `127.0.0.1:8026`), `@biomejs/biome` `2.6.9`, Vite `v8.3.5`, `Docs/pa4/contract-check.mjs`, Git.

Asked for: Execute `PA4-23` clean-clone verification against merged `main` commit `713009c337b0f08c98d94217a9dfd3f4d260abe1` (isolated clone `/tmp/gradstudio-clean-check`), audit `brief.md` and `AI-LOG.md` for `PA4-24`, and pause before `PA4-25` (`SELF_ASSESSMENT_REPORT.md` and submission zip).

Kept: All PA#1–PA#3 entries (`## PA#3` at line 72 and earlier entries preserved untouched), zero edits to `SELF_ASSESSMENT_REPORT.md`, zero secrets or `marking.env` printed/committed, and no `git push`.

Changed:
- **Clean-clone `PA4-23` results on `713009c337b0f08c98d94217a9dfd3f4d260abe1`:**
  - `server/package-lock.json`: `hasInstallScript count: 0 []`; `npm ci --ignore-scripts --prefer-offline` (`added 106 packages in 1s`); `format:check` (53 files, exit 0); `lint` (53 files, exit 0).
  - `S2` Git history scan: zero commits touching `server/.env`, `marking.env`, or `server/uploads`; tracked-file grep matched only the placeholder in `server/.env.example:3`.
  - `S2` fail-fast without `JWT_SECRET`: exited `1` with `Error: Missing required environment variable: JWT_SECRET`.
  - Empty-DB `npm test`: `317 pass, 0 fail, 0 skipped` (5 suites, `72.3s`).
  - Idempotent `npm run seed` × 2: both exited `0` cleanly; `PNG count: 31` in temporary `UPLOAD_DIR`.
  - Per-file fresh-seed `contract-check.mjs`: **14/15 files PASS with 0 FAIL** (`README.md` 0/0, `01` 1/1, `02` 1/1, `03` 5/5, `04` 2/2, `05` 5/5, `06` 10/10, `07` 4/4, `08` 2/2, `10` 1/1, `11` 2/2, `12` 4/4, `13` 1/1, `14` 3/3) and **0 `README.md` endpoint-index warnings**. `09-payments.md`: 5/10 setup examples PASS, 5 FAIL because `TWO_C2P_MERCHANT_ID`/`TWO_C2P_SECRET_KEY` are intentionally absent outside `marking.env`.
  - `R9` Mailpit (`rem-mailpit-1` inserted due for seeded `CONFIRMED` `GS-1021`): run 1 `Processed 1 due reminders (sent: 1, failed: 0)`; run 2 `Processed 0 due reminders (sent: 0, failed: 0)`; Mailpit API `total: 1`, subject `[GradStudio] Nhắc lịch hẹn GS-1021`, body contains `GS-1021`, `2026-10-22`, and `Phòng B`.
  - `client/` clean clone: `npm ci --prefer-offline` (24 packages), `format:check` (49 files), `lint` (53 files), `test:ci` (`11 pass, 0 fail`), `npm run build` (`dist/index.html`, `dist/assets/index-2mBi2A2A.css`, `dist/assets/index-DN1UoJDM.js` matching main repo build).
  - `vite preview` (`127.0.0.1:4173`) + Express (`3001`): `/` returned HTML root; `POST /api/payments/return` returned `303`, `Location: /payments/return`, `Cache-Control: no-store`; created `conv-1024`/`msg-1` and uploaded `preview-1` (`../../evil.png`); restarted Express with rotated `JWT_SECRET` (no seed) -> `401`; restarted Express with original `JWT_SECRET` (no seed) -> `conv-1024` returned `200`, private preview returned `200` (`image/png`, `Cache-Control: private, no-store`, `bytes: 68`).
  - Removed disposable containers (`gradstudio-pa4-pg17`, `gradstudio-pa4-mailpit`) and temporary directories (`/tmp/gradstudio-clean-check`, `/tmp/gradstudio-clean-uploads`, `/tmp/gradstudio-test-uploads-1`).
- **`PA4-24` audit:** Confirmed `## PA#3` preserved above `## PA#4` (line 321), standard fields present, and >= 2 verified real defect-fix commits exist in Git (`6e3f599` test-concurrency fix, `3ef7d78` 2C2P adapter fixes, `260f9f9` Stage 8B counter mismatch fix). Appended this prompt to `brief.md` and recorded results here.

Rejected: Claiming live interactive 2C2P hosted checkout browser completion without `marking.env`, modifying `SELF_ASSESSMENT_REPORT.md` before user approval, or fabricating a `Tool: none` entry.

By hand: Verified every cited commit hash (`6e3f599`, `3ef7d78`, `260f9f9`, `08d2a8b`, `67cbe7a`, `77b9e82`, `6345c4d`, `68be405`, `b74845b`) via `git cat-file -t`. Manual note for team before `PA4-25`: if a `Tool: none` entry is still required by the rubric, add one entry describing a manually executed step (e.g., manual browser E2E walkthrough with `marking.env` or final zip verification).


### 2026-12-22 — Manual browser verification on `main` (Tài)

Tool: none (manual browser walkthrough, local terminal, Docker PostgreSQL 17 and Mailpit).

Asked for: Manually configure local `server/.env` with 2C2P Sandbox Vietnam (`VND`) demo credentials (`JT08`), switch to `main`, and verify the built web app (`vite preview` on `http://localhost:4173`) against the real Express server (`http://localhost:3001`) before starting `PA4-25`.

Kept: Zero secrets, real `TWO_C2P_SECRET_KEY`, `JWT_SECRET`, card data, or `.env` contents committed to Git or reproduced in this log.

Changed: Configured untracked local `server/.env` (`DATABASE_URL` pointing to `gradstudio_test`, `PAYMENT_RETURN_URL=http://localhost:4173/api/payments/return`, `CORS_ORIGIN=http://localhost:4173`, `SMTP_HOST=127.0.0.1`, `SMTP_PORT=1025`, and 2C2P Sandbox `JT08` credentials) and manually tested the web application on `main` after initially discovering the checkout was still on the older `tasks/pa4-hoang-final-evidence` branch (which reproduced `conv-1`).

Rejected: Using the outdated `tasks/pa4-hoang-final-evidence` branch for final testing, or relying on the dead `developer.2c2p.com/docs/testing-cards` link.

By hand: Executed directly by Nguyễn Phạm Thái Tài (`24120434`) without an assistant modifying application code.


### 2026-12-22 — PA4-25: Final repo audit, full test/contract re-run, BACKEND.md & SELF_ASSESSMENT_REPORT.md draft (Tài)

Tool: Antigravity; Node.js `v26.13.1`, Docker `postgres:17` (`127.0.0.1:5439`) and `axllent/mailpit` (`127.0.0.1:1026` / `127.0.0.1:8026`), `@biomejs/biome` `2.6.9`, Vite `v8.3.5`, `Docs/pa4/contract-check.mjs`, Git.

Asked for: Prepare `PA4-25` by re-running all tests and repo audits to verify accuracy, updating `BACKEND.md` and drafting `SELF_ASSESSMENT_REPORT.md`, and presenting the summary and report content for user review **before committing to `main`** or creating the submission zip. Verbatim prompt appended to [brief.md](brief.md).

Kept: Zero edits to `server/src/`, `server/test/`, `client/`, `docs/api/`, or `server/.env`. Zero commits, pushes, or zip archives created. Zero secrets printed or committed. User-owned Docker containers/servers untouched.

Changed:
- **Offline & security audit (`main` at `d84e9cd`):**
  - `server/package-lock.json`: `hasInstallScript count: 0 []`.
  - `S2` Git history scan (`git log --all --stat -- server/.env marking.env server/uploads`): empty. No fallback `JWT_SECRET ||` or open `cors()` in `server/src/`; no `.skip`/`.only`/`todo` in `server/test/`; no SQL string concatenation matches in `server/src/`.
  - `S2` fail-fast without `JWT_SECRET`: exited `1` with `Error: Missing required environment variable: JWT_SECRET`.
  - `server/`: `npm run format:check` (53 files, exit 0), `npm run lint` (53 files, exit 0).
  - `client/`: `npm run format:check` (49 files, exit 0), `npm run lint` (53 files, exit 0), `npm run test:ci` (`11 pass, 0 fail`), `npm run build` (`dist/index.html`, `dist/assets/index-2mBi2A2A.css`, `dist/assets/index-DN1UoJDM.js` built in `152ms`).
- **Live DB, Mailpit `R9`, and 15/15 fresh-seed `contract-check.mjs` (disposable containers cleaned up afterwards):**
  - `server/` empty-DB `npm test`: `317 pass, 0 fail, 0 cancelled, 0 skipped, 0 todo` (5 suites, `76.4s`).
  - Idempotent `npm run seed` × 2: both exited `0`; `PNG_COUNT=31`.
  - `R9` Mailpit (`rem-pa425-1` due for `CONFIRMED` `GS-1021`): run 1 `Processed 1 due reminders (sent: 1, failed: 0).`; run 2 `Processed 0 due reminders (sent: 0, failed: 0).`; Mailpit API `MAILPIT_TOTAL= 1`, subject `[GradStudio] Nhắc lịch hẹn GS-1021`, `HAS_GS1021= true`, `HAS_DATE= true`, `HAS_ROOM= true`.
  - Per-file fresh-seed `Docs/pa4/contract-check.mjs` (`stop -> seed -> start` before each file; `TWO_C2P_*` read silently from `server/.env` without echoing): **15/15 files, 51/51 examples PASS, 0 FAIL** (`README.md` 0/0, `01` 1/1, `02` 1/1, `03` 5/5, `04` 2/2 [informational slot note], `05` 5/5, `06` 10/10, `07` 4/4, `08` 2/2, `09` **10/10** live against 2C2P Sandbox `JT08`, `10` 1/1, `11` 2/2, `12` 4/4 [informational binary PNG note], `13` 1/1, `14` 3/3).
- **Docs finalized:**
  - `BACKEND.md`: Replaced dead `/docs/testing-cards` URL in Section 8 with official 2C2P Sandbox Visa/JCB test card details and OTP `123456`; updated Section 10 to reflect live `09-payments.md` 10/10 pass and clarify manual vs unattended 3DS OTP automation; removed internal team task/stage labels from Section 1.
  - `SELF_ASSESSMENT_REPORT.md`: Rewritten for PA#4 (all 10 rubric criteria, calibrated honest total **`91 / 100`**), with internal team task/milestone/stage labels removed after review.
  - `brief.md`: Appended the verbatim `PA4-25` request.
  - `AI-LOG.md`: Added Tài's `Tool: none` manual testing entry and this `PA4-25` verification entry.

Rejected: Claiming unattended Chromium automation for 2C2P 3DS OTP; including internal team task-plan IDs in lecturer-facing documentation (`SELF_ASSESSMENT_REPORT.md`, `BACKEND.md`); or inflating scores for Criterion 7/8/9/10 where known history gaps exist (`485e771` bundled commit, GitHub handles).

By hand: All checks verified live in this turn. Tài reviewed the report, requested removing internal team task IDs/milestone/stage labels from `SELF_ASSESSMENT_REPORT.md` and `BACKEND.md`, and approved committing on `main`, creating external `marking.env`, and packaging `24120316-24120415-24120434_91.zip`.

## PA#5

### 2026-12-24 — Server formatter and linter negative controls (Thái Hoàng)

Tool: ChatGPT (task planning) and Codex (local Git worktree, npm, Biome 2.6.9).

Asked for: Demonstrate that the existing server formatting and linting gates reject intentional defects without changing GradStudio's application code or CI configuration.

Kept: The actual scripts in `server/package.json` and `.github/workflows/ci.yml`, the existing Biome rules, and the detached worktree at `b8103fa`. Both baseline gates exited 0.

Changed: Used separate temporary JavaScript probes for each gate. `npm run format:check` rejected the misformatted probe (exit 1); `npm run lint` rejected the unused variable with `lint/correctness/noUnusedVariables` (exit 1). Removed both probes and reran the original commands: both exited 0. Kept the sanitized transcript in [checks/pa5-server-gate-evidence.txt](checks/pa5-server-gate-evidence.txt), committed in `e87f3bf`. The install also reported one high-severity npm audit finding; this exercise did not investigate or fix that dependency advisory.

Rejected: Describing deliberately failing probes as actual historical defects or green final-submission evidence; leaving the probes in the application; weakening or bypassing either gate.

By hand: I requested the isolated checks, supplied the Codex result for review, and committed the evidence. Codex executed the probes and wrote the evidence report; I did not write the probe implementation by hand.

### 2026-12-24 — GitHub Actions screenshots across PA#3 and PA#4 (Thái Hoàng)

Tool: ChatGPT (evidence selection and interpretation); GitHub Actions and macOS screenshot capture (manual).

Asked for: Capture CI history showing genuine failed runs and subsequent successful runs across the previous milestones.

Kept: The original screenshots, including the PA#4 CI #20 failure and #21 successful rerun, and the PA#3 CI #1 failure followed by successful runs.

Changed: The Actions history spanned two pages, so I retained both screenshots instead of forcing them into a single image: [checks/ci-runs.png](checks/ci-runs.png) and [checks/ci-runs-page-2.png](checks/ci-runs-page-2.png). Together with the server negative-control transcript, both images were committed in `e87f3bfb277315d0874634dc9f0d7b6a51e7dfe6`.

Rejected: Relying only on the first page, which would omit PA#3 run #1; treating the intentional local PA#5 probes as GitHub Actions runs.

By hand: I opened the Actions history, captured both pages, supplied both original images to ChatGPT, and made the evidence commit. The assistant helped interpret the runs; it did not fabricate the screenshots.

### 2026-12-25 — HARNESS Section 2: automated gates and integrity review (Thái Hoàng)

Tool: ChatGPT (historical GitHub evidence review and Markdown drafting); local Git for verification.

Asked for: Prepare and review Section 2 of HARNESS.md against the actual gate commands, historical failures, repairs, CI screenshots and local negative-control evidence.

Kept: Separate client/server format, lint and test commands, CI orchestration, and the local API contract checker; references to the observed historical run IDs and commits. The section distinguishes CI failures from local failures and intentional negative controls.

Changed: Clarified the test database guard fix (`5d01f41`), test serialization (`6e3f599`), contract-aligned authentication assertion (`b8a439d`), and the targeted Biome suppressions (`2fde9e9`) rather than treating these changes as skipped checks. Identified the client installation-command mismatch in the audited AGENTS.md for the rules-file owner to address. Updated the draft after checking the evidence commit and its three files.

Rejected: Inventing a historical server lint failure, treating an intentional probe as a historical failure, or claiming a new final-contract-check run when the available result was from PA#4.

By hand: I supplied `git status`, `git log`, `git ls-files` and the server gate transcript for review and sent the Section 2 Markdown draft to Tài for integration. ChatGPT drafted the text. Evidence: `e87f3bf`; the separately prepared Section 2 draft is not itself part of that evidence commit.

### 2026-12-26 — Human-gates evidence and secret-history audit (Thái Hoàng)

Tool: ChatGPT (planning and review); Codex (local Git, Gitleaks 8.30.1 and redacted report).

Asked for: Audit sensitive filenames, Git history, `server/.env.example` and ignore rules; fix the specific ignore gap and reconcile the scanner's coverage before reporting the result.

Kept: The empty required-path audit, non-shallow available Git history, existing environment/upload ignore rules, and the template's blank sensitive fields or placeholders. The initial audit was blocked because Gitleaks was unavailable and `marking.env` was not ignored.

Changed: Added only `marking.env` to the root `.gitignore`; verified both root and nested paths with `git check-ignore --no-index`. The default Gitleaks scan found two redacted historical `generic-api-key` matches. The local contextual review classified both as the same disposable Stage 8C test fixture, not a genuine secret. After the commit-count mismatch was raised, the audit explicitly compared Git reachability with Gitleaks patch processing: 160 reachable commits (36 merges, 124 non-merges); default scan 105; merge-inclusive scan (`--all --diff-merges=separate`) 141, exit 1, the same two matches and no additional findings. The earlier 156/104 counts were retained only as an older snapshot. The report preserves the nonzero exit and states that no genuine or unresolved secret was identified in the reviewed scope.

Rejected: Calling the initial blocked audit a pass, equating the scanner count with all reachable Git objects, suppressing scanner findings, claiming an absolute secret-free certification, or rewriting history to remove synthetic fixtures. No raw credential values were copied into the new evidence.

By hand: I supplied the initial and follow-up Codex reports, requested the scope reconciliation, and committed the ignore control in `e6b9fe4552921025d446ee4af16a9287a762785b` and the [redacted audit report](checks/pa5-secret-audit.txt) in `54c23fdc78a08dafda0e08f5a88f779906aa93e2`. Codex performed the scans and report edits; I did not independently rerun Gitleaks outside that local assisted workflow.

### 2026-12-26 — HARNESS Section 6: human gates (Thái Hoàng)

Tool: ChatGPT (documentation drafting and source review); Codex (local evidence review).

Asked for: Describe GradStudio's human-controlled database operations, publication and merges, real-email dispatch, sandbox payments and secret handling, with named owners and traceable records.

Kept: Actual PA#4 AI-LOG entries and commit/PR references, including Tài's 2026-12-22 `Tool: none` manual browser verification, and the PA#5 secret audit results.

Changed: Documented why a person retains authority over database targets, real recipients, payment environment and interactive authentication, publication, and secret handling. Distinguished the historically documented local Mailpit and sandbox work from real-world effects; added the ignore fix and merge-inclusive scan results. The Section 6 draft is for Tài to integrate, not a claim that HARNESS.md has already been merged.

Rejected: Claiming enforced branch protection or independent proof of all PR approvals without evidence, claiming an independently observed 2C2P checkout, inventing a new `Tool: none` entry, or repeating credential values.

By hand: I provided the local audit and commit output and retained control of the commits and handoff. ChatGPT drafted Section 6; the manual verification recorded in the existing 2026-12-22 entry belongs to Tài, not me. Evidence: `e6b9fe4`, `54c23fd`, and the existing PA#4 AI-LOG entries.

### 2026-12-26 — Phúc: HARNESS sections 1, 5, and 7

Tool: Codex; Git; Google Drive browser (read-only review of `pa5-team-task.md`).

Asked for: Continue the PA#5 work assigned to Vũ Lê Bá Phúc (24120415): create HARNESS sections 1 (team), 5 (self-review), and 7 (what we would change), after pulling the latest `main` and creating a suitable PA#5 branch. Preserve existing PA#2–PA#4 log entries and keep harness/documentation commits separate.

Kept: Existing PA#2–PA#4 content on the pulled `main`; the PA#5 work of Tài and Hoàng remains assigned to them. Before pulling, two pre-existing local PA#4 documentation edits were saved in a Git stash because they conflicted with newer, fuller `AI-LOG.md` and `BACKEND.md` versions already on `origin/main`. The stash remains available and was not dropped.

Changed:
- Fast-forwarded local `main` to `origin/main` at `b8103fa` and created `tasks/pa5-phuc-harness`.
- Added only sections 1, 5, and 7 to `HARNESS.md`: the team/work summary, five PA#3/PA#4 incidents with verified commit and rule references, and the proposed first gate for a future project.
- Committed `HARNESS.md` separately as `0596b7a` (`docs(pa5): add Phuc harness sections and incident review`).
- Added this PA#5 entry in the five-field template without rewriting prior log entries.
- Inspected cited commits with `git show`/`git cat-file`, confirmed the AGENTS history references `e31d8be` and `2b1e509`, and ran `git diff --cached --check` before the HARNESS commit; no application tests were run for this documentation-only task.

Rejected: Applying the old local PA#4 documentation stash over the newer `origin/main` files after Git reported conflicts. The original stash was retained for later review.

### 2026-12-27 — PA#5 AI-LOG preparation (Thái Hoàng)

Tool: ChatGPT (Markdown drafting, read-only GitHub verification and local file validation).

Asked for: Assemble my PA#5 AI-use entries using the lecturer's CSC13008 template and preserve the team's earlier AI-LOG entries.

Kept: The entire existing AI-LOG.md from the task branch, identical to main at the time of the read (original Git blob `c113280f6ddb14745c7a8bdde445e479a3075ff7`), the existing `Tool: none` entry, and the three actual evidence commits `e87f3bf`, `e6b9fe4` and `54c23fd`.

Changed: Appended only this PA#5 section using the six fields in the template. Cross-checked commit authors, dates, file names, the redacted audit, negative-control evidence and my Section 2/6 drafts; distinguished the evidence commits from the separate Markdown drafts and the work still awaiting team integration.

Rejected: Rewriting or deleting earlier milestones, attributing other members' work to me, inventing a commit for this log before it is made, or claiming final green CI/clean-clone, cross-review or self-assessment work that has not been verified.

By hand: I supplied the lecturer's template and the previous terminal results, and specified that Tài owns the self-assessment report. ChatGPT drafted and validated this append-only version. Human review and the separate AI-LOG commit remain to be done at the time of drafting.

### 2026-12-27 — PA#5 rules sync, HARNESS assembly, clean-clone gates, and self-assessment (Nguyễn Phạm Thái Tài)

Tool: Antigravity; Node.js `v26.13.1`, npm `11.20.0`, Docker `postgres:17`, Git, Python 3.

Asked for: On branch `tasks/pa5-tai-harness` (from `main` at `e81fddf` after merging PR #30 and PR #31), update `AGENTS.md`, assemble and polish all seven sections of `HARNESS.md`, run a clean-clone gate rehearsal into `checks/gates-final.txt`, replace `SELF_ASSESSMENT_REPORT.md` with the PA#5 self-assessment, and clean up `## PA#5` ordering/formatting in `AI-LOG.md` without modifying PA#2–PA#4 or committing/pushing automatically.

Kept: Lines 1–715 of `AI-LOG.md` (PA#2–PA#4) byte-for-byte identical to `b8103fa:AI-LOG.md`; the exact wording and attribution of Thái Hoàng's and Vũ Lê Bá Phúc's existing PA#5 entries; and all application source code, database schema, seed data, tests, API contracts, and `.github/workflows/ci.yml` untouched.

Changed:
- `AGENTS.md`: Updated title and added `HARNESS.md` to English docs; synchronized `client/` install command from `npm ci --ignore-scripts` to `npm ci` (matching `.github/workflows/ci.yml` and `AI-LOG.md`, 2026-12-19); added concise rules traced to `260f9f9` (`id_counters` keys matching `INITIAL_COUNTERS`), `6e3f599` (sequential `--test-concurrency=1`), and `5d01f41` (test DB guards allowing localhost/disposable names including CI's `gradstudio_test`).
- `HARNESS.md`: Assembled all seven sections (1–7), combining Phúc's Sections 1, 5, and 7, Hoàng's Sections 2 and 6 drafts, and newly written Sections 3 and 4 (built from `git log --follow -p -- AGENTS.md`). Cleaned outdated pre-integration notes, removed references to external team planning docs and internal task/stage labels, switched Section 7 to team voice ("we"), updated cross-references between Sections 2, 4, and 5, and corrected Section 6 so it reports the current repository state (`142` reachable commits at `e81fddf`) separately from Hoàng's broader local Gitleaks snapshot (`checks/pa5-secret-audit.txt`) without citing unreachable commit hashes.
- `checks/gates-final.txt`: Recorded verbatim outputs from a fresh clone (`/tmp/gradstudio-pa5-clean-check`, removed after verification) with disposable Docker PostgreSQL 17 (`gradstudio_test`, stopped and removed after verification): `client/` `npm ci` (exit 0), `format:check` (49 files, exit 0), `lint` (53 files, exit 0), `test:ci` (11/11 pass, exit 0), `build` (62 modules, 149 ms, exit 0); `server/` `npm ci --ignore-scripts` (exit 0), `format:check` (53 files, exit 0), `lint` (53 files, exit 0), and `set -a && . ./.env && set +a && npm test` (317/317 pass, 0 fail, 0 skipped, 77.8 s, exit 0). Also documented the sensitive-path history check, `git check-ignore` results, and tracked-file verification.
- `SELF_ASSESSMENT_REPORT.md`: Replaced PA#4's report with a PA#5 six-criterion self-assessment (93/100 claimed, pending team review) with concrete repository evidence and honest limitations.
- `AI-LOG.md` (`## PA#5` only): Restored the missing blank line after Phúc's 2026-12-26 entry, reordered existing `## PA#5` entries chronologically (`2026-12-24` → `2026-12-25` → `2026-12-26` → `2026-12-27`) without altering any teammate's wording, and appended this entry.

Rejected: Editing lines 1–715 of `AI-LOG.md`; inventing a `By hand:` line for Phúc's `8bbac65` entry or a hash for the uncommitted PA#5 `AGENTS.md` commit; citing two local-only commit hashes from Hoàng's draft that do not exist in this repository (`e81fddf`); altering test files to load `dotenv` during PA#5; claiming an offline PA#5 re-run of live 2C2P sandbox `09-payments.md` contract checks; or committing/pushing/tagging before review.

By hand: Verified `git status`, `git log --follow -p -- AGENTS.md`, and cited commit hashes against Git; discovered during the clean-clone run that five payment/gallery test files read `process.env.DATABASE_URL` before `dotenv` runs, so documented the shell export step in `HARNESS.md` Section 3 and `checks/gates-final.txt`; ran the clean-clone gates against Docker PostgreSQL 17 and cleaned up the temporary clone and container. Human review, team score approval, separate commits, green CI check, `git tag final`, and zip packaging remain pending.

### 2026-12-28 — PA#5 review fixes, admin retry unification, and clean-clone contract verification (Nguyễn Phạm Thái Tài)

Tool: Antigravity; Node.js `v26.13.1`, npm `11.20.0`, Docker `postgres:17`, Git, Python 3.

Asked for: Address PR #32 teammate review items (R1, R2, R3, R5 clean-clone rehearsal, R6), unify the two separate Retry buttons on the Admin conversation list flagged in PA#3 feedback, and keep every artifact in its own separate local commit without pushing, tagging, merging, or packaging yet.

Kept: Lines 1–715 of `AI-LOG.md` (PA#2–PA#4) byte-for-byte identical to `b8103fa:AI-LOG.md`; all existing teammates' `## PA#5` entries untouched; `server/`, `docs/api/`, `.github/workflows/ci.yml`, lockfiles, and all 11 existing client unit tests unchanged.

Changed:
- `AGENTS.md` (`1481303`): Tightened rules to ~540 words (under two minutes to read), added the local `.env` shell export note before `npm test`, split `contract-check.mjs` instructions into two root-based terminals, and added concise operational safety rules (confirm disposable DB before reset/seed, no real emails or non-sandbox payments, single-action Retry).
- `client/src/features/admin/conversations/adminConversations.js`, `AdminConversations.jsx`, `client/tests/client.test.mjs` (`da34be9`): Added `adminConversationsLoadError` to combine `conversations` and `catalog` query failures into one `<LoadError>` whose single Retry button retries every failed request; appended 1 regression unit test (11 → 12 client tests) and rebuilt local gitignored `client/dist/`.
- `HARNESS.md` (`c4d148e`): Rewrote Section 3 so every command starts from the repository root in subshells, copies `server/.env.example` to `server/.env` once, waits for PostgreSQL readiness via `pg_isready`, states exact Node engine requirements, and uses two terminals for `contract-check.mjs`. Updated Section 2 for `da34be9` and the PA#5 contract-check rerun, added row #8 (`1481303`) to Section 4's timeline, and updated Section 6's snapshot to `da34be9` (150 reachable commits).
- `checks/gates-final.txt` (`c5d8461`): Recorded verbatim outputs from a fresh clone of `da34be9` (zero working-tree copies) on Docker PostgreSQL 17 `gradstudio_test`: client `npm ci` (`--offline`), `format:check` (49 files), `lint` (53 files), `test:ci` (12/12), `build` (218 ms); server `npm ci --ignore-scripts` (`--offline`), `format:check` (53 files), `lint` (53 files), `npm test` (317/317 in 71.9 s); 13/13 local-safe `contract-check.mjs` files (41/41 examples, 0 FAIL, exit 0; raw PNG note bytes replaced with a plain-text marker for readability); `09-payments.md` recorded as `BLOCKED / NOT RUN` due to excluded 2C2P credentials; sensitive-path history empty and all 4 ignored paths verified with `server/uploads` present after seeding.
- `SELF_ASSESSMENT_REPORT.md`: Updated evidence for Criteria 1, 2, 4, 5, and 6 (keeping 93/100 pending team sign-off), removed the premature claim that `.git/` retention in the zip had already been verified, and updated `What we did not manage` to reflect the 13-file PA#5 contract-check rerun.

Rejected: Editing `server/`, `docs/api/`, `.github/workflows/ci.yml`, or existing tests; rewriting earlier `AI-LOG.md` entries; inventing a `By hand:` addendum for Phúc; running live 2C2P payments for `09-payments.md`; leaving raw binary PNG bytes inside the plain-text log; or pushing, merging, tagging `final`, or packaging the zip before review.

By hand: Reviewed teammate PR #32 feedback against the PA#5 rubric, fixed the `ApiError` constructor argument order in the new client regression test after inspecting `client/src/shared/api/request.js`, ran the clean-clone rehearsal and all 13 `contract-check.mjs` runs against Docker PostgreSQL 17, cleaned up the temporary clone and container, and verified separate commits. Phúc's R4 `By hand:` addendum commit, pushing/merging PR #32, verifying green CI on `main`, `git tag final`, and zip packaging (`unzip -l`) remain pending human/team action.
