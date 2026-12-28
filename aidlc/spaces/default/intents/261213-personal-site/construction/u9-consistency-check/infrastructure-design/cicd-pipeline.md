Builds on: `construction/u9-consistency-check/nfr-design/security-design.md` ("Read-only and no network", "The child process and exit codes", "Staying out of the push", "The U5 change", "Performance", "Accepted residual risks", "Review fixes"), `nfr-design/logical-components.md` ("Changes to `eslint.config.ts`", "Other configuration", "Changes to U5's code", "The fixture", "Test plan", "Failure behaviour"), `functional-design/functional-spec.md` (W1 to W3, "The by-hand list", "Hand-offs" and its corrections of 2026-12-22), `nfr-requirements/` (NFR9.3, NFR10.38 to NFR10.48, NFR11.20 to NFR11.22, TS-U9-4, TS-U9-9), `inception/domain-design/components.md` (ConsistencyCheck), U5's, U6's, U7's and U8's `infrastructure-design/cicd-pipeline.md` (order table, rollback, release routine), and the pipeline as it is: `package.json`, `vercel.json`, `.github/workflows/check.yml`, `.github/workflows/profile.yml`, `.gitignore`, `eslint.config.ts`, `vitest.config.ts`.

# CI/CD and release: u9-consistency-check

U9 is a `library` Unit, so it owes this file and `traceability.json` only. It adds no server, workflow, secret, environment variable, host setting or package.

It has two parts, and they run in different places:

- **`bun run launch`** runs only on Oskari's computer, when he starts it (Q1 A). No push, workflow or Vercel build ever runs it.
- **U9's code is checked like all other code.** Its tests, lint blocks and coverage floors run inside the existing `bun run check`, so they run locally, in GitHub Actions and on Vercel.

## Decision: launch stays local, and its tests ride the existing check

- **Chosen: one new `package.json` script, `launch`, and no change to `check`, `.github/` or `vercel.json`** (BR1.1, NFR10.38).
- **Rejected: launch inside `bun run check`.** Today's drafts make items 1, 3, 4 and 7 fail, so every push would be blocked. Launch also starts `bun run check` itself, so the two would call each other without end.
- **Rejected: a `launch.yml` workflow started by hand.** It could run the automatic items, but it would repeat the check that `check.yml` already ran, and the by-hand list needs Oskari anyway. It would also be one more workflow to keep pinned, for a command used a few times.
- **Rejected: launch as a gate on the Vercel production build.** It would hold back every ordinary change until the domain and all texts are final.

## What runs where

| Place | Command | Started by | What U9 adds | Writes | Secret |
|---|---|---|---|---|---|
| Oskari's computer | `bun run launch` | Oskari, before launch | the whole command | nothing of its own; the check inside it writes its usual git-ignored files | none |
| Oskari's computer | `bun run check` | Oskari, before work lands on `main` | tests, lint blocks, floors, the U5 change | git-ignored files only | none |
| GitHub Actions, `check.yml` | `bun run check` | every push, tags included | the same | nothing kept | none |
| GitHub Actions, `profile.yml` | `bun run check`, then `profile:publish` | Oskari, from `main` | the same tests; the publish step is unchanged | the GitHub profile, as before | `PROFILE_TOKEN`, in the publish step only, as before |
| Vercel, preview and production | `bun run check` (`buildCommand`) | every branch push | the same | `dist/`, which it serves | none |

`check.yml` has `on: push` with no filter, so pushing the launch tag starts one more run of the same check. That is harmless, and the commit has already passed.

## What changes in the repository's configuration

| File | Change | Effect |
|---|---|---|
| `package.json` | one script, `"launch": "bun scripts/launch/run.ts"`, after `linkedin:published` | none on a push; the `check` line stays as it is |
| `eslint.config.ts` | five blocks, before the last U6 block | run in `bun run lint` |
| `vitest.config.ts` | 80% line floors for `src/lib/launch/**` and `scripts/launch/**` | run in `bun run test` |
| `package.json` dependencies, `bun.lock` | none (TS-U9-9) | the frozen install and the Bun cache key stay the same |
| `vercel.json`, `.github/workflows/`, `.gitignore`, `.prettierignore` | none | |

