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


## 2026-11-10 — Final PA2 requirement check and self-assessment report

Tool: Antigravity (Gemini)

Asked for: Check whether the team has completed all PA2 requirements under the updated announcement and complete the remaining documentation including SELF_ASSESSMENT_REPORT.md.

Kept: The rubric-aligned self-assessment table in SELF_ASSESSMENT_REPORT.md (claiming 92/100 with line-level and artifact-level evidence), the updated status and announcement notes in PROTOTYPE.md, README.md, AGENTS.md, and brief.md, and the CRLF-versus-LF SHA-256 explanation in checks/README.md.

Changed: Replaced the draft un-scored table and outdated pending items (such as missing member IDs and unmerged QA branch notes) in SELF_ASSESSMENT_REPORT.md and PROTOTYPE.md with the actual merged repository state on main.

Rejected: None.

By hand: Reviewed the claimed scores for each of the seven rubric criteria, verified the student IDs and responsibilities, and prepared the final commit and submission zip archive.

