Builds on: `construction/u9-consistency-check/nfr-requirements/security-requirements.md` (NFR2.11, NFR5.29 to NFR5.31, NFR6.20, NFR6.21, NFR7.9, NFR8.10, NFR9.3, NFR10.38 to NFR10.48, NFR11.20 to NFR11.22, NFR13.8 to NFR13.11, "What stays unproved", "Threats considered" and its "Review fixes"), `tech-stack-decisions.md` (TS-U9-1 to TS-U9-9), `functional-design/functional-spec.md` (W1 to W3, "The report", "The by-hand list", "Messages", "Module layout", "Edge cases", "Hand-offs", and its corrections of 2026-12-22), `rules.md` (BR1.1 to BR11.2), `entities.md`, `inception/domain-design/decisions.md` (ADR-003, ADR-007), U8's `nfr-design/` (format and fences), and the code: `eslint.config.ts`, `vitest.config.ts`, `package.json`, `.gitignore`, `tests/setup/no-network.ts`, `tests/linkedin/lint.test.ts`, `src/integrations/shown-numbers.ts`, `src/lib/site/shown.ts`, `src/lib/receipts/proof.ts`, `src/lib/receipts/facts/index.ts`, `src/lib/brand/load.ts`, `src/lib/writing/load.ts`, `src/pages/about.astro`, `scripts/verify/page.ts`, `scripts/verify/record-links.ts`, `scripts/verify/shown.ts`, `scripts/receipts/run.ts`.

# Security, privacy and reliability design: u9-consistency-check

U9 is one command, `bun run launch`, that runs on Oskari's computer. It has no server, account, token or stored data. Its worst failure is a false PASS. The design keeps seven things true, and each has a test that fails when it stops being true:

1. **Launch only reads.** Its own code has no way to write, delete, start git or call the network.
2. **PASS means the comparison was made.** Nothing to compare, a missing marker or an unreadable file is a FAIL.
3. **One broken input fails only the items that need it.** The rest of the report still prints.
4. **Every printed line is safe.** No plain email address, control character, stack trace or local folder path.
5. **The exit code tells the truth.** 0, 1 or 130, nothing else.
6. **Nothing is learned from the text `bun run check` prints** (ADR-003).
7. **Launch stays out of everything that runs on a push.**

Which file holds what, the exact lint blocks and the fixture are in `logical-components.md`. This document says how each requirement is met and which test proves it.

## Defence layers

| Layer | When | What it stops |
|---|---|---|
| 1. Types | `bun run typecheck` | a process port that carries the check's text; a read port that writes (NFR13.8, NFR11.20) |
| 2. Lint fences | `bun run lint` | network, environment, writing and git code in launch's own files; loaders, clock and globals in the pure library (NFR5.29 to NFR5.31, NFR10.45) |
| 3. Source scans | `bun run test` | `_TOKEN`; a test that starts the check; another script, a workflow or the host build that runs launch; a missing About marker (NFR5.30, NFR10.38, NFR10.48, NFR11.22) |
| 4. Item and command tests | `bun run test` | a wrong PASS or FAIL, a wrong exit code, unsafe output |
| 5. The recorded run | `bun run test` | a read outside the repository, or any write, by launch or by a reused loader (NFR8.10, NFR11.20) |
| 6. Hand checks | Build and Test, once | what a unit test can't show: Ctrl+C on Windows, git status after a real run, real timings, the About page before and after |

Lint shows what the code can do; the recorded run shows what one run did. Neither is enough alone, because lint sees only direct imports and the recorder sees only the branches it ran.

## Read-only and no network

### Launch's own code (NFR11.20, NFR5.29, NFR5.31)

