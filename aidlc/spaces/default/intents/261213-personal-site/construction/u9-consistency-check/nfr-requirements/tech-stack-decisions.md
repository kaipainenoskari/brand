Builds on: `construction/u9-consistency-check/functional-design/functional-spec.md` (W1, "Module layout" and its markers, "Edge cases", "Hand-offs", and both "Review fixes" sections), `rules.md` (BR1.2 to BR1.7, BR2.1, BR6.1, BR6.2, BR7.3, BR10.4), `security-requirements.md` in this folder, `inception/domain-design/decisions.md` (ADR-003, ADR-007), U8's `tech-stack-decisions.md` (TS-U8-1, TS-U8-7), and the stack as built by U1 to U8 (Astro static output, TypeScript strict, Zod, `yaml`, `ultrahtml`, Vitest with V8 coverage, ESLint, Bun).

# Tech stack decisions: u9-consistency-check

U9 adds no package. It uses the runtimes and versions already installed: Bun 1.4.5, Node 24.x for the tests, TypeScript ~6.0.3, Vitest ^5.1.2, ESLint ^10.17.0 and `ultrahtml` 1.7.0. The decisions are a fresh series for this Unit, TS-U9-1 onwards.

| ID | Decision | New dependency |
|---|---|---|
| TS-U9-1 | Pure comparisons in `src/lib/launch/`, all reading in `scripts/launch/`, tests in `tests/launch/` | none |
| TS-U9-2 | Built pages are read with U5's `ultrahtml` helpers into plain facts; the items never see HTML | none |
| TS-U9-3 | The README is read line by line, with its Markdown escapes removed | none |
| TS-U9-4 | `bun run check` runs as a child process through `node:child_process`, with the terminal passed through | none |
| TS-U9-5 | Each input is loaded once and kept as a value or an error | none |
| TS-U9-6 | One output step masks addresses and cleans text before printing | none |
| TS-U9-7 | Two ESLint blocks fence the two folders | none |
| TS-U9-8 | Tests use one complete fixture and single changes to it | none |
| TS-U9-9 | No new dependency; only features common to Bun and Node | none |

## TS-U9-1: Where the code lives

**Context.** Each item must be a pure function that can be tested with fixtures (NFR10.45, NFR10.46). U7 and U8 already split a pure library from its scripts, and lint checks the split by folder (TS-U7-6, TS-U8-1).

**Decision.** Follow the functional spec's module layout, with one more file:
- `src/lib/launch/` holds `types.ts`, `text.ts`, `copy.ts`, `by-hand.ts`, `report.ts` and `items/` with one file per item.
- `scripts/launch/` holds `run.ts` (the order of W1 and the exported `main()`), `sources.ts` (loads every input), `pages.ts` (built pages to plain facts, TS-U9-2; the added file) and `check-process.ts` (the process port, TS-U9-4).
- Tests go in `tests/launch/`, and the fixture in `tests/fixtures/launch/`.
- `package.json` gains `"launch": "bun scripts/launch/run.ts"`. `vitest.config.ts` gains the two 80% floors (NFR10.47).

**Consequences.** Every item can be tested without a file or a build. The cost is one extra layer, the plain facts, between a page and its comparison.

**Alternatives rejected.**
- **Everything in `scripts/launch/`.** Fewer folders, but lint could no longer tell pure code from code that reads files.
- **More checks inside `scripts/verify/`.** Those run in `bun run check` on every push, so today's drafts would fail every push (NFR10.38, Q1 A).
- **A Vitest suite as the launch check.** Vitest already gives a report and an exit code, but the by-hand list, the order of ADR-007 and the fixed report layout don't fit it, and the suite would have to be kept out of `bun run test`.

## TS-U9-2: Reading the built pages

**Context.** Items 1 to 4 and 6 read values out of `dist/`. U5 chose `ultrahtml` for the built-page check. `scripts/verify/page.ts` already loads every page, finds elements, decodes entities and resolves links. No file under `src/` imports from `scripts/` today.

**Decision.** `scripts/launch/pages.ts` uses U5's `loadSite`, `byName`, `elements`, `attr`, `textOf` and `distPath`. It turns each page into plain facts:
- the h1 text and every element id;
- every link, with its marker, its text, its target and the section it is in: the id and text of the `h2` before it. That covers BR4.1's link text, BR7.1's back link inside one Work section, and BR7.3's "In this build" links;
- the About rows, with their parts, in page order;
- for each guide page, the problems U5's record-link rule found.

