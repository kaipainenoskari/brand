# Code summary: u9-consistency-check (the launch check)

**Developer:** aidlc-developer-agent (built the code from the approved plan)

Builds on: `code-generation-plan.md` and `unit-test-instructions.md` (this folder, approved), and `construction/u9-consistency-check/functional-design/`, `nfr-requirements/`, `nfr-design/` and `infrastructure-design/`, with their later corrections and review fixes.

## Result

`bun run launch` works. It runs `bun run check`, compares the site, the GitHub profile files and the LinkedIn checklist with brand data in eight items, and prints the by-hand list. On today's data it says "not ready", as the plan expected, because the content is still in draft.

- **Full check:** the last `bun run check` passed: exit 0, 2,166 tests in 159 files, 10 pages built, `verify:built` passed.
- **U9's own tests:** 387 tests in 28 files in `tests/launch/`, plus the new cases in two U5 test files.
- **Nothing was committed.** Every file is in the working tree. Before and after this Unit the branch is `main` at `fcd497b`, and U1 to U8 are not committed either.

## Coverage

Lines, from the full `bun run test`. No floor was lowered and no exclusion was added.

| Threshold | Lines |
|---|---|
| global | 98.09% (98.01% before U9) |
| `src/lib/launch/**` (new) | 100%, and 99.33% in `items/` |
| `scripts/launch/**` (new) | 95.5% |
| `src/integrations/**` (U5) | 100% |

Not reached, as the test instructions expected: `defaultDeps()` and the `import.meta.main` line in `run.ts`, and the default `spawn` in `check-process.ts`. The real launch run below used all of them.

## Before and after

| Check | Before U9 | After U9 |
|---|---|---|
| `bun run check` | exit 0 on the second run (see "Known risk") | exit 0 |
| Tests | 1,775 in 131 files | 2,166 in 159 files |
| `receipts:` lines of the build | `receipts: export is stale; run bun run receipts` | the same line |
| 28 files that must not change (hashes) | recorded | all the same, also after the launch run |
| `package.json` | recorded | only the `launch` line is new |

**About page:** the built `dist/about/index.html` is identical to the one before U9 once the 28 new `data-testid` markers are removed and white space is collapsed. This was checked after Step 3 and again on the final build.

**Timing line:** `bun run check` took 2 min 10 s before U9 and 2 min 07 s after, so the difference is within this computer's normal variation. `timing.test.ts` measured 42 ms for the items, by-hand list and report (limit 1,000 ms). The first full check with U9's tests took 2 min 42 s. `inputs.test.ts` was then changed to build two fixtures instead of 29, as the plan asks when the check nears 3 minutes.

## The real launch run

`bun run launch` ran once on the real files: **exit code 1**, 3 of 8 items pass, 25 by-hand items, 2 min 09 s with the check included. Every result is the one the plan expected.

| Item | Result | Why |
|---|---|---|
| 1 | FAIL | the draft `profile.currentRole` differs from the Smartly entry's draft role, in brand data and on About |
| 2 | PASS | |
| 3 | FAIL | the four README claims have no link, because `links.site` is a draft |
| 4 | FAIL | `links.linkedin` and `links.site` are drafts |
| 5 | PASS | |
| 6 | PASS | |
| 7 | FAIL | drafts in brand data, 2 guides and 3 notes in draft, missing sources |
| 8 | FAIL | `receipts: export is stale; run bun run receipts, then commit`: AI-DLC wrote to its record after the last export |

## Files

`source-manifest.json` lists every file.

- **Created:**
  - Pure comparisons in `src/lib/launch/`: `types.ts`, `text.ts`, `copy.ts`, `by-hand.ts`, `report.ts` and `items/` (one file per item, `need.ts`, `index.ts`).
  - Reading and starting in `scripts/launch/`: `pages.ts`, `sources.ts`, `check-process.ts`, `run.ts`.
  - 28 test files and the helper `fixture.ts` in `tests/launch/`; fixture inputs and two golden reports in `tests/fixtures/launch/`.
- **Changed:**
  - `src/integrations/shown-numbers.ts` (U5): the numbers no page could draw are written to `.astro/shown-numbers.json` as `unresolved`, and `unresolvedWarnings` is exported. Printed lines are unchanged.
  - `src/pages/about.astro` (U5): `data-testid` markers on the rows, nothing visible.
  - `eslint.config.ts`: allow-lists and bans for the two launch folders. `vitest.config.ts`: two 80% floors. `package.json`: the `launch` script, which is not part of `check`.
  - `tests/site/shown-numbers-integration.test.ts` and `tests/site/fixture-build.test.ts`: the new key and new cases. No existing assertion on a printed line changed.
  - `functional-design/rules.md`, BR1.1 `violation`: it said a test fails when something "names launch", which also caught harmless text. It now says "runs the launch command", as NFR10.38 does, with a dated note.