`config.test.ts` fails if the `launch` line differs or a floor is missing. It also fails if any other `package.json` script, a workflow file or `buildCommand` **runs the launch command**, which means that this pattern matches:

```text
/\b(?:run|bun)\s+(?:-\S+\s+)*['"]?launch(?![\w:-])|scripts[\\/]launch(?![\w-])/
```

| Reported | Not reported |
|---|---|
| `bun run launch`, `bun launch`, `npm run launch`, `bun run --silent launch`, `bun run "launch"` | `relaunch`, `chromium.launch()`, a job or tag named `launch`, a comment such as `# the site launch is by hand` |
| `bun scripts/launch/run.ts`, `scripts\launch\run.ts` | `bun run launch-notes`, `bun run launch:notes`, `scripts/launch-notes.ts` |

- The pattern was tried on 2026-12-28 with 10 bad and 11 good samples, all as intended. It matches nothing in today's workflow files or `vercel.json`.
- It reads text, not YAML. A comment that quotes the command itself, or a path filter on `scripts/launch/`, is reported too.
- It would miss a command put together from variables. Review of a workflow change covers that.

## Step and gate map

| Order | Step in `bun run check` | What U9 adds | Fails on |
|---|---|---|---|
| 1 to 3 | `writing:check`, `profile:check`, `linkedin:check` | nothing | as before |
| 4 | `typecheck` | the launch code and tests; `unresolved` as a required field of `ShownNumbersPayload` | a type error, or a place that forgets `unresolved` |
| 5 | `lint` | the five blocks | network, environment, git or writing code in launch's own files; a file outside the allow-list |
| 6 | `test` | the `tests/launch/` suite, the changed U5 tests, the two floors | a failing test or a folder under 80% |
| 7 | `build` | the `unresolved` key in `.astro/shown-numbers.json`; the About markers | as before; U9 adds no build error |
| 8 | `verify:built` | nothing; it ignores the extra key | as before |

## How the U5 change flows through the build

1. While `astro build` draws the pages, U5's collector notes the numbers it could not draw, as today.
2. At the end of the build, `checkCollected` prints the same warnings in the same order. They now come from the shared `unresolvedWarnings`.
3. `writeShownNumbers` writes `.astro/shown-numbers.json` with a fourth key, `unresolved`. An empty list is written too.
4. `verify:built` reads `builtAt`, `commit` and `numbers`, as before.
5. Only `bun run launch` reads `unresolved`, for item 5.

- **Where the file goes.** `.astro/` is ignored by git and is not in `dist/`. In GitHub Actions the file disappears with the runner. On Vercel only `dist/` is served, so the file is never public.
- **An older file.** After U9 lands, a local `.astro/shown-numbers.json` from an earlier build has no `unresolved`. Launch always runs the check first, so the file is new when it reads it. If it isn't, item 5 fails instead of passing.
- **About.** The published page gains `data-testid` attributes and nothing a reader sees. A preview review is not required by the team rule, because no page looks different.

## The fixture in GitHub Actions and on Vercel

`.gitignore` leaves out `dist/` and `.astro/` in every folder, not only at the root. A fixture committed under those names would exist on Oskari's computer and be missing everywhere else. This was checked again with `git check-ignore` on 2026-12-28:

| Path | Ignored by git |
|---|---|
| `tests/fixtures/launch/complete/dist/`, `tests/fixtures/launch/complete/.astro/` | yes, so these names are not used |
| `tests/fixtures/launch/complete/site/`, `complete/content/`, `complete/brand.yaml`, `golden/` | no |
| `tests/fixtures/record/`, its `.aidlc-engine/` folder included | no |
| `tests/.tmp/launch/` | yes, as intended: built during the test and removed after it |

