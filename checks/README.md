# Verification evidence — updated 2026-11-10

This directory contains both automated browser/validator evidence and manual QA verification artifacts (`ad03e69` by Member C on November 8, 2026, and regenerated browser/screenshot evidence on November 10, 2026 after Member B's typography fix `701e1c2`).

## Browser checks and screenshots (regenerated 2026-11-10)

**Google Chrome for Testing 157.0.8103.38**, isolated headless profile, direct **file:** URLs, JavaScript disabled through CDP. After commit `701e1c2` updated the heading font stack (`Cambria, Georgia, 'Times New Roman', serif`) and heading letter-spacing in `styles.css`, `checks/browser-check.cjs` was re-executed to verify all nine page/width combinations and regenerate `browser-results.json` and all nine screenshots in `../screenshots/`.

Current source SHA-256 hashes recorded in `browser-results.json`:

- `index.html`: `0387a87c61f5dae30493499f66621ca761c59e0d1572cab55a683ca0329728b3`
- `studio.html`: `6c75fbe86716c996bfb146b421589f4e7bacec0d8781620bd226ea207fada672`
- `booking.html`: `58b8fdb17108ba624dbde32d6e455c86e1cc19bb023b12f01062a5decf53bb02`
- `styles.css`: `5396505b30a92df80d256309093fb8196948b5c95db9822f5e9097e3cad2052c`

| Page | 360 px | 768 px | 1280 px |
|---|---|---|---|
| index.html | Passed | Passed | Passed |
| studio.html | Passed | Passed | Passed |
| booking.html | Passed | Passed | Passed |

At each width:

- Document `clientWidth` and `scrollWidth` equal the requested width; no elements extend past either edge (`overflow: []`). No clipped internal vertical scroll regions were detected (`clippedRegions: []`).
- Images load, every link and form destination is an existing relative file, fields have labels, images have `alt`, and each page has `<header>`, `<nav>`, `<main>`, and `<footer>` landmarks, one `<h1>`, and no skipped heading levels.
- Body text is 16 px. At 360 px the smallest button/stand-alone link is **44 px** high. Measured text/background pairs have minimum contrast **5.40:1**, including the disabled buttons.
- Full-page screenshots saved as `../screenshots/<page>-<width>.png` match the current `styles.css` (`5396505b...`) and HTML files.

Actual native pointer and keyboard checks also passed in `browser-results.json`, complemented by Member C's manual DevTools inspection on November 8, 2026 (`ad03e69`):

- Role-labelled customer-to-Admin link (`index.html` → `studio.html`).
- Admin's GET form (`studio.html` → `booking.html`) showing Linh's GS-1024 appointment with the deposit button disabled.
- Clicking customer/package labels focuses their associated form controls.
- Keyboard navigation (`Tab`, `Shift+Tab`, `Enter`) and DevTools Accessibility inspection of landmarks, heading hierarchy, accessible names, and form labels.

## HTML validator

| HTML | Errors | Warnings | Service | Evidence |
|---|---:|---:|---|---|
| index.html | 0 | 0 | validator.w3.org/nu | validator-index.png / .txt / .json |
| studio.html | 0 | 0 | validator.w3.org/nu (PNG) & validator.nu fallback (TXT/JSON) | validator-studio.png / .txt / .json |
| booking.html | 0 | 0 | validator.w3.org/nu (PNG) & validator.nu fallback (TXT/JSON) | validator-booking.png / .txt / .json |

On November 5, 2026, automated **multipart File upload** checked `index.html` at `https://validator.w3.org/nu/` (0 errors, 0 warnings) and `studio.html` / `booking.html` at `https://validator.nu/` after `validator.w3.org/nu/` returned HTTP 403. On November 8, 2026 (commit `ad03e69`), Member C manually uploaded all three files to `https://validator.w3.org/nu/`, saved the screenshot results in `validator-index.png`, `validator-studio.png`, and `validator-booking.png` (all showing 0 errors and 0 warnings), and updated `validator-index.txt` with the LF SHA-256 hash (`0387a87c61f5dae30493499f66621ca761c59e0d1572cab55a683ca0329728b3`). The HTML files were not modified by commit `701e1c2` (which only updated `styles.css` and `PROTOTYPE.md`), so all three HTML hashes remain identical. Note that the earlier hash in `validator-index.json` (`aa5cd9b9...`) is the Windows CRLF equivalent of the exact same `index.html` file.

## Reproduce the checks

`browser-check.cjs` uses Node 22+ built-ins and an **isolated** headless Chromium/Edge CDP instance on localhost port 9234. Launch Chrome or Edge with a separate temporary `--user-data-dir`, `--headless=new`, and `--remote-debugging-port=9234`; then run `node checks/browser-check.cjs` from the repository root. It captures nine full-page PNGs and rewrites `browser-results.json`.

Run `python -X utf8 checks/validate-html.py` for the W3C Nu endpoint, or `python -X utf8 checks/validate-html.py --endpoint "https://validator.nu/?out=json"` for the fallback endpoint. QA scripts are standalone tools and are not loaded by any prototype page.
