# Code summary: u7-github-profile

**Developer:** aidlc-developer-agent (built the code from the approved plan)

Builds on: `code-generation-plan.md` and `unit-test-instructions.md` (this folder, approved), and `construction/u7-github-profile/functional-design/`, `nfr-requirements/`, `nfr-design/` and `infrastructure-design/`.

## Result

All 18 steps are done and ticked in the plan. The last `bun run check` passed (exit 0):

- `writing:check` printed its warnings as before, then `profile:check: out/github is up to date (13 warning(s))`;
- the type check found 0 errors (`astro check` and `tsc`);
- ESLint and Prettier are clean;
- 1,166 Vitest tests in 97 files passed (894 before this Unit); the U7 tests are 284 tests in 21 files (`tests/github/`, `tests/setup/`, and the shared-helper tests in `tests/writing/`);
- the build and `verify:built` passed as before. `verify:built` still warns that the record links point at paths git does not track yet, because nothing is committed.

`bun run profile` printed the 13 problems of today's data and `profile: wrote out/github/README.md and out/github/fields.json (13 warning(s))`. `out/github/README.md` equals the functional spec's example byte for byte. Its Contact line reads `oskari.kaipainen(at)hotmail.com · LinkedIn · Site`, and it holds no `@`, no `mailto:` and no link. `out/github/fields.json` equals the spec's JSON.

No test reaches the network: `tests/setup/no-network.ts` makes `fetch` throw in every test, and the adapter tests stub it per test. The publish command was not run for real, and nothing was committed.

## Coverage

Lines: 97.77% overall. Every floor holds, and none was lowered:

| Threshold | Lines |
|---|---|
| global | 97.77% |
| `src/lib/github/**` (new) | 99.62% |
| `scripts/github/**` (new) | 96.46% |
| U5's floors (`src/lib/site/**`, `scripts/verify/**`, `src/integrations/**`, `shown.ts`, `proof.ts`) | unchanged and held |

## Files

- **Created:**
  - Pure library `src/lib/github/`: `markdown.ts`, `copy.ts`, `pieces.ts`, `problems.ts`, `readme.ts`, `fields.ts`, `render.ts`, `client.ts`, `compare.ts`, `report.ts`, `publish.ts`.
  - Scripts `scripts/github/`: `api.ts` (the only `fetch` and the only holder of the token), `sources.ts`, `render.ts` (`bun run profile`, `profile:check`), `publish.ts` (`bun run profile:publish`).
  - Workflow `.github/workflows/profile.yml`, written as `cicd-pipeline.md` gives it.
  - The committed render `out/github/README.md` and `out/github/fields.json`.
  - Tests in `tests/github/` (18 test files plus the helpers `fixtures.ts`, `fake-client.ts`, `workflow-rules.ts`), `tests/setup/no-network.ts` and `no-network.test.ts`, and `tests/writing/paths.test.ts`.
  - Fixtures in `tests/fixtures/github/` (four brand data files, five writing roots, four golden files) and `tests/fixtures/workflows/` (one passing workflow and 24 failing files, one per rule case).
- **Changed:**
  - `src/lib/writing/schema.ts` gains `METHOD_TITLES`; `src/lib/writing/paths.ts` gains `pieceHref`. `src/lib/site/copy.ts` and `src/lib/site/views/home.ts` now re-export them, so Home and the README share one source (BR1.12); U5's tests stay green.
  - `tests/writing/schema.test.ts` gains three `METHOD_TITLES` tests.
  - `package.json`: scripts `profile`, `profile:check`, `profile:publish`; `check` runs `profile:check` right after `writing:check`. No dependency and no lockfile change.
  - `vitest.config.ts`: `setupFiles`, `unstubGlobals: true`, and line floors of 80% on `src/lib/github/**` and `scripts/github/**`.
  - `eslint.config.ts`: `bannedImports` takes an optional message; new blocks G1 (pure library), S1, S2 and S3 (scripts) and the `githubImportPatterns` constant.
  - `.prettierignore` gains `out`. `.gitignore`, `check.yml`, `vercel.json` and `src/data/brand.yaml` are untouched.

Prettier's own `--write` was run on the new U7 TypeScript files to apply the project format; it changed only layout.

## Traceability

