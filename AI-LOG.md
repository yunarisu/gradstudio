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