# GradStudio — PA2 responsive prototype

Open `index.html` directly in a browser. All pages, styles, fonts and illustrations work offline without a build step or JavaScript.

Flow: customer services/question → **Dành cho Admin: mở hội thoại của Linh** → Admin advice/agreed booking → **Tạo booking** → customer's appointment waiting for deposit.

The GET form opens an existing static page. It creates no record and makes no payment. Sending messages and paying the deposit are disabled with visible explanations.

## References and deadline

- `docs/gradstudio/`: supplied GradStudio final project brief, source screenshots, and provenance.
- `docs/pa1/`: team's original PA1 submission, preserved as history.
- Course announcements set **November 11, 2026, 22:00 (Vietnam time)** as the deadline and confirm that teams decide the layout, content, and colours of their three pages (as static HTML/CSS or React) while delivering the brief's features and resolving every item on the *Fix these* list. Our team built static HTML and plain CSS pages marked with JavaScript off.

## Team and responsibilities

| Member | Full name | Student ID | Main responsibility | Cross-review |
|---|---|---|---|---|
| A | Nguyễn Phạm Thái Tài | 24120434 | Services/chat (`index.html`), shared CSS, integration, documents | Admin screen (`studio.html`) |
| B | Vũ Lê Bá Phúc | 24120415 | Admin screen (`studio.html`), responsive pass | Appointment screen (`booking.html`) |
| C | Thái Hoàng | 24120316 | Appointment screen (`booking.html`), quality evidence | Services/chat (`index.html`) |

The initial implementation of all three pages and automated evidence was assistant-produced on November 5, 2026, followed by manual QA and W3C validation verification by Member C on November 8, 2026 (merged in PR #4, commit `9cc16d0`), and final report preparation on November 10, 2026.

## Verification and submission packaging

See `PROTOTYPE.md`, `SELF_ASSESSMENT_REPORT.md`, and `checks/README.md` for executed checks, evidence files, and limitations.

To package the final submission archive:

- Ensure all changes are committed on `main`.
- Zip the repository folder **including `.git`**, excluding `node_modules`. Do not use GitHub *Download ZIP* or `git archive`.
- Name the archive `24120316-24120415-24120434_92.zip` (student IDs in ascending order, matching the total claimed score of `92 / 100` in `SELF_ASSESSMENT_REPORT.md`).
- Test the extracted copy in a browser with JavaScript disabled before turning in.

## Restoration note — 2026-11-05

The current branch had returned to the committed CareerBlog version. At the user's request, the earlier assistant-generated GradStudio source was restored, while retaining the merged history, old prompts and existing CareerBlog AI-log entry. The guide's A/B/C assignments are still review responsibilities; the restoration does not certify student authorship. Fresh browser and validator evidence accompanies the restored source.
