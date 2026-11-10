# Self-assessment — PA#2

Submitted by:
- 24120316 — Thái Hoàng
- 24120415 — Vũ Lê Bá Phúc
- 24120434 — Nguyễn Phạm Thái Tài

Total I claim: 92 / 100

| Criterion | Max | I claim | Evidence |
|---|---:|---:|---|
| 1. Three linked screens that trace back to the GradStudio brief | 20 | 19 | `index.html`, `studio.html`, `booking.html` implement the three GradStudio main-flow screens in order (`index.html` → `studio.html` via `a[href="studio.html"]` at `index.html:87` → `booking.html` via GET `<form method="get" action="booking.html">` at `studio.html:43` → `index.html` via `booking.html:11,38,42`). Together they deliver all features of the brief's three screens (`docs/gradstudio/GradStudio-final-project-brief.pdf`) and fix all 11 *Fix these* items; design choices and differences are documented in `PROTOTYPE.md` §3–§4. |
| 2. Responsive at 360, 768 and 1280 px | 25 | 24 | Nine full-page screenshots with JS disabled in `screenshots/<page>-<width>.png` (`index`, `studio`, `booking` × `360`, `768`, `1280`), regenerated on 2026-11-10 after commit `701e1c2`. Measurements in `checks/browser-results.json` (matching final `styles.css` SHA-256 `5396505b...`) and manual DevTools checks confirm `scrollWidth === clientWidth`, `overflow: []`, no `overflow-x: hidden` in `styles.css`, standalone buttons/links ≥ 44 px tall at 360 px (`styles.css:28,32,43,71`), long Vietnamese text wrapping (`index.html:53`), and multi-column breakpoints at `768px` (`styles.css:131`) and `1024px` (`styles.css:142`). |
| 3. Semantic, valid HTML | 20 | 19 | 0 errors and 0 warnings across all three pages in W3C Nu HTML Checker (`checks/validator-index.png`, `checks/validator-studio.png`, `checks/validator-booking.png`, `checks/validator-index.txt`, and fallback JSON/TXT records `checks/validator-studio.txt`, `checks/validator-booking.txt`). Every page uses `<header>`, `<nav>`, `<main>`, `<footer>`, one `<h1>`, unskipped `<h1>`→`<h2>`→`<h3>` outline, `<a href>` / `<form action>` for navigation, `<button>` for actions, visible `<label for>` on all 14 form fields (`index.html:83`, `studio.html:38,45-56`), and descriptive `alt` on all 4 `<img>` elements (`index.html:30,42,49,55`). |
| 4. Design you can check | 10 | 9 | Shared plain CSS in `styles.css` with one spacing scale (`--space-1` to `--space-8`: 4, 8, 12, 16, 24, 32 px at `styles.css:3-4`), `body { font-size: 1rem }` (16 px at `styles.css:11`; `.eyebrow` uppercase labels use `.75rem` / 12 px at `styles.css:37`), measured text/button contrast ≥ 5.40:1 (`checks/browser-results.json`, `PROTOTYPE.md` §7.4), no CSS framework, and 0 `!important` declarations in `styles.css`. |
| 5. The brief and the rules file | 10 | 9 | `AGENTS.md` at repository root defines the stack, GradStudio scenario, semantic/responsive rules, and *never* list; `brief.md` records the actual chronological prompts given to the assistant, including mobile-first breakpoints, spacing scale, no JS/framework, semantic rules, relative links, and W3C/DevTools verification checks. |
| 6. AI-LOG.md | 10 | 9 | `AI-LOG.md` contains dated entries (`2026-11-02`, `2026-11-05`, `2026-11-08`, `2026-11-10`) with `Tool`, `Asked for`, `Kept`, `Changed`, `Rejected`, and `By hand`, documenting specific issues caught by checks (15 px scrollbar offset at 360/768/1280 px, Nu validator warning on `aria-label` in `booking.html:18` fixed with `<time datetime="2026-10-24">`, SHA-256 hash verification in `checks/validator-index.txt`, and regenerating the nine screenshots and `browser-results.json` after the `701e1c2` font fix). |
| 7. Commit history | 5 | 3 | First commit `ec8fbab` adds `AGENTS.md`, `3db2e0b` adds `docs/pa1/`, `75928f2` builds PA#2 Screen 1, `67a8dc4` implements the three GradStudio screens and shared CSS after the course-wide project switch, `eaa7fe3` updates `AI-LOG.md`, `ad03e69` (merged in `9cc16d0`) adds Member C's QA verification and W3C validator evidence, and `701e1c2` by Member B (`Vũ Lê Bá Phúc`) fixes Vietnamese heading font rendering in `styles.css`. Claiming 3/5 because `67a8dc4` combined the initial three GradStudio screens into one rework commit. |

## Team members and responsibilities

| Member | Full name | Student ID | Responsibility | Cross-review |
|---|---|---|---|---|
| A | Nguyễn Phạm Thái Tài | 24120434 | Services/chat screen (`index.html`), shared CSS (`styles.css`), integration | Admin screen (`studio.html`) |
| B | Vũ Lê Bá Phúc | 24120415 | Admin screen (`studio.html`), responsive design and typography fix (`701e1c2`) | Booking screen (`booking.html`) |
| C | Thái Hoàng | 24120316 | Booking screen (`booking.html`), accessibility and QA review (`ad03e69`) | Services/chat screen (`index.html`) |

## What we did not manage

- After the course switched PA#2 from our original PA#1 topic (CareerBlog) to GradStudio, the initial three GradStudio HTML pages and shared CSS were committed together in `67a8dc4` rather than in separate per-page commits (though all three members subsequently contributed commits across `67a8dc4`, `ad03e69`, and `701e1c2`).
- Although body text is `1rem` (16 px) across all three pages, the decorative uppercase `.eyebrow` labels (`styles.css:37`) use `0.75rem` (12 px).
- While `checks/validator-index.png`, `checks/validator-studio.png`, and `checks/validator-booking.png` record 0 errors and 0 warnings from manual File upload at `validator.w3.org/nu/`, the raw JSON/TXT files for `studio.html` and `booking.html` (`checks/validator-studio.json`, `checks/validator-booking.json`) come from the `validator.nu` fallback endpoint due to HTTP 403 rate-limiting on `validator.w3.org/nu/` during automated script execution.

## What we would do differently

We would split the GradStudio rework into separate commits per screen (`index.html`, `studio.html`, `booking.html`) and a dedicated responsive-pass commit with each team member committing their assigned screen and review notes under their own Git config.
