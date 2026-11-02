# Project instructions — PA2 responsive prototype

## Project and scope

- Build the three screens in the team's PA1 main flow as three static HTML pages. The first page is `index.html`.
- Use the PA1 submissions in `docs/pa1/` as the design reference. Ask the team for missing screens or decisions; do not invent their project, content, or design.
- Record actual differences from PA1 and their reasons in `PROTOTYPE.md`.
- Use plain HTML and CSS with the shared `styles.css`; do not add a CSS framework without the team’s instruction. Use the spacing scale 4, 8, 12, 16, 24, and 32 px and mobile-first breakpoints at 768 and 1024 px. The planned page filenames are `index.html`, `job.html`, and `activity.html`.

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

- Read `brief.md` and the actual PA1 screens before implementing. Clarify missing project-specific details instead of presenting placeholders as final content.
- Keep changes focused; review the diff and preserve existing work. Do not commit, push, or change Git settings unless the team requests it.
- Test navigation by opening pages directly with JavaScript disabled. Inspect every page at all three specified widths, including long content, viewport size, overflow, and touch targets.
- Validate every final HTML page through the W3C Nu validator using File upload; save each result in `checks/`. Inspect semantics using the browser Accessibility pane.
- Save nine full-page screenshots with JavaScript disabled in `screenshots/<page>-<width>.png`. Recheck and update affected evidence after changes.
- Report what was actually checked and any unresolved issues. Never claim a test passed without running it. Keep the team's actual prompts in `brief.md` and record assistant use in `AI-LOG.md`.
