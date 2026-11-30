# G9 customer gallery handoff — 2026-11-30

Branch: `tasks/pa3-hoang-g9-ui`. Base commit: `ebc161974f6f54a5940284aa62758ec079991016`. The branch was clean at the start. G7 components were present but their shared router registration was still pending; G8 was not integrated on this branch.

## Integration

[CustomerGalleryPage.jsx](CustomerGalleryPage.jsx) owns gallery reads, private image loading/retry, draft versus saved selection, BALANCE creation and delivery receipt. [gallery.css](gallery.css) contains only gallery layout. The existing booking detail now links to `/customer/bookings/:bookingId/gallery`. Existing G7 checkout/return components are reused unchanged; their return link opens booking detail, from which the gallery re-reads booking and saved selection.

Tài: apply [the router handoff](../../../../../checks/g9-router-handoff.patch) from the repository root. It includes the still-missing G7 registration and the single G9 Customer route. If G7 has already been integrated elsewhere, retain that registration and add only the `CustomerGalleryPage` import and gallery route under the Customer role group. The existing guard and post-login destination checks are reused. No shared layout or Staff route change is required.

The tested worktree was `C:/Users/Admin/AppData/Local/Temp/vscode-agent-codex-sandbox-uQDiuk/gradstudio-g9`, at the base above with the feature files and router patch. The gallery component SHA256 matched both copies: `7A10247A55239DF22139423342D52FA436E0075F5C1B151FA987C59A977546E3`. The feature branch router is unchanged and remains blocked for direct G9 use until Tài integrates the patch.

## Local verification

Node 24.16.0. In the worktree's `client/`, `npm.cmd ci` exited 0 and `npm.cmd run build` exited 0 (60 modules). Two non-blocking React Router `use client` warnings remain. No dependency, lockfile, mock, API contract, CI or shared session changes were made.

Start a fresh normal mock on port 3001, the integrated Vite preview on 4173, and an isolated headless Edge with CDP port 9236. From the repository root:

```sh
node checks/g9-browser-check.cjs
node checks/g9-media-check.cjs
```

Run the second command on the same instance after the first. Both exited 0: 11 main checks plus 3 additional checks, **14 PASS / 0 FAIL** (12 browser checks and 2 HTTP setup/Admin items). These are automated local Edge checks, not manual team testing or GitHub Actions. [Main results](../../../../../checks/g9-browser-results.json), [media results](../../../../../checks/g9-media-results.json).

| Case                                                              | Status  | Evidence and boundary                                                                                        |
| ----------------------------------------------------------------- | ------- | ------------------------------------------------------------------------------------------------------------ |
| GS-1023 save 30, reject the 31st, reload exact IDs                | PASS    | Customer browser; real mock selection API                                                                    |
| Unselect/replace an image, failed save retains draft, retry saves | PASS    | Browser; network disabled only for the failed write                                                          |
| Unsaved changes prevent BALANCE action                            | PASS    | Disabled payment action checked before saving                                                                |
| Empty gallery                                                     | PASS    | Real GS-1024 before Staff upload                                                                             |
| GS-1024 creation, deposit and first upload                        | PASS    | HTTP setup using Linh, Thảo and Tuấn accounts; real endpoints, first upload preview-1                        |
| BALANCE failure → remaining debt → retry success                  | PASS    | Customer UI through unchanged G7 checkout/return; 1,260,000 VND from API; two payment POSTs, one per attempt |
| Fully paid but no final URL                                       | PASS    | Customer UI displays studio handoff waiting state                                                            |
| Admin final link                                                  | PASS    | HTTP PUT as Thảo, not Admin UI; `/assets/graduation.svg` local fixture                                       |
| Receive and reload completed                                      | PASS    | Customer UI POST receive; API-confirmed COMPLETED remains after reload                                       |
| customer2 opens Linh gallery                                      | PASS    | 404 booking message, no private image rendered                                                               |
| Keyboard checkbox                                                 | PASS    | Space unchecks a labeled selected image                                                                      |
| 360/768/1280 layout                                               | PASS    | No horizontal overflow; labels/links/buttons at least 44px tall, body 16px; screenshots visually inspected   |
| Private image error/retry                                         | PASS    | Browser blocks only file request, inline retry loads real mock image                                         |
| Blob cleanup on navigation                                        | PASS    | All created gallery URLs revoked                                                                             |
| Router integration on feature branch                              | BLOCKED | Tài applies the handoff patch                                                                                |

Screenshots: [360](../../../../../screenshots/g9-360.png), [768](../../../../../screenshots/g9-768.png), [1280](../../../../../screenshots/g9-1280.png). The uploaded PNG is an existing long static-page screenshot used as a fixture; the thumbnail preserves its aspect ratio. The final file is a local SVG fixture, not delivered customer photography.

An initial harness assertion tried to select an unchecked image while 30 were already selected. The UI correctly refused; the keyboard test was corrected to uncheck a selected image and the complete main run passed. No application source change was made to hide that result. The media run additionally regenerated screenshots after actual image decoding rather than during loading.

No observed G9 source failure remains. There is no identified API fix pending for Phúc. Cross-booking late image responses and media 401 were not separately exercised for this new G9 component; G8 evidence must not be attributed to G9. Nothing was staged, committed or pushed.
