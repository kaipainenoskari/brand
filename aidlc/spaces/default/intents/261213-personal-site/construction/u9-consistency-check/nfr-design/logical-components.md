Builds on: `security-design.md` (this folder), `construction/u9-consistency-check/nfr-requirements/` (`security-requirements.md`, `tech-stack-decisions.md` TS-U9-1 to TS-U9-9), `functional-design/` (`functional-spec.md` "Module layout" and "Markers to add", `rules.md`, `entities.md`), U8's `nfr-design/logical-components.md` (format, fences), and the code: `eslint.config.ts`, `vitest.config.ts`, `package.json`, `.gitignore`, `src/integrations/shown-numbers.ts`, `src/lib/site/shown.ts`, `src/pages/about.astro`, `scripts/verify/page.ts`, `scripts/verify/record-links.ts`, `scripts/verify/types.ts`, `scripts/receipts/run.ts`, `src/lib/brand/load.ts`, `src/lib/writing/load.ts`, `src/lib/writing/split.ts`, `src/lib/writing/terms.ts`, `src/lib/receipts/facts/index.ts`, `src/lib/receipts/load.ts`, `src/lib/receipts/proof.ts`, `src/lib/github/render.ts`, `src/lib/linkedin/render.ts`, `src/lib/linkedin/snapshot.ts`, `src/lib/site/page-id.ts`, `src/lib/site/views/profile.ts`, `tests/site/shown-numbers-integration.test.ts`, `tests/site/fixture-build.test.ts`.

# Logical components: u9-consistency-check

U9 is a `library` Unit: one command, no server and no page of its own. The code is split by what it may touch:

- **Pure TypeScript in `src/lib/launch/`** holds every comparison, message and report line. It gets loaded values and returns values.
- **Thin I/O in `scripts/launch/`** loads the inputs, starts the check and prints.
- **A small change to U5's code** writes the undrawn numbers and adds markers to About.

## Placement rules

1. **An item never sees a file, a page's HTML or a process.** It gets `LaunchInputs` and returns a `CheckItem`.
2. **Only `check-process.ts` starts a process**, and it returns one word.
3. **Every fixed word launch prints is in `src/lib/launch/copy.ts`** (NFR7.9). That file is not on the content review list, because its text is never public.
4. **Nothing imports `src/lib/launch/`** except `scripts/launch/` and the tests. Nothing imports `scripts/launch/` except the tests.
5. **The clock is read only in `defaultDeps()`** in `run.ts`. `Date` is banned in the library, so times reach it as milliseconds.

## Module inventory

### Pure library: `src/lib/launch/`

| Module | Exports (signatures) | Responsibility | Rules |
|---|---|---|---|
| `types.ts` | the types under "Shared types" below | shapes only; excluded from coverage like every `types.ts` | `entities.md` |
| `text.ts` | `normalise(text: string): string`; `clean(text: string): string`; `quote(value: string): string`; `safeLine(text: string, root: string): string`; `errorText(error: unknown): string`; `sameUrl(found: string, expected: string): boolean`; `sameTarget(found: LinkTarget \| null, expectedHref: string): boolean`; `interface ReadmeFacts { identity: string \| null; now: string \| null; claims: ReadmeLine[]; contact: ReadmeLink[] }`; `readReadme(text: string): ReadmeFacts` | comparing, cleaning and the README reader | BR2.1, BR4.1, BR4.2, BR10.4, NFR6.20, NFR6.21, NFR13.10 |
| `copy.ts` | `ITEM_NAMES`; one function or constant per row of "Messages"; the four `BY HAND` lines; the notes; `README_HEADINGS`; `README_LABELS`; `CONTENT_REVIEW: readonly { paths: readonly string[]; text: string }[]`; the other by-hand texts | every fixed word launch prints | BR2.5 to BR5.4, BR11.1, NFR7.9 |
| `items/identity.ts` | `identityItem: ItemCheck` | item 1 | BR2.2 to BR2.5 |
| `items/entries.ts` | `entriesItem: ItemCheck` | item 2 | BR3.1 to BR3.3 |
| `items/claims.ts` | `claimsItem: ItemCheck` | item 3 | BR4.1 to BR4.3 |
| `items/links.ts` | `linksItem: ItemCheck` | item 4 | BR5.1 to BR5.4 |
| `items/numbers.ts` | `numbersItem: ItemCheck` | item 5: the fresh-build check, then `proofWarnings` and `unresolvedWarnings` | BR6.1, BR6.2, NFR13.8 |
| `items/guides.ts` | `guidesItem: ItemCheck` | item 6 | BR7.1 to BR7.4 |
| `items/drafts.ts` | `draftsItem: ItemCheck` | item 7: drafts, counts, and U7's and U8's `render()` problems | BR8.1 to BR8.4 |
| `items/receipts.ts` | `receiptsItem: ItemCheck` | item 8 | BR9.1 |
| `items/index.ts` | `ITEMS: readonly [number, ItemCheck][]`; `runItems(inputs: LaunchInputs, items = ITEMS): CheckItem[]` | the fixed list of eight, the guard around each item, sorted problems | BR1.5, NFR10.41, NFR13.9 |
| `items/need.ts` | `need<T>(input: Loaded<T>): T`; `needPage(pages: PagesFacts, id: string): PageFacts \| ItemProblem` | the only way an item gets an input or a page. A file of its own, so no item imports `items/index.ts` in a circle | BR1.8, NFR10.41 |
| `by-hand.ts` | `byHandGroups(inputs: LaunchInputs): ByHandGroup[]` | the four groups; LinkedIn sections from U8's `render()`; leftover files | BR11.1, BR11.2 |
| `report.ts` | `reportLines(items: readonly CheckItem[], groups: readonly ByHandGroup[], root: string): string[]`; `exitCode(items: readonly CheckItem[]): 0 \| 1` | the layout; `safeLine` on every line | BR10.1, BR10.2, BR1.6 |

