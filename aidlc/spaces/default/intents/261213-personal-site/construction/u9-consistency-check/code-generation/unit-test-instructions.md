# Unit test instructions: u9-consistency-check

Builds on:
- `code-generation-plan.md` (this folder);
- `construction/u9-consistency-check/nfr-design/logical-components.md` ("Ports", "The fixture", "Test plan", the lint text and samples) and `security-design.md` ("The recorded run", "One broken input at a time", "Test design per NFR");
- `construction/u9-consistency-check/nfr-requirements/security-requirements.md` (NFR10.38 to NFR10.48 and the NFR10.41 table);
- `construction/u9-consistency-check/infrastructure-design/cicd-pipeline.md` (the workflow pattern, line endings, the ignored-file command);
- the Vitest setup from earlier Units: V8 coverage over `src/**/*.ts` and `scripts/**/*.ts`, a global `lines: 80`, `setupFiles: ['tests/setup/no-network.ts']`, `unstubGlobals: true`.

## Runner

Vitest is already set up. U9 adds no package and no test tooling (TS-U9-9). The tests use `vitest`, `eslint` (the `ESLint` class, as `tests/linkedin/lint.test.ts` does) and Node's own modules.

Changes to `vitest.config.ts`:
- line floors of 80% for `src/lib/launch/**` and `scripts/launch/**`, each held on its own;
- everything else stays: `include`, `exclude`, `setupFiles`, `unstubGlobals`, the global floor and every earlier floor.

Vitest runs under Node, not Bun, so `Bun` does not exist in a test and `import.meta.main` is not true. Importing `scripts/launch/run.ts` must run nothing.

## Commands

All commands run from the repository root, as written.

**1. U9's tests and the U5 tests it changes, unit-scoped, without coverage:**

```
bunx vitest run tests/launch tests/site/shown-numbers-integration.test.ts tests/site/fixture-build.test.ts
```

**2. Regression for the U5 change and the lint blocks:**

```
bunx vitest run tests/site tests/verify tests/verify-built.test.ts tests/linkedin/lint.test.ts tests/linkedin/config.test.ts tests/github/lint.test.ts tests/github/workflows.test.ts tests/diagrams/lint.test.ts tests/lint-no-network.test.ts
```

**3. U9's own coverage, unit-scoped.** Run it as its own command, with no step after it:

```
bunx vitest run tests/launch --coverage '--coverage.include=src/lib/launch/**' '--coverage.include=scripts/launch/**'
```

- The narrowed `include` measures only U9's two folders. No threshold is changed.
- If it exits non-zero only because an earlier Unit's folder floor matches no file in this run, with every test passing, record that. It is not a failed test.
- Build and Test's full `bun run test` is the check that decides.

**4. Fixture files that git would ignore.** It must print nothing:

```
git ls-files --others --ignored --exclude-standard tests/fixtures/launch
```

**5. One area at a time**, for example:

```
bunx vitest run tests/launch/items
bunx vitest run tests/launch/inputs.test.ts
bunx vitest run tests/launch/recorded-run.test.ts
bunx vitest run tests/launch/lint.test.ts tests/launch/config.test.ts tests/launch/source-scan.test.ts
```

`bun run check` runs everything, with all floors. `bun run launch` is not a test. The plan runs it once by hand, and no test may start either of them (NFR10.48).

## Test files

All are in `tests/launch/` unless a path is given.

