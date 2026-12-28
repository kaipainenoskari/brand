Builds on: `construction/u7-github-profile/functional-design/functional-spec.md` ("Module layout", "What is testable without a network", the push check, W3 and W5), `rules.md` (BR1.1, BR5.1, BR5.2, BR7.1, BR7.3, BR8.1 to BR8.4), `security-requirements.md` in this folder, and the stack as built by U1 to U5 (Astro static output, TypeScript strict, Zod, `yaml`, Vitest with V8 coverage, Bun; TS-1 to TS-19 in the earlier Units' `tech-stack-decisions.md`).

# Tech stack decisions: u7-github-profile

U7 adds no dependency. Everything it needs is in the runtimes and packages the project already has. The decisions below are a fresh series for this Unit, TS-U7-1 onwards.

## Versions relied on

Taken from `package.json` and `.github/workflows/check.yml` as they stand. `bun.lock` is committed and installed with `--frozen-lockfile` (U1 NFR5.5), so the lockfile, not the ranges, fixes what runs.

| What | Version | Used for |
|---|---|---|
| Bun (`packageManager`) | 1.4.5 | runs `scripts/github/*.ts`; global `fetch`, `Buffer`, `AbortSignal.timeout` |
| Node (`engines.node`) | 24.x (24.22.0 on Oskari's computer) | runs Vitest; the same globals as Bun |
| TypeScript | ~6.0.3 | strict mode, as for all code |
| `zod` | ^4.6.7 | checks GitHub's answers (TS-U7-4) |
| `yaml` | ^2.9.1 | the workflow test parses `.github/workflows/*.yml` (TS-U7-9) |
| `vitest`, `@vitest/coverage-v8` | ^5.1.2 | tests and the per-folder 80% line floor |
| `eslint`, `typescript-eslint` | ^10.17.0, ^8.76.0 | the import and network bans (TS-U7-6) |
| `actions/checkout` | v7.0.1, `3d3c42e5aac5ba805825da76410c181273ba90b1` | `profile.yml`, same as `check.yml` |
| `actions/setup-node` | v7.2.0, `8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce` | `profile.yml`, same as `check.yml` |
| `oven-sh/setup-bun` | v2.2.0, `0c5077e51419868618aeaa5fe8019c62421857d6` | `profile.yml`, same as `check.yml` |

| ID | Decision | New dependency |
|---|---|---|
| TS-U7-1 | HTTP through the built-in `fetch`, in one thin adapter; no Octokit | none |
| TS-U7-2 | Only runtime features common to Bun 1.4.5 and Node 24 | none |
| TS-U7-3 | Base64 and the byte compare through `Buffer`, UTF-8 | none |
| TS-U7-4 | GitHub's answers checked with Zod in the adapter | none (Zod is already a dependency) |
| TS-U7-5 | The stale-file check is a script step of `bun run check` | none |
| TS-U7-6 | Pure code in `src/lib/github/`, I/O in `scripts/github/`, fenced by ESLint | none |
| TS-U7-7 | A separate `.github/workflows/profile.yml` with the `profile` Environment and no cache step | none |
| TS-U7-8 | The credential is a fine-grained personal access token | none |
| TS-U7-9 | Tests: a hand-written fake client, a stubbed `fetch`, and a workflow test with `yaml` | none |

## TS-U7-1: HTTP through the built-in `fetch`, no Octokit

**Context.** Publish makes at most eight requests of six kinds: read the user, read the repository, the push check on `github.com`, update the profile (probe and write), read the README, write the README. NFR5.19 to NFR5.23 need full control of hosts, headers, redirects, time limits, retries and error text.

**Decision.** `scripts/github/api.ts` implements the `GitHubClient` interface with the global `fetch`. One private request function builds every call from an origin key (`api` for `https://api.github.com`, `git` for `https://github.com`) and a path, sets the fixed headers (NFR5.20, with `X-GitHub-Api-Version: 2022-11-28` as a named constant), `redirect: 'manual'` (NFR5.19) and `AbortSignal.timeout(30_000)` (NFR5.21), and maps the answer to a value or a `GitHubError` with operation, status and message (NFR5.23). It never retries (NFR5.22). The token is passed in once when the adapter is built and kept in its closure (NFR5.14).

**Alternatives rejected.**
- **`@octokit/rest` or the `octokit` meta-package.** A tree of packages for six calls, all of it installed in the job that holds the token. The `octokit` meta-package also turns on its retry and throttling plugins by default, which would retry a write (NFR5.22). Octokit's errors redact the Authorization header, but they still carry the request, so NFR5.23's one-line text would need its own mapping anyway. And it does not cover the push check on `github.com`, so a `fetch` path is needed regardless.
- **`@octokit/request` alone.** Smaller, but still a dependency and still no push check; the control NFR5.19 to NFR5.23 need is the same code either way.
- **The `gh` CLI on the runner.** Present on `ubuntu-latest`, but it is not on Oskari's computer for tests, it is not pinned by our lockfile, and its output and errors are harder to keep free of request detail.
- **`node:https`.** No time-limit or abort signal shortcut, more code, and it is banned by the project's network lint everywhere except where we would have to carve it out.

**Consequences.** About a hundred lines of adapter that the stubbed-`fetch` tests cover (NFR10.19, NFR10.20). A new GitHub call is one more method on the interface.

## TS-U7-2: Only runtime features common to Bun and Node

**Context.** The scripts run with Bun (`bun scripts/github/...`, like the other scripts), and Vitest runs the tests under Node (as U5's TS-15 notes for `HTMLRewriter`).

**Decision.** U7 uses only `fetch`, `AbortSignal.timeout`, `Buffer`, `TextEncoder` and `node:fs/promises`, all present in Bun 1.4.5 and Node 24. No `Bun.*` API in `scripts/github/` or `src/lib/github/`.

**Alternatives rejected.**
- **`Bun.write` and `Bun.file` for the two output files.** They work in the script but not under Vitest, so the render command could not be tested in-process.
- **Running the tests under `bun test`.** The project's coverage thresholds and setup are Vitest's (TS-1 onwards); a second runner for one Unit splits the check.

## TS-U7-3: Base64 and the byte compare through `Buffer`

**Context.** GitHub's contents API sends and receives file content as Base64, wrapped at 60 characters on reads. The README holds non-ASCII text (the `·` separator, any accented name). BR5.1 compares bytes.

**Decision.** Encode with `Buffer.from(readme, 'utf8').toString('base64')`. Decode GitHub's `content` with `Buffer.from(content, 'base64')`, which skips the line breaks, and compare with `Buffer.equals` against the UTF-8 bytes of the render. Missing content or an `encoding` other than `base64` counts as different (NFR11.10).

**Alternatives rejected.**
- **`btoa` and `atob`.** They work on Latin-1 code units, not UTF-8. For characters U+0080 to U+00FF, such as `·`, `btoa` silently encodes one wrong byte (0xB7 instead of 0xC2 0xB7), so a wrong README would be written without any error; above U+00FF, such as `—` or `→`, it throws.
- **`Uint8Array.prototype.toBase64` and `Uint8Array.fromBase64`.** Standard and cleaner, but not available in every runtime the project uses (Node 24 under Vitest), so the tests and the script could disagree.
- **Reading the raw file (`Accept: application/vnd.github.raw+json`).** No decoding, but the raw answer has no blob `sha`, which the guarded write needs (NFR11.8); it would cost a second request.
- **Comparing decoded strings.** Hides byte differences such as a stray BOM or CR LF that BR5.1 wants to see.

## TS-U7-4: GitHub's answers checked with Zod

**Context.** The construction rules require input validation at system boundaries, and NFR5.24 requires an unexpected answer to fail, not be guessed at.

**Decision.** `api.ts` declares one small Zod schema per answer it reads (user, repository, README, profile update), with only the fields it uses and unknown keys ignored. A parse failure becomes a `GitHubError` for that operation with the message "unexpected answer". Zod is already used for brand data and the export (U1 NFR5.7).

**Alternatives rejected.**
- **TypeScript casts on `response.json()`.** No check at run time; a changed answer would flow on as `undefined`.
- **Hand-written type guards.** No dependency saved (Zod is there), more code, less readable failures.

## TS-U7-5: The stale-file check is a script step of `bun run check`

**Context.** BR7.3: `bun run check` fails while `out/github/` differs from a fresh render. The check runs on Oskari's computer, in `check.yml` and in `profile.yml` before publish (BR7.4).

**Decision.** `scripts/github/render.ts --check` is exposed as `profile:check`, and `check` runs it right after `writing:check`, before the type check: it is fast (NFR10.17) and its message tells Oskari exactly what to run. It renders in memory, reads the two committed files with CR LF read as LF, prints the warnings, and exits 1 naming the stale file.

**Alternatives rejected.**
- **A Vitest test that compares the files.** It would run under coverage, mix a content check into the unit tests, and its failure would read as a test failure rather than "run bun run profile and commit it".
- **Run `bun run profile` in CI and fail on `git diff`.** It changes the checkout, needs git history in the job, and does not run before a local commit.
- **Render during `astro build`.** Couples the profile to the site build, which BR7.1 and the import lint keep apart.
- **A git pre-commit hook.** Not run in CI, easy to skip, and not part of the team's one command.

## TS-U7-6: Where the code lives, and the lint that fences it

**Context.** Functional Design's module layout splits pure code from I/O so everything but the adapter is testable without a network (BR7.1, NFR10.18).

**Decision.**
- `src/lib/github/` holds the pure modules (markdown, readme, fields, problems, render, copy, client types, compare, publish). An ESLint block for `src/lib/github/**` bans `fetch`, `WebSocket`, `XMLHttpRequest`, the `process` and `Bun` globals, the network modules, `node:fs` and `child_process`, and allows imports only from `src/lib/brand`, `src/lib/writing` and `src/lib/receipts/commit.ts`.
- `scripts/github/` holds `render.ts`, `publish.ts` and `api.ts`. An ESLint block bans `fetch` and the network modules in `scripts/github/**` except `api.ts`.
- `vitest.config.ts` gains 80% line thresholds for both folders (NFR10.20).
- `out/github/` is added to `.prettierignore` so the generator alone decides the files' format (functional-spec edge cases).

**Alternatives rejected.**
- **Everything in `scripts/github/`.** Simpler tree, but the render could no longer be imported by U9 from the library side, and the lint could not tell pure code from I/O by folder.
- **A separate package or repository.** A second lockfile and CI for a few hundred lines that share brand data and writing loaders with the site.
- **Putting the profile code under `src/lib/site/`.** The site library is exactly what BR7.1 forbids U7 to import, so the README and Home share only the writing library (BR1.12).

## TS-U7-7: A separate `profile.yml`, with the Environment and no cache

**Context.** BR8.1 to BR8.4 and NFR5.12 to NFR5.18.

**Decision.** `.github/workflows/profile.yml`: `workflow_dispatch` only; `permissions: contents: read`; concurrency group `profile` without cancelling; one job `publish` on `ubuntu-latest` with `environment: profile`, `timeout-minutes: 15`; steps main guard, checkout (`persist-credentials: false`), set up Node (`package-manager-cache: false`, as in `check.yml`, so `setup-node` adds no hidden cache), set up Bun, `bun install --frozen-lockfile`, `bun run check`, publish (`timeout-minutes: 5`, `PROFILE_TOKEN` in its `env` only). The action SHAs are copied from `check.yml`. There is no `actions/cache` step: the install takes longer without it, but nothing restored from an earlier run reaches the job that holds the token.

**Alternatives rejected.**
- **A `workflow_dispatch` job inside `check.yml`.** BR8.1 keeps publish out of the push workflow; one file holding both would make the token test (NFR5.13) and the trigger test harder to read and easier to break.
- **A reusable workflow called from `check.yml`.** Same objection, and secrets passed to a called workflow are one more place to get wrong.
- **Keeping the cache step for speed.** Saves perhaps half a minute on a run made a few times a year; GitHub scopes caches by branch, but a cache is still data written by other runs, in the one job where a tampered dependency could reach the token.

## TS-U7-8: The credential is a fine-grained personal access token

**Context.** Publish writes one file in another repository and the account's profile fields. Functional Design Q1 A chose a fine-grained token; this records why the alternatives do not fit.

**Decision.** A fine-grained personal access token scoped as NFR5.11 says, stored as the `profile` Environment secret.

**Alternatives rejected.**
- **The workflow's own `GITHUB_TOKEN`.** It is limited to the repository the workflow runs in, so it cannot write `kaipainenoskari/kaipainenoskari` or the user profile.
- **A classic personal access token.** Its `repo` scope covers every repository the account can reach and `user` covers more than the profile; NFR5's "limited to the profile repository and profile fields" cannot be met.
- **A GitHub App.** Installation tokens act on repositories, not on a user's profile; writing the profile needs a user access token from an interactive sign-in and refresh-token handling, which is much more setup for a run started by hand.

## TS-U7-9: Tests with a fake client, a stubbed `fetch`, and `yaml`

**Context.** NFR10.19 to NFR10.21: no test reaches the network; the workflow rules are tested.

**Decision.**
- Publish tests use a hand-written fake `GitHubClient` (in `tests/github/`) that answers from fixtures and records each call in order.
- A Vitest `setupFiles` entry replaces the global `fetch` with one that throws, for every test file; `api.ts` tests override it with `vi.stubGlobal` and their own answers, and the setup restores the throwing one after each test. No test file has to remember it (NFR10.19).
- The workflow test reads `.github/workflows/*.yml` and `*.yaml` with the `yaml` package already in the project and checks the rules as plain object assertions.
- Timing (NFR10.17) is one test with a 1,000 ms bound on the real data, far above the expected time, so it fails only on a real regression.

**Alternatives rejected.**
- **`msw` or `nock` to intercept requests.** Both work with the built-in `fetch`, but each is a new dev dependency for six request shapes, and `vi.stubGlobal` covers it.
- **`actionlint` in the check.** Good at YAML and expression errors, but it is a Go binary to install in every check and does not know this project's rules (one step holds the token, same SHAs as `check.yml`). It may be run once by hand in Build and Test.
- **Recorded real GitHub answers (cassettes).** They would need a real token to record and could hold account data; the hand-written fixtures hold only what the tests need.

## Sources

- `construction/u7-github-profile/functional-design/functional-spec.md`: "Module layout", "What is testable without a network", the push check, W3, W5, "Setting up the token", edge cases (Prettier and `out/`).
- `construction/u7-github-profile/functional-design/rules.md`: BR1.1, BR1.12, BR5.1, BR5.2, BR7.1, BR7.3, BR7.4, BR8.1 to BR8.4.
- `construction/u7-github-profile/functional-design/functional-design-questions.md`: Q1 A (fine-grained token), Q6 A (committed render and staleness check), Q7 A (separate manual workflow).
- `security-requirements.md` in this folder: NFR5.11 to NFR5.24, NFR10.17 to NFR10.21, NFR11.10.
- `inception/requirements-analysis/requirements.md`: NFR5, NFR10.
- Earlier Units: U1 NFR5.4, NFR5.5, NFR5.7; U5 `tech-stack-decisions.md` (format; TS-15's note that Vitest runs under Node).
- Code: `package.json`, `bun.lock`, `.github/workflows/check.yml`, `vitest.config.ts`, `eslint.config.ts`, `.prettierignore`; `bun --version` 1.4.5 and `node --version` v24.22.0 on Oskari's computer.
- Memory: `team.md` Code Style (TypeScript strict, Prettier, ESLint) and Testing Posture (Vitest with built-in coverage, 80% lines on new TypeScript, one check command).

## Assumptions & Open Questions

None.

## Review fixes (iteration 1, READY: 0 Major, 12 Minor)

Oskari also answered Open question 1 of `security-requirements.md` with A, 90 days (message cc2c5b0a); NFR5.11 and the question entry now say so.

| # | Severity | Finding | Fix |
|---|---|---|---|
| 1 | Minor | TS-U7-3 said `btoa` throws on `·`; U+00B7 is Latin-1, so it silently writes the wrong byte, and throws only above U+00FF | TS-U7-3 reworded: wrong bytes for U+0080 to U+00FF without an error, throws above U+00FF. The same correction is in `memory.md` |
| 2 | Minor | Octokit and `nock` claims overstated: retry and throttling are in the `octokit` meta-package, `RequestError` redacts Authorization, current `nock` sees built-in `fetch` | TS-U7-1 and TS-U7-9 reworded; the decisions now rest on dependency size, the separate push check and the control NFR5.19 to NFR5.23 need |
| 3 | Minor | `setup-node` can add a hidden cache, which the no-cache rule did not cover | NFR5.17 and TS-U7-7 require `package-manager-cache: false` on `setup-node`; the workflow test asserts it and fails on any `actions/cache` step |
| 4 | Minor | The workflow test read only `*.yml`; GitHub also runs `*.yaml` | NFR10.21 and TS-U7-9: the test reads `*.yml` and `*.yaml` and fails on any other extension in `.github/workflows/` |
| 5 | Minor | The purity lint did not ban the clock or `import.meta.env`, and `commit.ts` can start `git` | NFR10.18: the lint also bans `Date`, `performance` and `import.meta.env` (`process` already covers `process.env`); `commit.ts` is named as the one allowed transitive process start; every publish test sets `GITHUB_SHA` |
| 6 | Minor | Some time targets were only "recorded" or "should" | NFR10.17 and NFR9.1 now fail the Build and Test item at 5 seconds per command, 3 minutes for `check.yml`, 15 minutes per job and 5 minutes per publish step; the under-a-minute figure is marked as an expectation |
| 7 | Minor | The API version was left to Code Generation, so no test could assert it | NFR5.20 and TS-U7-1 pin `X-GitHub-Api-Version: 2022-11-28` as a named constant asserted by value; a deprecation notice goes to Oskari at Build and Test (Assumption 3 settled) |
| 8 | Minor | The throwing `fetch` depended on each test file remembering it | NFR10.19 and TS-U7-9: a Vitest `setupFiles` entry installs it for every test file; a test proves it is loaded; the offline run fails the item if it does not pass |
| 9 | Minor | "Take a path, never a full URL" did not fit the second origin | NFR5.19 and TS-U7-1: the private request function takes an origin key (`api` or `git`) and a path |
| 10 | Minor | NFR5.15's "no file explains how to set it locally" had no pass condition | NFR5.15: a test over `git ls-files` (outside `aidlc/` and `.claude/`) fails if `PROFILE_TOKEN` is named outside `profile.yml`, `scripts/github/`, `src/lib/github/` and `tests/` |
| 11 | Minor | Push access to `main` controls what publish runs; not in the threats table | New accepted-risk row in the threats table: single owner, token scope, 90-day expiry, `bun run check` on every push and before publish |
| 12 | Minor | "On top of the global 80%" misdescribes Vitest's glob thresholds; entry scripts count toward the folder | NFR10.20: each folder must itself hold 80%; the entry scripts keep `main()` thin and exported, running only as the entry point |