- **Built, not downloaded.** `buildFixture` copies the committed inputs to their real names under `tests/.tmp/launch/` and generates the rest with the project's own code. It needs no git, network or earlier build, so it works in Vercel's clone, which has no `.git`.
- **A missing input stops the tests.** The copy step throws. No test skips itself because a file is absent.
- **Before the U9 commit**, `git ls-files --others --ignored --exclude-standard tests/fixtures/launch` must print nothing. Any line is a fixture file that would not reach GitHub.
- **A fresh checkout is enough.** No U9 test needs `dist/` or `.astro/` (NFR10.48). The first `check.yml` run of the U9 branch proves it.

## Line endings

Oskari's git has `core.autocrlf` set to `true`, and the repository has no `.gitattributes`. So git can put CRLF line ends in his working copy, while GitHub Actions and Vercel get LF.

| What | How it stays the same everywhere |
|---|---|
| README, `fields.json` and the writing, read by launch | CRLF is read as LF; `line-ends.test.ts` runs both forms and compares the output (NFR10.43) |
| The two golden reports in `tests/fixtures/launch/golden/` | the test must read CRLF as LF before comparing, as `golden()` in `tests/github/fixtures.ts` does. Otherwise it would pass in Actions and fail on a fresh Windows checkout |
| The receipts digest | already reads CRLF as LF (U3) |
| Printed paths | always forward slashes |

**Rejected: a `.gitattributes` file that forces LF.** It would solve this for all files at once, but it touches every Unit's files for a problem the tests already handle.

GitHub Actions runs on Linux only. The Windows side is covered by `bun run check` on Oskari's computer, and Ctrl+C on Windows is tried by hand at Build and Test.

## The launch routine, and where launch sits

This is W3 of the functional spec with the pipeline's part added. Launch is the last gate before the push.

| # | Step | Where | Gate |
|---|---|---|---|
| 1 | Replace every draft, `links.site` included once the domain is set in Operation | local | |
| 2 | Approve the final AI-DLC gate | local | nothing is added to the record after this |
| 3 | `bun run receipts`, then commit the export with the record and its audit shard | local | |
| 4 | `bun run profile` and `bun run linkedin`; commit `out/` if it changed | local | |
| 5 | **`bun run launch`** | local | exit code 0. Fix each FAIL, commit, and run it again |
| 6 | Push to `main` | GitHub, Vercel | `check.yml` green, Vercel's publish succeeds, and the release smoke check of `team.md` passes |
| 7 | "Before announcing": the `profile` workflow and its runs 2 to 6, LinkedIn, `bun run linkedin:published`, commit and push | GitHub, LinkedIn, local | `check.yml` green again |
| 8 | Tick the LinkedIn and content review groups | by hand | |
| 9 | `git tag launch`, then push the tag | local | |

Three points keep step 5 meaningful:

- **Launch reads the working folder, not a commit.** Run it with `git status --porcelain` empty, then push that same commit. Otherwise the site could go live without a fix that launch saw.
- **Run it in an ordinary terminal, with no AI-DLC work going on.** AI-DLC adds to the audit log, and that makes the export stale. If a gate is approved in between, go back to step 3.
- **Step 7 changes files after launch passed** (the LinkedIn snapshot and perhaps `limits.ts`). Recommended, not required: run `bun run launch` once more before the tag.

**Nothing forces step 5.** Vercel publishes any `main` commit that passes `bun run check`, drafts included, as it does today. Launch is a rule Oskari follows, not a lock. The security design accepts this for a team of one.

## The U9 release itself

**Where the repository stands (checked 2026-12-28).** `main` on GitHub holds one commit, the AI-DLC shell and design brief. The code of U1 to U8, both workflow files and `vercel.json` are on Oskari's computer and not committed. `check.yml` has never run, and GitHub lists no deployment. So the first push tests the whole pipeline at once, not only U9. Two things follow:

- **Commit U1 to U8 before U9's Code Generation, if possible.** Then U9 gets a commit of its own that can be reviewed and reverted alone. Without it, the "unchanged files" review in step 3 and the U9-only revert below are not possible.
- **Until a first Vercel deployment exists**, "the previous version stays live" means that nothing is live yet. Whether a Vercel project is already connected to the repository was not checked; Operation confirms it.

The steps:

1. Finish the AI-DLC step, then run `bun run receipts` as the last thing before the commit (U3).
2. Run the fixture command above, and `bun run check`.
3. Commit everything together: code, tests, fixtures, the export and the record. U9's own diff must not touch `.github/`, `vercel.json`, `.gitignore`, `bun.lock`, the dependencies or the `check` line.
4. Push the Bolt branch and wait for a green `check.yml`, which runs on Linux from a fresh checkout. Then squash-merge to `main`.
5. Run the smoke check that is possible at that point:

| State | Smoke check for the U9 release |
|---|---|
| No Vercel project connected | None on a live site. A green `check.yml` and a look at About in `bun run preview` close the release. The live check waits for Operation |
| Vercel publishes, but the own domain is not set up | The checks of `team.md` on the project's `vercel.app` address: the homepage loads, every menu page opens, each claim shows its receipt with a working link. Plus one look at About: same text and layout as before |
| The own domain is set up (chosen in Operation) | The full release smoke check of `team.md`, on the own domain |

`team.md` counts a change as released only after the smoke check on the own domain. So that part stays open until Operation, for U9 as for every earlier Unit.

U9 can be released while launch still reports FAIL. That is expected until the drafts are replaced.

## What fails, and how it is noticed

| Failure | Where | How Oskari notices | Effect on the live site | Response |
|---|---|---|---|---|
| A launch item fails | local | `FAIL` with its lines, exit code 1 | none | Fix what the line names, commit, run again |
| `bun run check` fails inside launch | local | the check's own output, then the stop line, exit code 1 | none | Fix it, run again |
| Item 8 is stale | local | `receipts: export is stale; run bun run receipts, then commit` | none | Go back to step 3 |
| Item 5 says the numbers are not from this run | local | that line | none | Run launch again. If it repeats, the U5 change is broken |
| A U9 lint, type, test or floor failure | the check | red `check.yml` run and GitHub's email; Vercel's failed-deployment notice | none: the previous version stays live | Fix on the branch, or roll back |
| A fixture file is ignored by git | `check.yml`, step 6 | `bun run test` passes locally and fails in Actions with a missing file | none | Rename the folder; never use `git add -f` |
| A record link points to a file that is not committed | locally a warning, in `check.yml` a failure | a `record-link` line in the log | none | Commit the record with the export |
| The check gets close to 3 minutes | `check.yml` | the run time, read at Build and Test | none | Reduce fixture builds in the tests; never lower a floor |
| Launch passes something that is wrong | after launch | the smoke check, or a reader | the wrong text is live | Fix the text and release; then add the case to the item's tests |

GitHub's email and Vercel's notice are the ones U5 set out in its `monitoring-design.md`. U9 adds no monitoring.

## Rollback

| Problem | Undo |
|---|---|
| The U9 commit broke a page or the build | 1. In Vercel, promote the previous production deployment. 2. Revert the squashed U9 commit on `main` with the steps below. 3. When the check passes, promote the revert's deployment, because Vercel's Instant Rollback turns automatic promotion off (U1, U6) |
| Only the `launch` command is wrong | No Vercel action, since no page depends on it. Fix it in a new commit, or revert the U9 commit with the steps below |
| Launch passed, but the released site is wrong | The same Vercel promotion, then fix the content in a new commit, or revert the content commit with the steps below. For the GitHub profile, follow U7's "Rollback and stopping"; for LinkedIn, U8's "Rollback and recovery" |
| The launch tag is on the wrong commit | `git tag -d launch` and `git push origin :refs/tags/launch`, then tag the right commit. Nothing deploys from the tag |

These steps need an earlier production deployment and a commit that holds only U9 (see "The U9 release itself"). If U9 goes out in the very first push, there is nothing to go back to: fix it in a new commit.

