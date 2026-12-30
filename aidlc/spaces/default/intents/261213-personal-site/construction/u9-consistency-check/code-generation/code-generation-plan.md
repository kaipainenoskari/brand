# Code generation plan: u9-consistency-check (the launch check)

## Summary

- Builds: `bun run launch`, which runs `bun run check`, compares the site, GitHub files and brand data in eight items, and prints a by-hand list.
- Touches: `src/integrations/shown-numbers.ts` and `src/pages/about.astro` (U5), `eslint.config.ts`, `vitest.config.ts`, one `package.json` script, two U5 test files, and BR1.1's wording.
- Tests: 28 new test files in `tests/launch/`, one fixture helper, committed fixture inputs, two golden reports, and new cases in two U5 test files.

Builds on:
- `construction/u9-consistency-check/functional-design/`: `functional-spec.md`, `rules.md` (BR1.1 to BR11.2) and `entities.md`. Their corrections of 2026-12-22 win over earlier text.
- `construction/u9-consistency-check/nfr-requirements/`: `security-requirements.md`, with the NFR10.41 table, and `tech-stack-decisions.md` (TS-U9-1 to TS-U9-9).
- `construction/u9-consistency-check/nfr-design/`: `security-design.md` and `logical-components.md`, with the review fixes. `logical-components.md` is the source for module signatures, shared types, lint text and scan patterns.
- `construction/u9-consistency-check/infrastructure-design/cicd-pipeline.md`, with its review fixes. It holds the exact workflow pattern.
- `inception/units-generation/unit-of-work.md` (U9) and `inception/requirements-analysis/requirements.md` (FR5.1, FR5.2, FR5.4, FR5.5, FR9.1, FR9.2, NFR13).
- The existing code named in each step.

Methodology (Testing Contract): **test-after**. Each layer is written, then its tests are written and run before the next layer starts. Vitest, `tests/setup/no-network.ts` and V8 coverage are already in place. There are no user stories, so steps trace to FR, NFR, BR and TS ids.

**Limits:**
- **Dependencies:** none added. `dependencies`, `devDependencies` and `bun.lock` stay as they are (NFR9.3).
- **Launch reads only.** It has no write port, network call, git call or environment read. The one process it starts is `bun run check`.
- **Secrets:** none is read, created or committed.
- **Email:** Oskari's address appears only as `oskari.kaipainen(at)hotmail.com`. Fixtures use invented people and the `(at)` form. A test that needs a plain address builds an invented one at run time from parts.
- **Job title:** Oskari's job title is Software Engineer. Fixtures use `Software Engineer`.
- **No floor is lowered and no coverage exclusion is added.**
- **No commits.** Every file stays in the working tree for Oskari.

**Files that must not be touched:**
- `.gitignore`, `docs/superpowers/specs/2026-12-13-personal-site-design.md`, `vercel.json`, `src/data/brand.yaml`;
- `.github/workflows/`, `.prettierignore`, `bun.lock`, `astro.config.ts`, `src/data/receipts.json`, `out/`;
- `scripts/verify-built.ts` and `scripts/verify/`;
- in `package.json`, the `check` line, the other scripts and all dependencies.

**With or without a commit of U1 to U8.** The plan never relies on `git diff`. Step 1 records hashes and a copy of the About page, and Step 14 compares with them. If Oskari commits U1 to U8 first, `git diff` is a second check.

## Step 1: Baseline (NFR11.21, NFR11.22, NFR10.13)

- [x] Run `bun run check` on the tree before any U9 change. It must exit 0. Record in `code-summary.md`:
  - the number of tests and test files, and the run time;
  - every `receipts:` line the build printed, in order.
- [x] Copy the `dist/about/index.html` from that run to `tests/.tmp/u9-baseline/about.html`. The folder is ignored by git, and no test clears `tests/.tmp/` itself.
- [x] Record `git hash-object --no-filters <file>` for each file in the "must not be touched" list, every file under `.github/workflows/`, `out/` and `scripts/verify/` included. Keep the list in `tests/.tmp/u9-baseline/hashes.txt`.
- [x] Copy `package.json` to `tests/.tmp/u9-baseline/package.json`.
- [x] Record `git status --short` and `git log --oneline -1`, so the summary says whether U1 to U8 were committed.

**Done when:** the check is green and the baseline folder holds the three files.

## Step 2: U5 change, undrawn numbers in the shown-numbers file (BR6.1, NFR11.21, NFR13.8)

- [x] `src/integrations/shown-numbers.ts`:
  - import `type UnresolvedNumber` from `../lib/site/shown.ts`;
  - add `export function unresolvedWarnings(entries: readonly UnresolvedNumber[]): ProofWarning[]`. It holds the mapping now in the last loop of `checkCollected`, with the same texts and the same order;
  - replace that loop with `warnings.push(...unresolvedWarnings(collector.unresolved))`;
  - `ShownNumbersPayload` gains the required field `unresolved: UnresolvedNumber[]`, last;
  - `byPageThenKey` takes `Pick<ShownNumber, 'page' | 'key'>` for both arguments;
  - `sorted` in `writeShownNumbers` gains `unresolved: [...payload.unresolved].sort(byPageThenKey)`, last;
  - the `astro:build:done` hook passes `unresolved: state.unresolved`;
  - update the comments that list what the file holds.
- [x] `scripts/verify/shown.ts` is not edited. It ignores extra keys.

Tests, written after the code:
- [x] `tests/site/shown-numbers-integration.test.ts`: the three payload literals gain `unresolved: []`.
  - Happy path: a build with one undrawn number writes it to the file with `page`, `key`, `label`, `source` and `reason`.
  - Edge cases:
    - two undrawn numbers recorded out of page order print in recorded order and are written sorted;
    - an empty list is written as `unresolved: []`;
    - `unresolvedWarnings` gives both message forms, "is not in the export" and "was not drawn: <reason>".
  - Every existing assertion on a printed line or warning stays unchanged.