`traceability.json` maps every upstream ID to the file that builds it, and the traceability check passes with no gap. Two rows are `Deferred`: NFR5.11 (the token's scope is set by hand in GitHub) and NFR10.23 (the by-hand runs against real GitHub). NFR5.6 is `N/A`: secret scanning, push protection and Dependabot are U1's settings and are unchanged.

## Decisions for Oskari

- **Lint choice for `Date` and `process`:** both stay in `no-restricted-globals` for `src/lib/github/**`. The lint test shows a type-only `Date` is not reported, so the plan's fallback to `no-restricted-syntax` selectors was not needed.
- **Fixture copies of today's data.** The 13-problem test uses `tests/fixtures/github/brand-today.yaml` and `writing/today/`, so filling in a draft does not break it. The live files are tested only for loading, timing and `profile:check`.
- **The name scan walks the filesystem** with a fixed skip list instead of `git ls-files`, because nothing is tracked yet and the Vercel build may have no git.
- **Small readings of the spec**, all recorded in `memory.md`: a failed first README read reports "Nothing changed: README update failed: …" with exit 1; a generic preflight stop keeps the failed check's name; the adapter redacts the token before and after shaping a message; the unexpected-error line is also appended to the summary page.

## Reminders

- **Commit `out/github/` with every brand data or writing change.** `bun run check` runs `profile:check`, which fails when the committed files differ from a fresh render: run `bun run profile` and commit both files.
- Publish refuses while any of the 13 problems remains, so the profile cannot be published until the drafts are filled in, the site address is set to the domain's origin, and the three draft pieces are published.

## Hand-offs

- **U9** runs 2 to 6 from NFR10.23, as the plan hands them on. NFR10.23's by-hand runs against real GitHub, from `main`, are: one publish with the real token; one with a token whose Contents permission is read only (must stop at the push check); one with a token without Profile write (must stop at the probe); and one start from another branch (must not reach the publish step). Each failing run must change nothing. None of them was run here.
- **Token setup is left to Oskari** (functional-spec "Setting up the token"): create the fine-grained token with Contents read and write on `kaipainenoskari/kaipainenoskari` and Profile read and write, add it as the `PROFILE_TOKEN` secret of a `profile` Environment limited to `main`, then start the `profile` workflow by hand. No secret is in the repository.
- **U9: the push check against real GitHub** (code review finding 3). No offline test shows how the push check (`github.com/<repo>.git/info/refs?service=git-receive-pack` with Basic auth) behaves against real GitHub: 200 against 401, 403 or 404. That check stays on U9's by-hand list, in the run with a read-only Contents token. The runbook should also mention the 3xx case: a redirect on that origin, for example after a repository rename, is reported as "GitHub did not answer".
- **U9: re-check the README once the brand data is real** (code review finding 5). Today's committed `out/github/README.md` holds `TODO:` placeholders and no links, because the data is still draft. This is intended, since publish refuses while the 13 problems remain. U9 checks the rendered README again after the drafts are filled in.

## Code review (iteration 1, READY: 0 Major, 5 Minor)

The review came back READY with five Minor findings. Findings 1, 2 and 4 were fixed in code, with tests. Findings 3 and 5 need no code and are now U9 hand-offs (see above).

- **Findings 1 and 4: the build commit is worked out in the entry script.**
  - `scripts/github/publish.ts` now calls `resolveBuildCommit` itself, before `publish()` runs and so before `connect()`. It passes the short commit into the pure `publish()` as a plain value, its new fifth parameter `shortCommit`.
  - `src/lib/github/` no longer imports `src/lib/receipts/commit.ts`, so no `node:child_process` reaches the pure library.
  - When no commit is found, the script stops with nothing changed: it prints `Stopped before any change: the build commit is unknown: …` (the new `commitUnknown()` in `copy.ts`), appends it to the summary page and exits 1. It never connects.
  - `PublishDeps` gains `gitHead` (default `readGitHead`), so the tests never run the real git.
  - In `eslint.config.ts`, the G1 fence's first pattern drops the `../receipts/commit.ts` allow-list entry, and its message now names only the library's own files, `src/lib/brand` and `src/lib/writing`. The scripts' fence still allows `commit.ts`.
  - Tests:
    - `lint.test.ts` now reports both a value import and a type import of `../receipts/commit.ts` from the library.
    - `publish-script.test.ts` gains three tests: no commit stops before connecting; the commit is worked out before connecting, with the checked-out commit used last; and `VERCEL_GIT_COMMIT_SHA` comes before `GITHUB_SHA`.
    - `publish.test.ts` gains one test: the short commit handed in is used, not the commit variables.
- **Finding 2: a field update with no answer is re-read.**
  - When the field PATCH fails with no answer (a timeout or a network error, so status `null`), `publish()` reads the profile once more with `getUser()`, which is recorded as `user read`.
  - If GitHub now holds every sent value, the fields are reported as updated and the run ends as `updated`.
  - If it does not, or the re-read fails, the run ends as `outcome-unknown` with exit 1. The line follows the README's "Outcome unknown" shape: `Outcome unknown: profile update failed: <error>, and GitHub did not confirm the fields. Check the name, bio and website of <login> by hand, then run the workflow again. README <changed|unchanged>.` This is `fieldsOutcomeUnknown()` in `copy.ts`.
  - `FieldState` in `report.ts` gains `unknown`.
  - A failure that has an answer (for example a 422) keeps the old `fields-failed` lines and does not re-read.
  - Neither outcome makes a second field update.
  - Tests:
    - `fake-client.ts` gains `afterFailedUpdate: 'landed'` and `reReadFailure`.
    - `publish.test.ts` gains five tests: a timeout that landed is reported as updated; no answer with old values is outcome unknown; no answer with a failed re-read is outcome unknown; an answered failure does not re-read; and a non-GitHub error in the re-read is thrown on.
    - `copy.test.ts` pins both new messages.
- **Check after the fixes:** `bun run check` passed (exit 0).
  - 1,176 tests in 97 files passed.
  - Lines: global 97.79%, `src/lib/github/**` 99.64%, `scripts/github/**` 96.58%. Every floor holds and none was lowered.
  - `profile:check` is still up to date, with 13 warnings.
  - The traceability check passes with no gap.
  - No file was added or removed, so `source-manifest.json` is unchanged.
  - `traceability.json` is unchanged, because BR5.4's write is still built in `src/lib/github/publish.ts`.
