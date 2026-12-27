# Self-assessment — PA#5 (Harness and AI dossier)

Submitted by:
- 24120316 — Thái Hoàng
- 24120415 — Vũ Lê Bá Phúc
- 24120434 — Nguyễn Phạm Thái Tài

Total I claim: 93 / 100

| Criterion | Max | I claim | Evidence |
|---|---:|---:|---|
| 1. The rules file and how it changed | 15 | 14 | `AGENTS.md` is concise, written in English, and synced with `HARNESS.md` Section 3 and `.github/workflows/ci.yml` (`client/` = `npm ci`, `server/` = `npm ci --ignore-scripts`). `HARNESS.md` Section 4 tracks all 7 revisions from PA#2 (`ec8fbab`) through PA#5, with rules explicitly traced to incidents and `AI-LOG.md` (`e31d8be` from `a80487f`; `2b1e509` from PA#4 TDD/security policy; PA#5 additions from `6e3f599`, `260f9f9`, and `5d01f41`). Claiming 14/15 because the `client/` install-command drift persisted from PA#4 until synchronized in PA#5. |
| 2. Gates that run and can fail | 25 | 24 | Client and server format, lint, and test gates all pass in a fresh clone (`checks/gates-final.txt`: client `format:check` 49 files, `lint` 53 files, `test:ci` 11/11, `build` 149 ms; server `format:check` 53 files, `lint` 53 files, `npm test` 317/317 in 77.8 s on PostgreSQL 17 `gradstudio_test`). CI runs the identical commands (`.github/workflows/ci.yml`). `checks/ci-runs.png` and `checks/ci-runs-page-2.png` show PA#3 CI #1 red → #2 green and PA#4 CI #20 red → #21 green. `HARNESS.md` Section 2 lists a red run/commit or negative control for every gate (`checks/pa5-server-gate-evidence.txt`, `e87f3bf`) and explains justified changes (`5d01f41`, `6e3f599`, `b8a439d`, `2fde9e9`). Claiming 24/25 because server linter had no historical red run (covered via PA#5 isolated negative control) and `contract-check.mjs` runs locally rather than in CI. |
| 3. Self-review: what the harness caught | 25 | 24 | `HARNESS.md` Section 5 documents 5 verified incidents across PA#3 and PA#4 (`a80487f`, `2fde9e9`, `6e3f599`, `08d2a8b` → `260f9f9`, `a86363a` → `32835cd`). Each states what went wrong, which check caught it (multiple automated: `pa3-integration-check.mjs`/W3C Nu, Biome, `node --test`, red regression tests), the verified fix commit (`git show`), and the resulting rule or rationale linking to Section 4. Claiming 24/25 as an honest calibration margin. |
| 4. `AI-LOG.md` for the whole project | 20 | 18 | Single root `AI-LOG.md` spans PA#2–PA#5. PA#2–PA#4 entries (lines 1–715) are preserved byte-for-byte against `b8103fa:AI-LOG.md`. Concrete `Changed`/`Rejected`/`By hand` lines map to verifiable commits across all milestones, and all three members have dated PA#5 entries (`## PA#5` ordered chronologically). Claiming 18/20 because PA#4's bundled commit `485e771` lacks a contemporaneous log entry and Phúc's PA#5 commit `8bbac65` removed the `By hand:` line from his entry. |
| 5. Human gates | 10 | 10 | `HARNESS.md` Section 6 lists 5 concrete GradStudio human gates (PostgreSQL reset/seed, PR merges into `main`, real SMTP reminders, 2C2P sandbox checkout/3DS OTP, secret handling) with named owners and repository records. It highlights Tài's `Tool: none` manual browser walkthrough (`AI-LOG.md`, 2026-12-22), adds `marking.env` to root `.gitignore` (`e6b9fe4`), records Hoàng's redacted Gitleaks audit (`54c23fd`, `checks/pa5-secret-audit.txt`), and confirms the current repository state (`142` commits) has empty sensitive-path history and placeholder-only `server/.env.example` (16 vars). |
| 6. Commit history of the harness | 5 | 3 | PA#5 commits separate each harness artifact (`e87f3bf`, `e6b9fe4`, `54c23fd`, `4ff2306`, `0596b7a`, `7efce9d`, plus separate PA#5 commits for `AGENTS.md`, `HARNESS.md`, `checks/gates-final.txt`, `SELF_ASSESSMENT_REPORT.md`, and `AI-LOG.md`), and `.git/` is retained in the submission zip. Claiming 3/5 because earlier PA#2–PA#4 harness edits were occasionally mixed with feature/doc commits and GitHub handles (`yunarisu`, `Nick16606`) were used instead of full legal names. |

## Team members and responsibilities

| Member | Student ID | Primary PA#5 Ownership | Key artifacts / commits |
| --- | --- | --- | --- |
| Nguyễn Phạm Thái Tài | 24120434 | `AGENTS.md` sync and incident-traced rules, `HARNESS.md` Sections 3–4 and final assembly, clean-clone verification (`checks/gates-final.txt`), `SELF_ASSESSMENT_REPORT.md`, `AI-LOG.md` PA#5 entry and chronological ordering cleanup, final tag and submission zip | `AGENTS.md`, `HARNESS.md`, `checks/gates-final.txt`, `SELF_ASSESSMENT_REPORT.md`, `AI-LOG.md` |
| Vũ Lê Bá Phúc | 24120415 | `HARNESS.md` Sections 1, 5, and 7 (incident verification via `git show` and cross-references to Section 4) and PA#5 `AI-LOG.md` entry | `0596b7a`, `7efce9d`, `8bbac65` (PR #31 `e81fddf`) |
| Thái Hoàng | 24120316 | `HARNESS.md` Sections 2 and 6 drafts, CI screenshots, server formatter/linter negative controls, `marking.env` ignore rule, redacted Gitleaks secret audit, and PA#5 `AI-LOG.md` entries | `e87f3bf`, `e6b9fe4`, `54c23fd`, `4ff2306` (PR #30 `8e3c349`) |

## What we did not manage

- **Offline `contract-check.mjs` re-run skipped in PA#5:** Live verification of `09-payments.md` requires authorized 2C2P sandbox credentials kept in external `marking.env` outside Git. All 15/15 contract files (51/51 examples) passed at PA#4 (`b8103fa`), and no application, test, seed, or contract files changed afterwards.
- **No historical server lint failure:** Server linting passed throughout PA#4 CI; its ability to fail is demonstrated by an isolated PA#5 negative control (`checks/pa5-server-gate-evidence.txt`, `e87f3bf`) rather than a historical defect.
- **Local shell env export needed for server tests:** Five payment/gallery test files read `process.env.DATABASE_URL` at module load before `dotenv` runs inside `env.js`. We documented `set -a && . ./.env && set +a && npm test` in `HARNESS.md` Section 3 rather than altering existing test files in PA#5.
- **Prior log and commit-history limitations:** PA#4's `485e771` bundled scheduling changes without a contemporaneous log entry, Phúc's PA#5 commit `8bbac65` omitted the `By hand:` template field, and earlier commits used GitHub handles (`yunarisu`, `Nick16606`) instead of full legal names.
- **Gitleaks binary availability in clean-clone environment:** Hoàng's redacted Gitleaks 8.30.1 scan (`checks/pa5-secret-audit.txt`) exited `1` on two synthetic test-fixture matches in `.stage8c-restart.sh` from a non-submitted local ref (0 genuine secrets). Re-verification on the current repository (`142` reachable commits at `e81fddf`) confirmed zero sensitive-path history entries and zero tracked secret files.
