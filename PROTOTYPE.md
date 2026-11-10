# GradStudio — PA2 Responsive Prototype

**Course:** CSC13008

**Assignment:** PA#2 — Responsive Prototype

**Status:** Ready for submission (all three static HTML/CSS screens, QA evidence, and self-assessment completed)
**Submission deadline:** November 11, 2026, 22:00

## 1. Team members and responsibilities

| Full name | Student ID | Responsibility | Cross-review |
|---|---|---|---|
| Nguyễn Phạm Thái Tài | 24120434 | Services/chat screen, shared CSS, integration | Admin screen |
| Vũ Lê Bá Phúc | 24120415 | Admin screen, responsive layout | Booking screen |
| Thái Hoàng | 24120316 | Booking screen, accessibility, QA and evidence review | Services/chat screen |

The initial implementation of the three HTML pages and automated evidence was generated with AI assistance on November 5, 2026, as disclosed in `AI-LOG.md`. Member C subsequently carried out documented manual QA and W3C validation (`ad03e69`), Member B fixed Vietnamese heading typography in `styles.css` (`701e1c2`), and all nine responsive screenshots and browser measurements were regenerated against the final CSS on November 10, 2026.

## 2. How to open the prototype

1. Download or clone the repository.
2. Open `index.html` directly in a browser.
3. Navigate between the pages using the provided links.
4. Use the Admin screen's GET form to navigate to the static booking screen.

The prototype works locally using `file://`.

No build process, development server, JavaScript, package installation, CSS framework, web font, or network connection is required.

The prototype demonstrates the intended UI and user flow. It does not persist records, perform live availability checks, or process payments.

## 3. Prototype screens

| HTML file | Reference | User and state | Navigation |
|---|---|---|---|
| `index.html` | Brief section 5, screen 1; `docs/gradstudio/screen1-reference.png` | Customer Linh views three services and asks about 09:00. The studio will check availability. | Booking links open `booking.html`; Admin conversation link opens `studio.html`. |
| `studio.html` | Brief section 5, screen 2; `docs/gradstudio/screen2-reference.png` | Admin Thảo reviews Linh's conversation. The team agrees on the later schedule, with shooting at 14:00 and the conversation marked Đã chốt lịch. | Links return to `index.html`; the GET form opens `booking.html`. |
| `booking.html` | Brief section 5, screen 3; `docs/gradstudio/screen3-reference.png` | Linh reviews booking GS-1024, with status Đã thống nhất lịch · Chờ cọc 30%. The slot has not been reserved. | Return links navigate to `index.html`. |

### Consistent business scenario

The prototype uses the following scenario across all three screens:

- Customer: Linh.
- Admin: Thảo.
- Makeup artist: Mai.
- Photographer: Tuấn.
- Room: B.
- Date: Saturday, October 24, 2026.
- Original requested time: 09:00, unavailable because Mai is busy.
- Makeup: 13:00–14:00.
- Photography: 14:00–16:00.
- Package: Premium graduation, 2-hour shooting session and 30 edited photographs.
- Total: 1,800,000 VND.
- Deposit (30%): 540,000 VND.
- Remaining balance: 1,260,000 VND.
- Booking reference: GS-1024.

Agreement on the schedule does not mean the reservation is confirmed. Successful deposit payment and a resource availability re-check are required before holding the slot.

## 4. Your design choices (and changes since PA1)

The updated PA#2 rubric and GradStudio brief (*"PA#2: your team decides the design, and may use React"*) state that each team chooses the layout, content, colours, and file names of its three pages—either as static HTML and CSS or with React—provided the pages deliver the features of the brief's three screens and eliminate every problem on the *Fix these* list.

Our team chose to build the pages as static HTML and plain CSS (`index.html`, `studio.html`, `booking.html`, `styles.css`) that work directly from the folder with JavaScript disabled. Previous PA1 documents (`docs/pa1/`) are preserved for historical context.

Key design choices compared with the brief's reference screens (`docs/gradstudio/`):

- **Editorial warm palette and typography:** Uses `#FAF7F1` paper background, `#FFFDF9` cards, `#29251F` ink text, and `#77521F` bronze accent with `Cambria, Georgia, 'Times New Roman', serif` headings and `Arial, Helvetica, sans-serif` body text for clear Vietnamese diacritic rendering and contrast ≥ 5.40:1.
- **Custom SVG illustrations and initials:** Replaces identifiable photos of real people with local vector artwork (`assets/graduation.svg`, `assets/yearbook.svg`, `assets/portrait.svg`) and initial badges (`L`, `T`).
- **In-flow chat and full-height forms:** Places the customer chat (`index.html`) and Admin chat + `Booking mới` form (`studio.html`) in the normal document flow so nothing floats over content or gets clipped inside an internal scroll box at 360, 768, or 1280 px.
- **Readable resource schedule:** Displays full staff and room availability in text cards (`studio.html`) rather than truncated calendar bars (`Linh · yê...`), explaining the 09:00 conflict in text (`Mai có lịch 08:00–12:00`).

