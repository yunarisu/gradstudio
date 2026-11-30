# Client CI handoff

Baseline: `d4777385bdfed0d719b0350a0e1270342472abd9` on `tasks/pa3-hoang-ci`.

Status: **client API tests now pass directly with Node; CI remains blocked on format/lint tooling and npm script handoff**.

## Current inventory

Run the existing npm scripts from `client/`, where the only package manifest and lockfile live:

| Command | Actual purpose |
| --- | --- |
| `npm ci` | Install the locked dependency tree; not a quality check |
| `npm run dev` | Start the Vite development server; does not finish as a CI check |
| `npm run build` | Compile/bundle the production app; not format, lint or test |
| `npm run preview` | Serve the built app; does not run tests |

The lockfile contains React, React DOM, React Router and Vite with their transitive dependencies. No Prettier, ESLint, Biome, Vitest or Jest is present. No workflow or client test suite existed at the initial audit. The follow-up adds `client/tests/client.test.mjs` using only Node built-ins and the real client API module. `src/shared/format.js` formats displayed dates/currency; it is not a source-code formatter.

Other repository tools run from the repository root:

- `node --test mock/server.test.mjs`: real integrated mock/server tests, not client tests.
- `node contract-check.mjs --base http://localhost:3001`: checks contract examples against a separately started fresh mock; not client tests.
- `node checks/browser-check.cjs`: PA2 static-page QA requiring a separate browser CDP instance; not a portable client unit-test command.
- The G7 Edge/CDP script from the prior feature handoff is absent from this branch. Its Windows browser/profile prerequisites have not been demonstrated on the Ubuntu runner. The attached G7 router patch registers routes, not CI tools/tests; it is not applied here.

## Workflow behavior

`workflows/ci.yml` runs on pushes to main and pull requests targeting main. Node 24 satisfies the manifest's `^20.19.0 || >=22.12.0` requirement. npm cache keys use `client/package-lock.json`; all shell commands run from `client/`.

Format, Lint and Test are separate steps. After a successful installation all three run even if another quality step fails, while any failure still fails the job. Cancellation and failed installation skip dependent checks. There is no `--if-present`, `continue-on-error`, autofix, or build-as-test substitution.

The mandatory commands currently fail because their scripts are missing. This is intentional visibility of missing prerequisites, not an implementation of the missing checks. Do not mark CI complete until real checks below are installed and executed.

## Smallest proposed client handoff for Tài to review

No package/lockfile changes are made by this CI branch.

1. Select and lock a formatter (for example Prettier), add configuration and ignore generated output/dependencies. Add `format:check` calling `prettier --check .`; never `--write` in CI. Agree on formatting before reformatting existing source.
2. Select and lock a JSX-capable linter/config (for example ESLint with React support). Add `lint` calling `eslint . --max-warnings=0`, with generated output/dependencies ignored. Configure browser and Node files separately and do not broadly disable rules to obtain green CI.
3. Client API tests now exist and pass: add the minimal script `"test:ci": "node --test tests/client.test.mjs"` after Tài's review. The direct command already executes 10 real tests and fails on a broken assertion. No test-runner dependency is required. React component/DOM coverage remains outside this suite.
4. Run all three commands, record a nonzero test count, and prove that a deliberately failing assertion makes Test exit nonzero. Fix actual format/lint failures in an owner-approved client change, not this workflow-only change. Re-run on GitHub after the team commits/pushes.

The formatter/linter tools and all three npm scripts remain proposals. The direct Node client test command is now executable. Do not use `npx` to download an undeclared tool as a workaround for the unchanged lockfile.

## Local verification

See the companion `ci-local-results.json` for the actual commands, exit codes and first errors. Local execution is Windows/Node 24.16.0/npm 11.13.0, not the Ubuntu GitHub runner. `npm.cmd` invokes the same npm CLI on Windows without the PowerShell script-policy wrapper. No GitHub Actions run has been triggered or claimed.

### Node client-test follow-up — 2026-11-30

From `client/`, `node --test tests/client.test.mjs` ran 10 tests: 10 pass, 0 fail, 0 skipped, exit 0. Tests import the real `requestJson` and `ApiError`; only `globalThis.fetch` is replaced using per-test mocks restored by `node:test`. Real Node Response objects provide response parsing. The API module has no Vite/DOM dependency. This protects authenticated writes, public reads, field-validation feedback, session error status, network/cancellation handling, invalid-response handling and rejection of non-API destinations. It does not test React rendering or actual HTTP integration.

A temporary copy retained the same API source and changed only the first fetch call-count assertion from 1 to 2. Running the same command there produced 9 pass, 1 fail, exit 1, with `ERR_ASSERTION: 1 !== 2`. The repository test was not mutated.

Separately, from the repository root, `node --test mock/server.test.mjs` ran 4 server tests: 4 pass, 0 fail, 0 skipped, exit 0. These results are not counted as client tests. See `client-test-results.json` for names and counts. Package manifest, lockfile, application source and the existing workflow remain unchanged in this follow-up; the workflow still calls the missing `test:ci` script pending handoff.
