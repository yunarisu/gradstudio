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
