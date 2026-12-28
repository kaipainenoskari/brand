Builds on: `construction/u8-linkedin-checklist/functional-design/functional-spec.md` (W1 to W5, "The checklist file", "Messages", "Module layout", "Edge cases", "Hand-offs", and both "Review fixes" sections, which override earlier text), `rules.md` (BR1.1 to BR7.5), `entities.md`, `functional-design-questions.md` (Q1 to Q8, all A), `inception/requirements-analysis/requirements.md` (NFR5 to NFR11, NFR13), the earlier Units' NFR sets, which still apply unchanged (U1 NFR5.1 to NFR5.9 and NFR10.1 to NFR10.4; U5 NFR10.13; U7 NFR5.11 to NFR5.24, NFR10.17 to NFR10.23), and the tooling as it stands: `package.json`, `vitest.config.ts` (with `tests/setup/no-network.ts`), `eslint.config.ts`, `.github/workflows/check.yml`, `src/lib/github/` and `scripts/github/`.

# Security, privacy and reliability requirements: u8-linkedin-checklist

No questions file was needed for this step. Q1 to Q8 of Functional Design and its two review rounds settle the behaviour, and every choice below is a technical one that follows from them.

U8 is U7's pattern without the network and without a token. It reads brand data and the writing, and writes two committed files: `out/linkedin.md` (the paste checklist) and `out/linkedin-published.json` (the snapshot of what was last pasted). The brand repository is public at launch, so both files are public too (NFR8). U8's risks are therefore different from U7's:

- the email, a location or a phone number reaching a public committed file;
- a network call or secret creeping into code that needs neither;
- a render that differs between machines or runs, so `bun run check` fails for no reason, or a stale checklist that passes;
- a snapshot that is half-written, silently loses a field, or is overwritten while broken;
- mark published recording drafts, or leaving Oskari unsure which file was written.

The detailed requirements carry the inception NFR they refine, continuing each series after the last ID that U1 to U7 used (NFR5.24, NFR6.14, NFR7.6, NFR8.7, NFR9.1, NFR10.23, NFR11.10). As in U7, safe writes sit under NFR11 (a change never silently drops data) and determinism, staleness, timing and testability sit under NFR10 (the one check command).

## Privacy (NFR6)

| ID | Requirement | Pass condition |
|---|---|---|
| NFR6.15 | **Neither committed file holds an email address, a location or a phone number** (BR6.3, FR6.3). The field builder never reads `profile.email`; brand data has no location or phone field, and U8 adds none (Q1 A) | BR6.3's tests: a fixture whose `profile.email` is a sentinel string, and both outputs of the full fixture (the checklist and the snapshot JSON) searched for the sentinel, `@`, `(at)`, `mailto:` and the word `location`; any hit fails. The word `location` is searched for in the fixture outputs only, because the fixtures are controlled and Oskari's own writing may use the word legitimately. A second test searches the committed `out/linkedin.md` and `out/linkedin-published.json`, when they exist, for `@`, `(at)`, `mailto:` and the brand data email address only, so a hand edit or a draft that slipped an address into a used field fails `bun run check` |
| NFR6.16 | **The email rule holds by never writing the email.** The only contact text is the fixed by-hand line "Contact info: email in LinkedIn's own field, never in About" (BR6.2). The address `oskari.kaipainen(at)hotmail.com` is retyped by Oskari in LinkedIn's own contact field and never appears in `src/lib/linkedin/`, `scripts/linkedin/` or `out/` | BR6.2's golden test of the "By hand" block. A test reads every file under `src/lib/linkedin/` and `scripts/linkedin/` and fails if any holds `hotmail` or `(at)` |
| NFR6.17 | **The checklist links only to the site itself.** Its only URLs are `links.site` and the featured pieces built from it with `pieceHref` (BR1.6). It holds no image, badge or other link that loads from another site | A render test fails if the full fixture's checklist holds `![`, `<img` or `<iframe`, or any `http` URL whose origin differs from the fixture's `links.site` |

## No network and no secrets (NFR5)