**Problem order.** Sorted by place, then message, comparing code units (`<`), never `localeCompare`, so the order is the same on every computer.

**Item 7's duplicates.** A render problem with the same place and message is listed once. A render's `brand-draft` problem whose path `findDrafts` already reported is dropped (BR8.4).

### Entry script and I/O: `scripts/launch/`

| Module | Exports (signatures) | Responsibility | Rules |
|---|---|---|---|
| `run.ts` | `interface Output { log(line: string): void; error(line: string): void }`; `interface LaunchDeps { root: string; now: () => number; check: CheckPort; sources: Sources; out: Output }`; `defaultDeps(): LaunchDeps`; `main(args?: readonly string[], deps?: LaunchDeps): Promise<number>` | W1. The report goes to `log`, the stop lines to `error`. Runs only under `if (import.meta.main)` | BR1.2 to BR1.6, NFR10.39, NFR10.45 |
| `sources.ts` | `interface ReadPort { read(path: string): Promise<string>; list(path: string): Promise<string[]> }`; `diskReads(): ReadPort`; `interface SourcePaths { root: string; record: RecordLocation }`; `defaultPaths(root?: string): SourcePaths`; `interface Sources { staleness(): Promise<Staleness>; load(startedAtMs: number): Promise<LaunchInputs> }`; `createSources(paths: SourcePaths, reads?: ReadPort): Sources` | loads each input once, as a value or an error | BR1.3, BR1.7, NFR10.41, NFR10.42 |
| `pages.ts` | `loadPages(root: string, exportCommit: Loaded<string>): Promise<PagesFacts>`; `pageFacts(doc: PageDoc): PageFacts` | built pages to plain facts; U5's record-link rule on guide pages | BR3.1, BR7.3, NFR13.10 |
| `check-process.ts` | `type CheckOutcome = 'passed' \| 'failed' \| 'interrupted'`; `type CheckPort = () => Promise<CheckOutcome>`; `interface CheckOptions { root: string; spawn?: SpawnCheck; onInterrupt?: (listener: () => void) => () => void; graceMs?: number }`; `checkProcess(options: CheckOptions): CheckPort` | starts `bun run check`, handles Ctrl+C | BR1.4, NFR10.40 |

Details that are easy to get wrong:

- **`list` returns file names, and a missing folder is an empty list.** Any other error is thrown.
- **Paths.** Every loader gets a path under `root`: `loadBrandData(join(root, BRAND_DATA_PATH))`, `loadWriting(root)`, `loadTerms(join(root, TERMS_PATH))`, `loadReceiptsExport(join(root, 'src/data/receipts.json'))` and `currentDigest({ root, recordPath, memoryPath })`.
- **`SHOWN_NUMBERS_FILE` is not imported**, because lint allows only `unresolvedWarnings` from that module. `sources.ts` has its own constant, and `sources.test.ts` checks that the two are equal.
- **Dates.** `sources.ts` turns `builtAt` into `builtAtMs` with `Date.parse`. A result of `NaN` counts as malformed.
- **Shape check of `shown-numbers.json`.** As `isShownFile` in `scripts/verify/shown.ts`, plus `commit` as text and `unresolved` as a list of entries with text `page`, `key` and `reason`.
- **Writing paths are made relative to `root` once, in `sources.ts`.** U4's `repoPath` makes a piece's `file` relative to the working folder. In a real run that is `root`. In a fixture run it is not, so `file` starts with `tests/.tmp/launch/<folder>/`. Right after `loadWriting`, `sources.ts` replaces each guide's and note's `file` with `relative(root, resolve(file))`, written with forward slashes. Both runs then give `src/content/guides/<slug>.md`, and nothing after this step sees another form. That includes U7's and U8's `render()`, whose problems name `piece.file`.
- **Writing errors get the same treatment.** When `loadWriting` throws, `sources.ts` takes `prefix = repoPath(root)`, removes every `<prefix>/` from the message and keeps that as the stored error. In a real run the prefix is empty and nothing is removed.
- **Term line numbers.** A loaded `Guide` has no line where its body starts. `sources.ts` reads `join(root, guide.file)` again through the port, with the corrected `file`, and takes `bodyLine` from U4's `parseFile(guide.file, text, 'guide')`. `guideStarts` maps that same `guide.file` to its `bodyLine`. Item 6 looks the line up by `guide.file`, then runs `scanLines(body, bodyLine)`, `splitGuide` and `findTerms`.
- **LinkedIn snapshot.** A missing file is `{ kind: 'absent' }`. A broken one is an error that names the file and the reason.
- **Links with a broken `%` code.** `distPath` and `recordLinkProblems` decode with `decodeURIComponent`, which can throw. `pages.ts` catches it per link (no target, so the item reports the link) and per guide page (record links become an error of that page).
- **File-exists checks.** `pages.ts` passes `statSync`-based `fileExists` and `dirExists` functions to `recordLinkProblems`, and no `tracked` list.

### Shared types

```text
type Loaded<T> = { ok: true; value: T } | { ok: false; error: unknown };
type Staleness = { kind: 'current' | 'stale' | 'audit-missing' } | { kind: 'error'; error: unknown };

interface LaunchInputs {
  startedAtMs: number;
  staleness: Staleness;
  brand: Loaded<LoadedBrandData>;       writing: Loaded<LoadedWriting>;
  terms: Loaded<string[]>;              guideStarts: Loaded<ReadonlyMap<string, number>>;
  exported: Loaded<ReceiptsExport>;     shown: Loaded<ShownFacts>;
  pages: Loaded<PagesFacts>;            readme: Loaded<string>;
  fields: Loaded<FieldsFacts>;          snapshot: Loaded<SnapshotState>;
  leftovers: Loaded<string[]>;
}
interface PagesFacts { pages: ReadonlyMap<string, PageFacts>; unreadable: ReadonlySet<string> }
interface PageFacts {
  id: string; file: string;             h1: string | null;
  ids: ReadonlySet<string>;             links: readonly LinkFacts[];
  rows: readonly RowFacts[];            recordProblems: Loaded<readonly string[]>;
}
interface LinkTarget { page: string; anchor: string | null }
interface LinkFacts { marker: string | null; text: string; href: string; target: LinkTarget | null;
                      section: { id: string | null; text: string } | null }
interface RowFacts { kind: 'experience' | 'education'; id: string;
                     title: string[]; subtitle: string[]; dates: string[]; summary: string[] }
interface ItemProblem { place: string; message: string }
interface CheckItem { number: number; name: string; status: 'PASS' | 'FAIL';
                      problems: ItemProblem[]; notes: string[]; byHandLine?: string }
type ItemCheck = (inputs: LaunchInputs) => Omit<CheckItem, 'number' | 'name' | 'status'>;
interface ByHandGroup { title: string; lines: { text: string; box: boolean }[] }
```

- `ShownFacts` is `ShownNumbersPayload` without `builtAt`, plus `builtAtMs`. `FieldsFacts` is the three text values of `fields.json`: `name`, `bio` and `website`.
- `RowFacts` keeps every match as a list, so "missing" and "more than one" can both be reported (BR3.1).
- A page is found by U5's `pageId`, and printed by `file`, for example `about/index.html`. `LinkTarget.page` is a page id too. `pages.ts` makes it from the found link, and `sameTarget` makes one from the expected address, both with `pageId`, so `/work#loop` and `/work/#loop` match.
- `guideStarts` is keyed by `guide.file`, relative to `root` (see "Details that are easy to get wrong").
- Item 1 finds the ongoing entry with U8's `currentEntryIndex` from `linkedin/fields.ts`, so BR2.3's rule exists once.
- `entities.md` has `automatic: true` on every `CheckItem`. It is always true, so it is not a field in the code.
- When the guard catches an error, items 1 to 4 keep their `BY HAND` line. The guard takes it from `copy.ts`. If brand data did not load, the value inside the line reads `unknown`.

### Ports

| Port | Interface | Real | Test double |
|---|---|---|---|
| Process | `CheckPort` | `checkProcess()` over `node:child_process` | a function that returns a fixed outcome and counts its calls |
| Spawn, inside `checkProcess` | `SpawnCheck` | `spawn` | an `EventEmitter` with a `kill` that notes calls |
| Sources | `Sources` | `createSources()` | the real one on a fixture folder, or one that throws |
| Files | `ReadPort` | `diskReads()` | the real one, watched by the recorder |
| Clock | `() => number` | `Date.now` in `defaultDeps()` | a fixed number |
| Output | `Output` | `console` | one list of lines in order |