- [x] `tests/site/fixture-build.test.ts`: `Listed` gains `unresolved: unknown[]`, and one assertion checks that it equals `[]`.
- [x] Run `bunx vitest run tests/site/shown-numbers-integration.test.ts tests/site/fixture-build.test.ts tests/site/shown.test.ts tests/verify/shown.test.ts` and `bun run typecheck`.

**Done when:** those tests pass, and only the three literals and the new cases changed in existing tests.

## Step 3: U5 change, About row markers (BR3.1, NFR11.22)

- [x] `src/pages/about.astro`, attributes only:
  - the `sections` type and its two entries gain `marker: 'experience' | 'education'`;
  - the `<li>` gains ``data-testid={`${section.marker}-${row.id}`}``;
  - the `<strong>` gains `data-testid="row-title"`, the muted `<span>` `row-subtitle`, the `<p class="mono">` `row-dates`, and the summary `<p>` `row-summary`.
- [x] No element, text, class or style changes.

Tests, written after the code:
- [x] `tests/launch/about-markers.test.ts` reads `about.astro` as text.
  - Happy path: both `marker` values, the `<li>` marker and the four `row-*` markers are there.
  - Edge cases: a copy of the text with one marker removed is reported, once per marker.
- [x] Prove the page is the same:
  - run `bun run build`, then `bun run verify:built`;
  - in the new `dist/about/index.html`, remove every match of ` data-testid="(?:(?:experience|education)-[^"]*|row-(?:title|subtitle|dates|summary))"`;
  - collapse white space in both files and compare with `tests/.tmp/u9-baseline/about.html`. They must be identical;
  - the build's `receipts:` lines must equal the Step 1 lines. A changed staleness line is allowed only if the AI-DLC record grew in between, and is noted.

**Done when:** the comparison is identical, `verify:built` passes, and both results are in `code-summary.md`.

## Step 4: Configuration and BR1.1 (BR1.1, NFR5.29 to NFR5.31, NFR10.38, NFR10.45, NFR10.47, NFR11.20)

- [x] `eslint.config.ts`: add the helpers and the five blocks from `logical-components.md`, "Changes to `eslint.config.ts`".
  - Helpers: `launchValueFiles`, `launchLibraryPatterns`, `launchScriptMessage`, `launchReadMessage`, `launchScriptFiles`, `launchScriptImports`.
  - Place the blocks before the last U6 block, the one with `astro/no-set-html-directive`.
  - Reuse the file's own `pureGlobals`, `pureSyntax`, `bannedImports`, `networkModules` and `linkedinEnvSelectors`.
  - Run Prettier on the file. Line breaks may change. Every pattern, name and option stays as designed.
- [x] `vitest.config.ts`: after the U6 entry in `thresholds`, add the comment `// The two U9 folders hold the floor on their own.`, then `'src/lib/launch/**': { lines: 80 },` and `'scripts/launch/**': { lines: 80 },`.
- [x] `package.json`: after `linkedin:published`, add `"launch": "bun scripts/launch/run.ts"`. It is not added to `check`, a workflow or `vercel.json`.
- [x] `construction/u9-consistency-check/functional-design/rules.md`, BR1.1 `violation`. Replace the text with: "a test fails if any other package.json script, any workflow file under .github/workflows/ or vercel.json's buildCommand runs the launch command. A name, a comment or another tool's launch() call is fine. The exact pattern is in infrastructure-design/cicd-pipeline.md, 'What changes in the repository's configuration'".
  - Under the corrections at the end of the file, add a dated note: BR1.1 said "names launch", which also caught harmless text; it now matches NFR10.38 as corrected on 2026-12-28.
  - The `statement` and `logic` of BR1.1 stay.

Tests, written after the configuration:
- [x] `tests/launch/lint.test.ts`, in the style of `tests/linkedin/lint.test.ts`, with these virtual paths: `src/lib/launch/x.ts`, `src/lib/launch/items/x.ts`, `scripts/launch/x.ts`, `scripts/launch/check-process.ts`.
  - Must pass: every "Must pass" sample in the design's table.
  - Must report: every globals, modules, files, names and syntax sample in that table.
  - `calculateConfigForFile` for one file in each folder returns the U9 options for the three rules.
  - Write samples as one-line strings, and use a module other than `child_process` for the dynamic `import()` sample. Otherwise Step 13's source scan reports this file.
- [x] `tests/launch/config.test.ts`:
  - the `launch` line is exactly `bun scripts/launch/run.ts`;
  - no other script, no file under `.github/workflows/` and not `vercel.json`'s `buildCommand` matches this exact pattern:

```text
/\b(?:run|bun)\s+(?:-\S+\s+)*['"]?launch(?![\w:-])|scripts[\\/]launch(?![\w-])/
```

  - reported samples: `bun run launch`, `bun launch`, `npm run launch`, `bun run --silent launch`, `bun run "launch"`, `bun scripts/launch/run.ts`, `scripts\launch\run.ts`;
  - samples not reported: `relaunch`, `chromium.launch()`, a job and a tag named `launch`, `# the site launch is by hand`, `bun run launch-notes`, `bun run launch:notes`, `scripts/launch-notes.ts`;
  - both floors are in `vitest.config.ts`; a floor of 79 and a missing floor are reported.
- [x] Run `bunx vitest run tests/launch/lint.test.ts tests/launch/config.test.ts tests/linkedin/lint.test.ts tests/linkedin/config.test.ts tests/github/lint.test.ts tests/diagrams/lint.test.ts tests/lint-no-network.test.ts`.

**Done when:** those tests pass and no earlier lint test needed an edit.

## Step 5: Types, text and fixed words (BR2.1, BR2.5, BR3.3, BR4.2, BR4.3, BR5.4, BR10.4, BR11.1, NFR2.11, NFR6.20, NFR6.21, NFR7.9, NFR13.10)