| ID | Requirement | Pass condition |
|---|---|---|
| NFR5.25 | **U8 makes no network call** (ADR-005, BR7.1). LinkedIn has no API for personal profiles, so nothing in U8 needs one. The `src/lib/linkedin/**` lint block bans the `githubLibraryGlobals` list (`fetch`, `WebSocket`, `XMLHttpRequest`, `process`, `Bun`, `Date`, `performance`, `globalThis`), `import.meta` and dynamic `import()`. The `scripts/linkedin/**` block bans every `networkModules` entry and `child_process`, and the globals `fetch`, `WebSocket`, `XMLHttpRequest` and `Bun` (Module layout step 5) | A lint test in the style of `tests/github/lint.test.ts` runs ESLint on a sample file placed under each folder: one sample per banned global or module must report an error, and one clean sample must pass. The throwing `fetch` from `tests/setup/no-network.ts` stays on for every U8 test; no U8 test stubs `fetch` |
| NFR5.26 | **U8 reads no secret and no environment variable.** No file in `src/lib/linkedin/` or `scripts/linkedin/` reads `process.env`, `Bun.env` or `import.meta.env`, or names `PROFILE_TOKEN`, `GITHUB_TOKEN` or any `*_TOKEN`. The commands run the same with no environment set. The project rule "NEVER commit the GitHub token or any other secret" therefore has nothing to guard here | A test reads every file in both folders and fails on `process.env`, `.env` (as a property access), or `_TOKEN`. A test runs `main()` of `scripts/linkedin/render.ts` and `published.ts` with an empty injected environment and the fixtures, and both succeed |
| NFR5.27 | **U8 never depends on the GitHub profile code** (ADR-005). `src/lib/linkedin/` and `scripts/linkedin/` never import `src/lib/github/**` or `scripts/github/**` (in particular never `scripts/github/api.ts`, the one file that may call `fetch`). They also never import `src/lib/site/**` or `src/lib/receipts/**`. Shared text helpers come from `src/lib/text/` (TS-U8-4) | The lint test has one sample per banned import (`../github/markdown.ts`, `../../scripts/github/api.ts`, `../site/...`, `../receipts/...`), each of which must report an error |

## Content (NFR7, NFR8, NFR13)

| ID | Requirement | Pass condition |
|---|---|---|
| NFR7.7 | **U8's own fixed text is reviewed with the rest.** Every fixed message, heading and by-hand line lives in `src/lib/linkedin/copy.ts`, and the limit notes live in `src/lib/linkedin/limits.ts` (BR2.1). Both files go on the pre-launch content review list (C-01 to C-04), next to U7's `copy.ts`. Every other word in the checklist comes from brand data or the writing, which are reviewed already | The review itself is not machine-checked; the U9 launch checklist lists both files. A test fails unless `copy.ts` exports every message of the functional spec's "Messages" table and the four by-hand lines, so the reviewed file is the only place fixed text lives |
| NFR8.8 | **The checklist is built only from public brand data and the writing.** It never reads the receipts export, the AI-DLC record, the site library or any private repository (BR1.1, BR7.1) | The import lint of NFR5.27; `scripts/linkedin/sources.ts` reads only through U2's and U4's loaders and the one snapshot path, checked by a test that records every file the file port opens during a full render and fails on any path outside `src/data/`, `src/content/` and `out/linkedin*` |
| NFR13.5 | **The only numbers U8 writes are lengths, limits and dates.** Each length is counted from the text printed beside it, each limit comes from the `LIMITS` table, and each date comes from brand data or the snapshot. U8 makes no claim about the build | BR2.2, BR2.3 and BR1.7's tests |

## Cost (NFR9)

| ID | Requirement | Pass condition |
|---|---|---|
| NFR9.2 | **U8 costs nothing to run.** It needs no service, account, API or token. Its only CI cost is `linkedin:check` inside the existing `check.yml` run, on free public-repository minutes | NFR10.27's time limits |

## Determinism and staleness (NFR10)