- **Ports.** `scripts/launch/sources.ts` reads through a `ReadPort` with two operations, `read` and `list`. There is no write operation in any launch type.
- **File functions.** Launch's own code may import only `statSync` from `node:fs`, `readFile` and `readdir` from `node:fs/promises`, and `spawn` from `node:child_process` in `check-process.ts` alone.
- **Imports.** Both folders have an allow-list of single files, so any file not named is out. Every file NFR5.31 names is therefore banned: the U3, U7 and U8 script folders, `scripts/verify-built.ts`, `scripts/verify/raw.ts`, `src/lib/github/publish.ts` and `client.ts`, `src/lib/receipts/commit.ts` and `src/lib/site/data.ts`.
- **Globals.** `fetch`, `WebSocket`, `XMLHttpRequest` and `Bun` are banned in both folders.
- **The import patterns were tried on 2026-12-28** against the installed ESLint 10.17.0 with 74 samples (good and bad, both folders). All 74 gave the intended result. The banned globals and environment selectors were not tried again: they reuse U8's lists.
- **Tests:** `tests/launch/lint.test.ts`, one bad sample per ban per folder and clean samples per folder. The throwing `fetch` stays on; `source-scan.test.ts` fails if a U9 test names `stubGlobal`.

**Chosen: an allow-list in both folders.** TS-U9-7 describes the script folder as a ban list. An allow-list covers every ban on that list, and a new writing script is out by default.
**Rejected: the ban list as written.** A future `scripts/x/write.ts` would be allowed until someone remembered to add it.

### The recorded run (NFR8.10, NFR11.20)

The reused loaders open files themselves, so a port can't see them. `tests/launch/recorded-run.test.ts` watches Node's own file functions:

1. `vi.mock` replaces `node:fs` and `node:fs/promises` with a wrapper that notes the function name and its path arguments, then calls the real function.
2. The fixture is built, and only then does recording start.
3. `main()` runs with the real loaders, the real `ReadPort` and a fake process port that answers `passed`. It must exit 0.
4. Recording stops, and the test checks the list.

| Check | Fails when |
|---|---|
| Only reading functions | a call is not one of `readFile`, `readFileSync`, `readdir`, `readdirSync`, `stat`, `statSync`, `lstat`, `lstatSync`, `existsSync`, `access`. So any write, rename, delete, make-folder or `open` call fails |
| Only inside the repository | a path, made absolute, is outside the fixture root. The one exception is a single `existsSync` of `src/assets/photo.jpg` (TS-U9-8) |
| The recorder sees every loader | there is no read of `brand.yaml`, a guide, the term list, `receipts.json`, a record file, a built page, `shown-numbers.json` or the README |

**Two cases must be caught**, so a recorder that stopped working can't pass:
- a real loader (`loadTerms`) given a path outside the root: the inside-the-repository check must report it;
- the real `writeShownNumbers` writing under `tests/.tmp/`: the reading-only check must report `mkdir`, `writeFile` and `rename`.

**This was tried on 2026-12-28** in a scratch test on the installed Vitest 5.1.2. One run with `currentDigest`, `loadBrandData`, `loadWriting`, `loadReceiptsExport` and `loadSite` recorded 213 calls. All were inside the temporary root, and all used `existsSync`, `readFile`, `readFileSync`, `readdir`, `readdirSync` or `stat`. The write case recorded `mkdir`, `writeFile` and `rename`. Not tried: the photo check, a path outside the root, and `main()`, which does not exist yet.

**Rejected:**
- **A recording `ReadPort` only.** It can't see the loaders' reads (R-01 of the requirements review).
- **`vi.spyOn` on the `fs` module.** The loaders use named imports, which a spy on the module object does not reach.

### Git and other commands (NFR11.20)

- The only process launch starts is `run check`. `tests/launch/main.test.ts` has a recording process port and fails on a second start.
- `recordLinkProblems` is called without a `tracked` list, so launch does not ask git which files are tracked. `record-links.ts` imports `raw.ts`, which can start git, but launch never calls that function. This is a residual risk below.
- At Build and Test, one full run starts from a clean working tree (or a clean scratch copy). Afterwards `git status --porcelain --untracked-files=all` must be empty, and `git rev-parse HEAD` and `git tag` unchanged.

## No secrets and no environment

