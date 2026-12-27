# GradStudio — PA#5 Harness

## 1. Team

| Member | PA#2 | PA#3 | PA#4 | PA#5 responsibility | Evidence |
| --- | --- | --- | --- | --- | --- |
| Nguyễn Phạm Thái Tài (24120434) | Services/chat screen, shared CSS and integration. | React shell, catalogue/auth and customer flows, routing and CI integration. | PostgreSQL/server foundation, auth and owned APIs, CI, client payment-return/session updates, fresh-seed fix and final verification/docs. | Owns `AGENTS.md`, HARNESS sections 3–4 and final merge, clean-clone gates, final report and submission. | [`PROTOTYPE.md`](PROTOTYPE.md), [`AI-LOG.md`](AI-LOG.md), [`BACKEND.md`](BACKEND.md), PA#5 team task brief in shared Drive. |
| Vũ Lê Bá Phúc (24120415) | Admin screen and responsive pass. | API contracts, mock integration and Admin conversation/booking flow. | Scheduling, availability, proposals, booking lifecycle and contracts; initial `BACKEND.md` work. | Owns HARNESS sections 1, 5 and 7, including incident evidence and the cross-review with section 4. | [`PROTOTYPE.md`](PROTOTYPE.md), [`AI-LOG.md`](AI-LOG.md), [`SELF_ASSESSMENT_REPORT.md`](SELF_ASSESSMENT_REPORT.md), PA#5 team task brief in shared Drive. |
| Thái Hoàng (24120316) | Booking screen, accessibility, QA and evidence review. | Payment/contracts, Staff jobs, Customer gallery and delivery flows. | Payment gateway, secure uploads, jobs/gallery/delivery and regression/verification evidence. | Owns HARNESS sections 2 and 6, CI screenshot, gate history, secret scan and draft self-assessment. | [`PROTOTYPE.md`](PROTOTYPE.md), [`AI-LOG.md`](AI-LOG.md), [`BACKEND.md`](BACKEND.md), PA#5 team task brief in shared Drive. |

PA#5 entries describe assigned responsibilities, not completed work or proof of authorship. The PA#2–PA#4 summaries follow the team tables and dated records in the linked project documents.

## 5. Self-review: incidents and fixes

These entries describe historical findings from PA#3 and PA#4. Commit contents and recorded checks were inspected in Git; this documentation update did not rerun those checks.

1. **PA#3 form errors, touch target and HTML semantics — `a80487f` (2026-12-01).** The earlier UI did not consistently map API field errors to their inputs, the standalone booking link on the Admin list was below the 44 px target, and gallery preview cards used article semantics without headings. The `Forms` and `ResponsiveSemantics` suites in `checks/pa3-integration-check.mjs` and the W3C Nu run exposed these issues; `a80487f` added inline error mapping/ARIA state, raised the link target, and changed preview cards to figures. The later PA#3 rules update `e31d8be` records the corresponding requirements for rendered field errors, valid `aria-describedby` references, mobile targets and HTML semantics (AGENTS timeline, section 4).

2. **PA#3 Biome dependency autofix risk — `2fde9e9` (2026-11-30).** Biome's `useExhaustiveDependencies` suggestions were not safe to apply mechanically: changing route dependencies could break focus/scroll resets, while adding an unmemoized media callback could repeat image fetches. The team reviewed all lint diagnostics, rejected those autofixes, and used narrowly scoped `biome-ignore` comments with explanations; the behavior stayed covered by the recorded Firefox integration checks. No global suppression or new broad rule was needed; the rationale is recorded in [`AI-LOG.md`](AI-LOG.md) under the PA#3 CI tooling entry and must also be explained in section 2's gate notes.

3. **PA#4 tests racing on one PostgreSQL database — `6e3f599` (2026-12-18).** After a second test file was added, parallel `node --test` workers both reset the same database; the recorded run had intermittent unique-key and foreign-key failures (5 of 12 tests failed). The fix serialized the test files with `--test-concurrency=1` in `server/package.json`; it did not change assertions. The deterministic command is the rule in `server/package.json` and is documented in `AGENTS.md`'s server test command (section 4 timeline records `2b1e509`).

4. **PA#4 fresh-seed counter names differed from the seed — `08d2a8b` → `260f9f9` (2026-12-21).** The red regression test ran `runSeed()` and expected the first conversation, messages and proposal to be `conv-1024`, `msg-1`/`msg-2` and `prop-1`; implementation counter keys instead used `conversation`, `message` and `proposal`, unlike seed keys `conv`, `msg` and `prop`. `260f9f9` corrected the service keys, leaving the fixture and test intact. No additional rule was required: the existing PA#4 rule in `AGENTS.md` (introduced by `2b1e509`) says not to edit tests, contracts or seed data to make a failing test pass; the service was corrected instead (section 4 timeline).

5. **PA#4 ambiguous payment reconciliation allowed unsafe retries — `a86363a` → `32835cd` (2026-12-20).** The reconciliation regression suite covered verified success with incomplete settlement evidence, resource conflicts, replay and retry behavior. The payment service needed to hold a charge for reconciliation instead of allowing a new attempt that could charge again. `32835cd` checks historical unresolved holds under the booking lock before allocating another attempt; the tests remain the evidence for the edge cases. No separate AGENTS rule was added for this state: the existing PA#4 rule from `2b1e509` already requires server-side gateway verification and rejects trusting unsigned/client-supplied payment results (section 4 timeline).

The three PA#4 links to section 4 are intentional cross-references: `2b1e509` records the policy against changing tests/seed to hide a defect and the server-side payment trust boundary; `6e3f599` records the concrete serialized runner command. Section 4's author should preserve these commit/date mappings when completing the AGENTS timeline.

## 7. What we would change

In the next project, the first gate I would establish is a clean-database integration suite that runs the same command locally and in CI, starts from the real seed, and serializes tests that share a database. GradStudio exposed both runner races and seed/service counter drift; a repeatable fresh-seed gate would catch those failures before implementation is merged.