| ID | Requirement | Pass condition |
|---|---|---|
| NFR10.24 | **The same inputs always give byte-identical output, on any machine, at any time** (BR1.7, BR3.4). `render()` reads no clock, locale, timezone, environment or commit. Numbers are grouped with a fixed comma rule, not `toLocaleString` or `Intl` (BR2.3). Sorting uses plain UTF-16 code-unit order (BR3.4), not `localeCompare`. Output is UTF-8 without a byte order mark, with LF line endings and one trailing newline (BR7.4) | BR1.7's test renders one fixture twice with two injected clocks and fails on any byte difference. A test fails if the checklist contains `\r` or starts with the bytes EF BB BF. The lint of NFR5.25 already bans `Date` in the library; in addition a test reads every file in `src/lib/linkedin/` and `src/lib/text/` and fails on `toLocale`, `Intl.` or `localeCompare` |
| NFR10.25 | **Windows line endings never make the check fail or the files churn.** Oskari's checkout has `core.autocrlf=true`, so committed text files may be CRLF on disk. `linkedin:check` turns CRLF into LF in the committed `out/linkedin.md` before comparing (BR7.3). Mark published's "rewrite the checklist only if it differs" (BR5.3) compares the same way, so a CRLF copy of an up-to-date file is never rewritten. The snapshot reader accepts CRLF between JSON tokens | BR7.3's test: a CRLF copy of a fresh render passes. A mark-published test with nothing changed and a CRLF checklist on disk fails if any file is written. A snapshot fixture saved with CRLF parses to the same fields as its LF copy |
| NFR10.26 | **A stale checklist fails the one check command** (BR7.3, FR8.1 as refined by Q3 A). `package.json`'s `check` runs `bun run linkedin:check` right after `bun run profile:check` and before `typecheck`. It runs on Oskari's computer and in `check.yml` on every push. A missing `out/linkedin.md` counts as stale. A broken snapshot fails it (BR3.3) | BR7.3's tests (stale, missing, CRLF, up to date with warnings). A test parses `package.json` and fails unless `check`'s steps contain `bun run linkedin:check` directly after `bun run profile:check`, and unless the three scripts `linkedin`, `linkedin:check` and `linkedin:published` are exactly as in the functional spec's Module layout |

## Performance (NFR10)

| ID | Requirement | Pass condition |
|---|---|---|
| NFR10.27 | **The render is fast and keeps the check fast.** `render()` finishes in under 1 second on the real brand data and writing. `bun run linkedin`, `bun run linkedin:check` and `bun run linkedin:published` each finish in under 5 seconds on Oskari's computer. With `linkedin:check` added, `bun run check` stays under 3 minutes in GitHub Actions (U5 NFR10.13) | Pass: a test times `render()` on the real files with `performance.now()` (allowed in tests) and fails at 1,000 ms or more. Pass: Build and Test times each of the three commands on Oskari's computer and records the times; the item fails if any takes 5 seconds or more. Pass: the `check.yml` run of the U8 commit takes under 3 minutes; the item fails at 3 minutes or more. Expected, not required: each command takes well under 1 second |

## Mark-published safety (NFR11)

| ID | Requirement | Pass condition |
|---|---|---|
| NFR11.11 | **Mark published refuses rather than record a problem, and a refusal writes nothing.** Any problem (a used draft, a site address that is not an origin, a featured draft piece, an over-limit field, a role mismatch) refuses (BR5.2). An unknown option refuses before anything is read (BR7.5). A broken snapshot refuses (BR3.3). A loader failure refuses. Each refusal exits 1 | One test per problem kind, plus unknown option, broken snapshot and loader failure. Each runs against an in-memory file port holding both files and fails unless the exit is 1, the message names the cause, and the port recorded no write. A fixture that copies today's all-drafts brand data (kept in `tests/fixtures/linkedin/`, so editing `src/data/brand.yaml` never changes it) must refuse with 19 problems. Running the command once on the real brand data and seeing it refuse is a one-time Build and Test observation, not a standing test |
| NFR11.12 | **The snapshot is written first and the checklist second, and a failure says which file was written** (BR5.4). If the snapshot write fails, nothing was written. If the checklist write then fails, the message says the snapshot was written and tells Oskari to run `bun run linkedin`; `linkedin:check` keeps failing until he does | BR5.4's two tests with a file port that fails the first or the second write. The first must leave both files byte-identical; the second must leave the checklist byte-identical and print the "snapshot written" message. A third test then runs `linkedin:check` on the result and fails unless it exits 1 |
| NFR11.13 | **When nothing changed, mark published writes nothing** (BR5.3). With no problems, an existing snapshot and an empty changes list, the snapshot is not written and `markedAt` keeps its date. The checklist is written only when it differs from the render after CRLF normalisation (NFR10.25) | BR5.3's test: two runs with different clocks; the second records no write. A test with an up-to-date checklist on disk records no write at all |

## Snapshot durability (NFR11)