- **Lint (NFR5.30).** The five environment selectors U8 uses apply to `scripts/launch/`. The pure library bans `process` and `import.meta` outright.
- **The child process.** `spawn` gets no `env` option, so the child inherits the terminal's environment and launch never looks at it.
- **Tests.** `tests/launch/env.test.ts` sets an environment variable to a sentinel value, runs a fixture launch, and fails if the value is in the output. `source-scan.test.ts` fails on `_TOKEN` in either folder.

## Safe output

### One place that cleans, one place that cuts (NFR6.20, NFR6.21)

`src/lib/launch/text.ts` holds the functions; `report.ts` and `run.ts` print nothing that has not passed `safeLine`.

| Function | Does, in this order |
|---|---|
| `clean(text)` | 1. removes terminal escape sequences; 2. turns every line break (`\r\n`, `\n`, `\r`, U+2028, U+2029) and tab into a space; 3. removes the remaining control characters (C0, DEL, C1) and the text-direction overrides; 4. replaces `@` between two non-space characters with `(at)` |
| `quote(value)` | `clean`, then the first 80 characters, then `…` when something was cut. Counts code points, so an emoji is never split |
| `safeLine(text, root)` | removes the repository folder path, then `clean`. Cuts nothing |

- **Mask before cut.** An address that crosses character 80 is already in the `(at)` form when it is cut, so no `@` can be left behind.
- **Control characters go before the mask.** Otherwise an address with a hidden character in it could slip past.
- **Cleaning twice changes nothing**, so the whole-line pass is a safety net for error messages and by-hand lines.
- **The folder path.** `safeLine` removes the root written with either slash, with doubled backslashes, in any letter case, and after `file:///`. Backslashes in the path that follows become forward slashes. Guide and note paths are already relative to the root by then, because `sources.ts` corrects them when it loads the writing (`logical-components.md`, "Details that are easy to get wrong").
- **Error text.** Only `error.message` is used, never `stack` or `cause`. A thrown value that is not an `Error` is turned into text.
- **Written with a loop over characters, not a control-character regular expression**, which ESLint's recommended `no-control-regex` rule rejects.

**Tests:** `text.test.ts` covers each step, idempotence, upper case and the 80-character case. `safe-output.test.ts` runs `main()` with an invented address in the identity line, the README, a thrown error, upper case and across character 80. It also has one item error holding a line break, an escape code, the full repository path and a stack.

**Rejected: masking where each message is built.** One forgotten place would leak.

### Readable without colour (NFR2.11)

Status words start the line, and there are no colour codes. The golden test fails on the escape character. `copy.test.ts` fails if a status word, tick box or indent holds a non-ASCII character. Quoted values may hold non-ASCII text, such as the dash in dates.

## Honest results

### Nothing to compare is a failure (NFR13.9)

- An item asks for a page through one helper, `needPage(pages, id)`. A missing or unparsable page gives `<page>: page not built or not readable`.
- An item that walks a list checks first that it is not empty, and otherwise reports `nothing to compare: no <what>`.
- A missing marker is a problem of its own rule.
- `runItems` always returns exactly eight items, because it walks a fixed list of eight functions and each guard returns an item.

### Text as a reader sees it (NFR13.10, NFR10.43)

| Source | Treatment before white space is collapsed |
|---|---|
| Built pages | entities decoded once, by U5's `textOf` in `pages.ts`, and nowhere else |
| README | CRLF to LF, then a backslash before a punctuation character is removed |
| `fields.json`, brand data | as written |

Links are compared through `URL`, with `(` and `)` percent-encoded on both sides, because U7 writes them that way. Anything that isn't a valid URL is compared as text.

**Test:** `readme.test.ts` renders brand data holding `&`, `_`, `[` and a leading `1.` with U7's real `render()`, and items 1 and 3 must pass. A brand value of literal `&amp;` must fail item 1 when the page shows `&`.

### Unresolved numbers, without reading the log (NFR13.8, NFR11.21, ADR-003)

