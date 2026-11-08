# AI log

Record each page or task where an assistant was used as it happens. Replace the example fields with the actual work; do not invent mistakes, prompts, or test results. `Tool: none` is valid for a task done without an assistant.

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

Checks: The assistant opened the page with JavaScript disabled in Edge, checked
overflow and control heights at the three widths, inspected the accessibility
tree and calculated text/button contrast. W3C Nu File upload reported valid HTML.
The assistant saved three screenshots and the validator result. Links to
job.html and activity.html remain unverified because those pages are pending.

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

Checks: The assistant tested all three pages at 360/768/1280 px
with JavaScript disabled, checked navigation and the GET form,
and captured nine full-page screenshots. All three HTML files
returned zero errors and warnings: index.html at validator.w3.org,
studio.html and booking.html at validator.nu. W3C validation for
the latter two remains pending because the service returned HTTP 403.

## 2026-11-08 — GradStudio PA2 manual QA and evidence verification

Tool: ChatGPT (GPT-6).

Asked for: Guide member C through manual verification of the three GradStudio pages, including responsive behavior, accessibility, HTML validation, CSS design checks, and evidence consistency.

Kept: The DevTools inspection procedures, PowerShell verification commands, and QA checklist used to review index.html, studio.html, and booking.html.

Changed: The existing index.html validator evidence referenced a SHA256 hash that did not match the current file. I uploaded the current index.html to the W3C Nu HTML Checker, confirmed zero errors and warnings, and updated checks/validator-index.txt with the current file hash and validation result.

Rejected: Treating the older index.html validation record as proof for the current version. Also avoided copying different-hash HTML/CSS files into the team repository before checking their contents.

By hand: Used Microsoft Edge DevTools to inspect responsive layouts at 360, 768, and 1280 px; checked selected semantic elements, accessible names, keyboard interactions, touch-target heights, typography, and text contrast. Ran PowerShell commands to inspect CSS, confirm evidence files, and compare SHA256 hashes. Performed the updated W3C validation for index.html.

Checks: Nine responsive screenshots were present in screenshots/. Console checks reported no horizontal overflow at the tested viewport widths. The inspected text contrast ratios exceeded 4.5:1. CSS inspection found the agreed spacing variables, 768/1024 px breakpoints, and no !important declarations. The current index.html passed W3C validation with zero errors and warnings; studio.html and booking.html matched the previously validated hashes. These are targeted checks, not a complete accessibility audit.