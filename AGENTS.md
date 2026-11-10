# Project instructions — PA2 responsive prototype

## Project and scope

- Build GradStudio from `docs/gradstudio/GradStudio-final-project-brief.pdf`, especially sections 3 and 5. Course announcements replace the old PA1-based assignment, allow teams to decide the layout, content, and colours of the three pages (as static HTML/CSS or React) provided all brief features and *Fix these* items are addressed, and set November 11, 2026, 22:00 Vietnam time as the deadline. Preserve original PA1 files and Git history.
- Use exactly `index.html` (customer services/chat), `studio.html` (Admin advice/booking), and `booking.html` (customer appointment/deposit). The brief's text and Fix these list override screenshot details.
- Use plain HTML and local `styles.css`, spacing 4/8/12/16/24/32 px, mobile-first breakpoints at 768/1024 px, system fonts and original local SVG illustrations or initials. No remote dependencies.
- Shared story: Linh, Admin Thảo, Mai (makeup), Tuấn (photographer), October 24, 2026. Mai is busy 08:00–12:00. Agreed makeup 13:00–14:00, shoot 14:00–16:00 in Phòng B. GS-1024, Gói Tốt nghiệp Premium, Tốt nghiệp cá nhân, 2 hours, 30 edited photos, total 1.800.000đ, deposit 540.000đ, remainder 1.260.000đ.
- One state per page: question at 09:00 on screen 1; Linh has agreed, 14:00 selected, conversation Đã chốt lịch and Tạo booking enabled on screen 2; Chờ cọc 30% on screen 3. A slot is held only after successful deposit and a resource re-check.
- Conversation statuses: Chưa trả lời, Đang tư vấn, Đã chốt lịch, Hoàn thành. Booking statuses: Chờ cọc 30%, Đã đặt lịch, Hoàn thành.
- UI labels stay Vietnamese; documentation is English. Label fictional reviews/sample customers explicitly. Never invent team identities, scores, independent reviews, or product-owner decisions.
- A owns shared CSS and screen 1; B owns screen 2 and the responsive pass; C owns screen 3 and quality evidence. Use home-*, studio-*, and booking-* classes. These are review responsibilities, not proof of member authorship of assistant-generated files.
- Remove demo controls and unavailable navigation. Pending message/payment actions are disabled buttons with visible notes. Explain both role changes. The static booking form uses GET to booking.html with read-only agreed values; it does not persist a booking.
- Keep chat, forms and full resource labels in document flow. No fixed-height chat/form scroll regions or truncated calendar labels. Describe conflicts in text, not just color.
- Record the PA1 project switch and improvements to GradStudio in PROTOTYPE.md. Docs/PA2_guide.md has been updated from the user's announcement; the supplied PDF rubric is still the old version. Obtain the updated rubric before final self-scoring.

## Non-negotiable constraints

- Pages must open directly from the repository folder without a build step. All content and main-flow navigation must work with JavaScript disabled.
- Do not introduce React, Vue, another JavaScript framework, or a new dependency without the team's instruction. Do not use the Tailwind CDN script to generate CSS at runtime.
- Use relative file links or form actions for navigation, such as `href="cart.html"`. Do not use root-relative paths, folder paths, `#`, or `onclick` for main-flow navigation.
- Use realistic static content relevant to the project, including at least one long item that wraps. Do not use lorem ipsum.
- Design mobile-first. Check every page at widths of 360, 768, and 1280 CSS pixels. Avoid fixed widths that cause overflow, clipped content, and overlaps. Do not use `overflow-x: hidden` to conceal overflow; a table may scroll within its own wrapper.
- At 360 px, buttons and stand-alone links must be at least 44 px tall; links within sentences are exempt. Body text must be at least 16 px. Check body text and button contrast at 4.5:1 or better.
- Use appropriate `header`, `nav`, `main`, and `footer` landmarks, one `h1` per page, and a logical heading hierarchy. Use buttons for actions and links for navigation. Give every input a visible associated label and every image appropriate `alt` text.
- Use a consistent spacing scale, at most one CSS framework, and no `!important` in team-written CSS.

## Work and verification

- Read `brief.md` and the GradStudio brief before implementing. Clarify missing project-specific details instead of presenting placeholders as final content.
- Keep changes focused; review the diff and preserve existing work. Do not commit, push, or change Git settings unless the team requests it.
- Test navigation by opening pages directly with JavaScript disabled. Inspect every page at all three specified widths, including long content, viewport size, overflow, and touch targets.
- Validate every final HTML page through the W3C Nu validator using File upload; save each result in `checks/`. Inspect semantics using the browser Accessibility pane.
- Save nine full-page screenshots with JavaScript disabled in `screenshots/<page>-<width>.png`. Recheck and update affected evidence after changes.
- Report actual checks and unresolved issues. Never claim an unrun check passed. Keep actual prompts in brief.md. Per the user's plan, propose AI-log content for review; do not edit AI-LOG.md on the user's behalf.