- The build writes undrawn numbers into `.astro/shown-numbers.json` under a new key, `unresolved`.
- Item 5 runs U3's `proofWarnings` on `numbers` and the shared `unresolvedWarnings` on `unresolved`, with one problem per warning.
- The process port returns only `'passed' | 'failed' | 'interrupted'`. It has no field for text, and the child's output goes straight to the terminal (`stdio: 'inherit'`), so launch never holds it.
- **Fresh build check first.** A file that is missing, not JSON, wrong in shape, without `unresolved`, with an unreadable `builtAt`, or older than `startedAt` gives the one line `shown numbers not from this run's build`, and no proof rule runs.

**Rejected: capturing the check's output and searching it.** It would lose the live colours, and a changed wording would turn into a silent PASS.

### Staleness (NFR10.42, ADR-007)

- `sources.staleness()` runs before the check and returns `current`, `stale`, `audit-missing` or `error`. It never throws.
- The export is loaded here once and kept for items 5, 6 and 8, so all three see the same file.
- On `error`, the check still runs, and item 8 becomes `could not check: <message>`.
- `main.test.ts` checks the call order, and that a throwing staleness still reaches the process port and items 1 to 7.

### What launch can't see (NFR13.11)

Items 1 to 4 always print their `BY HAND` line. The summary counts the printed `[ ]` boxes as "to confirm", even when all eight items pass. The golden all-pass output proves it.

## One broken input at a time

- **Loading (NFR10.41, TS-U9-5).** Each input is stored as `{ ok: true, value }` or `{ ok: false, error }`. `need(input)` returns the value or throws the stored error. A guard around each item turns a throw into `could not check: <message>`.
- **Error text names the file.** The loaders already do. For launch's own reads, `sources.ts` puts the repository path in front.
- **By-hand list.** If brand data, the writing or the snapshot did not load, one line `LinkedIn sections could not be listed: <message>` replaces the section lines. Everything else prints.
- **Leftover files.** If `out/` does not exist there are none. If it can't be listed, a by-hand line says so instead of claiming there are none.
- **Test:** `tests/launch/inputs.test.ts` has one case per row of NFR10.41's table, missing and malformed. Each removes or breaks one file in the temporary fixture copy, runs the real `main()`, and checks the failing items, the line, eight item lines and exit code 1.

**A missing guide or note.** The table's row was corrected on 2026-12-28, after a run of `loadWriting` showed three cases:

| Missing | What `loadWriting` does | Items that FAIL |
|---|---|---|
| one guide | throws, because a Work section then has no guide (U4 BR2.2) | 6 and 7, `could not check` naming the guides folder |
| both guides | loads with none | 6 (`nothing to compare: no guides`) and 7 (`0 guides published; launch needs 2`) |
| one of three notes | loads with two | 7 only (`2 notes published; launch needs 3`) |

The result is a FAIL every time, so nothing can pass by mistake, and no behaviour changes. The tests follow these three rows. BR8.3's "one guide" fixture is one guide with `draft: true`, which loads and is not counted.

In a real run, `bun run check` stops first in the one-guide case, because `writing:check` uses the same loader.

## The child process and exit codes

### Starting the check (NFR10.40, TS-U9-4)

`check-process.ts` calls `spawn(process.execPath, ['run', 'check'], { cwd: root, shell: false, stdio: 'inherit' })`. The program, arguments and options are constants. Nothing from a file or an argument becomes part of the command.

### Ctrl+C (NFR10.39, NFR10.40)

1. The `SIGINT` listener is added before `spawn` and removed when the child has closed.
2. On Ctrl+C the terminal signals the child as well. Launch notes `interrupted` and waits for the child to close.
3. If the child has not closed after 3 seconds, launch calls `child.kill()`. That leaves time inside NFR10.40's 5 seconds.
4. Once noted, `interrupted` wins over any exit code, because Windows and Linux report a stopped program differently.
5. `main()` prints `Launch check interrupted` and returns 130.

