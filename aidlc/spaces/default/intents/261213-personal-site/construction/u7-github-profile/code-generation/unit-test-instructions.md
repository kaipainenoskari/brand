# Unit test instructions: u7-github-profile

Builds on: `code-generation-plan.md` (this folder), `construction/u7-github-profile/nfr-design/logical-components.md` ("Test plan", "Vitest configuration", "Coverage", review fixes), `security-design.md`, `infrastructure-design/cicd-pipeline.md` (the workflow test rules), and U1's Vitest setup (V8 coverage over `src/**/*.ts` and `scripts/**/*.ts`, global `lines: 80`).

## Runner

Vitest is already set up. U7 adds no package and no test tooling. The fake client, the stubbed `fetch` and the workflow parser (`yaml`) use only what the project has (TS-U7-9).

Changes to `vitest.config.ts`:
- `test.setupFiles: ['tests/setup/no-network.ts']`;
- `test.unstubGlobals: true`;
- line floors of 80% for `src/lib/github/**` and `scripts/github/**`, each held on its own. The global floor and U5's floors stay.

What the tests import:
- `src/lib/github/*`, `scripts/github/*` (each entry script's exported `main()`, driven in-process), and `src/lib/writing/*`;
- U5's `src/lib/site/copy.ts` and `views/home.ts`, for the moved-helper checks only.

No test imports `astro:content` or starts a child process for U7.

## Commands

U7's tests, unit-scoped, without coverage, from the repository root:

```
bunx vitest run tests/github tests/setup tests/writing/paths.test.ts tests/writing/schema.test.ts tests/site/copy.test.ts tests/site/views/home.test.ts tests/site/views/loop.test.ts tests/lint-no-network.test.ts
```

One area at a time, for example:

```
bunx vitest run tests/github/publish.test.ts
bunx vitest run tests/github/api.test.ts
bunx vitest run tests/github/workflows.test.ts
```

The staleness check alone (no token, no network):

```
bun run profile:check
```

Full check, including coverage and the folder floors:

```
bun run check
```

Coverage floors are only checked on a full `vitest run --coverage` (`bun run test`). A run over a subset with `--coverage` would fail the global floor for files it did not run.

## Test files

| File | Covers |
|---|---|
| `tests/writing/paths.test.ts` (new) | `pieceHref`; the re-export from `views/home.ts` is the same function (BR1.6, BR1.12) |
| `tests/writing/schema.test.ts` (additions) | `METHOD_TITLES` keys equal `WORK_ANCHORS`; the values; the re-export from `copy.ts` is the same object (BR1.12) |
| `tests/github/markdown.test.ts` | one-line text; the eleven escaped characters; line-start escapes; no bare-URL links; the site origin rule; percent-encoded targets; plain label when a target is a draft (BR1.8 to BR1.10) |
| `tests/github/copy.test.ts` | every message word for word; no unfilled placeholder; no AI-DLC term in the headings and comment; the commit message (Messages, NFR7.6) |
| `tests/github/pieces.test.ts` | method guides in anchor order; the latest three equal Home's `latestItems`; missing guide; fewer or no pieces (BR1.3, BR1.6) |
| `tests/github/problems.test.ts` | the 13 problems on the today fixture, in order; no problem from unused drafts; site address; missing guide; a draft named once (BR3.1) |
| `tests/github/readme.test.ts` | two golden READMEs; determinism; current role and now line (FR1.2); no digits in the proof text; email only in the (at) form; no images or HTML; file format; method titles; empty list (BR1.1 to BR1.12, NFR6.11, NFR6.14, NFR13.4) |
| `tests/github/fields.test.ts` | keys and values; golden JSON; no location and no email; 160-character bio; no token-shaped text (BR2.1, BR2.2, BR7.2, BR8.5) |
| `tests/github/render.test.ts` | `render()` equals the goldens; `staleFiles` with CR LF, a changed file and a missing file; real-data render under 1,000 ms (W1, BR7.3, NFR10.17) |
| `tests/github/client.test.ts` | `GitHubError` fields; `shapeMessage` cuts to one line of 200 characters and handles control characters, CR LF and empty input (BR6.6, NFR5.23) |
| `tests/github/compare.test.ts` | README plan create, update or same, byte-exact; missing bytes count as different; field plan with null read as empty; stored-value mismatch (BR5.1, BR5.3, BR2.3, NFR11.10) |
| `tests/github/report.test.ts` | summary heading and lines; refused and stopped reports; escaped GitHub text; the no-answer form; exit code per outcome (BR6.4 to BR6.6) |
| `tests/github/publish.test.ts` (with `fake-client.ts`) | full run order through the fake client: refuse, preflight in order with each failure, probe bodies, write shape and noreply author, short commit, README before fields, the four re-read cases, field failures, stored-value check, re-runs, write counts, no token in any line (BR3.3, BR4.1 to BR4.7, BR5.1 to BR5.5, BR6.1 to BR6.3, BR2.2, BR2.3, NFR5.22, NFR6.11, NFR6.12, NFR11.7 to NFR11.9) |
| `tests/github/api.test.ts` (stubbed `fetch`) | URLs, methods, headers, `redirect: 'manual'` and signal for all eight request kinds; Basic only on the push check; push-check status mapping; redirect, timeout, 500, network error; Zod failures; Base64 round-trip; token redaction; no token on the client object; `connectFromEnv` removes the token (NFR5.14, NFR5.19 to NFR5.24, BR4.4, BR4.7) |
| `tests/github/sources.test.ts` | real files load; brand and writing loader failures as `profile:` lines (BR3.4) |
| `tests/github/render-script.test.ts` | `main([])` writes both files and warns; `main(['--check'])` passes, or fails on a stale or missing file; CR LF; loader failure; unknown option; failed write (BR3.2, BR7.1, BR7.3) |
| `tests/github/publish-script.test.ts` | output streams; summary appended only to the injected path; no-Actions stop; no summary path; loader failure; unexpected error; failed append; `pickPublishEnv`; ambient env ignored (BR6.5, NFR5.14, NFR5.15) |
| `tests/github/workflows.test.ts` | the real `profile.yml` and `check.yml`, and one failing fixture per rule from `security-design.md` and `cicd-pipeline.md` (BR7.4, BR8.1 to BR8.4, NFR5.13, NFR5.16 to NFR5.18, NFR10.21) |
| `tests/github/token-names.test.ts` | `PROFILE_TOKEN` named only in allowed places; no `GITHUB_ENV` or `GITHUB_OUTPUT` in U7 code (NFR5.14, NFR5.15) |
| `tests/github/lint.test.ts` | the G1 and S1 to S3 fences: each reported and each allowed case; a type-only `Date` allowed; the merged config keeps both `paths` and `patterns` (BR7.1, NFR8.7, NFR10.18) |
| `tests/setup/no-network.test.ts` | an unstubbed `fetch` throws; a stub works inside its test; the next test sees the throwing one again (NFR10.19) |
| `tests/site/copy.test.ts`, `tests/site/views/home.test.ts`, `tests/site/views/loop.test.ts`, `tests/lint-no-network.test.ts` | unchanged U1 to U5 tests, run to prove the move and the lint merge broke nothing |

Helpers, not test files:
- `tests/github/fake-client.ts`: records `{ operation, args }` in order, keeps writes, fails any named call, and never records a token.
- `tests/github/workflow-rules.ts`: parses workflow YAML and lists rule problems.

Fixtures:
- `tests/fixtures/github/`: brand files `full`, `today`, `site-path` and `invalid`; writing folders `full`, `today`, `no-loop`, `two-pieces`, `empty` and `draft-latest`; golden READMEs and `fields.json` files.
- `tests/fixtures/workflows/`: one passing file and one failing file per rule.
- Fixture emails use `someone(at)example.test`. No fixture holds a plain email address.

Each module has its happy path and at least two error or edge cases. Expected values are written in the tests or golden files, never computed by the code under test. No test passes regardless of the code.

Estimated volume: about 210 test cases in about 21 files.

## The offline guarantee

- `tests/setup/no-network.ts` runs before every test file, old and new. It sets `globalThis.fetch` to a function that throws `Error('fetch called in a test: the network is off in tests')`.
- A test that needs answers stubs `fetch` with `vi.stubGlobal`. `unstubGlobals: true` puts the throwing one back after each test, so a stub never leaks into the next test. `tests/setup/no-network.test.ts` proves this.
- Publish logic is tested through the fake `GitHubClient`, never the real adapter. The adapter is tested only against stubbed `fetch` answers.
- No test reaches GitHub, uses a real token, or needs network access. Fake tokens are made-up strings of at least 40 characters that look like no other fixture text. They are never printed, and they are compared, not logged.
- Runs against real GitHub are hand checks in Build and Test (NFR10.23), not tests. Runs 2 to 6 are deferred to the U9 launch checklist.

## Coverage floors

- 80% lines globally, as before.
- 80% lines in `src/lib/github/**` and in `scripts/github/**`, each on its own (NFR10.20).
- U5's folder and file floors stay as they are.
- No exclusion is added for U7. `client.ts` and the entry scripts are measured. The only line expected to be unreached is each script's `if (import.meta.main)` call.
- If a folder falls under its floor, add tests or move logic into `src/lib/github/`. Build and Test may not lower a floor.

## The env-injection rule

- Every U7 test passes its environment object (`PublishEnv` or the `env` in `PublishDeps`) and its summary path explicitly.
- No U7 test reads or changes the ambient `process.env`. The one exception is the publish-script test that proves ambient `GITHUB_*` values are ignored. It sets them with `vi.stubEnv` and restores them with `vi.unstubAllEnvs()` in `afterEach`.
- This matters because the publish job runs `bun run check` with real `GITHUB_ACTIONS`, `GITHUB_REF`, `GITHUB_SHA` and `GITHUB_STEP_SUMMARY` set (logical-components review fix 4). A test that read them would act differently in that job.
- Every publish test sets `GITHUB_SHA` (for example `abcdef1234567890…`) and leaves `VERCEL_GIT_COMMIT_SHA` unset. `resolveBuildCommit` therefore never starts `git rev-parse HEAD`, and the short commit is always `abcdef1`.
- Entry-script tests inject `inputs`, `out`, the file reader and writer (or `appendFile`), and `connect`. They never use the defaults `process.env`, `console`, `node:fs/promises` or `connectFromEnv`.

### Critical Files for Implementation
- C:\Users\oskar\brand\aidlc\spaces\default\intents\261213-personal-site\construction\u7-github-profile\nfr-design\logical-components.md
- C:\Users\oskar\brand\aidlc\spaces\default\intents\261213-personal-site\construction\u7-github-profile\nfr-design\security-design.md
- C:\Users\oskar\brand\aidlc\spaces\default\intents\261213-personal-site\construction\u7-github-profile\infrastructure-design\cicd-pipeline.md
- C:\Users\oskar\brand\eslint.config.ts
- C:\Users\oskar\brand\src\lib\site\views\home.ts