## Dependency direction

```mermaid
flowchart TD
  PKG[package.json launch] --> RUN[scripts/launch/run.ts]
  RUN --> CP[scripts/launch/check-process.ts]
  RUN --> SRC[scripts/launch/sources.ts]
  RUN --> LIB[src/lib/launch]
  SRC --> PG[scripts/launch/pages.ts]
  SRC --> LD[Loaders of U2, U3, U4]
  PG --> VF[scripts/verify page and record-links]
  SRC --> LIB
  PG --> LIB
  LIB --> PURE[Pure functions of U2 to U8]
  LIB --> UW[unresolvedWarnings in shown-numbers.ts]
  CP --> CHILD[bun run check]
```

Text version: `package.json` starts `run.ts`. That uses the process port, the sources and the pure library. The sources use `pages.ts` and the loaders of U2, U3 and U4. `pages.ts` uses U5's page helpers and record-link rule. The pure library uses only pure functions of U2 to U8, and `unresolvedWarnings`. Only `check-process.ts` starts `bun run check`. Nothing points back at launch.

## Changes to `eslint.config.ts`

These blocks go before the last U6 block. They are longer than a normal design snippet, because the exact text matters: a later block replaces an earlier block's options for the same rule. The import patterns were tried with ESLint 10.17.0 (74 samples, all as intended). They are shown as text, so the code sensors don't check a fragment.

```text
// u9: launch reads and compares; it never writes, and only check-process.ts starts a process.
const launchValueFiles = [
  'brand/(?:drafts|schema)',
  'receipts/(?:proof|link)',
  'writing/(?:split|scan|paths|schema|order|terms)',
  'site/(?:views/profile|copy|page-id)',
  'github/render',
  'linkedin/(?:render|copy|fields)',
  'text/markdown',
].join('|');

// `own`: the folder's own files. `up`: the way to src/lib/, as a pattern.
function launchLibraryPatterns(own: string, up: string) {
  const integration = `${up}\\.\\./integrations/shown-numbers\\.ts`;
  return [
    {
      regex: '^(?!\\.{1,2}/)|(?:^|/)scripts/',
      message: 'src/lib/launch is pure: no package, no Node module and nothing from scripts/.',
    },
    {
      regex: `^(?!${own}$|${up}(?:${launchValueFiles})\\.ts$|${integration}$)\\.`,
      allowTypeImports: true,
      message: 'src/lib/launch takes values only from the files listed in eslint.config.ts.',
    },
    {
      regex: `^${up}writing/terms\\.ts$`,
      allowImportNames: ['findTerms'],
      allowTypeImports: true,
      message: 'From writing/terms.ts, src/lib/launch imports only findTerms.',
    },
    {
      regex: `^${up}linkedin/fields\\.ts$`,
      allowImportNames: ['currentEntryIndex'],
      allowTypeImports: true,
      message: 'From linkedin/fields.ts, src/lib/launch imports only currentEntryIndex.',
    },
    {
      regex: `^${integration}$`,
      allowImportNames: ['unresolvedWarnings'],
      allowTypeImports: true,
      message: 'From shown-numbers.ts, src/lib/launch imports only unresolvedWarnings.',
    },
  ];
}

const launchScriptMessage =
  'Launch imports only the files listed in eslint.config.ts: no network, git, publishing or writing code.';
const launchReadMessage = 'Launch only reads files: statSync, readFile and readdir.';
const launchScriptFiles =
  '\\./[a-z0-9-]+|\\.\\./verify/(?:page|record-links)|\\.\\./\\.\\./src/lib/(?:launch/(?:items/)?[a-z0-9-]+|brand/load|receipts/(?:load|proof|facts/index)|writing/(?:load|terms|paths)|linkedin/(?:render|snapshot)|github/render|site/page-id)';

function launchScriptImports(startsProcess: boolean) {
  const nodeFiles = startsProcess ? 'fs|fs/promises|path|child_process' : 'fs|fs/promises|path';
  const only = (name: string, allowImportNames: string[], message: string) => ({
    name, allowImportNames, allowTypeImports: true, message,
  });
  return {
    paths: [
      ...bannedImports([...networkModules, ...(startsProcess ? [] : ['child_process'])], launchScriptMessage),
      only('node:fs', ['statSync'], launchReadMessage),
      only('node:fs/promises', ['readFile', 'readdir'], launchReadMessage),
      ...(startsProcess ? [only('node:child_process', ['spawn'], launchScriptMessage)] : []),
    ],
    patterns: [
      {
        regex: `^(?!(?:${launchScriptFiles})\\.ts$|node:(?:${nodeFiles})$)`,
        allowTypeImports: true,
        message: launchScriptMessage,
      },
    ],
  };
}
```

