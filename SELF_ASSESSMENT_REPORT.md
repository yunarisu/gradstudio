# Self-assessment — PA2 GradStudio

**Status:** Draft — pending team review and final submission.

## 1. Team members

| Member | Full name | Student ID | Responsibility |
|---|---|---|---|
| A | Nguyễn Phạm Thái Tài | 24120434 | Services/chat screen, shared CSS, integration |
| B | Vũ Lê Bá Phúc | 24120415 | Admin screen, responsive design |
| C | Thái Hoàng | 24120316 | Booking screen, accessibility and QA review |

**Total claimed score:** Pending final team review / 100.

This report uses the GradStudio PA2 rubric with the submission deadline of November 11, 2026. The technical results below distinguish verified checks from outstanding team responsibilities.

## 2. Self-assessment and evidence

| Assessment area | Status | Evidence and observations |
|---|---|---|
| Three linked GradStudio screens | Verified in tested flows | `index.html`, `studio.html`, and `booking.html`. Relative navigation and the Studio GET form were tested with JavaScript disabled. |
| Responsive layout | Verified at required widths | Nine screenshots in `screenshots/` covering all three pages at 360, 768, and 1280 px. Browser checks reported no horizontal overflow at these widths. |
| Semantic and valid HTML | Verified in targeted checks | All three HTML files returned zero validation errors and warnings. Landmark counts, heading structures, labels, and accessible names were checked. |
| Accessibility and keyboard navigation | Verified in tested interactions | Selected navigation links, form fields, and buttons were inspected. Keyboard interactions and mobile touch-target heights were checked. This does not constitute a complete accessibility audit. |
| Checkable design | Verified in targeted checks | Shared spacing scale of 4/8/12/16/24/32 px; media queries at 768 and 1024 px; body text at 16 px; no `!important` found. Sampled contrast ratios exceeded 4.5:1. |
| Brief and project rules | Pending final document review | `brief.md`, `AGENTS.md`, `README.md`, and `PROTOTYPE.md` are present. Consistency with all final requirements still requires team review. |
| AI usage declaration | Updated; pending team approval | `AI-LOG.md` records earlier assistant-produced implementation and automated testing, plus the November 8 manual QA and evidence verification entry. |
| Git history and collaboration | Partially verified | Repository `yunarisu/pa2-web` has implementation commits and merged pull requests. Member C is working on branch `tasks/qa-pa2`; final QA commit and pull request remain pending. |

## 3. QA verification summary

### Responsive

- Tested viewports: 360 px, 768 px, and 1280 px.
- Pages: `index.html`, `studio.html`, and `booking.html`.
- Nine screenshot files are available in `screenshots/`.
- Tested viewports reported no horizontal overflow.
- Selected interactive controls at the mobile width met the 44 px minimum-height check.

### HTML validation and accessibility

- `index.html`: 0 errors, 0 warnings; revalidated after detecting a mismatch between the current file hash and older validation evidence.
- `studio.html`: 0 errors, 0 warnings; file hash matched the previously validated version.
- `booking.html`: 0 errors, 0 warnings; file hash matched the previously validated version.
- Checked semantic landmarks, heading levels, form labels, accessible names, and selected keyboard interactions.
- Validator evidence is available in `checks/`.

### CSS and visual design

- Consistent spacing tokens: 4, 8, 12, 16, 24, and 32 px.
- Responsive breakpoints: 768 px and 1024 px.
- Body text size: 16 px in the inspected pages.
- `.eyebrow` labels use 12 px and remain a typography consideration.
- Sampled text/link contrast ratios met the 4.5:1 threshold.
- No `!important` declarations were found in `styles.css`.
- All three pages reference the shared `styles.css`.

## 4. What we did not manage

- Final names and student IDs of members A and B are not yet available.
- Independent cross-review sign-off from every team member has not been confirmed.
- Full visual inspection and complete accessibility auditing of every page element have not been documented.
- Final AI-LOG approval by the team is pending.
- The QA branch has not yet been committed and merged.
- The final submission archive and grading claim have not yet been finalized.

Initial implementation and some automated testing/evidence were assistant-produced, as disclosed in `AI-LOG.md`. The subsequent manual checks are separately recorded and must not be presented as independent authorship of the original code.

## 5. What we would do differently

We would confirm the assignment version and final rubric before implementation, maintain the AI usage log throughout development, coordinate cross-review earlier, and synchronize validation evidence with the exact committed HTML version. We would also perform a final visual and accessibility review before packaging the submission.