- [x] `src/lib/launch/types.ts`: the types under "Shared types" in `logical-components.md`, plus `ShownFacts` (the payload without `builtAt`, plus `builtAtMs`) and `FieldsFacts` (`name`, `bio`, `website`).
- [x] `src/lib/launch/text.ts` exports `normalise`, `clean`, `quote`, `safeLine`, `errorText`, `sameUrl`, `sameTarget`, `ReadmeFacts` and `readReadme`.
  - `clean`, in this order:
    1. remove terminal escape sequences;
    2. turn every line break (U+2028 and U+2029 included) and tab into a space;
    3. remove other control characters and the text-direction overrides;
    4. replace `@` between two non-space characters with `(at)`.
  - Use a loop over characters, not a control-character regular expression.
  - `quote` runs `clean` **first** and cuts **after**: 80 code points, then `…` when something was cut.
  - `safeLine` removes the root (either slash, doubled backslashes, any letter case, after `file:///`), turns the backslashes in the path that follows into `/`, then runs `clean`. It cuts nothing.
  - `errorText` uses only `error.message`. A thrown value that is not an `Error` becomes text.
  - `sameUrl` compares through `URL`, with `(` and `)` percent-encoded on both sides. Text that is not a URL is compared as text.
  - `sameTarget` compares page id and anchor through `pageId`, so `/work#loop` and `/work/#loop` match.
  - `readReadme` reads CRLF as LF and removes a backslash before punctuation. It decodes no entities.
- [x] `src/lib/launch/copy.ts`:
  - `ITEM_NAMES`, every row of the functional spec's "Messages", the four `BY HAND` lines, the item 2 and item 6 notes, `README_HEADINGS`, `README_LABELS`;
  - the by-hand texts and `CONTENT_REVIEW`, a list of `{ paths, text }`;
  - the stale line is launch's own: `receipts: export is stale; run bun run receipts, then commit`.

Tests, written after the code:
- [x] `tests/launch/text.test.ts`
  - Happy path: BR2.1's examples; the same target with and without a trailing slash.
  - Edge cases:
    - an address that crosses character 80 shows only the `(at)` form;
    - escape codes; a hidden control character inside an address; upper case; an emoji at the cut;
    - Windows paths in each form; cleaning twice changes nothing; a thrown value that is not an `Error`.
- [x] `tests/launch/readme.test.ts`
  - Happy path: U7's real `render()` with `&`, `_`, `[` and a leading `1.` reads back as the brand values.
  - Edge cases: CRLF; no Now block; a claim without a link; a link with parentheses.
- [x] `tests/launch/copy.test.ts`
  - Happy path: every message word for word.
  - Edge cases:
    - no status word, tick box or indent holds a non-ASCII character;
    - **fixed text outside `copy.ts`:** take every text constant of `copy.ts`, and the fixed parts of its functions called with marker arguments, that are 12 characters or longer. No other file in `src/lib/launch/` or `scripts/launch/` may hold one. The scan reports a bad sample.
- [x] Run `bunx vitest run tests/launch/text.test.ts tests/launch/readme.test.ts tests/launch/copy.test.ts`.

**Done when:** those tests pass and lint is clean for the folder.

## Step 6: The fixture (NFR10.46, NFR10.48)

- [x] Commit-ready inputs under `tests/fixtures/launch/complete/`:
  - `brand.yaml`:
    - an invented person, no drafts, `(at)` email, `links.site: https://example.test/`, photo `src/assets/photo.jpg`;
    - `currentRole` and the ongoing entry's role are both `Software Engineer`;
    - one ongoing and one ended experience entry, and one education entry;
    - the four claims in the schema's order, pointing to Work twice, Guides and About, with receipt keys that the record fixture's export has;
  - `content/guides/` with two guides, one per Work anchor, and `content/notes/` with three notes. All are published and have sources;
  - `aidlc-terms.yaml`, a short list that includes `Bolt`;
  - `site/`: Home, About, Work, the Guides list, two guide pages and three note pages, with the real pages' markers. Each guide page links to a record file at the commit of 40 `a` characters.
- [x] `tests/launch/fixture.ts`:
  - `buildFixture(name): Promise<{ root: string; startedAtMs: number }>` makes a new folder with an absolute path under `tests/.tmp/launch/` and does the design's five steps:
    1. copy the inputs to their real places, with `site/` as `dist/`;
    2. copy `tests/fixtures/record/` and `tests/fixtures/memory/` to U3's `DEFAULT_LOCATION` paths;
    3. write `src/data/receipts.json` from U3's real `buildReceipts({ root, git, now })` with a fake `GitReader` (`head` returns 40 `a`, `isDirty` returns false);
    4. write `out/github/README.md` and `fields.json` from U7's real `render()` and `fieldsJson()`;
    5. write `.astro/shown-numbers.json` with numbers from that export, `unresolved: []`, and `builtAt` one minute after the start time;
  - `removeFixtures()` for `afterAll`, which removes only the folders this file built;
  - `golden(name)`, which reads a golden report with `\r\n` turned into `\n`, as `tests/github/fixtures.ts` does;
  - `change(inputs, ...)`, which returns a changed copy and never edits the loaded object.
- [x] A missing input makes the copy throw. No test skips itself because a file is absent.
- [x] Run `git ls-files --others --ignored --exclude-standard tests/fixtures/launch`. It must print nothing. Any line is a file GitHub would not get: rename it, and never use `git add -f`.

The helper is tested through its first users in Step 7.

**Done when:** the ignored-file command prints nothing and `bun run typecheck` passes.

## Step 7: Pages reader and sources (BR1.3, BR1.7, BR1.8, BR3.1, BR7.3, NFR10.41 to NFR10.43, NFR13.10, TS-U9-1, TS-U9-2, TS-U9-5)

These come before the items, because the item tests load the fixture through them.