The five blocks:

```text
{
  // u9 (NFR10.45): the launch library is pure.
  files: ['src/lib/launch/**/*.ts'],
  rules: {
    'no-restricted-globals': ['error', ...pureGlobals('src/lib/launch')],
    'no-restricted-syntax': ['error', ...pureSyntax('src/lib/launch')],
  },
},
{
  // u9 (NFR5.31): imports of the top folder.
  files: ['src/lib/launch/*.ts'],
  rules: {
    'no-restricted-imports': [
      'error',
      { patterns: launchLibraryPatterns('\\./(?:items/)?[a-z0-9-]+\\.ts', '\\.\\./') },
    ],
  },
},
{
  // u9 (NFR5.31): the same list, one folder deeper.
  files: ['src/lib/launch/items/*.ts'],
  rules: {
    'no-restricted-imports': [
      'error',
      { patterns: launchLibraryPatterns('\\.{1,2}/[a-z0-9-]+\\.ts', '\\.\\./\\.\\./') },
    ],
  },
},
{
  // u9 (NFR5.29 to NFR5.31, NFR11.20): the launch scripts read local files only.
  files: ['scripts/launch/**/*.ts'],
  rules: {
    'no-restricted-imports': ['error', launchScriptImports(false)],
    'no-restricted-globals': [
      'error',
      ...['fetch', 'WebSocket', 'XMLHttpRequest', 'Bun'].map((name) => ({
        name,
        message: launchScriptMessage,
      })),
    ],
    'no-restricted-syntax': [
      'error',
      ...linkedinEnvSelectors.map((selector) => ({
        selector,
        message: 'The launch scripts read no environment variable.',
      })),
      { selector: 'ImportExpression', message: launchScriptMessage },
    ],
  },
},
{
  // u9 TS-U9-4: the one file that starts a process.
  files: ['scripts/launch/check-process.ts'],
  rules: { 'no-restricted-imports': ['error', launchScriptImports(true)] },
},
```

- **`allowTypeImports` everywhere but the first library pattern.** A type import disappears when the code runs, so it can't reach a writing function. The first pattern still bans even types from `scripts/`, so the library never depends on a script.
- **Two files more than TS-U9-7 lists:** `site/page-id.ts` (`pageId`) and `linkedin/fields.ts` (`currentEntryIndex` only). Both are pure and read no file.
- **Chosen: two library blocks, one per folder depth.** One pattern for both depths would also accept wrong paths, such as `../brand/load.ts` from `items/`.
- **Rejected: a flat `src/lib/launch/` with no `items/` folder.** One block less, but it differs from the approved module layout.

**Lint test (`tests/launch/lint.test.ts`).** In the style of `tests/linkedin/lint.test.ts`, with these paths as if they were files: `src/lib/launch/x.ts`, `src/lib/launch/items/x.ts`, `scripts/launch/x.ts` and `scripts/launch/check-process.ts`.

| Samples | Library paths | Script paths |
|---|---|---|
| Must report: globals | the eight `pureGlobals` | `fetch`, `WebSocket`, `XMLHttpRequest`, `Bun` |
| Must report: modules | each `networkModules` entry, `node:fs`, `node:fs/promises`, `node:child_process`, `zod` | each `networkModules` entry, bare and `node:`; `node:child_process` (allowed only in `check-process.ts`, `spawn` only) |
| Must report: files | the NFR5.31 list; `scripts/verify/page.ts`; the six loader names | the NFR5.31 list; `writeShownNumbers` |
| Must report: names | `loadTerms` from `terms.ts`; `writeShownNumbers`; `buildFields` from `linkedin/fields.ts`; a namespace import of any of the three files | `writeFile`, `rm`, `rename`, `mkdir`, `writeFileSync`; a namespace, default or `export *` form of `node:fs` |
| Must report: syntax | `import.meta`, dynamic `import()` | the five environment selectors, dynamic `import()` |
| Must pass | `findTerms`; `unresolvedWarnings`; `currentEntryIndex`; `pageId`; a type from `brand/load.ts`; `../text.ts` | `readFile`; `statSync`; `loadSite`; `recordLinkProblems`; `spawn` in `check-process.ts` |

One more case asks ESLint for the final configuration of a file in each folder (`calculateConfigForFile`). It fails if the three rules are not the U9 ones, so a later block can't replace them unseen.

## Other configuration

- **`package.json`:** one new script, after `linkedin:published`: `"launch": "bun scripts/launch/run.ts"`. The `check` line does not change.
- **`vitest.config.ts`:** after the U6 entry in `thresholds`:

```text
// The two U9 folders hold the floor on their own.
'src/lib/launch/**': { lines: 80 },
'scripts/launch/**': { lines: 80 },
```

- **Not changed:** `.gitignore`, `.prettierignore`, `vercel.json`, `.github/`, the dependencies and `bun.lock`.

## Changes to U5's code

### `src/integrations/shown-numbers.ts`

| Part | Change |
|---|---|
| `unresolvedWarnings(entries: readonly UnresolvedNumber[]): ProofWarning[]` | new export. The mapping now inside `checkCollected`, moved unchanged. Keeps the order it is given |
| `checkCollected` | its last loop becomes `warnings.push(...unresolvedWarnings(collector.unresolved))` |
| `ShownNumbersPayload` | gains the required field `unresolved: UnresolvedNumber[]`, last |
| `byPageThenKey` | takes `Pick<ShownNumber, 'page' \| 'key'>`, so it sorts both lists |
| `writeShownNumbers` | its `sorted` object gains `unresolved: [...payload.unresolved].sort(byPageThenKey)`, last |
| the `astro:build:done` hook | passes `unresolved: state.unresolved` |

`UnresolvedNumber` is a type import from `../lib/site/shown.ts`. Nothing else in `src/`, `scripts/` or `tests/` builds this payload (searched 2026-12-28).

### `src/pages/about.astro`

- `sections` gains `marker: 'experience' | 'education'` per entry.
- `<li>` gains ``data-testid={`${section.marker}-${row.id}`}``.
- The `<strong>` gains `data-testid="row-title"`, the muted `<span>` `row-subtitle`, the `<p class="mono">` `row-dates`, and the summary `<p>` `row-summary`.
- No element, text, class or style changes.

### Existing tests

- `tests/site/shown-numbers-integration.test.ts`: the three payload literals gain `unresolved`. New cases: a build with one undrawn number writes it; two entries out of page order print in recorded order and are written sorted.
- `tests/site/fixture-build.test.ts`: one new assertion that the file has `unresolved: []`.

## The fixture

### Why it is built, not only committed

Three folder names in a complete fixture would be **silently ignored by git**: `dist/`, `.astro/`, and `.aidlc-engine/` under a path like `aidlc/spaces/*/intents/`. This was confirmed with `git check-ignore` on 2026-12-28. The tests would pass on Oskari's computer and fail in GitHub Actions. `.gitignore` is not changed for this. So the inputs are committed under other names, and a helper puts them in place.

### Committed: `tests/fixtures/launch/`

| Path | Holds |
|---|---|
| `complete/brand.yaml` | invented brand data without drafts. `currentRole` and the ongoing entry's role are both `Software Engineer`. One ongoing and one ended experience entry, one education entry, four claims that point to Work twice, Guides and About, `links.site: https://example.test/`, photo `src/assets/photo.jpg` |
| `complete/content/guides/`, `complete/content/notes/` | two guides, one per Work anchor, and three notes, all published, with sources |
| `complete/aidlc-terms.yaml` | a short term list that includes `Bolt` |
| `complete/site/` | the small built pages: Home, About, Work, the Guides list, two guide pages and three note pages |
| `golden/report-pass.txt`, `golden/report-fail.txt` | the two expected reports |

The record comes from the existing `tests/fixtures/record/` and the rules folder from `tests/fixtures/memory/`, so there is no second copy.

### Built: `tests/launch/fixture.ts`

`buildFixture(name)` returns `{ root, startedAtMs }`. It makes a new folder under `tests/.tmp/launch/` (ignored by git, ESLint and the tests) and does this:

1. Copies the committed inputs to their real places, with `site/` as `dist/`.
2. Copies the record and rules fixtures to U3's `DEFAULT_LOCATION` paths under the root.
3. Writes `src/data/receipts.json` from U3's real `buildReceipts({ root, git, now })`, with a fixed commit of 40 `a` characters. The digest is therefore always current. This was tried on 2026-12-28 and worked.
4. Writes `out/github/README.md` and `fields.json` from U7's real `render()` and `fieldsJson()`.
5. Writes `.astro/shown-numbers.json` with numbers from that export, `unresolved: []`, and `builtAt` one minute after the fixed start time.

- **The guide pages link to a record file** at the fixed commit, so U5's record-link rule has something to check.
- **Failing item cases** load the fixture once per test file and change one value of `LaunchInputs` in memory (TS-U9-8).
- **The NFR10.41 cases** delete or break one file in their own copy, because they must prove how the loaders react.
- **The CRLF case** runs the fixture, rewrites its text files with CRLF in the same folder, and runs again.
- **No random folder name reaches a report.** Writing paths are relative to `root` (above), and `safeLine` removes the absolute root. So a golden report may hold a line such as `src/content/guides/loops.md: ...`. `sources.test.ts` loads a fixture and fails if a piece's `file`, a `guideStarts` key or a stored writing error contains `tests/.tmp`.
- **Everything is removed** in `afterAll`.