## Key decisions

- **Every input is a value or the error that stopped it.** One broken file fails only the items that need it. `inputs.test.ts` proves each row of the NFR10.41 table.
- **Launch gets one word from the check** (`passed`, `failed`, `interrupted`), so it can't depend on the check's printed text.
- **Launch only reads.** Lint bans everything else, and `recorded-run.test.ts` watches every file call of a full run.
- **Every printed line is cleaned**, so an email address shows only in its `(at)` form and no local folder path is printed.

## Traceability

`traceability.json` covers all 84 upstream ids and the sensor passes. 13 rows are `N/A`, because another Unit owns the id. The sensor accepts one file per `target`, so the test files are in a separate `test` field.

## Deviations from the plan

- **`inputs.test.ts` shares one fixture.** Each case breaks one input and puts it back from a clean second fixture, instead of having its own copy. The last test runs the complete fixture again and must pass, which proves nothing was left behind.
- **`ItemCheck` returns only problems and notes.** `runItems` adds the number, name, status and `BY HAND` line, so that line stays even when an item throws.
- **Extra exports:** `siteTarget` in `text.ts`, `SHOWN_FILE` in `sources.ts`, and some message functions in `copy.ts` beyond the spec's table.
- **`clean` also removes zero-width marks**, which could hide inside an address.
- **The shared review note prints once**, without a tick box, above the seven content review boxes.
- **Item 5 also fails with `nothing to compare: no shown numbers`** when the build listed no number at all (BR1.8). **Item 4 also reports** any other built page that can't be read.
- **The plan's table says today's photo entry is not set. It is set.** Item 7 fails for the drafts only.

## Not run or not verified

- **Ctrl+C on a real run**, on Windows or Linux. Only a fake child process was tested.
- **GitHub Actions.** Nothing is pushed, so `check.yml` has not run with these files.
- **Three timed launch runs** against the 5-second limit, and a run from a clean working tree. Both are hand-offs.

## Known risk

The first baseline check, before any U9 change, failed: 2 tests in `tests/receipts/real-record.test.ts` hit their 5-second limit while other programs were reading files. They passed alone and in every later full check. The test reads the real AI-DLC record, so it gets slower as the record grows. U9 did not change it.

## Hand-offs to Build and Test

- **Ctrl+C on Windows:** press it during the check, once with `bun scripts/launch/run.ts` and once with `bun run launch`. Look at the exit code and at the process list after 5 seconds.
- **Launch writes nothing:** one full run from a clean working tree or a clean scratch copy. `git status --porcelain --untracked-files=all` stays empty, and `git rev-parse HEAD` and `git tag` are unchanged (NFR11.20). This needs U1 to U9 committed, or the scratch copy.
- **Added check time:** the U9 commit's `check.yml` run stays under 3 minutes (NFR10.13).
- **Launch on top of the check:** three timed runs on the real files with a `passed` check port and a clock one second before `builtAt`, each under 5 seconds (NFR10.44). A run whose item 5 prints the not-from-this-build line does not count.
- **Item 8:** its result agrees with the staleness line the build printed. It did in the run above.
- **First `check.yml` run from a fresh checkout:** proves that no fixture is missing on GitHub. The ignored-file command prints nothing today.
- **Time limit in `tests/receipts/real-record.test.ts` (U3):** give the tests that recount the real record more than 5 seconds. They run inside `bun run check`, so a timeout would block a publish. It can't cause a false pass. See "Known risk".

## Code review (iteration 1, READY: 5 Minor)

| # | Finding | Outcome |
|---|---|---|
| R-01 | Item 6 passed when a guide page had no "In this build" heading, because no link was checked | Fixed. `PageFacts` gains `h2s`, and a missing or renamed heading is `"In this build" heading not found`. A heading with no links under it still passes: BR7.3 asks that every link resolves, and BR1.8's lists that may not be empty do not name links. Tests cover all three cases. |
| R-02 | The 5-second limit in U3's `real-record.test.ts` was not a hand-off | Added to the hand-offs above. The test is unchanged. |
| R-03 | "One of the two guides missing" accepted any `could not check:` line | Fixed. The case now expects `no guide uses workAnchor '#loop'`. |
| R-04 | A draft site address was read as an address with origin `null` | Fixed. A README that still has a Site link is now told `site link is a draft (profile.links.site)`. The same holds for LinkedIn. A test covers the Site case. |
| R-05 | The full-check figures were not re-run in the review | No change. The checkpoint reruns the full check. |

After the fixes, `bunx vitest run tests/launch` passes with 393 tests in 28 files (387 before). The type check, ESLint and Prettier are clean. The full check, the build and the real launch run were not repeated, so their figures above are from before these fixes.