### Reverting a release commit

A release commit holds code, the receipts export, the AI-DLC record and its audit shard. A plain `git revert` would therefore also take the export back to its older numbers, and remove U9's record files and audit lines from `main` (they would stay in git's history). It would usually not even run: AI-DLC adds to the audit shard all the time, so git either refuses because of uncommitted lines or stops on a conflict.

The record tells what happened, the revert included, so it stays. Only the code is undone. In an ordinary terminal, with no AI-DLC work going on:

1. Commit the record as it is now: `git add aidlc`, then `git commit -m "Record so far"`. `git status --porcelain` must then be empty.
2. `git revert --no-commit <U9 commit>`. A conflict in `aidlc/` or `src/data/receipts.json` is expected here.
3. `git checkout HEAD -- aidlc src/data/receipts.json`. This keeps today's record and export, and clears those conflicts. A conflict in any other file means later work touched the same code, and is solved by hand.
4. `bun run receipts`, so the export matches the record that stays.
5. `bun run check`.
6. `git add src/data/receipts.json`, then `git commit -m "Revert u9-consistency-check"`. `git status --porcelain` must be empty again.
7. Push. The regenerated export is in the same commit as the revert, so GitHub Actions and Vercel build with it.

Steps 1 to 3 were tried on 2026-12-28 in a scratch repository with an audit file that had gained later lines. The plain revert was refused, then conflicted; with these steps only the code went back, and every audit line stayed.

**What leaves `main`:** the `launch` command, its tests and fixtures, the lint blocks and floors, the `unresolved` key and the About markers.
**What stays:** the whole of `aidlc/`, and `out/`, which U9 does not change. U9 changes no committed file's format, so the older code can read the new export. `.astro/shown-numbers.json` is written again by every build.

## Run time and cost

| Part | Limit | Checked |
|---|---|---|
| Launch on top of the check | under 5 seconds (NFR10.44) | three timed runs at Build and Test |
| Items and report alone | under 1 second | `timing.test.ts`, on every push |
| Whole `bun run check` in `check.yml` | under 3 minutes (U5 NFR10.13); the job stops at 10 | the U9 commit's run |

The last recorded full check on Oskari's computer took about 1 minute 32 seconds (U8 `code-summary.md`), before U9. How much U9's tests add is not known yet. The part to watch is `inputs.test.ts`, which builds one fixture copy per case.

**Cost: none expected** (NFR9.3). U9 adds no service, account, API or package. GitHub Actions minutes on standard runners are free for public repositories, and `kaipainenoskari/brand` is public (checked 2026-12-28 with `gh repo view`, read only). Vercel builds stay on the free tier, with no new setting.

## Security implications

- **No new access.** `check.yml` keeps `contents: read`, `persist-credentials: false`, its pinned actions and its timeout. `profile.yml` and `PROFILE_TOKEN` are unchanged.
- **No secret.** Launch reads no environment variable, so nothing is added to GitHub, Vercel or Oskari's computer. Its child process inherits the terminal's environment, and launch never looks at it (NFR5.30).
- **New: code that starts a process.** Only `check-process.ts` may do so, with a fixed program and arguments and no shell. Lint and `check-process.test.ts` run on every push.
- **The tests also run on GitHub and Vercel.** They have no network (`tests/setup/no-network.ts`) and use invented data. One test starts a short Node program that only exits.
- **Public files.** The repository is public, so the fixtures and golden reports are too. They hold only invented people and addresses, in the `(at)` form in any report. The real address is written only as `oskari.kaipainen(at)hotmail.com`.
- **The printed report** masks addresses and removes the local folder path, so it can be pasted elsewhere. The output of `bun run check` above it is not cleaned by launch.

## Left for later stages