Ctrl+C outside the check (the short staleness and item steps) ends the program the default way. Nothing has been written, and the code is never 0.

### Exit codes

| Case | Line | Code |
|---|---|---|
| any argument | `Launch check takes no options: '<argument>'`; no port is called | 1 |
| the check fails, exits with another code or can't start | the stop line; no items, no by-hand list | 1 |
| Ctrl+C during the check | `Launch check interrupted` | 130 |
| an item fails | the full report | 1 |
| an error outside the items | `Launch check failed: <message>` | 1 |
| all eight pass | the full report, `. Ready once the by-hand items are done.` | 0 |

The argument is quoted through `quote`, so a strange argument prints safely. `main.test.ts` has one case per row. `check-process.test.ts` checks the exact `spawn` call with a fake `spawn`, then starts one short, harmless Node program for real.

**Not verified yet:** the code Windows shows after Ctrl+C through `bun run`, which wraps the script. Build and Test presses Ctrl+C twice, as NFR10.39 says, and looks at the process list after 5 seconds.

## Staying out of the push

- `package.json` gains only `"launch": "bun scripts/launch/run.ts"` (NFR10.38). `config.test.ts` checks that exact line, and that no other script, no workflow file and not `vercel.json`'s `buildCommand` runs the launch command. The exact pattern and its samples are in `infrastructure-design/cicd-pipeline.md`, "What changes in the repository's configuration". *Corrected 2026-12-28 (Infrastructure Design review, finding 3): this said "contains `launch`", which also caught harmless names and comments.*
- `source-scan.test.ts` reads `tests/launch/` and fails if a test starts `run check` or `run launch` (NFR10.48). It looks for real starts (an import or call of `child_process`, `checkProcess` without a `spawn`, `main` without its deps), not for the words, so the assertion on `['run', 'check']` in `check-process.test.ts` passes. The exact patterns are in `logical-components.md`, "Test plan". It skips itself, and has bad samples that must be reported.
- No U9 test reads the repository's own `dist/` or `.astro/`.
- No dependency changes (NFR9.3). The review of U9's commit checks `dependencies`, `devDependencies` and `bun.lock`.

## The U5 change

- **`unresolved` (NFR11.21).** It is a required field of `ShownNumbersPayload`, so the type check finds every place that forgets it. It is always written, sorted by page then key. `unresolvedWarnings` keeps the order it is given, so the build prints the same lines in the same order. `scripts/verify/shown.ts` ignores extra keys and is not edited.
- **About markers (NFR11.22).** Only `data-testid` attributes are added. `tests/launch/about-markers.test.ts` reads `about.astro` and fails unless all six are there. Build and Test compares `dist/about/index.html` before and after, with the new attributes removed and white space collapsed.

## Performance

- **Basis:** `currentDigest()` 0.54 s and the page loading 0.09 s, measured 2026-12-22, against a limit of 5 seconds (NFR10.44). Each input is loaded once and nothing is cached on disk.
- **Items and report under 1 second:** `timing.test.ts` measures `runItems` plus the report on the fixture.
- **Build and Test:** three timed runs on the real files with a `passed` process port and a clock one second before `builtAt`. A run whose item 5 prints the not-from-this-build line does not count.

## Threats and mitigations