| File | Happy path | Edge and error cases | Covers |
|---|---|---|---|
| `text.test.ts` | BR2.1's examples; same target with a trailing slash | an address across character 80; escape codes; a hidden character inside an address; upper case; an emoji at the cut; Windows paths; cleaning twice; a thrown non-`Error` | BR2.1, BR10.4, NFR6.20, NFR6.21 |
| `readme.test.ts` | U7's real `render()` with `&`, `_`, `[` and a leading `1.` | CRLF; no Now block; a claim without a link; a link with parentheses | BR2.1, NFR13.10 |
| `copy.test.ts` | every message word for word | non-ASCII in a status word, box or indent; a `copy.ts` phrase in another launch file | NFR2.11, NFR7.9 |
| `pages.test.ts` | facts of the fixture's pages | an unparsable page; no `dist/`; a link before the first `h2`; two `row-title` in a row; a broken `%` code; a missing record file | BR1.8, BR3.1, BR7.3 |
| `sources.test.ts` | every input loads | four staleness results; a broken snapshot; `fields.json` with a number; a missing `out/`; the file constant equals U5's; no `tests/.tmp` in a stored path | BR1.3, NFR10.41, NFR10.42 |
| `items/identity.test.ts` | the fixture passes; README with Markdown characters passes | one per BR2.2 to BR2.4 mismatch; no ongoing entry; literal `&amp;` | BR2.2 to BR2.5 |
| `items/entries.test.ts` | the fixture passes with its note | a missing, extra or swapped row; a changed summary; a stray summary; wrong ongoing dates; no entries | BR3.1 to BR3.3 |
| `items/claims.test.ts` | the fixture passes | a missing link; `/work#nowhere`; a page not built; a README claim without a link; no claims | BR4.1 to BR4.3 |
| `items/links.test.ts` | the fixture passes | one page differs; About's second group differs; a draft once "on every page"; a wrong website; a missing README link; a missing main page | BR5.1 to BR5.4 |
| `items/numbers.test.ts` | clean numbers pass | a wrong value; a missing receipt; two backed claims; one and three unresolved; missing, malformed, no `unresolved`, too old | BR6.1, BR6.2, NFR13.8 |
| `items/guides.test.ts` | the fixture passes with its note; `Bolt` in a code fence | `Bolt` in the general part with its line; each missing direction; `/work/#nowhere`; a missing record file; an `http:` link; a broken `%` code; no guides | BR7.1 to BR7.4 |
| `items/drafts.test.ts` | the fixture passes | a draft path; no photo; a draft note; no sources; one published guide; two notes; a LinkedIn field over its limit; a duplicate listed once | BR8.1 to BR8.4 |
| `items/receipts.test.ts` | current passes | stale; audit missing; error | BR9.1 |
| `items/index.test.ts` | eight items in order | item 2 throws and the others report; a thrown non-`Error`; `BY HAND` lines kept; code-unit order | BR1.5, NFR13.9 |
| `by-hand.test.ts` | four groups in order; every content path exists; every other `copy.ts` is listed; the job title line | the LinkedIn render can't run; a leftover file is named and still exists; `out/` missing; `out/` unreadable | BR11.1, BR11.2, NFR7.9 |
| `report.test.ts` | the golden all-pass report | the golden report with a FAIL, a note and a by-hand line; summary counts; exit codes; no escape character | BR1.6, BR10.1, BR10.2, NFR2.11, NFR13.11 |
| `check-process.test.ts` | the exact `spawn` call; a real short program that exits 0 | exit 1; exit 7; can't start; Ctrl+C with exit 0; a child that is killed; the listener is removed | BR1.4, NFR10.40 |
| `main.test.ts` | the complete fixture exits 0; ports in order, the check once | every exit code row; a throwing staleness; a cut-label warning fails nothing; eight item lines; importing runs nothing | BR1.2 to BR1.6, BR10.3, NFR10.39, NFR10.42, NFR10.45, NFR10.46 |
| `inputs.test.ts` | none: every case is a broken input. A missing LinkedIn snapshot must fail nothing | one case per row of the NFR10.41 table, missing and malformed | NFR10.41 |
| `recorded-run.test.ts` | the recorded run only reads, inside the root, and sees every loader | two must-be-caught cases: a path outside the root, and a real write | BR1.7, NFR8.10, NFR11.20 |
| `safe-output.test.ts` | normal text unchanged | an invented address on five routes; one error with a line break, escape code, repository path and stack | NFR6.20, NFR6.21 |
| `env.test.ts` | the fixture run passes with the sentinel set | the sentinel is not in the output; it is restored after a failure | NFR5.30 |
| `line-ends.test.ts` | LF and CRLF give the same output | no backslash in a printed place | NFR10.43 |
| `timing.test.ts` | items, by-hand list and report under 1,000 ms | none: one limit | NFR10.44 |
| `lint.test.ts` | the "Must pass" samples; the final configuration per folder | one bad sample per ban, per folder | NFR5.29 to NFR5.31, NFR10.45 |
| `config.test.ts` | the exact `launch` line; both floors; no other script, workflow or `buildCommand` runs launch | the design's bad and good samples; a floor of 79; a missing floor | BR1.1, NFR10.38, NFR10.47 |
| `source-scan.test.ts` | today's files pass | bad samples for the six started-check patterns, `_TOKEN`, `stubGlobal` and an import of `lib/launch` from elsewhere | NFR5.30, NFR10.48 |
| `about-markers.test.ts` | all six markers are in `about.astro` | each marker removed in turn is reported | NFR11.22 |
| `tests/site/shown-numbers-integration.test.ts` (changed) | one undrawn number is written; the existing cases, with `unresolved` in the three payload literals | two entries out of order print as recorded and are written sorted; an empty list; both message forms | NFR11.21 |
| `tests/site/fixture-build.test.ts` (changed) | the real two-page build writes `unresolved: []` | the existing cases | NFR11.21 |

