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