| ID | Requirement | Pass condition |
|---|---|---|
| NFR11.14 | **The snapshot format is versioned and checked on every read** (BR3.1, BR3.3). The file has exactly `version` (the number 1), `markedAt` (a real `YYYY-MM-DD` date) and `fields` (text by known field key). Anything else is broken: every command stops, names `out/linkedin-published.json` and the first reason, writes nothing, and never treats the file as absent or overwrites it | One test per broken reason in the functional spec's list (`cannot read`, `not valid JSON`, `version must be 1`, `markedAt must be a date YYYY-MM-DD`, including 2027-02-30, `unknown key`, `fields.<key> must be text`, `unknown field key`). Each must exit 1 on all three commands and leave both files byte-identical |
| NFR11.15 | **A git diff of the snapshot is readable** (BR3.4). Keys `version`, `markedAt`, `fields` in that order; field keys sorted by UTF-16 code units, so each experience entry's four keys sit together; two-space indent; one key per line; UTF-8 without BOM; LF; one trailing newline. Text is stored exactly as rendered, with non-ASCII characters written as themselves, not as `\u` escapes. The one exception is a lone surrogate (broken text pasted into brand data): `JSON.stringify` writes it as a `\uXXXX` escape. That is still valid JSON, reads back to the same text, and is not a reason to refuse | BR3.4's golden test, and its two-insertion-order test. A test with `é`, `–` and an astral emoji in a field fails unless the file holds those characters literally. A test with a lone surrogate in a field fails unless the written file holds its `\u` escape and the reader returns the same text |
| NFR11.16 | **No field is ever dropped silently** (NFR11, BR3.5, BR4.3). A key leaves the snapshot only at mark published, and only after every render since the entry left brand data listed it as "removed - delete it on LinkedIn by hand". The new snapshot holds every rendered key and nothing else (BR5.1) | BR4.3's test (removed line before Featured; key gone after mark published). BR5.1's test: the written snapshot's keys equal the rendered field keys exactly |
| NFR11.17 | **Rule for the next format change, not a check that runs now: a format change converts the committed snapshot in the same commit.** A new format raises `version`, ships a reader that converts the previous version without losing any key or text, and the committed `out/linkedin-published.json` is converted in that commit. `linkedin:check` enforces it: it fails when the committed snapshot's `version` is not the current one (until then, version 1 is both). The same holds for the checklist template: a template change re-renders `out/linkedin.md` in the same commit, which `linkedin:check` enforces already (NFR10.26) | Nothing to check while version 1 is the only format; BR3.3's "version must be 1" test is the only standing test. At the next format change, Build and Test fails unless a test converts a version-1 fixture and finds every old key and text, and unless `linkedin:check` fails on a committed snapshot of the old version |
| NFR11.18 | **A failed write or rename never leaves a half-written file** (TS-U8-3). Both files are written to a temporary file with a fixed name next to the target (`out/.<name>.tmp`, written without the `wx` flag, so a leftover is simply overwritten by the next write) and then renamed over the target, as `src/integrations/shown-numbers.ts` and `scripts/receipts/run.ts` already do. A failed write or rename leaves the old target and no temporary file: the temporary file is removed on any failure, in a `finally`-style cleanup. A rename that fails with `EPERM` or `EBUSY` (the target held open by an editor, virus scanner or indexer on Windows) is reported as "not written" with that code, and Oskari runs the command again. There is no fsync, so this gives no protection against power loss. `.gitignore` is not changed, and no command reads a temporary file | Tests of the real file port under `tests/.tmp/`: a normal write replaces the target and leaves no temporary file; a rename that fails (the target is a directory) leaves the old content and no temporary file, and reports the write as failed. A test with an injected rename that throws `EPERM` fails unless the target is unchanged, no temporary file is left, and the reason names `EPERM`. A test with a leftover `out/.<name>.tmp` from an earlier crash fails unless the next write succeeds and leaves no temporary file. The in-memory port used by the command tests treats write-then-rename as one step, so BR5.4's tests cover the order |

## Testability (NFR10)