The items receive only these facts. `textOf` decodes entities once and collapses white space, and nothing decodes again (NFR13.10).
- A page `loadSite` reports as unparsable becomes a fact too, so the items that need it fail (NFR13.9).
- `pages.ts` runs U5's `recordLinkProblems` over each whole guide page, because the rule takes a page and needs to look at the disk. It gives the rule the export's commit, a file-exists and a folder-exists function under the repository root, and no tracked list, so launch starts no git process (NFR11.20). Item 6 turns the results into problems. The tracked test stays with `verify:built`.

**Consequences.** One HTML parser and one set of helpers in the repository. If U5 renames a marker, the `about.astro` test and item 2 both fail.

**Alternatives rejected.**
- **Let the items import the helpers from `scripts/verify/`.** One layer less, but library code would then depend on scripts, and on modules that read files and start git.
- **Regular expressions on the HTML.** Enough for "is there a script tag", but fragile for "the subtitle inside this row".
- **`cheerio`, `parse5` or `jsdom`.** Better selectors, but a new package for what a few helper functions already do.
- **Compare the view functions in memory instead of `dist/`.** Rejected by Q3 A: it can't catch a template that drops a value.

## TS-U9-3: Reading the README and fields.json

**Context.** Items 1, 3 and 4 read the committed `out/github/README.md`. U7 writes it from a fixed template and puts a backslash before Markdown characters in brand data (`escapeText`, `escapeLineStart`). Compared as raw text, an identity line holding `&` would fail for no reason.

**Decision.** `src/lib/launch/text.ts` splits the README, with CRLF read as LF, into its `##` blocks and paragraphs. It removes a backslash before a punctuation character, as Markdown readers do, and reads `[text](url)` links. Expected link targets go through the platform's `URL` class before they are compared, because U7 writes them that way. `fields.json` is read with `JSON.parse` and a small check that its three values are text.

**Consequences.** The reader depends on U7's fixed layout. If the layout changes, items 1, 3 and 4 fail with "not found" rather than pass, and the test that uses U7's real `render()` shows it on the next push.

**Alternatives rejected.**
- **Escape the expected value with U7's `escapeText` and compare raw text.** Shorter, but it checks U7's output with U7's own code, so a mistake in the escaping would pass.
- **Compare the README with a fresh `render()`.** `profile:check` does this already inside `bun run check`; Q3 A asks for a check against brand data.
- **A Markdown parser (`marked`, `remark`).** A new package to read one file with a fixed layout.

## TS-U9-4: Running `bun run check`

**Context.** Q2 A runs the whole check first. Its output must appear live, Ctrl+C must stop it and give 130, and launch must not read its text (ADR-003, NFR13.8, NFR10.40). Oskari uses Windows, and the tests run under Node.

**Decision.** `scripts/launch/check-process.ts` calls `spawn` from `node:child_process` with `process.execPath` (the Bun program that is already running), the arguments `['run', 'check']`, `stdio: 'inherit'` and `shell: false`. It passes no `env`, so the child gets the terminal's environment untouched. It returns only `passed`, `failed` or `interrupted`:
- exit code 0 is `passed`; any other code, or a program that can't start, is `failed`;
- launch listens for Ctrl+C itself and sets `interrupted`, because the exit code of a stopped program differs between Windows and Linux. The terminal sends Ctrl+C to the child as well; launch waits for it to end, then prints its line and exits 130.

**Consequences.** Colours and progress lines of the check look as they do today. The child's text can't be read by mistake. The Ctrl+C path can only be proved by hand on Windows, so it is a Build and Test step (NFR10.39, NFR10.40).

**Alternatives rejected.**
- **Call each step's `main()` in the same process.** Type check, lint, tests and the Astro build have no such function here, and the steps would drift from the `check` line in `package.json`.
- **`"launch": "bun run check && bun scripts/launch/run.ts"`.** No child process code at all, but the staleness could not be taken first (BR1.3), item 5 would have no start time to compare the build with (BR6.2), and the stop line could not be printed.
- **`Bun.spawn` or Bun's shell.** Shorter, but neither exists under Vitest, so the port could not be tested (TS-U8-7).
- **`spawnSync` or `execSync`.** Simpler, but launch could not react to Ctrl+C while the check runs.
- **`shell: true` with `bun`.** Works when `bun` is only a `.cmd` file on Windows, but adds a shell for nothing, since `process.execPath` is already the real program.

## TS-U9-5: Loading inputs, and when one is broken

**Context.** One broken file must fail only the items that need it (NFR10.41). The loaders of U2, U3 and U4 throw on bad input, and `currentDigest()` can throw too (NFR10.42).