**Rejected:**
- **A committed export, README and shown-numbers file.** They would go out of date with every change to U3's counting or U7's layout, and fail for no useful reason.
- **`git add -f` for the ignored folders.** It works once; the next new file in them is silently lost.

### The recorder: `tests/launch/recorded-run.test.ts`

```text
const log = vi.hoisted(() => ({ on: false, calls: [] as { name: string; args: unknown[] }[] }));
const record = vi.hoisted(() => (actual: Record<string, unknown>) => { /* see below */ });
vi.mock('node:fs', async (original) => record(await original()));
vi.mock('node:fs/promises', async (original) => record(await original()));
```

- **Named imports are covered.** Vitest turns `import { readFile } from 'node:fs/promises'` into a lookup on the mocked module, so the loaders need no change.
- `record` copies the module and wraps every function whose name starts with a lower-case letter. Classes such as `Stats` pass through. It sets `default` to the wrapped copy, and wraps `promises` inside `node:fs` too.
- Properties of a function are kept (`Object.assign`), for example `realpathSync.native`.
- Each path argument (text, `URL` or `Buffer`) is made absolute against the working folder before it is compared.
- `vi.mock` applies to the whole file, so the recorder has a test file of its own. The fixture is built while `log.on` is false.

## Test plan

Tests are written right after each layer, in this order: `text.ts`, the items, the by-hand list and report, the pages reader, the sources, the process port, then `main()`. Files are in `tests/launch/`.

| Test file | Happy path | Error and edge cases |
|---|---|---|
| `text.test.ts` | BR2.1's examples; same target with a trailing slash | address at character 80; escape codes; a hidden character inside an address; an emoji at the cut; Windows paths; cleaning twice |
| `readme.test.ts` | U7's real `render()` with `&`, `_`, `[` and a leading `1.` | CRLF; no Now block; a claim without a link; a link with parentheses |
| `items/identity.test.ts` | the fixture passes | one per BR2.2 to BR2.4 mismatch; no ongoing entry; literal `&amp;` |
| `items/entries.test.ts` | the fixture passes with its note | a missing, extra or swapped row; a changed summary; a stray summary; wrong ongoing dates; no entries |
| `items/claims.test.ts` | the fixture passes | a missing link; `/work#nowhere`; an unbuilt page; a README claim without a link; no claims |
| `items/links.test.ts` | the fixture passes | one page differs; a draft reported once "on every page"; a wrong website; a missing contact link; a missing main page |
| `items/numbers.test.ts` | clean numbers pass | wrong value; missing receipt; two backed claims; one and three unresolved; missing, malformed, no `unresolved`, too old |
| `items/guides.test.ts` | the fixture passes with its note; `Bolt` in a code fence | `Bolt` in the general part with its line; each missing link direction; `/work/#nowhere`; a missing record file; an `http:` link; a broken `%` code |
| `items/drafts.test.ts` | the fixture passes | a draft path; no photo; a draft note; no sources; one published guide; two notes; a LinkedIn field over its limit; a duplicate listed once |
| `items/receipts.test.ts` | current passes | stale; audit missing; error |
| `items/index.test.ts` | eight items in order | item 2 throws and the others still report; a thrown value that is not an `Error` |
| `by-hand.test.ts` | groups in order; every content path exists | the LinkedIn render can't run; a leftover file is named and still exists; `out/` missing; `out/` unreadable |
| `report.test.ts` | golden all-pass report | golden report with a FAIL, a note and a by-hand line; summary counts |
| `copy.test.ts` | every row of "Messages" word for word | non-ASCII in a status word, box or indent; fixed text outside `copy.ts` |
| `pages.test.ts` | facts of the fixture pages | an unparsable page; no `dist/`; a link before the first `h2`; two `row-title` in a row |
| `sources.test.ts` | every input loads | the four staleness results; a broken snapshot; `fields.json` with a number; a missing `out/` |
| `inputs.test.ts` | none needed: every case is a failure | NFR10.41's table, with the three guide and note rows of `security-design.md` |
| `check-process.test.ts` | the exact `spawn` call; a real short program that exits 0 | exit 1; exit 7; can't start; Ctrl+C with exit 0; a child that doesn't close and is killed |
| `main.test.ts` | the complete fixture exits 0; ports called in order | every exit code row; a throwing staleness; importing the file runs nothing |
| `recorded-run.test.ts` | the recorded run | the two must-be-caught cases |
| `safe-output.test.ts`, `env.test.ts` | normal text unchanged | five address routes; one hostile error; the sentinel value |
| `line-ends.test.ts` | the same output for LF and CRLF | no backslash in any place |
| `timing.test.ts` | under 1,000 ms | none: one limit |
| `lint.test.ts`, `config.test.ts`, `source-scan.test.ts`, `about-markers.test.ts` | the real files pass | a bad sample must be reported by each scan |