| ID | Requirement | Pass condition |
|---|---|---|
| NFR10.28 | **The core is pure; all I/O is in the entry scripts.** `src/lib/linkedin/` and `src/lib/text/` read no file, clock, environment or network (BR1.7). `scripts/linkedin/render.ts` and `published.ts` take the file port, the output writer and, for mark published, the clock as arguments to an exported `main()`, which runs only when the file is the entry point, as `scripts/github/render.ts` does | The lint of NFR5.25 for both library folders (the `src/lib/text/**` block uses the same purity bans, Module layout step 3). A test imports each entry script without it running, then drives `main()` with fakes |
| NFR10.29 | **`markedAt` comes from the injected clock only** (BR5.1). It is the clock's local calendar date as `YYYY-MM-DD` (TS-U8-5). Only the entry point builds the real clock | A test with a clock at 23:30 local time on 2027-01-15 fails unless `markedAt` is `2027-01-15`. A test with a clock at 00:30 local time fails unless the date is that local day. A test greps `scripts/linkedin/` and fails if `new Date(` appears outside the entry-point default |
| NFR10.30 | **The new code keeps the 80% line floor on its own.** `vitest.config.ts` gains thresholds of 80% lines for `src/lib/linkedin/**`, `scripts/linkedin/**` and `src/lib/text/**`, each folder held on its own, next to the unchanged U7 entries. Each module has tests for the happy path and at least two failure or edge cases; every BR3, BR5 and BR7 rule has its own test | `bun run check` fails below any floor; Build and Test may not lower it. A test parses `vitest.config.ts` and fails unless the three globs carry `lines: 80` |
| NFR10.31 | **No test reaches the network, a real profile or Oskari's real files.** Command tests use an in-memory file port with fixtures. Real-file tests write only under `tests/.tmp/`, which is git-ignored. The throwing `fetch` stays on (NFR5.25) | `bun run test` passes with the network switched off; Oskari runs it once that way at Build and Test, and the item fails if it does not pass. A test fails if any U8 test file names `out/linkedin` as a write target outside the in-memory port |
| NFR10.32 | **Moving the shared helpers changes nothing for U7.** `siteBase`, `oneLine` and `escapeText` move to `src/lib/text/markdown.ts` and are re-exported from `src/lib/github/markdown.ts`. U7's tests pass unchanged, and `bun run profile:check` passes on the committed `out/github/` files | Both commands in the same Bolt; the Bolt fails if any U7 test needs an edit other than the moved `siteBase`, `oneLine` and `escapeText` cases (functional spec, Module layout step 1) |

## Threats considered

| Threat | Handled by |
|---|---|
| The email, a location or a phone number reaches a public committed file | NFR6.15, NFR6.16 |
| The checklist loads or links to another site | NFR6.17 |
| A network call, a token or an environment secret creeps into U8 | NFR5.25, NFR5.26; the project rule "NEVER commit the GitHub token or any other secret" |
| U8 picks up `fetch` or the token through U7's code | NFR5.27 |
| The checklist publishes receipts, record or private data | NFR8.8 |
| The check fails on one machine and passes on another, or a CRLF checkout churns the files | NFR10.24, NFR10.25 |
| A stale checklist is committed and Oskari pastes old text | NFR10.26 |
| Mark published records drafts or over-limit text as "published" | NFR11.11 |
| A failed write leaves Oskari unsure which file changed | NFR11.12 |
| A broken snapshot is treated as "never" and every field shows as new, or is overwritten | NFR11.14 |
| A field disappears from the snapshot without being shown | NFR11.16, NFR11.17 |
| A failed write truncates the snapshot | NFR11.18; git keeps the last committed version as a second layer |
| A hard crash between the write and the rename leaves `out/.<name>.tmp` behind | Accepted residual risk: one visible untracked file that no command reads; the next write overwrites it, or Oskari deletes it. `.gitignore` is Oskari's own file and is not changed; ignoring the pattern is his decision to make later |
| Power loss right after a write leaves an empty target (no fsync) | Accepted residual risk: BR3.3 reports the snapshot as broken, and git restores the last committed version |
| LinkedIn's limits differ from the table, so a field passes here and is refused there | Accepted residual risk until Oskari confirms the limits in LinkedIn's editor (U9 by-hand item, functional spec Hand-offs); the full text is always kept, never cut (BR2.4) |
| Someone with push access to `main` edits the snapshot to hide a change | Accepted residual risk for a team of one: Oskari is the only person with push access, and the snapshot's history is in git |

## Not in this Unit

- Setting anything on LinkedIn, or reading the live LinkedIn profile (no API exists).
- Confirming the four limits in LinkedIn's profile editor (U9 by-hand item).
- The content review of `brand.yaml` itself, including the headline draft that is due to be rewritten around Oskari's title, Software Engineer (U2 content and U9 review); U8 renders whatever brand data holds.

## Sources

