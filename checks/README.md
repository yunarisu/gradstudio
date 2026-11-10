# Verification evidence — 2026-11-05

All evidence here was produced by the assistant. It is not independent student testing or completed A/B/C cross-review. The pages remain a static PA2 prototype.

## Browser checks actually run

Edge **156.0.4314.58**, isolated headless profile, direct **file:** URLs, JavaScript disabled through CDP. See `browser-results.json` for source SHA-256 hashes, timestamp, measured values and accessibility-tree observations.

| Page | 360 px | 768 px | 1280 px |
|---|---|---|---|
| index.html | Passed | Passed | Passed |
| studio.html | Passed | Passed | Passed |
| booking.html | Passed | Passed | Passed |

At each width:

- Document clientWidth and scrollWidth equal the requested width; no elements extend past either edge. No clipped internal vertical scroll regions were detected.
- Images load, every link and form destination is an existing relative file, fields have labels, images have alt, and each page has landmarks, one h1 and no skipped heading levels.
- Body text is 16 px. At 360 px the smallest button/stand-alone link is **44 px** high. Measured text/background pairs have minimum contrast **5.40:1**, including the disabled buttons.
- Full-page screenshots saved as `../screenshots/<page>-<width>.png`; all nine layouts were visually inspected by the assistant. This review does not replace a student's check.

Actual native pointer interactions also passed: the role-labelled customer-to-Admin link; Admin's GET form to Linh's GS-1024 appointment with the deposit button disabled; clicking the customer/package labels to focus their read-only fields. A keyboard smoke check verified that the first Tab focuses a real link with a visible focus indicator on each page. Accessibility roles and names were obtained with Edge's full accessibility-tree API, **not by a student using the DevTools Accessibility pane**. A comprehensive manual keyboard/screen-reader review remains for the team.

## HTML validator

| HTML | Errors | Warnings | Service | Evidence |
|---|---:|---:|---|---|
| index.html | 0 | 0 | validator.w3.org/nu | validator-index.png / .txt / .json |
| studio.html | 0 | 0 | validator.w3.org/nu (PNG) & validator.nu fallback (TXT/JSON) | validator-studio.png / .txt / .json |
| booking.html | 0 | 0 | validator.w3.org/nu (PNG) & validator.nu fallback (TXT/JSON) | validator-booking.png / .txt / .json |

On November 5, 2026, automated **multipart File upload** checked `index.html` at `https://validator.w3.org/nu/` (0 errors, 0 warnings) and `studio.html` / `booking.html` at `https://validator.nu/` after `validator.w3.org/nu/` returned HTTP 403. On November 8, 2026 (commit `ad03e69`), Member C manually uploaded all three files to `https://validator.w3.org/nu/`, saved the screenshot results in `validator-index.png`, `validator-studio.png`, and `validator-booking.png` (all showing 0 errors and 0 warnings), and updated `validator-index.txt` with the LF SHA-256 hash (`0387a87c61f5dae30493499f66621ca761c59e0d1572cab55a683ca0329728b3`). Note that the hashes recorded in `browser-results.json` and `validator-index.json` for `index.html` (`aa5cd9b9...`) and `styles.css` (`ef078053...`) are the Windows CRLF equivalents of the exact same unchanged files (`0387a87c...` and `03eb8630...` in LF).

The first booking upload warned about aria-label on a list item. The assistant removed that label, used a semantic time element, reran that file, and got zero warnings. The final HTML hashes match the current files. Earlier failed upload attempts are not presented as successful evidence.

## Other checks and limits

- Confirmed the nine PNG widths, browser/validator source hashes and Python QA-script syntax. `git diff --check` passed.
- No JS/dependencies are loaded by the product. QA scripts are separate tools; they are not included in the pages.
- Original PA1 files, existing history, AI-LOG.md and supplied assignment PDFs are preserved; the separate local guide has already been updated at the user's request. No commit, staging, push, Git configuration change, deployment, archive or submission was performed.
- Team names/IDs, updated rubric, actual scores, AI-log approval and independent cross-review remain pending. Do not claim submission readiness yet.

## Reproduce the assistant checks

`browser-check.cjs` uses Node 22+ built-ins and an **isolated** headless Edge CDP instance on localhost port 9234. Launch Edge with a separate temporary user-data-dir, --headless=new and --remote-debugging-port=9234; then run `node checks/browser-check.cjs` from the repository. It captures nine images and rewrites browser-results.json. Close that isolated browser afterward; never attach these checks to a personal browsing profile.

Run `python -X utf8 checks/validate-html.py` for the requested W3C URL. If that site is inaccessible, `python -X utf8 checks/validate-html.py --endpoint "https://validator.nu/?out=json"` reproduces the explicitly labelled fallback results. Each run sends only the selected prototype HTML files and overwrites their validator evidence. Recheck after source changes.

## Team cross-review handoff

| Reviewer | Page | Required checks | Status |
|---|---|---|---|
| A | studio.html | Complete chat/form, 09:00 conflict, agreed 14:00, GET transition at all widths | Pending actual member review |
| B | booking.html | Times/prices/status, 24/10 week, struck-out 09:00, disabled deposit | Pending actual member review |
| C | index.html | Three services, unobscured chat, role-labelled link, no early slot promise | Pending actual member review |

Record the actual reviewer, date, width, issue/reproduction steps and retest result when performed. Assistant authorship must not be relabelled as an independent review.