The updated PA#2 responsive prototype rubric and GradStudio final project brief, with the November 11, 2026, 22:00 submission deadline, are used for this submission.

### Required corrections — Fix these checklist

| Required correction | Implementation and rationale |
|---|---|
| Unclear rights to photographs | Original local SVG still-life illustrations and initials replace identifiable photographs. |
| Demo-only controls | Removed screen-number, reset, fake response, and simulated payment controls. |
| Actions without implemented destinations | Unavailable message and payment actions are disabled with visible explanations. |
| Inconsistent page states | Each page represents one fixed stage of Linh's booking journey. |
| Clipped chat and form content | Natural document height replaces fixed-height scrolling regions. |
| Clipped resource labels | Full resource descriptions remain visible and explain the scheduling conflict. |
| Chat obscures screen 1 | Chat is placed in the normal document flow and stacks on narrow screens. |
| Premature reservation | A confirmed conversation does not reserve a slot without successful payment and resource re-check. |
| Inconsistent status labels | Conversation and booking statuses follow the scenario defined in the project brief. |
| Dead-end navigation | Unavailable destinations are removed or presented as noninteractive states. Implemented links target existing pages. |
| Inconsistent scenario details | Customer, staff, room, date, time, package, deposit, and booking reference are consistent across the screens. |

Additional implementation decisions:

- System fonts and local SVG assets are used for offline compatibility.
- Read-only form fields avoid implying that editing data changes the static booking.
- Responsive layouts use CSS Grid and Flexbox.
- Long Vietnamese text is allowed to wrap naturally.
- The originally requested 09:00 slot is crossed out in the booking timeline.
- The calendar highlights October 24.

## 5. Features not implemented

The following features are outside the current static prototype:

- Sending or receiving live chat messages.
- Switching between actual conversation records.
- Changing or saving booking information.
- Live resource availability and conflict detection.
- Database-backed booking creation.
- Authentication and authorization.
- Real payment processing.
- Staff assignment and reminders.
- Balance payment, photograph selection, editing, and delivery.
- Booking cancellation.

The message controls and deposit payment button are visibly disabled where appropriate.

The GET form in `studio.html` only demonstrates navigation to Linh's static booking page. It does not create or update a reservation.

## 6. CSS and responsive implementation

### Design system

- CSS approach: local Vanilla CSS in `styles.css`.
- Spacing scale: 4, 8, 12, 16, 24, and 32 px.
- Responsive breakpoints: 768 px and 1024 px.
- Base body font size: 16 px.
- Auxiliary `.eyebrow` labels: 12 px.
- Font families: Arial/Helvetica for body text and Cambria with Georgia and Times New Roman fallbacks for headings, the GradStudio wordmark, and selected customer-facing emphasis. Heading letter spacing remains normal for Vietnamese readability.
- No `!important` declarations detected.
- No external CSS framework or script tags detected in the three HTML files.

### Main colors

| Token | Color |
|---|---|
| Paper | `#FAF7F1` |
| Card | `#FFFDF9` |
| Ink | `#29251F` |
| Muted text | `#635B50` |
| Accent | `#77521F` |

### Layout behavior

The base layout targets narrow screens first.

At 768 px, selected services, chat, and appointment layouts can use multiple columns. At 1024 px, the Admin layout expands to its desktop regions.

Shared CSS utilities are used across all three pages, with `home-*`, `studio-*`, and `booking-*` prefixes for page-specific styles.

## 7. QA verification

### 7.1 Responsive testing

The following viewport widths were tested:

| Page | 360 px | 768 px | 1280 px |
|---|---|---|---|
| `index.html` | Checked | Checked | Checked |
| `studio.html` | Checked | Checked | Checked |
| `booking.html` | Checked | Checked | Checked |

All nine screenshot files are stored in `screenshots/` and were regenerated on November 10, 2026 (`Chrome/157.0.8103.38`, JavaScript disabled) after commit `701e1c2` so that both `screenshots/*.png` and `checks/browser-results.json` match the exact final `styles.css` hash (`5396505b30a92df80d256309093fb8196948b5c95db9822f5e9097e3cad2052c`).

Browser Console and CDP checks at all tested viewport widths reported zero horizontal overflow (`scrollWidth === clientWidth`) and zero clipped regions.

