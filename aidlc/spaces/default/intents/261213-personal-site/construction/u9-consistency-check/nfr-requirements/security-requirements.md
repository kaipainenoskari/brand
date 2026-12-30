Builds on: `construction/u9-consistency-check/functional-design/functional-spec.md` (W1 to W3, "The report", "The by-hand list", "Messages", "Module layout", "Edge cases", "Hand-offs", and both "Review fixes" sections, which override earlier text), `rules.md` (BR1.1 to BR11.2), `entities.md`, `functional-design-questions.md` (Q1 to Q7, all A), `inception/requirements-analysis/requirements.md` (NFR2, NFR5 to NFR11, NFR13), `inception/domain-design/decisions.md` (ADR-003, ADR-007), the earlier Units' NFR sets, which still apply unchanged, and the code and configuration as they stand: `package.json`, `eslint.config.ts`, `vitest.config.ts`, `vercel.json`, `.github/workflows/`, `scripts/verify/`, `src/integrations/shown-numbers.ts` and `src/pages/about.astro`.

# Security, privacy and reliability requirements: u9-consistency-check

No questions file was needed for this step. Q1 to Q7 of Functional Design, the six assumptions Oskari accepted and the two review rounds settle the behaviour. Every choice below is a technical one that follows from them.

U9 adds one command, `bun run launch`, that Oskari runs on his computer. It runs `bun run check`, compares what was built with the brand data, and prints a report. It has no server, no account, no token and no stored data. Its risks are:

- **a false PASS**, which would let an unfinished or wrong site launch. This is the largest risk;
- the command changing a file, the git state or an outside service while it checks;
- the email address, or text that misbehaves in a terminal, reaching the printed report;
- one broken input file hiding every other problem;
- the launch check slipping into `bun run check`, GitHub Actions or the Vercel build, where today's drafts would block every push;
- the small U5 change breaking a page or an existing check.

Each requirement carries the ID of the inception NFR it refines and continues that series after the last ID that U1 to U8 used: NFR2.10, NFR5.28, NFR6.19, NFR7.8, NFR8.9, NFR9.2, NFR10.37, NFR11.19 and NFR13.7. As in U7 and U8, "nothing is changed by accident" sits under NFR11, and exit codes, timing and testability sit under NFR10.

"Launch's own code" below means `src/lib/launch/` and `scripts/launch/`. It does not include the child `bun run check`, which U9 does not change.

## Read-only behaviour (NFR11, NFR5)

| ID | Requirement | Pass condition |
|---|---|---|
| NFR11.20 | **Launch writes nothing of its own and changes nothing in git** (BR1.7, BR11.2). The only files a run may create or change are the ones `bun run check` already makes, all ignored by git: `dist/`, `.astro/`, `coverage/`, the tests' temporary files, and the build and test caches under `node_modules/` (`.astro/`, `.vite/`, `.vite-temp/`). Launch's own code has no write, rename or delete call and starts no git process. It never runs `receipts`, `profile`, `linkedin`, `linkedin:published` or `profile:publish`, and never creates a tag. A leftover `out/.*.tmp` file is named, never deleted | Pass: the file port type has read and list operations only, and the lint test (NFR5.31) rejects each writing function. Pass: NFR8.10's recorded fixture run has no write, rename, delete or make-folder call, the reused loaders included; one such call fails. Pass: a test with a recording process port fails if anything other than one `run check` is started. Pass: at Build and Test, one full run starts from a clean working tree (the repository when everything is committed, otherwise a scratch copy with everything committed there), because git status can't show a further change to a file that is already changed or untracked. Afterwards `git status --porcelain --untracked-files=all` is empty, and `git rev-parse HEAD` and `git tag` are unchanged; anything else fails. Pass: BR11.2's fixture file still exists after the run |
| NFR5.29 | **Launch's own code makes no network call** (BR1.7, BR5.3). Links are compared as text and never opened. The child `bun run check` behaves as it does today | The lint test has one sample per banned global (`fetch`, `WebSocket`, `XMLHttpRequest`, `Bun`) and per `networkModules` entry, for each of the two folders; each must report an error. The throwing `fetch` of `tests/setup/no-network.ts` stays on for every U9 test, and no U9 test replaces it |

## No secrets (NFR5)