**Decision.** `sources.ts` loads each input once and stores either its value or its error. An item asks for an input through one small function, which throws the stored error; the guard around every item (BR1.5) turns that into its "could not check" line. The staleness is stored the same way. `shown-numbers.json` gets a small hand-written shape check (`builtAt` and `commit` are text, `numbers` and `unresolved` are lists), as `scripts/verify/shown.ts` does, because BR6.2 gives one message for every bad shape. Brand data, the writing, the export and the LinkedIn snapshot use the parsers they already have.

**Alternatives rejected.**
- **Stop at the first input that doesn't load.** Simpler, but one broken file would hide every other problem, against Q2 A.
- **Give the items empty values instead.** An item could then pass with nothing compared, against NFR13.9.
- **A Zod schema for `shown-numbers.json`.** Installed already, but it would describe the number format a second time, and its messages would be thrown away.

## TS-U9-6: Masking and cleaning what is printed

**Context.** BR10.4 first said to use "U2's email normaliser" (corrected 2026-12-22). The code's `normaliseForEmail` in `scripts/verify/raw.ts` does the opposite of masking: it turns encoded forms into `@` so that the built-page check can find them. It can't be used to hide an address.

**Decision.** `src/lib/launch/text.ts` gets two small pure functions:
- `clean(text)` replaces the `@` of any address-like text with `(at)`, removes control characters and turns line breaks into spaces.
- `quote(value)` runs `clean`, then cuts the result to 80 characters with `…`. The cut counts with the string iterator, so an emoji is never split. Every item uses it for expected and found values; nothing else cuts.

`report.ts` runs `clean` on every whole line just before printing and cuts nothing. Cleaning twice changes nothing the second time, so the second pass is only a safety net for error messages and by-hand lines.

**Alternatives rejected.**
- **Reuse `normaliseForEmail`.** It would put an `@` into text that had none, and it lower-cases everything.
- **Mask only Oskari's own address.** Launch would have to hold the plain address in memory, and another person's address in a guide would still be printed.
- **Mask at each place that builds a message.** One forgotten place would leak; one step for every line can't be forgotten.

## TS-U9-7: The lint fence

**Context.** NFR5.29 to NFR5.31 and NFR10.45 need checking on every push, not by review alone. In ESLint's flat config, a later block replaces an earlier block's options for the same rule, so each folder needs one complete block.

**Decision.** `eslint.config.ts` gains:
- **`src/lib/launch/**`**: the existing `pureGlobals` and `pureSyntax`, no `node:` import, nothing from `scripts/`, and an allow-list of single files. Types may come from any library file. Values may come only from its own files and from:
  - `brand/`: `drafts.ts`, `schema.ts`;
  - `receipts/`: `proof.ts`, `link.ts`;
  - `writing/`: `split.ts`, `scan.ts`, `paths.ts`, `schema.ts`, `order.ts`, and only `findTerms` from `terms.ts`;
  - `site/`: `views/profile.ts`, `copy.ts`;
  - `github/render.ts`, `linkedin/render.ts`, `linkedin/copy.ts` and `text/markdown.ts`;
  - only `unresolvedWarnings` from `src/integrations/shown-numbers.ts`.

  The two "only" cases use `allowImportNames`, which the installed ESLint supports. Every loader, `site/data.ts` (it reads the environment and starts git), `receipts/commit.ts`, `github/publish.ts` and `github/client.ts` are therefore out.
- **`scripts/launch/**`**: bans the network modules and globals, U8's environment selectors, every writing function of `node:fs` and `node:fs/promises`, the script folders of U3, U7 and U8, `scripts/verify-built.ts`, `scripts/verify/raw.ts`, `github/publish.ts`, `github/client.ts`, `receipts/commit.ts` and `site/data.ts`. From `src/integrations/shown-numbers.ts` only `unresolvedWarnings` is allowed. `child_process` is allowed in `check-process.ts` only.

Each ban has one bad sample per folder in the lint test (NFR5.31).

Nothing else imports `src/lib/launch/`, except `scripts/launch/` and the tests.

**Consequences.** An item can't import a loader, even from a file that also holds a pure function. Lint sees direct imports only: an allowed file could itself import something banned later. NFR8.10's recorded run catches that when the fixture run reaches it, and code review covers the rest. A new helper from another library needs one more line in the allow-list.

**Alternatives rejected.**
- **Tests only, no lint.** A test shows what one run did; lint shows what the code can do.
- **`eslint-plugin-boundaries` or `dependency-cruiser`.** Made for this, but a new package for two more blocks in a pattern the file already has.

## TS-U9-8: Test approach

**Context.** The team writes tests after each layer and holds 80% on new code. Launch compares many files, so separate fixtures per case would be hundreds of near-copies.