### 7.2 HTML validation

| Page | Errors | Warnings | Result |
|---|---|---|---|
| `index.html` | 0 | 0 | Pass |
| `studio.html` | 0 | 0 | Pass |
| `booking.html` | 0 | 0 | Pass |

Validation evidence is stored in `checks/`:

- `checks/validator-index.png`, `checks/validator-studio.png`, and `checks/validator-booking.png`: W3C Nu HTML Checker (`https://validator.w3.org/nu/`) File upload screenshots captured by Member C on November 8, 2026, showing 0 errors and 0 warnings for all three pages.
- `checks/validator-index.txt`: Manual W3C Nu validation summary matching the LF SHA-256 hash (`0387a87c61f5dae30493499f66621ca761c59e0d1572cab55a683ca0329728b3`) of `index.html`. (The earlier `validator-index.json` hash `aa5cd9b9...` corresponds to the exact same `index.html` content with Windows CRLF line endings.)
- `checks/validator-studio.txt` / `.json` and `checks/validator-booking.txt` / `.json`: Automated multipart File upload records matching the SHA-256 hashes of `studio.html` and `booking.html` (0 errors, 0 warnings).

### 7.3 Semantic HTML and accessibility

The following checks were completed for the three screens:

- Semantic landmarks, including `header`, `nav`, `main`, and `footer`.
- One main H1 heading per page and appropriate heading hierarchy.
- Accessible names and form labels.
- Image alternative-text checks.
- Selected keyboard interactions using Tab, Shift+Tab, and Enter.
- Disabled controls and explanations for unavailable actions.
- Selected interactive targets at 360 px, meeting the 44 px minimum-height check.

These are documented manual checks, not a complete WCAG accessibility audit.

### 7.4 Typography and contrast

- Base body typography was checked at 16 px.
- Smaller paragraph labels were identified as `.eyebrow` elements.
- Selected text and link contrast ratios were measured.

Examples from `index.html`:

| Element | Contrast ratio | Requirement | Result |
|---|---:|---:|---|
| Eyebrow label | 6.52:1 | ≥ 4.5:1 | Pass |
| Main descriptive text | 6.24:1 | ≥ 4.5:1 | Pass |
| Admin navigation link | 6.86:1 | ≥ 4.5:1 | Pass |

The values above represent tested examples rather than a measurement of every text element.

### 7.5 CSS checks

Manual inspection confirmed:

- The agreed spacing tokens are declared and used.
- Media queries use 768 px and 1024 px breakpoints.
- No `!important` occurrence was found in `styles.css`.
- The three HTML files reference the shared `styles.css`.
- No external CSS framework dependency was detected in the HTML files.

## 8. Evidence files

### Screenshots

Nine responsive screenshots are stored in `screenshots/`:

- `index-360.png`, `index-768.png`, `index-1280.png`
- `studio-360.png`, `studio-768.png`, `studio-1280.png`
- `booking-360.png`, `booking-768.png`, `booking-1280.png`

### Validation and automated checks

The `checks/` directory contains validator evidence, existing automated check artifacts, and their documentation.

Available validation evidence includes `validator-index`, `validator-studio`, and `validator-booking` records.

See `checks/README.md` for details, source attribution, and limitations of the automated evidence.

## 9. Source provenance and AI usage

See `docs/gradstudio/SOURCES.md` for reference provenance.

The reference screenshots are documentation, not visual assets embedded in the website.

The original local SVG illustrations are:

- `assets/graduation.svg`
- `assets/yearbook.svg`
- `assets/portrait.svg`

They were generated with assistant assistance on November 5, 2026 and do not represent identifiable real people.

The review and non-Linh conversations are fictional prototype data.

AI-assisted implementation and automated checks are disclosed in `AI-LOG.md`. Member C's subsequent manual QA and evidence verification are recorded separately in the November 8 entry.

## 10. Submission checklist

- Team identities and responsibilities recorded for all three members (`24120316`, `24120415`, `24120434`).
- All three static screens (`index.html`, `studio.html`, `booking.html`) and `styles.css` verified at 360, 768, and 1280 px with JavaScript disabled.
- Nine full-page screenshots stored in `screenshots/` and W3C Nu HTML validation evidence stored in `checks/`.
- QA branch (`tasks/qa-pa2`, commit `ad03e69`) merged into `main` (`9cc16d0`).
- Self-assessment completed in `SELF_ASSESSMENT_REPORT.md` claiming **92 / 100**.
- Final submission archive name: `24120316-24120415-24120434_92.zip` (containing the repository folder and `.git`, excluding `node_modules`).