**The scan for a started check (NFR10.48).** `source-scan.test.ts` reads every `.ts` file in `tests/launch/` except itself, and reports a file when one of these matches:

```text
// 1. Only check-process.test.ts may import child_process.
/^import\b[^;]*?['"](?:node:)?child_process['"]/m
// 2. In any file: no dynamic import of it.
/\b(?:import|require|importActual)(?:<[^>]*>)?\(\s*['"](?:node:)?child_process['"]/
// 3. In any file: named imports only, so rule 4 sees every call by name.
/^import\s+(?!type\b)(?:\w+|\*\s*as\s+\w+)[^;{]*from\s+['"](?:node:)?child_process['"]/m
// 4. In any file: no real start whose arguments name check or launch.
/(?<![.\w])(?:realSpawn|spawn(?:Sync)?|exec(?:File)?(?:Sync)?|fork)\s*\([^;]*?\b(?:check|launch)\b/
// 5. In any file: checkProcess always gets a spawn, never its real default.
/\bcheckProcess\(\s*(?:\)|\{(?![^}]*\bspawn\b)[^}]*\})/
// 6. In any file: main always gets its deps, and nothing builds the real ones.
/\bdefaultDeps\(|\bmain\(\s*(?:\[[^\]]*\]\s*,?\s*)?\)/
```

`check-process.test.ts` passes for these reasons:
- It may import `child_process` (rule 1), and does so as `import { spawn as realSpawn }`.
- Its assertion on `['run', 'check']` compares the calls a fake `spawn` noted. It is not a call to a starter, so rule 4 does not match.
- Its one real program is started by a `spawn` option that ignores what it is given and calls `realSpawn(process.execPath, ['-e', 'process.exit(0)'], options)`.

Plain text such as `bun run check failed` in `copy.test.ts`, and module names used as lint samples, do not match either. The scan has bad and good samples of its own. The six patterns were tried on 2026-12-28 with 12 bad and 8 good samples, all as intended. A start hidden behind another name would not be seen; review covers that. `Bun.spawn` needs no pattern, because `Bun` does not exist under Vitest.

`source-scan.test.ts` also checks placement rule 4: it reads the imports under `src/` and `scripts/`, and fails if anything but `scripts/launch/` names `lib/launch`.

## Data flow of one run

1. `main()` refuses an argument, or notes `startedAtMs`.
2. `sources.staleness()` loads the export and compares digests. The result is kept.
3. `check()` runs `bun run check` and returns one word. Anything but `passed` ends the run.
4. `sources.load(startedAtMs)` loads the other inputs and adds the kept staleness and export.
5. `runItems(inputs)` returns eight items. `byHandGroups(inputs)` returns four groups.
6. `reportLines(...)` builds and cleans the lines, and `out.log` prints them.
7. `exitCode(items)` gives 0 or 1.

## Failure behaviour

| Failure | Stops at | Seen as | How far it reaches |
|---|---|---|---|
| Lint, type or test failure in U9's code | `bun run check` | a failed check | the push; the live site stays as it is |
| `bun run check` fails or can't start | step 3 | the stop line, exit 1 | this run only |
| One input is missing or broken | its items | `could not check` or the item's own line, exit 1 | the items in NFR10.41's row |
| An item has a bug and throws | its guard | `could not check`, exit 1 | that item |
| `loadPages` fails as a whole | items 1, 2, 3, 4 and 6 | `could not check` | five items |
| An error outside the items | `main()` | `Launch check failed: <message>`, exit 1 | this run only |
| Ctrl+C | step 3 | `Launch check interrupted`, 130 | nothing left behind |

A failure of U9 can never change the live site, the GitHub profile or LinkedIn. The one part of U9 that runs in the site build is the U5 change.

## Sources

- `security-design.md` in this folder; `nfr-requirements/security-requirements.md` and `tech-stack-decisions.md`; `functional-design/functional-spec.md`, `rules.md` and `entities.md`.
- U8 `nfr-design/logical-components.md`: format, lint blocks as text, one `deps` object per entry script.
- Code: the files listed under "Builds on". Every name cited was checked in the code on 2026-12-28.
- Tried 2026-12-28: the lint patterns, the recorder, `buildReceipts` on a temporary root, `git check-ignore` on the fixture folders.
- Memory: `team.md` Code Style and Testing Posture; the construction phase rules.

## Assumptions & Open Questions

None.