- [x] `scripts/launch/pages.ts` exports `loadPages(root, exportCommit)` and `pageFacts(doc)`.
  - Uses U5's `loadSite`, `textOf`, `attr`, `byName`, `elements`, `ancestors` and `distPath`, and `pageId`. Entities are decoded there and nowhere else.
  - A page that does not parse goes into `unreadable`.
  - A link's section is the nearest `h2` before it. A link before the first `h2` has none.
  - `RowFacts` keeps every match as a list, so a missing and a double marker can both be reported.
  - On each guide page, `recordLinkProblems` runs with `statSync`-based `fileExists` and `dirExists`, the export's commit, no `tracked`, and empty strings for `identityLine` and `plainEmail`, which that rule never reads.
  - A broken `%` code is caught per link (no target) and per guide page (`recordProblems` becomes an error).
  - If the export did not load, each guide page's `recordProblems` is that error.
- [x] `scripts/launch/sources.ts` exports `ReadPort`, `diskReads`, `SourcePaths`, `defaultPaths`, `Sources` and `createSources`.
  - `ReadPort` has `read` and `list` only. `list` of a missing folder is an empty list.
  - `staleness()` loads the export once, compares digests, returns `current`, `stale`, `audit-missing` or `error`, and never throws. The export is kept for `load()`.
  - `load(startedAtMs)` stores each input as `{ ok: true, value }` or `{ ok: false, error }`. Launch's own read errors name the repository path.
  - Every loader gets a path under `root`.
  - After `loadWriting`, each piece's `file` becomes relative to `root`, with forward slashes. `<repoPath(root)>/` is removed from a writing error.
  - `guideStarts` maps the corrected `guide.file` to `parseFile(guide.file, text, 'guide').bodyLine`.
  - The shown-numbers file is checked for shape: `commit` as text, `numbers`, `unresolved` with text `page`, `key` and `reason`, and a `builtAt` that `Date.parse` can read.
  - Its path is launch's own constant. Lint does not allow importing `SHOWN_NUMBERS_FILE`.
  - A missing LinkedIn snapshot is `{ kind: 'absent' }`. A broken one is an error naming the file and the reason.
  - Leftovers are the names matching `.*.tmp` in `out/` and `out/github/`.

Tests, written after the code:
- [x] `tests/launch/pages.test.ts`
  - Happy path: facts of the fixture's pages.
  - Edge cases: an unparsable page; no `dist/`; a link before the first `h2`; two `row-title` in a row; a broken `%` code; a record link to a missing file.
- [x] `tests/launch/sources.test.ts`
  - Happy path: every input of the fixture loads.
  - Edge cases:
    - the four staleness results, with a malformed record file for `error`;
    - a broken snapshot; `fields.json` with a number; a missing `out/`;
    - launch's constant equals `SHOWN_NUMBERS_FILE`;
    - no piece `file`, `guideStarts` key or stored writing error holds `tests/.tmp`.
- [x] Run `bunx vitest run tests/launch/pages.test.ts tests/launch/sources.test.ts`.

**Done when:** those tests pass and `tests/.tmp/launch/` is empty or gone afterwards.

## Step 8: The eight items (FR9.1, FR5.1, FR5.2, FR5.4, FR5.5, NFR13, BR1.5, BR1.8, BR2 to BR9, NFR10.46, NFR13.8, NFR13.9)

- [x] `src/lib/launch/items/need.ts`: `need(input)` returns the value or throws the stored error. `needPage(pages, id)` returns the page or the problem `<page>: page not built or not readable`.
- [x] One file per item. Each is a pure function from `LaunchInputs`:

| File and export | Item | Compares | Rules |
|---|---|---|---|
| `identity.ts` `identityItem` | 1. Identity line and current role match | Home h1; README first paragraph; `currentRole` against the ongoing entry (U8's `currentEntryIndex`), its About title and the README Now line; `fields.json` name and bio | BR2.2 to BR2.5 |
| `entries.ts` `entriesItem` | 2. Experience and education entries match | About rows against U5's `experienceRows` and `educationRows`, in order; a note for the README | BR3.1 to BR3.3 |
| `claims.ts` `claimsItem` | 3. Every claim links to its proof | Home claim links, their text, page and anchor; README claim links | BR4.1 to BR4.3 |
| `links.ts` `linksItem` | 4. Site, GitHub profile and LinkedIn link to each other | **every** `contact-github` and `contact-linkedin` marker on every page (About has two groups); `fields.json` website; README Contact | BR5.1 to BR5.4 |
| `numbers.ts` `numbersItem` | 5. No untraceable number, enough receipts | the fresh-build check, then `proofWarnings` and `unresolvedWarnings`, one problem per warning | BR6.1, BR6.2 |
| `guides.ts` `guidesItem` | 6. Guides and Work link both ways; guides stand alone | two-way links, terms in the general part with file line numbers, links under "In this build", record-link problems; a note for worked steps | BR7.1 to BR7.4 |
| `drafts.ts` `draftsItem` | 7. Nothing left in draft | `findDrafts` paths, photo, draft pieces, sources, counts, U7's and U8's `render()` problems | BR8.1 to BR8.4 |
| `receipts.ts` `receiptsItem` | 8. Receipts are current | the staleness taken before the check | BR9.1 |

- [x] `src/lib/launch/items/index.ts`: `ITEMS`, a fixed list of eight, and `runItems(inputs, items = ITEMS)`.
  - Each item runs in its own guard. A throw becomes `could not check: <message>`.
  - Items 1 to 4 keep their `BY HAND` line even then, with `unknown` if brand data did not load.
  - Problems are sorted by place, then message, by code unit.
- [x] An empty list gives `nothing to compare: no <what>`.
- [x] Item 7 drops a render's `brand-draft` problem that `findDrafts` already reported, and lists the same place and message once.

Tests, written after the code. Each file loads the fixture once and changes one value of `LaunchInputs` in memory:
- [x] `tests/launch/items/identity.test.ts`: the fixture passes; one mismatch per BR2.2 to BR2.4; no ongoing entry; literal `&amp;` in brand data fails; U7's README with Markdown characters passes.
- [x] `tests/launch/items/entries.test.ts`: the fixture passes with its note; a missing, extra and swapped row; a changed summary; a stray education summary; wrong ongoing dates; no entries.
- [x] `tests/launch/items/claims.test.ts`: the fixture passes; a missing link; `/work#nowhere`; a page not built; a README claim without a link; no claims.
- [x] `tests/launch/items/links.test.ts`: the fixture passes; one page differs; only the second of About's two groups differs; a draft reported once "on every page"; a wrong website; a missing README link; a missing main page.
- [x] `tests/launch/items/numbers.test.ts`: clean numbers pass; a wrong value; a missing receipt; two backed claims; one and three unresolved; missing, malformed, without `unresolved`, and `builtAt` one second too early.
- [x] `tests/launch/items/guides.test.ts`: the fixture passes with its note; `Bolt` in a code fence passes; `Bolt` in the general part with its line; each missing direction; a back link to another guide; `/work/#nowhere`; a missing record file; an `http:` link; a broken `%` code; no guides.
- [x] `tests/launch/items/drafts.test.ts`: the fixture passes; a draft path; no photo; a draft note; no sources; one published guide; two notes; a LinkedIn field over its limit; a duplicate listed once.
- [x] `tests/launch/items/receipts.test.ts`: current passes; stale, audit missing and error each give their line.
- [x] `tests/launch/items/index.test.ts`: eight items in order; item 2 throws and the others report; a thrown value that is not an `Error`; `BY HAND` lines kept after a throw; code-unit order.
- [x] A changed role, no ongoing entry, a draft `links.site` or a draft featured piece also fails item 7, through U7's and U8's renders. Those cases name item 7 as the second expected item and check that no other item fails.
- [x] No case may need an empty claims, experience or education list in YAML, because the schema refuses it. Change it in memory.
- [x] Run `bunx vitest run tests/launch/items`.

**Done when:** every violation example in BR2 to BR9 has a case that fails its item.

## Step 9: By-hand list and report (FR9.2, BR1.6, BR10.1, BR10.2, BR10.4, BR11.1, BR11.2, NFR2.11, NFR7.9, NFR13.11)

- [x] `src/lib/launch/by-hand.ts` exports `byHandGroups(inputs)`, with four groups in this order:
  1. **LinkedIn:** one line per section of U8's `render()`, U8's four `MANUAL_ITEMS`, then "LinkedIn links to the site and to GitHub.". If the render can't run, one line `LinkedIn sections could not be listed: <message>` replaces the section lines.
  2. **Before announcing:** the four lines of the functional spec.
  3. **Content review:** the seven entries of `CONTENT_REVIEW`. One says the job title is Software Engineer.
  4. **Housekeeping:** leftover temporary files (no box when there are none, and a line saying so when `out/` can't be listed), the favicon and `robots.txt` decision, the launch tag.
- [x] `src/lib/launch/report.ts` exports `reportLines(items, groups, root)` and `exitCode(items)`.
  - The layout is BR10.1's and BR10.2's. Every line goes through `safeLine`.
  - The summary counts the printed `[ ]` boxes. `. Ready once the by-hand items are done.` is added only when all eight pass.
  - `exitCode` is 0 only when all eight items pass.
- [x] `tests/fixtures/launch/golden/report-pass.txt` and `report-fail.txt`, written by hand from the functional spec's layout, not copied from the program's output.

Tests, written after the code:
- [x] `tests/launch/by-hand.test.ts`
  - Happy path: the groups and lines in order, one line per U8 section; every path in `CONTENT_REVIEW` exists; every `src/lib/*/copy.ts` other than launch's own is listed; the job title line.
  - Edge cases: the LinkedIn render can't run; a leftover file is named and still exists afterwards; `out/` missing; `out/` unreadable.
- [x] `tests/launch/report.test.ts`
  - Happy path: the all-pass fixture equals `report-pass.txt`: four `BY HAND` lines and 23 boxes (the fixture has two experience entries).
  - Edge cases: `report-fail.txt` with one FAIL, a note and a by-hand line; summary counts; no escape character; exit code 0 and 1.
  - Both golden files are read with CRLF as LF.
- [x] Run `bunx vitest run tests/launch/by-hand.test.ts tests/launch/report.test.ts`, then the ignored-file command of Step 6 again.

**Done when:** both golden comparisons pass and the ignored-file command prints nothing.

## Step 10: The child check (BR1.4, NFR10.40, TS-U9-4)

- [x] `scripts/launch/check-process.ts` exports `CheckOutcome` (`'passed' | 'failed' | 'interrupted'`), `CheckPort`, `CheckOptions` and `checkProcess`.
  - It calls `spawn(process.execPath, ['run', 'check'], { cwd: root, shell: false, stdio: 'inherit' })`, with no `env`.
  - The `SIGINT` listener is added before `spawn` and removed when the child has closed.
  - Once noted, `interrupted` wins over any exit code. If the child has not closed after 3 seconds, `child.kill()` is called.
  - A child that can't start is `failed`.
  - The outcome has no field for text. Launch never reads the check's output (ADR-003).

Tests, written after the code:
- [x] `tests/launch/check-process.test.ts`
  - Happy path: the exact `spawn` call, through a fake; a real short Node program that exits 0, started by a `spawn` option that ignores its input and calls `realSpawn(process.execPath, ['-e', 'process.exit(0)'], options)`.
  - Edge cases: exit 1; exit 7; an `error` event; Ctrl+C with exit 0 gives `interrupted`; a child that doesn't close is killed after `graceMs`; the number of `SIGINT` listeners is the same before and after.
- [x] Run `bunx vitest run tests/launch/check-process.test.ts`.

**Done when:** those tests pass and none of them starts `bun run check`.

## Step 11: The command (BR1.2 to BR1.7, NFR10.39, NFR10.42, NFR10.45)

- [x] `scripts/launch/run.ts` exports `Output`, `LaunchDeps`, `defaultDeps` and `main(args?, deps?)`. It runs only under `if (import.meta.main)` and sets the exit code there.
- [x] Order: refuse an argument; note the start time; staleness; check; load; items; by-hand list; report; exit code.
- [x] The report goes to `log` and the stop lines to `error`. Every line passes `safeLine`, and the argument passes `quote` first.

| Case | Line | Code |
|---|---|---|
| all eight pass | the report, with the "Ready" ending | 0 |
| any item fails | the report | 1 |
| an argument | `Launch check takes no options: '<argument>'`, no port called | 1 |
| the check fails or can't start | `Launch check stopped: bun run check failed. Fix it and run bun run launch again.` | 1 |
| an error outside the items | `Launch check failed: <message>` | 1 |
| Ctrl+C during the check | `Launch check interrupted` | 130 |

Tests, written after the code:
- [x] `tests/launch/main.test.ts`
  - Happy path: the complete fixture exits 0; the ports are called in order, the check exactly once.
  - Edge cases:
    - one case per row above; with a failed check, no item line and no by-hand list;
    - a throwing staleness port still reaches the check, item 8 is `could not check`, and items 1 to 7 report;
    - a check that passed after printing a cut-label warning still gives eight passes (BR10.3);
    - always eight item lines; importing the file runs nothing.
- [x] Run `bunx vitest run tests/launch/main.test.ts`.

**Done when:** every exit code row has a passing case.

## Step 12: Whole-run tests (BR1.7, NFR5.30, NFR6.20, NFR6.21, NFR8.10, NFR10.41, NFR10.43, NFR10.44, NFR11.20)

- [x] `tests/launch/inputs.test.ts`: one case per row of NFR10.41's table, missing and malformed where both apply. Each breaks one file in its own fixture copy, runs the real `main()` with a `passed` check, and checks the exact failing items, the line, eight item lines and exit code 1.
  - The guide and note rows follow `security-design.md`: one guide missing, both missing, one note missing.
  - A missing LinkedIn snapshot fails nothing.
- [x] `tests/launch/recorded-run.test.ts`: the `node:fs` recorder, in a file of its own.
  - `vi.hoisted` holds the log. `vi.mock('node:fs')` and `vi.mock('node:fs/promises')` wrap every function whose name starts with a lower-case letter, in `default` and `promises` too, and keep function properties.
  - The fixture is built with recording off. Then the real `main()` runs with the real loaders and must exit 0.
  - It fails on:
    - any call that is not `readFile`, `readFileSync`, `readdir`, `readdirSync`, `stat`, `statSync`, `lstat`, `lstatSync`, `existsSync` or `access`;
    - any path outside the fixture root, except one `existsSync` of `src/assets/photo.jpg`;
    - a missing read of `brand.yaml`, a guide, the term list, `receipts.json`, a record file, a built page, `shown-numbers.json` or the README.
  - **Must be caught:**
    1. the real `loadTerms` on a path outside the root is reported by the path check;
    2. the real `writeShownNumbers` under `tests/.tmp/` is reported for `mkdir`, `writeFile` and `rename`.
- [x] `tests/launch/safe-output.test.ts`
  - Happy path: normal text is unchanged.
  - Edge cases: an invented address in the identity line, the README, a thrown error, upper case and across character 80; one item error with a line break, an escape code, the full repository path and a stack.
- [x] `tests/launch/env.test.ts`: a sentinel environment value never reaches the output, and the variable is restored after a failure too.
- [x] `tests/launch/line-ends.test.ts`: the README, `fields.json` and the writing rewritten with CRLF give the same output as LF; no printed place holds a backslash.
- [x] `tests/launch/timing.test.ts`: `runItems`, `byHandGroups` and `reportLines` on the fixture take under 1,000 ms.
- [x] Run `bunx vitest run tests/launch/inputs.test.ts tests/launch/recorded-run.test.ts tests/launch/safe-output.test.ts tests/launch/env.test.ts tests/launch/line-ends.test.ts tests/launch/timing.test.ts`.

**Done when:** those tests pass, both must-be-caught cases are reported, and `tests/.tmp/launch/` is empty or gone.

## Step 13: Source scan (NFR5.29, NFR5.30, NFR10.48, placement rule 4)

- [x] `tests/launch/source-scan.test.ts`:
  - the six patterns for a started check, exactly as in `logical-components.md`, "Test plan", over every `.ts` file under `tests/launch/`, `items/` included, except itself;
  - `_TOKEN` in `src/lib/launch/` or `scripts/launch/`;
  - `stubGlobal` in a U9 test;
  - any file under `src/` or `scripts/` outside `scripts/launch/` and `src/lib/launch/` that imports `lib/launch`;
  - bad and good samples for each scan. Every bad sample must be reported.
- [x] Run command 1 of `unit-test-instructions.md`, then its coverage command. Both U9 folders must report at least 80% lines. If one doesn't, add tests.

**Done when:** all U9 tests pass and both folders are at or above 80%.

## Step 14: Full check and one real run (NFR10, NFR10.13, NFR10.44, FR9.2)

- [x] Run `bun run check`. It must exit 0 with every floor held.
- [x] Compare with Step 1:
  - every recorded hash is the same;
  - `package.json` differs only by the `launch` line;
  - the About comparison of Step 3 still holds on the final build;
  - the build's `receipts:` lines are the same, with Step 3's exception for the staleness line.
- [x] Run the ignored-file command of Step 6 a last time. It must print nothing.
- [x] Run `bun run launch` once on the real files. **It is expected to fail today, with exit code 1.** That is the right result, not a defect:

| Item | Expected | Why |
|---|---|---|
| 1 | FAIL | the draft `profile.currentRole` differs from the Smartly entry's draft role |
| 2, 5, 6 | PASS | these texts, numbers and links come from the same data |
| 3 | FAIL | `links.site` is a draft, so the four README claims have no link |
| 4 | FAIL | `links.linkedin` and `links.site` are drafts |
| 7 | FAIL | brand data, guides and notes still hold drafts, and the photo entry is not set |
| 8 | recorded as it comes out | the export is stale if AI-DLC wrote to its record after the last `bun run receipts` |

  - If item 2, 5 or 6 fails, or 1, 3, 4 or 7 passes, find the cause before going on. Never change an item to get the expected table.
  - Do not edit `src/data/brand.yaml`, and do not run `bun run receipts`, to change a result.
  - The by-hand list should show 25 boxes today, because brand data has four experience entries.
- [x] Write one timing line in `code-summary.md`: `bun run check` before U9 and after, the difference, and the time `timing.test.ts` measured. If the check nears 3 minutes, reduce fixture builds in `inputs.test.ts`. Never lower a floor.
- [x] Remove `tests/.tmp/u9-baseline/` once its results are in `code-summary.md`.

**Done when:** the check is green, the comparisons hold, and the real report is summarised with its exit code.

## Step 15: Records (code-generation stage outputs)

- [x] `code-summary.md`: files created and changed; key decisions; coverage of both folders; the Step 3 and Step 14 comparisons; the timing line; the real launch result; tests not run and why; deviations; the hand-offs below. Name the `rules.md` wording change.
- [x] `source-manifest.json`: `stage`, `unit`, `version: 1` and `writes`, with one `{ path }` per source, test, fixture and configuration file.
- [x] `traceability.json`:
  1. run `bun .claude/tools/aidlc.ts engine sensor-traceability --stage code-generation --output-path <path to traceability.json> --write-upstream`;
  2. set each row's status and its target file and test. Ids owned by another Unit are `N/A` and name that Unit, as in `nfr-design/traceability.json`;
  3. run the command again without `--write-upstream`. It must pass.
- [x] Write no `code-generation-questions.md`, and make no commit.

**Done when:** the traceability sensor passes and every box above is ticked or explained.

## Hand-offs to Build and Test

- **Ctrl+C on Windows:** press it during the check, once with `bun scripts/launch/run.ts` and once with `bun run launch`. Look at the code and at the process list after 5 seconds. The code shown through `bun run` is not verified yet (NFR10.39, NFR10.40).
- **Launch writes nothing:** one full run from a clean working tree or a clean scratch copy. Afterwards `git status --porcelain --untracked-files=all` is empty, and `git rev-parse HEAD` and `git tag` are unchanged (NFR11.20). This needs U1 to U9 committed, or the scratch copy.
- **Added check time:** the U9 commit's `check.yml` run stays under 3 minutes (NFR10.13).
- **Launch on top of the check:** three timed runs on the real files with a `passed` check port and a clock one second before `builtAt`, each under 5 seconds (NFR10.44). A run whose item 5 prints the not-from-this-build line does not count.
- **Item 8:** its result agrees with the staleness line the build printed.
- **First `check.yml` run from a fresh checkout:** proves that no fixture is missing on GitHub.

## Resolved contradictions

| # | Sources | Resolution |
|---|---|---|
| 1 | BR1.1 says "names launch"; NFR10.38 and `cicd-pipeline.md` say "runs the launch command" | The later text wins. Step 4 corrects BR1.1 |
| 2 | NFR11.22 compares About "before and after"; there may be no commit from before | Step 1 keeps a copy and hashes |
| 3 | NFR Design's test order puts items before pages and sources; the item tests load the fixture through them | Pages and sources come first |
| 4 | TS-U9-7 lists bans for the scripts; NFR Design uses an allow-list | Allow-list, with `site/page-id.ts` and `linkedin/fields.ts` (`currentEntryIndex` only) |
| 5 | U3's stale line and BR9.1's differ | Launch prints BR9.1's line from its own `copy.ts` |
| 6 | One fixture per failing case; some faults reach item 7 through U7's and U8's renders | The case names item 7 as the second expected item (NFR10.46) |
| 7 | The functional spec's report shows 21 by-hand items | An example only. The count is the printed boxes: 23 in the fixture, 25 today |
| 8 | The lint text is not in Prettier's format; `lint` runs Prettier | Prettier's line breaks, the design's patterns and options |
| 9 | `copy.test.ts` must find "fixed text outside `copy.ts`", with no method given | Defined in Step 5 |

## Requirement coverage

| Requirement | Steps |
|---|---|
| FR9.1 | 7, 8, 11 |
| FR9.2 | 4, 9, 10, 11, 14 |
| FR5.1, FR5.2 (launch counts, sources) | 8 |
| FR5.4, FR5.5 (check part), NFR13 | 7, 8 |
| BR1.1 to BR1.8 | 4, 7, 8, 9, 10, 11, 12 |
| BR2.1 to BR5.4 | 5, 7, 8 |
| BR6.1, BR6.2 | 2, 7, 8 |
| BR7.1 to BR9.1 | 7, 8 |
| BR10.1 to BR10.4 | 5, 9, 11, 12 |
| BR11.1, BR11.2 | 5, 9 |
| NFR2.11 | 5, 9 |
| NFR5.29, NFR5.30, NFR5.31 | 4, 12, 13 |
| NFR6.20, NFR6.21 | 5, 12 |
| NFR7.9 | 5, 9 |
| NFR8.10, NFR11.20 | 4, 12; Build and Test |
| NFR9.3 | 4, 14 |
| NFR10.38, NFR10.45, NFR10.47 | 4, 11, 13 |
| NFR10.39, NFR10.40 | 10, 11; Build and Test |
| NFR10.41, NFR10.42, NFR10.43 | 7, 11, 12 |
| NFR10.44 | 12, 14; Build and Test |
| NFR10.46, NFR10.48 | 6, 8, 11, 13 |
| NFR11.21 | 2 |
| NFR11.22 | 3, 14 |
| NFR13.8 to NFR13.11 | 2, 5, 7, 8, 9 |

## Sources

- The documents under "Builds on".
- `construction/u6-diagrams/code-generation/` and `construction/u8-linkedin-checklist/code-generation/`: form, headings and depth.
- Code read on 2026-12-28:
  - configuration: `package.json`, `eslint.config.ts`, `vitest.config.ts`, `vercel.json`, `.github/workflows/check.yml`;
  - U5: `src/integrations/shown-numbers.ts`, `src/pages/`, `src/components/`, `src/layouts/GuideLayout.astro`, `scripts/verify/`;
  - loaders and pure functions in `src/lib/brand/`, `receipts/`, `writing/`, `site/`, `github/`, `linkedin/` and `text/`;
  - `scripts/receipts/run.ts`, `scripts/linkedin/`, `scripts/github/`;
  - tests in `tests/site/`, `tests/linkedin/`, `tests/github/` and `tests/receipts/`.
- `git status` and `git log`, read only: one commit, with U1 to U8 not committed.

## Assumptions & Open Questions

- **Not run while planning:** no test, build, lint or launch. The expected results in Step 14 come from the designs and from reading today's data.
- **Recommendation, not a condition:** commit U1 to U8 before this build, so U9 gets a commit of its own.
- **Open questions:** none.
## Testing Contract

```json
{
  "version": 1,
  "methodology": "test-after",
  "source": "team",
  "ordering": "For each testable layer, we implement it first, then write and run that layer's tests before moving to the next layer.",
  "scope": "classic",
  "test_strategy": "standard",
  "project_type": "greenfield",
  "applicable_notes": [
    {
      "layer": "org",
      "text": "We treat tests as a first-class deliverable in every Bolt. The specific\nmethodology (TDD, BDD, ATDD, or classic test-after) is affirmed at\npractices-discovery and recorded in `team.md` under this heading with explicit\n`Methodology` and `Ordering` fields; Code Generation resolves those fields\nindependently from coverage, tooling, and scope notes.\n\nWhen no posture has been affirmed, our default per scope is:\n- **Methodology**: test-after\n- **Ordering**: implement each applicable testable layer, then write and run\n  that layer's tests.\n- `mvp`, `enterprise`, `feature`, `infra` add an 80% line-coverage\n  floor and CI execution before merge.\n- `bugfix`, `security-patch` add a targeted regression for the specific\n  bug/vulnerability and require the existing suite to remain green.\n- `express` uses the Minimal strategy: requirement-driven unit tests (one per\n  requirement, with a happy-path floor per component); existing tests remain\n  green.\n- `poc`, `refactor`, `workshop`, `classic` add no extra new-test floor and require the\n  existing suite to remain green.\n\nThe active `Test Strategy` still applies in every scope and determines test\nvolume/types. Scope floors are additive; they never reduce or replace the\nselected strategy.\n\nBuild and Test verifies defined coverage floors and affirmed quality targets;\nthey may not be weakened to make a step pass.\n\nAffirm a stricter posture in `team.md` if the team commits to one."
    },
    {
      "layer": "team",
      "text": "We treat tests as part of every Bolt, not a later phase.\n\n- **Methodology**: test-after\n- **Methodology evidence**: Affirmed for this site in this interview (Q3, answer A): tests are written after each part is built and run straight away, which suits a site whose content and design will still change.\n- **Ordering**: For each testable layer, we implement it first, then write and run that layer's tests before moving to the next layer.\n- Coverage: at least 80% line coverage on new TypeScript code (data loading, the receipts step, the GitHub and LinkedIn generators). Content files and page markup are covered by the build and the smoke check instead. Build and Test checks the floor and may not lower it to make a step pass.\n- Test volume and types follow the workflow's `Standard` test strategy.\n- One command runs type check, lint, tests and the site build. It must pass on Oskari's computer before work lands on `main`, and the same command runs in GitHub Actions on every push.\n- Tooling: Vitest with its built-in coverage. How pages are smoke-checked is decided in Build and Test."
    }
  ],
  "obligations": {
    "strategy": "standard",
    "strategy_volume": [
      "Five to eight tests per component.",
      "Unit tests plus integration tests for key boundaries.",
      "Add E2E, performance, or security tests when requirements demand them."
    ],
    "scope_floor": [
      "Keep the existing test suite green.",
      "This scope adds no extra new-test floor beyond the selected test strategy."
    ],
    "combination_rule": "Apply every selected-strategy obligation and every scope-floor obligation; neither replaces the other, and a targeted scope regression may add the narrowest necessary test type beyond the strategy default."
  },
  "plan_profile": {
    "methodology": "test-after",
    "runner_step": "Bootstrap the minimal test runner/configuration and record the exact unit-scoped command.",
    "runner_ready_before_first_test": true,
    "testable_layers": [
      "Data model / database behavior",
      "Repository / data access",
      "Business logic",
      "API / endpoint",
      "Frontend behavior"
    ],
    "steps": [
      "Project structure and production configuration skeleton.",
      "Bootstrap the minimal test runner/configuration and record the exact unit-scoped command.",
      "Data model / database behavior - implement.",
      "Data model / database behavior - write and run its tests after implementation.",
      "Repository / data access - implement.",
      "Repository / data access - write and run its tests after implementation.",
      "Business logic - implement.",
      "Business logic - write and run its tests after implementation.",
      "API / endpoint - implement.",
      "API / endpoint - write and run its tests after implementation.",
      "Frontend behavior - implement.",
      "Frontend behavior - write and run its tests after implementation.",
      "Environment/build configuration.",
      "Documentation and traceability."
    ]
  },
  "input_sha256": "sha256:abdccd74b3176d8bc79cd530d119b6ff3c48918aea15f051249ca181164721ab",
  "contract_sha256": "sha256:993aa604164b87fd146a38ade5d8fdb08c031e86eb96c885d61f9ec04da42511"
}
```