| Threat | Mitigation | Checked by |
|---|---|---|
| PASS though a number was never drawn or can't be traced | `unresolved` in the file; `unresolvedWarnings` and `proofWarnings` in item 5 | `items/numbers.test.ts` |
| PASS because there was nothing to compare | `needPage`, empty-list checks, eight fixed items | item tests, `inputs.test.ts` |
| An older build is compared | `builtAt` must not be earlier than `startedAt` | `items/numbers.test.ts` |
| A false FAIL teaches Oskari to ignore the report | text compared as a reader sees it; CRLF read as LF | `readme.test.ts`, `line-ends.test.ts` |
| A by-hand job is taken as checked | `BY HAND` lines and the "to confirm" count always print | `report.test.ts` (golden) |
| Launch changes a file, a tag or an outside account | read-only port, lint, recorded run | `lint.test.ts`, `recorded-run.test.ts`, git status at Build and Test |
| The plain email address is printed | mask, then cut, then mask each whole line | `text.test.ts`, `safe-output.test.ts` |
| Text from a file misbehaves in the terminal, or shows a local folder | `clean` and `safeLine` | `safe-output.test.ts` |
| A token in the environment is printed | launch reads no environment | `lint.test.ts`, `env.test.ts` |
| One broken file hides the rest | value-or-error inputs and a guard per item | `inputs.test.ts`, `main.test.ts` |
| Command injection through a file name or argument | constant program and arguments, no shell | `check-process.test.ts` |
| Launch joins the check, and drafts block every push | one script only | `config.test.ts` |
| A test starts the check, which starts the tests | source scan | `source-scan.test.ts` |
| The U5 change breaks About or `verify:built` | attributes only; an extra key only | `about-markers.test.ts`, existing U5 tests, page comparison |

## Accepted residual risks

- **The recorder sees one passing run, under Node in Vitest** (NFR8.10). A path opened only on another branch, or only under Bun, is not seen. Lint and review cover launch's own code. For the loaders, this rests on the earlier Units' reviews.
- **File access inside installed packages is not seen** (NFR8.10). A search on 2026-12-22 found no `node:fs` use in `ultrahtml`, `yaml` and `zod`.
- **What `bun run check` itself reads and writes** is outside U9.
- **Lint sees direct imports only.** Two allowed files reach more than launch uses: `record-links.ts` imports `raw.ts`, which can start git, and `src/integrations/shown-numbers.ts` holds a writing function. Launch calls neither. The recorded run would show a write; it would not show a git process.
- **`child.kill()` on Windows stops only the direct child.** A deeper process that ignored Ctrl+C could stay. Build and Test looks at the process list.
- **A record link to a file not committed yet** is a warning locally. `check.yml` fails on it at the push, before anything is announced.
- **Files edited while launch runs.** Oskari runs it again.
- **Launching without running the command.** Accepted for a team of one; W3 gives the order.
- **An address written without `@`, or split by spaces, is not masked.** `(at)` is the form Oskari chose to publish.

## Test design per NFR

Files are in `tests/launch/` unless a path is given.

| NFR | Proved by | Test file |
|---|---|---|
| NFR2.11 | no escape character in the golden output; ASCII status words, boxes and indents | `report.test.ts`, `copy.test.ts` |
| NFR5.29 | a lint sample per banned global and module, per folder; no `stubGlobal` in U9 tests | `lint.test.ts`, `source-scan.test.ts` |
| NFR5.30 | five environment selectors; the sentinel run; the `_TOKEN` scan | `lint.test.ts`, `env.test.ts`, `source-scan.test.ts` |
| NFR5.31 | a bad sample per banned import and loader; clean samples | `lint.test.ts` |
| NFR6.20 | an invented address on five routes | `text.test.ts`, `safe-output.test.ts` |
| NFR6.21 | one error with a line break, escape code, repository path and stack | `safe-output.test.ts` |
| NFR7.9 | every listed path exists; every other `src/lib/*/copy.ts` is listed; the job title line | `by-hand.test.ts` |
| NFR8.10 | the recorded run and its must-be-caught cases | `recorded-run.test.ts` |
| NFR9.3 | unchanged dependencies and lock file | review of the commit |
| NFR10.38 | `package.json`, workflows and `vercel.json` | `config.test.ts` |
| NFR10.39 | one case per exit code row | `main.test.ts`; Ctrl+C at Build and Test |
| NFR10.40 | the exact `spawn` call; kill after 3 seconds with a fake child | `check-process.test.ts`; process list at Build and Test |
| NFR10.41 | one case per table row, missing and malformed | `inputs.test.ts` |
| NFR10.42 | a throwing staleness | `main.test.ts`, `sources.test.ts` |
| NFR10.43 | the same output for LF and CRLF; no backslash in a place | `line-ends.test.ts` |
| NFR10.44 | items and report under 1,000 ms | `timing.test.ts`; three timed runs at Build and Test |
| NFR10.45 | purity samples; importing `run.ts` runs nothing | `lint.test.ts`, `main.test.ts` |
| NFR10.46 | the complete fixture passes; one change per failing case | `main.test.ts`, `items/*.test.ts` |
| NFR10.47 | both floors are in `vitest.config.ts` | `config.test.ts` |
| NFR10.48 | no test starts the check or launch | `source-scan.test.ts` |
| NFR11.20 | reading functions only; one process; a leftover file still exists | `recorded-run.test.ts`, `main.test.ts`, `by-hand.test.ts`; git status at Build and Test |
| NFR11.21 | the key is always written and sorted; printed lines unchanged | `tests/site/shown-numbers-integration.test.ts`, `tests/site/fixture-build.test.ts` |
| NFR11.22 | all six markers in the source | `about-markers.test.ts`; page comparison at Build and Test |
| NFR13.8 | BR6.1 and BR6.2 fixtures; the outcome type | `items/numbers.test.ts`, type check |
| NFR13.9 | one case per "nothing to compare"; always eight lines | `items/*.test.ts`, `main.test.ts` |
| NFR13.10 | U7's real `render()` with Markdown characters; literal `&amp;` | `readme.test.ts`, `items/identity.test.ts` |
| NFR13.11 | four `BY HAND` lines, every box and the count on an all-pass run | `report.test.ts` |