| ID | Requirement | Pass condition |
|---|---|---|
| NFR5.30 | **Launch reads no secret and no environment variable, and prints none** (BR10.4). No file in launch's own code reads `process.env`, `Bun.env` or `import.meta.env`, or reads a `.env` file. The child process gets the terminal's environment unchanged, because launch passes no `env` option and so never looks at it. GitHub publish runs 2 to 6 stay by hand, so launch never needs a token | A lint test with one sample per environment selector U8 already bans (`process.env`, `process['env']`, `const { env } = process`, `({ env } = process)`, `import.meta.env`) fails unless each reports an error. A test that sets an environment variable to a sentinel value and runs a fixture launch fails if the sentinel appears in the output. A test that reads every file of launch's own code fails on `_TOKEN` |
| NFR5.31 | **Launch can't reach code that writes, publishes, starts git or reads the environment.** Launch's own code never imports `scripts/github/**`, `scripts/linkedin/**`, `scripts/receipts/**`, `scripts/verify-built.ts`, `scripts/verify/raw.ts`, `src/lib/github/publish.ts`, `src/lib/github/client.ts`, `src/lib/receipts/commit.ts` or `src/lib/site/data.ts`. In addition, `src/lib/launch/` imports no loader. From `node:fs` and `node:fs/promises` only reading functions may be imported. `child_process` may be imported in one file only, the process port. From `src/integrations/shown-numbers.ts` only `unresolvedWarnings` and types may be imported, never `writeShownNumbers` | A lint test in the style of `tests/linkedin/lint.test.ts` has one bad sample per banned import for each of the two folders, one bad sample per loader name for `src/lib/launch/` (`loadBrandData`, `loadWriting`, `loadTerms`, `loadReceiptsExport`, `readFacts`, `currentDigest`), and one clean sample per folder. It fails unless every bad sample reports an error and every clean sample passes |

## Privacy and safe output (NFR6)

