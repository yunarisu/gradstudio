# PA2 brief — template

> Replace the bracketed text and provide the actual PA1 screens before sending this prompt. This file must contain the prompt actually given to the assistant, not a retrospective summary. Delete or revise this note once the brief is finalized. Add later prompts verbatim in chronological order.

## Initial prompt

Build a static, responsive prototype of the three screens in our PA1 main flow. Use the actual PA1 submissions listed below as the visual and functional references; do not replace them with an unrelated template. Read `AGENTS.md` and follow the constraints below.

### Project and reference screens

- Project name and purpose: [describe the project].
- PA1 screen 1: `docs/pa1/[actual file]`.
- PA1 screen 2: `docs/pa1/[actual file]`.
- PA1 screen 3: `docs/pa1/[actual file]`.

### Pages and main flow

1. `index.html`: [describe screen 1, its content, and what the user does]. The [action] goes to `[page-2].html`.
2. `[page-2].html`: [describe screen 2, its content, and what the user does]. The [action] goes to `[page-3].html`.
3. `[page-3].html`: [describe screen 3 and its content and actions].

Controls outside these three screens to leave for a later milestone: [list them]. Document them as not wired yet. Describe each actual change from PA1 and its reason in `PROTOTYPE.md`.

### Technical and design choices

- Stack: static HTML and [plain CSS / the one chosen CSS framework].
- If a framework is used: [name it, specify its CSS file and whether a network connection is needed]. The pages must open directly without a build step.
- Spacing scale: [list the values the team has chosen].
- Mobile-first breakpoints: [list the values the team has chosen].
- Project-specific content: [supply realistic placeholder content and at least one long Vietnamese item].
- Do not add dependencies or a JavaScript framework. All page content and the main flow must work with JavaScript disabled.
- Use relative links to actual HTML files or form actions for navigation, not `onclick`, `#`, root-relative paths, or folder paths.
- Use semantic landmarks, exactly one `h1` per page, a logical heading hierarchy, visible associated input labels, appropriate image alt text, and real buttons for actions.
- Avoid fixed widths that cause overflow, hidden overflow, and `!important` in our CSS. Use a consistent spacing scale and no more than one CSS framework.

### Definition of done

- Check each page directly from the folder, with JavaScript disabled, at 360, 768, and 1280 px. Check viewport size, horizontal overflow, cut-off content, overlap, and the long item.
- At 360 px, buttons and stand-alone links are at least 44 px tall. Body text is at least 16 px; body text and buttons meet 4.5:1 contrast.
- Check semantic structure in the browser Accessibility pane and validate each page via W3C Nu File upload with zero errors.
- Save one full-page screenshot per page and width with JavaScript disabled, plus one validator result per page. Name them as specified in `README.md`.
- List the files changed, any departures from PA1, what you actually verified, and anything that remains incomplete. Do not claim checks that were not run.

## Later prompts

Add each actual follow-up prompt here in order, including its date. Do not invent prompts or outcomes.