## Not designed here

- Sign-in, roles, encryption, scaling, uptime and monitoring: U9 is a local command with one user. Performance, scalability, reliability and observability design files are not produced for a `library` Unit.
- Checking that live pages, GitHub or LinkedIn answer (Q4 A).
- Any change to what `bun run check` does.

## Sources

- `construction/u9-consistency-check/nfr-requirements/security-requirements.md` and `tech-stack-decisions.md`: every NFR and decision named above.
- `construction/u9-consistency-check/functional-design/`: `functional-spec.md`, `rules.md`, `entities.md`.
- `inception/domain-design/decisions.md`: ADR-003, ADR-007.
- U8 `nfr-design/security-design.md` and `logical-components.md`: format, environment selectors, CRLF fixtures built in the test.
- Code: the files listed under "Builds on".
- Tried 2026-12-28 in scratch files outside the repository: 74 lint samples, 20 samples for the started-check scan, the recorder over five loaders and one writer, `loadWriting` with guides and notes removed, and the path correction on the real root and a temporary one.
- Memory: `team.md` (Testing Posture, Deployment), `project.md` Forbidden (never commit a secret), and the construction phase rules (error handling at file I/O).

## Assumptions & Open Questions

None.

## Review fixes (iteration 1, READY: 4 Minor)

| ID | Severity | Finding | Fix |
|---|---|---|---|
| R-01 | Minor | NFR10.41's table said a missing guide file loads normally, which is wrong when one of the two is missing | The row in `security-requirements.md` is corrected and dated 2026-12-28. "One broken input at a time" here gives the same three cases |
| R-02 | Minor | The library allow-list left out `site/page-id.ts`, and did not say where the ongoing-entry rule comes from | `site/page-id` is allowed. `linkedin/fields` is allowed for `currentEntryIndex` only, and item 1 uses it, so the rule exists once. Both have lint samples |
| R-03 | Minor | Guide paths are relative to the working folder, so a fixture run would double the root and print a random folder; the key of `guideStarts` was not stated | `sources.ts` makes every piece's `file` relative to `root` right after loading, and removes the same prefix from writing errors. `guideStarts` is keyed by that `file`. `sources.test.ts` checks that no `tests/.tmp` is left |
| R-04 | Minor | The scan for a started check had no exact pattern, and could flag `check-process.test.ts` | Six patterns in `logical-components.md`, "Test plan", with the reasons that file passes |