| ID | Requirement | Pass condition |
|---|---|---|
| NFR6.20 | **No line launch prints holds an email address with `@`** (BR10.4). Every line passes one masking step before it is printed: item problems, notes, BY HAND lines, the by-hand list, stop lines and "could not check" lines. It turns any address-like text, in any letter case, into the `(at)` form. Only quoted expected and found values are cut to 80 characters, never whole lines. One helper in `text.ts` does that, and it masks before it cuts, so a cut can't leave half an address with `@` in it (TS-U9-6). Oskari's address therefore only ever appears as `oskari.kaipainen(at)hotmail.com` | One fixture per route, each using an invented address: in the identity line, in a README line, in a thrown error's message, in upper case, and placed so that character 80 falls inside it. Each fails if the output contains `@` |
| NFR6.21 | **Error text is safe to print and to paste elsewhere.** A "could not check" line is one line: line breaks become spaces, and terminal control characters, the escape character included, are removed. No stack trace is printed. The path of the repository folder on Oskari's computer is removed, so files are named by their repo path with forward slashes | A fixture item that throws an error whose message holds a line break, an escape code and the full repository path, and which has a stack, fails unless the output is one line with none of the four |
| NFR8.10 | **Launch reads only files inside this repository**, and its report goes to the terminal only. The files are the brand data, the writing and its term list, the receipts export, the AI-DLC record (through U3's `currentDigest`), `dist/`, `.astro/shown-numbers.json` and `out/`. No private repository, LinkedIn page or GitHub API is read. The reused loaders open files themselves, so the proof watches Node's file functions and not launch's own port. **What stays unproved** is listed under the table | One test wraps every function of `node:fs` and `node:fs/promises` in a recorder that passes the call on, then runs `main()` on the complete fixture with the real loaders and a fake process port. It fails if any recorded path is outside the fixture root, apart from one existence check of `src/assets/photo.jpg` (TS-U9-8). It also fails if the record lacks a read of `brand.yaml`, a guide, the term list, `receipts.json`, a record file, a built page, `shown-numbers.json` or the README, so a recorder that misses a loader can't pass. A second case gives one real loader a path outside the root and fails unless the recorder reports it |

**What NFR8.10 and NFR11.20 leave unproved:**
- The recorder sees one passing fixture run, under Node in Vitest. A path opened only on another branch, or only in a real run under Bun, is not seen. Lint (NFR5.31) and code review cover launch's own code there; for the loaders it rests on the earlier Units' reviews.
- It does not see file access inside installed packages. A search on 2026-12-22 found no use of `node:fs` in the installed `ultrahtml`, `yaml` and `zod`, the three packages these loaders use.
- What `bun run check` itself reads is outside this requirement.

## Honesty of the result (NFR13)

| ID | Requirement | Pass condition |
|---|---|---|
| NFR13.8 | **Item 5 fails on every number the build could not trace or could not draw** (BR6.1, BR6.2, ADR-003). It runs U3's `proofWarnings` on the numbers this run's build showed, and `unresolvedWarnings` on every entry of the file's `unresolved` list. There is one problem per warning, and none is dropped or grouped. No code in U9 reads, captures or searches the output of `bun run check` | BR6.1's fixtures: a wrong value, a claim without a receipt, two backed claims, one unresolved number and three unresolved numbers each fail item 5 with exactly the matching lines; the clean fixture passes. BR6.2's fixtures (file missing, not JSON, no `unresolved` key, `builtAt` before the start time) each fail item 5. The process port returns only an outcome (passed, failed or interrupted) and has no field that could carry the child's text, which the type check enforces |
| NFR13.9 | **PASS always means the comparison was made.** An item that finds nothing to compare fails instead of passing: no built page, a page that doesn't parse, no claim, no experience or education entry, no guide, or a marker that is not there. No item is skipped, and no option skips one | One fixture per case in this list fails unless the item that needs it is FAIL with a problem naming what is missing. A test fails unless a run after a passing check always has exactly eight item lines, numbered 1 to 8 |
| NFR13.10 | **Text is compared as a reader sees it.** U7 writes brand data into the README with Markdown escapes (`&` becomes `\&`), so launch removes those escapes before comparing. HTML entities are decoded exactly once, in the built pages only. README text, `fields.json` and brand data are not entity-decoded (BR2.1 as corrected 2026-12-22). Letter case, punctuation and dashes still count as differences (BR2.1) | A fixture whose identity line and role hold `&`, `_`, `[` and a leading number with a full stop, rendered by U7's real `render()`, fails unless items 1 and 3 pass. BR2.1's examples hold. A brand value that holds the literal text `&amp;` fails item 1 when the page shows `&` |
| NFR13.11 | **What launch can't see is never shown as passed.** The LinkedIn parts of items 1 to 4 print as `BY HAND`, and the summary counts by-hand items as "to confirm", even when all eight items pass (FR9.2) | The golden output test of an all-pass fixture fails unless it has the four `BY HAND` lines, every `[ ]` box and the "to confirm" count, and exits 0 |

## Content (NFR7)

| ID | Requirement | Pass condition |
|---|---|---|
| NFR7.9 | **The content review list names every file or folder known to hold hand-written public text, and stays right.** It is the "Content review" group of the functional spec: brand data, guides and notes, `src/data/step-lines.yaml`, the page headings, and the `copy.ts` and `limits.ts` files. Two kinds were missing and join it: `src/lib/diagrams/general.ts` (U6's diagram and legend words, U6 NFR7.8), and the headings and labels written directly in `src/components/` and `src/layouts/`, for example the menu labels and "Sources and credits". Every fixed word launch prints lives in `src/lib/launch/copy.ts`. The review itself is Oskari's and is never reported as done | A test takes every path in the list and fails if one does not exist, or if a `src/lib/*/copy.ts` file other than launch's own is missing from the list. A test fails unless the list also names `src/lib/diagrams/general.ts`, `src/pages/`, `src/components/` and `src/layouts/`, and the line on the job title says "Software Engineer" |

## Readable output (NFR2)

| ID | Requirement | Pass condition |
|---|---|---|
| NFR2.11 | **The report reads the same without colour.** Status is always a word at the start of the line (`PASS`, `FAIL`, `BY HAND`), and launch prints no colour codes. The status words, the tick boxes and the layout use plain ASCII, so an old Windows console shows them correctly | The golden output test fails if the output contains the escape character. A test fails if a status word, tick box or indent holds a non-ASCII character |

## Where it runs, and its exit codes (NFR10)

| ID | Requirement | Pass condition |
|---|---|---|
| NFR10.38 | **Launch stays out of everything that runs on a push** (BR1.1). `package.json` gains one script, `"launch": "bun scripts/launch/run.ts"`. The `check` script, `.github/workflows/check.yml`, `.github/workflows/profile.yml` and `vercel.json` do not change. Vercel's build command is `bun run check`, so keeping launch out of `check` keeps it out of the host build too | A test fails unless the `launch` script is exactly that line, or if any other `package.json` script, any workflow file or `vercel.json`'s `buildCommand` runs the launch command (for example `bun run launch` or `scripts/launch/run.ts`; the exact pattern is in `infrastructure-design/cicd-pipeline.md`). The diff of U9's commit fails review if it touches `.github/`, `vercel.json` or the `check` line |
| NFR10.39 | **The exit code tells the truth** (BR1.4, BR1.6). `0`: the check passed and all eight items pass. `1`: the check failed or could not start, any item failed, or launch itself hit an unexpected error. `130`: Oskari pressed Ctrl+C. No other code is used, and by-hand items never change it. Launch takes no options: any argument is refused with one line and exit 1 before anything runs, as U7's and U8's commands do, so a mistyped option can't look accepted | One test per case: all pass (0), one FAIL (1), check exits 1 (1), check exits with another code (1), check can't start (1), an error thrown outside the items (1), interrupted (130), an unknown argument (1, and the process port was never called). At Build and Test, `$LASTEXITCODE` after a real `bun run launch` on today's data is 1. **Not verified yet:** which code Windows shows after Ctrl+C, because `bun run` wraps the script. Build and Test therefore presses Ctrl+C during the check twice. Run directly (`bun scripts/launch/run.ts`), it must print `Launch check interrupted` and give 130. Through `bun run launch`, the same line must print and the code must not be 0; the code seen is recorded |
| NFR10.40 | **The check runs as one plain child process.** Launch starts the running Bun program with the fixed arguments `run check`, without a shell, in the repository folder, with the terminal passed straight through. Nothing from a file or an argument becomes part of the command. After Ctrl+C no part of the check keeps running | A test of the process port fails unless the program, the two arguments and the "no shell" setting are exactly these. At Build and Test, Oskari's process list shows no `bun` or `node` process left from the run 5 seconds after Ctrl+C |

**Correction from Infrastructure Design (2026-12-28).** NFR10.38's pass condition said "contains `launch`". That also caught harmless text, such as a job name, a comment or a browser tool's `launch()` call. It now names what must not happen: running the command. The requirement itself does not change.

## Broken input (NFR10)

| ID | Requirement | Pass condition |
|---|---|---|
| NFR10.41 | **A missing or malformed input fails the items that need it and nothing else** (BR1.5). Each input is loaded once, and a load error is kept with that input. Every item that needs it is FAIL with `could not check: <message>` naming the file; the other items report as usual. Two cases have their own line: `shown-numbers.json` (BR6.2) and a missing or unreadable built page (BR1.8). The table below says which items need which input. The report, the by-hand list and the summary always print after a passing check. When brand data or the LinkedIn render can't be loaded, the fixed by-hand lines still print, and one line says the LinkedIn sections could not be listed | One fixture case per row of the table, missing and malformed where both can happen. Each fails unless there are eight item lines, exactly the items in that row are FAIL with that row's line, and the exit code is 1 |
| NFR10.42 | **An error while taking the staleness never stops launch.** `currentDigest()` throws on a malformed record file, and it runs before the check. The error is kept, `bun run check` still runs, and if that passes, item 8 is FAIL with the could-not-check line | A test whose staleness port throws fails unless the process port is still called, item 8 is FAIL with the message, and items 1 to 7 report |
| NFR10.43 | **Windows and Linux give the same result.** Oskari's checkout may hold committed files with CRLF line ends (U8 NFR10.25). The README, `fields.json` and the writing are compared with CRLF read as LF, and printed paths always use forward slashes | A fixture run over a CRLF copy of the inputs fails unless its output is identical to the LF run. A test fails if a printed place contains a backslash |

**Which items fail when an input is missing or malformed (NFR10.41).** The complete fixture's claims point where the real ones do: Work twice, Guides, and About.

| Input | Items that FAIL | Line |
|---|---|---|
| `src/data/brand.yaml` | 1, 2, 3, 4, 5, 7 | could not check |
| a malformed guide or note; a missing or malformed term list; one of the two guides missing | 6, 7 | could not check. With one guide missing the loader stops, because a Work section then has no guide (U4 BR2.2) |
| both guides missing | 6, 7 | item 6: `nothing to compare: no guides`. Item 7: `0 guides published; launch needs 2` (BR8.3) |
| one of three notes missing | 7 | `2 notes published; launch needs 3` (BR8.3) |
| `src/data/receipts.json` | 5, 6, 8 | could not check |
| `.astro/shown-numbers.json` | 5 | `shown numbers not from this run's build` (BR6.2) |
| `out/github/README.md` | 1, 3, 4 | could not check |
| `out/github/fields.json` | 1, 4 | could not check |
| `out/linkedin-published.json` | 7 when malformed; none when missing, which is normal | could not check |
| the record's files | 8 | could not check; `audit log not found` when the audit folder is missing (BR9.1) |
| `dist/index.html` | 1, 3, 4 | page not built or not readable |
| `dist/about/index.html` | 1, 2, 3, 4 | page not built or not readable |
| `dist/work/index.html` | 3, 4, 6 | page not built or not readable |
| `dist/guides/index.html` | 3, 4 | page not built or not readable |
| a guide's page in `dist/guides/` | 6 | page not built or not readable |
| all of `dist/` | 1, 2, 3, 4, 6 | could not check |

**Correction from NFR Design (2026-12-28).** The guide and note rows above replace one row that said a missing guide file loads normally and item 7 reports the count. That holds only when both guides are missing, or when a note is missing. Launch still fails in every case.

Item 4 fails on a missing Home, Guides, Work or About page, because every one of them must carry the two links (BR5.1).

## Run time (NFR10)

| ID | Requirement | Pass condition |
|---|---|---|
| NFR10.44 | **Launch adds under 5 seconds to `bun run check`** on Oskari's computer, everything included: staleness, loading, the eight items and the report. The eight items and the report alone take under 1 second. `bun run check` keeps its own limits (under 3 minutes in GitHub Actions, U5 NFR10.13) with U9's tests added. *Basis, measured 2026-12-22 on Oskari's computer:* `currentDigest()` 0.54 s and loading all 10 built pages 0.09 s. The last recorded full check took about 1 minute 32 seconds (U8 `code-summary.md`) | At Build and Test, `main()` is run on the real files with a process port that returns "passed" at once and a clock set one second before the `builtAt` in `.astro/shown-numbers.json`, so item 5 runs its proof rules. It is timed three times; 5 seconds or more in any run fails, and a run whose item 5 prints `shown numbers not from this run's build` does not count. A test on the fixture inputs fails if the items and the report take 1,000 ms or more. The `check.yml` run of the U9 commit fails this item at 3 minutes or more |

## Testability (NFR10)

| ID | Requirement | Pass condition |
|---|---|---|
| NFR10.45 | **Comparing is pure; reading, starting the check and printing are ports.** `src/lib/launch/` reads no file, clock, environment, network or process. `scripts/launch/run.ts` exports `main()` with the clock, the process port, the sources and the output as arguments, and runs only when it is the entry point | The lint test of NFR5.29 to NFR5.31 also covers `Date`, `performance`, `process`, `globalThis`, `import.meta` and dynamic `import()` in `src/lib/launch/`. A test imports `run.ts` without it running, then drives `main()` with fakes |
| NFR10.46 | **Every item has a passing fixture and a failing fixture for each rule it checks.** One complete fixture repository passes all eight items. Each failing case changes one thing in it, so it proves which rule fired | A test on the complete fixture fails unless all eight items PASS and the exit code is 0. Each `violation` line of BR2.2 to BR9.1 has a test, and each such test fails unless only the item under test is FAIL, or the test names the other item it expects. The fixture never copies the real brand data, so editing `src/data/brand.yaml` never breaks a U9 test |
| NFR10.47 | **The new code holds the 80% line floor on its own.** `vitest.config.ts` gains `lines: 80` for `src/lib/launch/**` and for `scripts/launch/**`. The existing `src/integrations/**` floor still holds after the U5 change. `types.ts` files stay excluded, as for every Unit | `bun run check` fails below any floor, and Build and Test may not lower one. A test reads `vitest.config.ts` and fails unless both entries are there |
| NFR10.48 | **No test starts the real check or the real launch.** `bun run check` runs the tests, so a test that started `bun run check` or `bun run launch` would call itself without end. The process port's own test starts a harmless short program instead. No U9 test needs `dist/` to exist, because the tests run before the build | A test that reads every file in `tests/launch/` fails if one spawns `run check` or `run launch`. `bun run test` passes on a fresh checkout with no `dist/` and no `.astro/` |

## The U5 change (NFR11)

| ID | Requirement | Pass condition |
|---|---|---|
| NFR11.21 | **Adding `unresolved` to `.astro/shown-numbers.json` breaks nothing that reads it.** `builtAt`, `commit` and `numbers` keep their names, types, content and order. `unresolved` is a fourth key, always written, an empty list included, and sorted by page then key. `ShownNumbersPayload` and `writeShownNumbers` both carry it. `verify:built` needs no change, because it ignores extra keys. The lines the build prints keep their text and their order: `unresolvedWarnings` returns entries in the order it is given, and sorting happens only when the file is written. The file stays out of `dist/` and out of git | All existing tests pass; the only allowed edits are adding `unresolved` to the payload fixtures in `tests/site/shown-numbers-integration.test.ts`. New tests fail unless a build with one undrawn number writes it to the file, the fixture build's file has `unresolved: []`, and `checkCollected` gives the same lines as before for two unresolved entries recorded out of page order. `scripts/verify/shown.ts` is not edited |
| NFR11.22 | **The About markers change nothing a reader or a screen reader gets.** Only `data-testid` attributes are added: `experience-<id>` and `education-<id>` on the rows, and `row-title`, `row-subtitle`, `row-dates` and `row-summary` inside them. No element, text, class or style changes. U5's page checks (accessibility, size, no script) still pass on About | At Build and Test, `dist/about/index.html` built before and after the change is identical once the new attributes are removed and runs of white space are collapsed; any other difference fails. `bun run verify:built` passes unchanged. A test that reads `src/pages/about.astro` fails unless all six markers are there, so removing one fails on the next push and not only at launch |

## Cost (NFR9)

| ID | Requirement | Pass condition |
|---|---|---|
| NFR9.3 | **U9 costs nothing to run.** It adds no service, account, API or package. Its only effect in GitHub Actions is its tests inside the existing `check.yml` run | `package.json`'s `dependencies` and `devDependencies` and `bun.lock` are unchanged by U9's commit; NFR10.44's check time |

## Threats considered

| Threat | Handled by |
|---|---|
| Launch says PASS though a number was never drawn or can't be traced | NFR13.8, NFR11.21 |
| Launch passes because it found nothing to compare, or a page did not parse | NFR13.9 |
| Launch compares an older build | NFR13.8 (`builtAt` must be after the start), ADR-007's order |
| Launch fails on text that is really the same (Markdown escapes, entities, CRLF) and Oskari learns to ignore it | NFR13.10, NFR10.43 |
| A by-hand job is taken as checked | NFR13.11 |
| The command changes files, tags or an outside account | NFR11.20, NFR5.29, NFR5.31 |
| The plain email address ends up in a pasted report | NFR6.20 |
| Broken text in a file garbles the terminal or shows a local folder path | NFR6.21 |
| A token in the terminal's environment is printed | NFR5.30 |
| One broken file hides all other results | NFR10.41, NFR10.42 |
| Drafts block every push because launch joined the check | NFR10.38 |
| A test starts the check, which starts the tests again | NFR10.48 |
| The U5 change alters About or the existing build check | NFR11.21, NFR11.22 |
| A record link points at a file not committed yet | Accepted here: locally it is a warning in the `verify:built` output, and launch leaves it there (BR10.3). `check.yml` fails on it at the push, before anything is announced (functional spec W3, step 6) |
| Files are edited while launch runs | Accepted: Oskari runs it again (functional spec, Edge cases) |
| Oskari launches without running the command | Accepted for a team of one: FR9.2 makes it a command he runs, and W3 gives the order |

## Not in this Unit

- Any change to what `bun run check` does, including any anonymous usage data the site build tool sends by itself, as on every build today.
- Checking that the live pages, GitHub or LinkedIn answer, or reading the live LinkedIn profile (Q4 A).
- Signing in, roles, uptime targets, scaling and monitoring: U9 is a local command with one user. Performance, scalability, reliability and observability files are not produced for a `library` Unit.

## Sources

- `construction/u9-consistency-check/functional-design/functional-spec.md`: Scope, W1 to W3, "The report", "The by-hand list", "Messages", "Module layout" and its markers, "Edge cases", "Hand-offs", "Assumptions & Open Questions" (accepted), and the review fixes of iterations 1 and 2.
- `construction/u9-consistency-check/functional-design/rules.md`: BR1.1 to BR11.2. `entities.md`: LaunchRun, CheckItem, ItemProblem, ComparedValue, ByHandItem. `functional-design-questions.md`: Q1 to Q7, all A.
- `inception/requirements-analysis/requirements.md`: FR2.3, FR9.1, FR9.2, FR5.4, FR5.5, NFR1 to NFR13. `inception/domain-design/decisions.md`: ADR-003, ADR-007. There is no `contract-summary.md` or `technology-stack.md` for this project.
- Earlier Units: U8 `nfr-requirements/` (format, NFR10.25, NFR5.25 to NFR5.27) and `code-generation/code-summary.md` (check time); U6 `nfr-requirements/security-requirements.md` (NFR7.8, last IDs) and `code-generation/code-summary.md` (its word list); U5 `performance-requirements.md` (NFR10.13).
- Code: `package.json`, `vercel.json` (`buildCommand`), `.github/workflows/check.yml` and `profile.yml`, `eslint.config.ts`, `vitest.config.ts`, `tests/setup/no-network.ts`, `src/integrations/shown-numbers.ts` (`checkCollected`, `writeShownNumbers`), `src/lib/site/shown.ts`, `src/lib/receipts/facts/index.ts` (`currentDigest` can throw), `src/lib/github/readme.ts` and `src/lib/text/markdown.ts` (README escaping), `src/lib/linkedin/render.ts`, `scripts/verify/` (`page.ts`, `record-links.ts`, `raw.ts`, `shown.ts`), `src/pages/about.astro`, `tests/site/shown-numbers-integration.test.ts`, `tests/site/fixture-build.test.ts`.
- Measured 2026-12-22 on Oskari's computer, read only: `currentDigest()` 540 ms, `loadSite('dist')` 92 ms for 10 pages.
- Memory: `team.md` (Testing Posture: test-after, 80% lines on new TypeScript, one check command; Deployment), `project.md` Forbidden (never commit a secret), and the construction phase rules (error handling at file I/O, happy path plus two edge cases).

## Assumptions & Open Questions

None.

## Review fixes (iteration 1, READY: 1 Major, 8 Minor)

| ID | Severity | Finding | Fix |
|---|---|---|---|
| R-01 | Major | The recording file port could not see reads made by the reused loaders, so NFR8.10's test could not fail for them; the fixture photo's place was not said | NFR8.10 now records Node's own file functions around a full run with the real loaders, must see each loader's reads, and has a case that must be caught. NFR11.20 uses the same recording for writes. Lint bans the loaders by name in `src/lib/launch/` (NFR5.31, TS-U9-7). The fixture names the site's own `src/assets/photo.jpg`, the one path allowed outside its root (TS-U9-8). What stays unproved is listed under the NFR8.10 table |
| R-02 | Minor | The lint fence was weaker than NFR5.31 | TS-U9-7 bans the same files in both folders, `site/data.ts` and `receipts/commit.ts` included, and allows single files rather than whole libraries in `src/lib/launch/`; one bad sample each |
| R-03 | Minor | NFR10.41 disagreed with BR6.2 and did not say which item reads which input | A table gives the items and the line per input, with BR6.2's line for `shown-numbers.json`. Item 4 fails on a missing main page |
| R-04 | Minor | The page facts were not enough for BR4.1, BR7.1 and BR7.3 | TS-U9-2: links carry their text and section, and `pages.ts` runs the record-link rule and passes its problems to item 6 |
| R-05 | Minor | Who cuts to 80 characters, and when, was unclear | One helper masks, then cuts, quoted values only; `report.ts` masks every whole line and cuts nothing (NFR6.20, TS-U9-6) |
| R-06 | Minor | The functional design still said the old thing, and NFR13.10 disagreed with BR2.1 | `rules.md`, `entities.md` and `functional-spec.md` corrected under "Corrections from NFR Requirements (2026-12-22)", with the new BR1.8; NFR13.10 says entities are decoded in built pages only |
| R-07 | Minor | Fixed words in components were not on the content review list | `src/components/` and `src/layouts/` added (NFR7.9, by-hand list) |
| R-08 | Minor | The caches under `node_modules/` were not named | Named in NFR11.20 |
| R-09 | Minor | The Ctrl+C code through `bun run` is not verified, and the timing run skipped item 5's proof rules | NFR10.39 marks it as not verified and says what counts; NFR10.44 sets the clock before `builtAt` |
