# GradStudio — PA2 responsive prototype

Open `index.html` directly in a browser. All pages, styles, fonts and illustrations work offline without a build step or JavaScript.

Flow: customer services/question → **Dành cho Admin: mở hội thoại của Linh** → Admin advice/agreed booking → **Tạo booking** → customer's appointment waiting for deposit.

The GET form opens an existing static page. It creates no record and makes no payment. Sending messages and paying the deposit are disabled with visible explanations.

## References and deadline

- `docs/gradstudio/`: supplied brief, source screenshots and provenance.
- `docs/pa1/`: team's original PA1 submission, preserved as history.
- The user's course announcement sets **November 11, 2026, 22:00 (Vietnam time)**. The local PDF rubric still describes the old PA1-based task and November 8; Docs/PA2_guide.md has been updated from the user's announcement. Obtain the updated rubric before final self-scoring.

## Review responsibilities

| Member | Main responsibility | Cross-review |
|---|---|---|
| A | Services/chat, shared CSS, integration, documents | Admin screen |
| B | Admin screen, responsive pass | Appointment screen |
| C | Appointment screen, quality evidence | Services/chat |

The initial implementation of all three pages and automated evidence are assistant-produced. This table allocates review responsibilities; it does not certify member authorship or completed independent review.

## Verification and remaining handoff

See `checks/README.md` for executed checks and limits. Screenshots are assistant-captured evidence, not observations attributed to students.

Before submission:

- Review the implementation, repeat relevant checks and record actual contributions.
- Fill real names/student IDs in the prototype and self-assessment. Review the AI-log proposal in chat and update `AI-LOG.md` yourself.
- Obtain the updated rubric and complete evidence-backed scores.
- Make focused commits for rules/references, each screen, responsive work, and final evidence. Preserve existing history and actual authorship. The assistant has not committed, pushed or changed Git settings.
- Zip the repository folder **including .git**, excluding node_modules. Do not use GitHub Download ZIP or git archive. Name it `<ID1>-<ID2>-<ID3>_<total>.zip`, IDs ascending. Test the extracted copy before Turn in.

No archive is produced while identities, updated scoring, AI log and team review are incomplete.

## Restoration note — 2026-11-05

The current branch had returned to the committed CareerBlog version. At the user's request, the earlier assistant-generated GradStudio source was restored, while retaining the merged history, old prompts and existing CareerBlog AI-log entry. The guide's A/B/C assignments are still review responsibilities; the restoration does not certify student authorship. Fresh browser and validator evidence accompanies the restored source.