**Decision.** Vitest, with tests written right after each layer: `text.ts`, then the items, the report, the pages reader, the sources and `main()`.
- One complete fixture in `tests/fixtures/launch/`: a small `dist/`, brand data without drafts, two guides, three notes, an export, a shown-numbers file, a small record with an audit folder, and a README and `fields.json` made by U7's real `render()`. It passes all eight items (NFR10.46).
- **The photo.** `loadBrandData` accepts only a photo under the real `src/assets/`, and only checks that it exists. The fixture therefore names `src/assets/photo.jpg`, the site's own photo. `about.astro` imports it by that name, so it can't go missing without the build failing first. It is the one path outside the fixture root that NFR8.10 allows.
- **The read and write proof (NFR8.10, NFR11.20).** Vitest's `vi.mock` wraps `node:fs` and `node:fs/promises` with a recorder that passes every call on. It reaches all source files, the reused loaders included, but not code inside installed packages. Tried on 2026-12-22 in a scratch test with two real loaders, `loadBrandData` and `loadTerms`: both were recorded, a read outside the project included. The other loaders and the full run are proved in Code Generation.
- Each failing case is that fixture with one change made in the test, held in memory.
- The report has one golden output file. `main()` runs with fake ports, and only the process port's own test starts a real, harmless program (NFR10.48).
- Build and Test adds what a unit test can't show: one real run on today's data (items 1, 3, 4 and 7 FAIL, exit code 1), Ctrl+C, `git status` after a run on a clean working tree, the time, and the About page before and after its markers.

**Alternatives rejected.**
- **Give every loader a file port, so one recording port sees all reads.** The cleanest proof, but it changes U2, U3, U4 and U5 code for one test.
- **Let the fixture bring its own photo.** `loadBrandData` would refuse it, or a test picture would have to sit in the site's real `src/assets/`.
- **A real Astro build of a fixture site.** Closer to the truth, but it adds many seconds to every push, and `tests/site/fixture-build.test.ts` already covers the one build-time change.
- **Tests on the real `dist/`.** The tests run before the build, so on a fresh checkout there is none.
- **`bun test`.** A second test runner would split the coverage floors (TS-U7-2).

## TS-U9-9: No new dependency

**Context.** Everything U9 needs is installed, and each new package is one more thing to trust and update for a command used a few times before launch.

**Decision.** `dependencies`, `devDependencies` and `bun.lock` do not change. Launch's own code uses `node:fs/promises` (reading only), `node:path`, `node:child_process`, `URL` and `JSON`, all present in Bun 1.4.5 and Node 24. It uses no `Bun.*` function.

**Alternatives rejected.**
- **A colour or table package (`chalk`, `cli-table3`).** NFR2.11 wants a report that needs neither.
- **`execa` for the child process.** Nicer Windows handling, but one `spawn` call is enough here.

## Sources

- `construction/u9-consistency-check/functional-design/functional-spec.md`: W1, W2, "The report", "Module layout", "Markers to add", "Reused code", "Edge cases", "Hand-offs", and the review fixes of iterations 1 and 2. `rules.md`: BR1.1 to BR1.7, BR2.1 to BR2.3, BR3.1, BR4.2, BR5.2, BR6.1, BR6.2, BR7.3, BR10.4. `functional-design-questions.md`: Q1 A, Q2 A, Q3 A, Q4 A, Q6 A.
- `security-requirements.md` in this folder: NFR2.11, NFR5.29 to NFR5.31, NFR6.20, NFR8.10, NFR10.38 to NFR10.48, NFR11.20, NFR13.8 to NFR13.10.
- `inception/domain-design/decisions.md`: ADR-003, ADR-007.
- Earlier Units: U7 `tech-stack-decisions.md` (TS-U7-2, TS-U7-6) and U8 `tech-stack-decisions.md` (TS-U8-1, TS-U8-7).
- Code: `package.json`, `eslint.config.ts` (`pureGlobals`, `pureSyntax`, `networkModules`, `linkedinEnvSelectors`), ESLint's installed `no-restricted-imports` rule (`allowImportNames`), `vitest.config.ts`, `scripts/verify/page.ts`, `record-links.ts`, `raw.ts` (`normaliseForEmail`) and `shown.ts` (`isShownFile`), `src/integrations/shown-numbers.ts`, `src/lib/text/markdown.ts`, `src/lib/github/markdown.ts` and `readme.ts`, `src/lib/receipts/facts/index.ts` and `commit.ts`, `scripts/linkedin/render.ts` (the `main()` pattern), `tests/site/fixture-build.test.ts`.
- Memory: `team.md` Code Style (TypeScript strict, Prettier, ESLint) and Testing Posture (Vitest, test-after, 80% lines).

## Assumptions & Open Questions

None.