- `construction/u8-linkedin-checklist/functional-design/functional-spec.md`: Scope, W1 to W5, "The checklist file", "The snapshot file", "Messages", "Module layout" steps 1 to 6, "Edge cases", "Hand-offs", "Assumptions & Open Questions", and the review fixes of iterations 1 and 2.
- `construction/u8-linkedin-checklist/functional-design/rules.md`: BR1.1 to BR1.7, BR2.1 to BR2.4, BR3.1 to BR3.5, BR4.1 to BR4.5, BR5.1 to BR5.4, BR6.1 to BR6.3, BR7.1 to BR7.5.
- `construction/u8-linkedin-checklist/functional-design/entities.md`: ChecklistField, PublishSnapshot, ManualItem, ChecklistProblem, RenderResult.
- `construction/u8-linkedin-checklist/functional-design/functional-design-questions.md`: Q1 to Q8, all "A (recommended)".
- `inception/requirements-analysis/requirements.md`: NFR5 to NFR11, NFR13, the NFR5 note from U7, and "the brand repo is public at launch".
- Earlier Units: U7 `nfr-requirements/security-requirements.md` (format, last IDs NFR5.24, NFR6.14, NFR7.6, NFR8.7, NFR9.1, NFR10.23, NFR11.10) and `tech-stack-decisions.md`; U5 NFR10.13; U1 NFR5.1 to NFR5.9.
- Code: `package.json` (the `check` chain), `vitest.config.ts` and `tests/setup/no-network.ts`, `eslint.config.ts` (`networkModules`, `githubLibraryGlobals`, the `src/lib/github/**` and `scripts/github/**` blocks), `.github/workflows/check.yml`, `scripts/github/render.ts` (exported `main()`, plain `writeFile`), `src/integrations/shown-numbers.ts` and `scripts/receipts/run.ts` (the existing temporary-file-then-rename writes, with cleanup on failure and no ignore entry), `src/lib/github/markdown.ts`, `.gitignore` (`tests/.tmp/`, no `out/` entry), no `.gitattributes`, `git config core.autocrlf` = `true` on Oskari's computer.
- Memory: `team.md` Testing Posture (test-after, 80% lines on new TypeScript, one check command) and Deployment (the brand data file and committed exports stay readable); `project.md` Forbidden (never commit a secret); construction phase rules (error handling at file I/O, tests with happy path and two edge cases, no hardcoded secrets).

## Assumptions & Open Questions

None.

## Review fixes (iteration 1, NOT-READY: 1 Major, 5 Minor)

| # | Severity | Finding | Fix |
|---|---|---|---|
| R-01 | Major | NFR11.18 made the work edit `.gitignore`, which is Oskari's own file, and added a test requiring the line; the repo's existing temporary-file-then-rename writes need no ignore entry | NFR11.18 and TS-U8-3 no longer touch `.gitignore`, and the test is dropped. The port follows `src/integrations/shown-numbers.ts` and `scripts/receipts/run.ts`: fixed name `out/.<name>.tmp`, no `wx`, rename over the target, temporary file removed on any failure. A crash between write and rename leaves one untracked file no command reads; that is an accepted residual risk in the threats table. The `memory.md` Deviations line is corrected |
| R-02 | Minor | The rename guarantee was overstated: no fsync, and on Windows rename fails with `EPERM` or `EBUSY` when the target is held open | NFR11.18 and TS-U8-3 now say a failed write or rename leaves the old file and no temporary file, with no protection against power loss. `EPERM` or `EBUSY` is reported as "not written" with the code, and Oskari retries. A test with an injected `EPERM` rename is added; power loss is an accepted residual risk |
| R-03 | Minor | A lone surrogate is written by `JSON.stringify` as a `\u` escape, which the non-ASCII golden test does not cover | NFR11.15 states the case: escaped, round-trips through the reader, not a reason to refuse, with its own test. TS-U8-3 says the same |
| R-04 | Minor | NFR11.11's "today's brand data refuses with 19 problems" tied a standing test to content Oskari is about to edit | The test uses a fixture copy of today's all-drafts data in `tests/fixtures/linkedin/`; the run on the real data is a one-time Build and Test observation |
| R-05 | Minor | Searching the committed files for the word `location` could fail on legitimate writing | NFR6.15 searches for `location` in fixture outputs only; the committed files are searched for `@`, `(at)`, `mailto:` and the brand data address |
| R-06 | Minor | NFR11.17's pass condition was vacuous today | NFR11.17 is marked as a rule for the next format change, not a check that runs now |