**Build and Test (U9)**
- One real `bun run launch` on today's data: items 1, 3, 4 and 7 FAIL, item 8 is recorded as it comes out, and `$LASTEXITCODE` is 1.
- One run from a clean working tree or scratch copy. Afterwards `git status --porcelain --untracked-files=all` is empty, and `HEAD` and the tags are unchanged.
- Ctrl+C during the check, once directly and once through `bun run`, with the process list after 5 seconds.
- Three timed runs, and the run time of the U9 commit in `check.yml`.
- `dist/about/index.html` before and after the change, compared without the new attributes.
- The first green `check.yml` run from a fresh checkout.

**CI Pipeline**
- Nothing to add for U9. Keep the launch command out of every workflow: `config.test.ts` fails on a workflow that runs it. Names, comments and other tools' `launch()` calls are fine. The exact pattern is under "What changes in the repository's configuration".

**Operation**
- Confirm whether a Vercel project is connected to the repository. GitHub listed no deployment on 2026-12-28.
- Once the domain is chosen, run the release smoke check of `team.md` on it for the first time.
- The domain sets `links.site`. After that `bun run profile` and `bun run linkedin` must run again, and items 3, 4 and 7 can pass.
- The launch routine above, the tag, and the favicon and `robots.txt` decision.
- Operation adds to the AI-DLC record, so steps 3 to 5 come after its last gate.

## Sources

- `nfr-design/security-design.md` and `nfr-design/logical-components.md`: the sections under "Builds on".
- `functional-design/functional-spec.md`: Scope, W1 to W3, "The by-hand list", "Hand-offs"; `rules.md`: BR1.1 to BR1.8, BR6.1, BR6.2, BR9.1.
- `nfr-requirements/security-requirements.md` and `tech-stack-decisions.md`: the NFRs and decisions named above.
- `inception/domain-design/components.md`: ConsistencyCheck. There is no `contract-summary.md` for this project.
- Earlier Units' `infrastructure-design/`: U5 `cicd-pipeline.md` (no `.git` on Vercel, rollback) and `monitoring-design.md` (failure notices); U6 `cicd-pipeline.md` (Instant Rollback and promotion); U7 `cicd-pipeline.md` (`profile.yml`, "Rollback and stopping"); U8 `cicd-pipeline.md` (format, "Rollback and recovery").
- Code and configuration read on 2026-12-28: `package.json`, `vercel.json`, both workflow files, `.gitignore`, `.prettierignore`, `eslint.config.ts`, `vitest.config.ts`, `src/integrations/shown-numbers.ts`, `scripts/verify/shown.ts`, `scripts/verify/record-links.ts`, `src/lib/receipts/digest.ts`, `tests/github/fixtures.ts`.
- Commands run on 2026-12-28, read only: `git check-ignore`, `git config core.autocrlf`, `git ls-remote`, `gh run list`, the repository's deployment list, `gh repo view kaipainenoskari/brand --json visibility`.
- Memory: `team.md` Way of Working, Testing Posture and Deployment; `project.md` Forbidden (never commit a secret); operation phase rules (rollback steps, smoke check, security implications).

## Assumptions & Open Questions

None.

## Review fixes (iteration 1, READY: 4 Minor)

| # | Severity | Finding | Fix |
|---|---|---|---|
| 1 | Minor | The rollback said the export is untouched by a revert, did not commit the regenerated export before the push, and later audit lines would block the revert | "Reverting a release commit" says what a plain revert would take away, keeps `aidlc/` as it is now, and commits the new export with the revert. Switching Vercel back still comes first |
| 2 | Minor | The release smoke check needs the own domain and a Vercel deployment, and neither exists yet | Step 5 of "The U9 release itself" has one row per state. Operation confirms the Vercel project and runs the first check on the own domain |
| 3 | Minor | The ban on the word `launch` in workflow files also caught harmless names and comments | Narrowed to what runs the command, with the exact pattern and samples. NFR10.38 in `security-requirements.md` and "Staying out of the push" in `security-design.md` are corrected with dated notes |
| 4 | Minor | NFR7.9 pointed only at the hand review | `traceability.json` points at `by-hand.test.ts` in step 6 of the step and gate map, with the hand review second |