Every component has 5 to 8 cases or more (Standard strategy). `receipts.test.ts` has one per result, because it has only four.

## Fixtures

**Committed, under `tests/fixtures/launch/`:**

| Path | Holds |
|---|---|
| `complete/brand.yaml` | an invented person without drafts; role `Software Engineer`; two experience entries and one education entry; four claims; site `https://example.test/` |
| `complete/content/` | two guides and three notes, published, with sources |
| `complete/aidlc-terms.yaml` | a short term list with `Bolt` |
| `complete/site/` | nine small built pages. Named `site/`, because git ignores every folder called `dist/` |
| `golden/report-pass.txt`, `golden/report-fail.txt` | the two expected reports, written by hand |

**Built by `tests/launch/fixture.ts`** under `tests/.tmp/launch/`, from those files, `tests/fixtures/record/` and `tests/fixtures/memory/`:
- `dist/`, the record and the rules folder in their real places;
- `src/data/receipts.json` from the real `buildReceipts`, with a fake git reader and a commit of 40 `a` characters;
- the README and `fields.json` from U7's real `render()`;
- `.astro/shown-numbers.json`, with `builtAt` one minute after the start time.

Rules for test data:
- **Item tests** load the fixture once per file and change one value in memory. They never edit the loaded object.
- **`inputs.test.ts`** breaks one file in its own copy, because it tests how the loaders react.
- **CRLF copies** are built in the test and never committed.
- **Golden files** are read with CRLF turned into LF. Otherwise they would pass in GitHub Actions and fail on a fresh Windows checkout.
- **Expected values** are written in the test or the golden file. They are not computed by the code under test.
- **No plain address** in a fixture or test file. Build an invented one at run time from parts.
- **Clean up** in `afterAll`. Remove only the folders the file made.

## Mocking

| What | In tests |
|---|---|
| `CheckPort` | a function that returns a fixed outcome and counts its calls |
| `SpawnCheck` | an `EventEmitter` with a `kill` that notes calls. One test starts a real, harmless Node program |
| `Sources` | the real one on a fixture folder, or one that throws |
| Clock | a fixed number of milliseconds |
| `Output` | one list of lines, with the stream each went to |
| `node:fs` | wrapped, not replaced, in `recorded-run.test.ts` only |

- Do not mock the loaders of U2 to U5 or the renders of U7 and U8. The tests must show that launch works with the real ones.
- `main()` always gets its `deps`, and `checkProcess()` always gets a `spawn`. No test calls `defaultDeps()`. `source-scan.test.ts` checks all three.
- In `lint.test.ts`, write samples as one-line strings, and do not use `child_process` in the dynamic `import()` sample. The source scan would report the file.

## The offline and no-secret guarantee

- `tests/setup/no-network.ts` makes `fetch` throw in every test. No U9 test uses `stubGlobal`.
- No U9 test needs a token, an account, the network or git.
- `env.test.ts` is the only U9 test that changes `process.env`, and it restores it in `finally`.
- No U9 test reads the repository's own `dist/` or `.astro/`, so a fresh checkout is enough.
- U9's tests write only under `tests/.tmp/`.

## Coverage floors

- 80% lines globally, as before.
- 80% lines in `src/lib/launch/**` and in `scripts/launch/**`, each on its own (NFR10.47). `types.ts` is excluded, as in every Unit.
- `src/integrations/**` keeps its floor after the U5 change.
- Expected to stay unreached: `defaultDeps()` and the `import.meta.main` lines in `run.ts`, and the default `spawn` in `check-process.ts`.
- If a folder is under its floor, add tests. Never lower a floor or add an exclusion.

## Expected results

- **Command 1:** every test passes.
- **Command 2:** every test passes. The only edits to earlier tests are the ones in the last two rows of the table.
- **Command 3:** every test passes, and both U9 folders report at least 80% lines.
- **Command 4:** no output.
- **After any run:** `tests/.tmp/launch/` is empty or gone.
- **No test output** holds a plain email address, a token-shaped string or a request to the network.
- **`bun run launch` on today's data** exits 1, with items 1, 3, 4 and 7 as FAIL, because the drafts and the site address are not final. Item 8 depends on when `bun run receipts` last ran. That is the expected result of the command, not a failed test.
