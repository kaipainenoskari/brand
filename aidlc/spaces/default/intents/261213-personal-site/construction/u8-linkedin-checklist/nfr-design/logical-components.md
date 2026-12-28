Builds on: `security-design.md` (this folder), `construction/u8-linkedin-checklist/nfr-requirements/` (`security-requirements.md` NFR5.25 to NFR13.5 and its "Review fixes"; `tech-stack-decisions.md` TS-U8-1 to TS-U8-7), `functional-design/` (`functional-spec.md` W1 to W5, "Messages", "Module layout" steps 1 to 6 and both "Review fixes" sections; `rules.md`; `entities.md`), U7's `construction/u7-github-profile/nfr-design/logical-components.md` (format, fences, and its "Review fixes"), and the code: `eslint.config.ts`, `vitest.config.ts`, `package.json`, `tests/setup/no-network.ts`, `tests/github/lint.test.ts`, `tests/github/markdown.test.ts`, `tests/github/fixtures.ts`, `src/lib/github/markdown.ts`, `scripts/github/render.ts`, `scripts/github/sources.ts`, `src/integrations/shown-numbers.ts`, `scripts/receipts/run.ts`, `src/lib/brand/load.ts`, `src/lib/brand/schema.ts`, `src/lib/brand/drafts.ts`, `src/lib/writing/load.ts`, `src/lib/writing/order.ts`, `src/lib/writing/paths.ts`.

# Logical components: u8-linkedin-checklist

U8 is a `library` Unit with no server, no page and no network. Its code runs in three places: `bun run linkedin` and `bun run linkedin:published` by hand on Oskari's computer, and `bun run linkedin:check` inside `bun run check` (Oskari's computer, `check.yml`, Vercel). The code is split by what it may touch:

- **Pure TypeScript in `src/lib/text/`** holds the three Markdown text helpers U7 and U8 share. It reads nothing.
- **Pure TypeScript in `src/lib/linkedin/`** holds every rule: fields, limits, snapshot format, changes, problems, Markdown, fixed text. It reads no file, clock, environment variable or network. U9 calls its `render()`.
- **Thin I/O in `scripts/linkedin/`** joins the pure code to the world: it loads the sources, reads and writes the two files through a file port, prints through an output port and, for mark published, reads a clock.

## Placement rules

1. **No network anywhere in U8.** No U8 file may import a network module or use `fetch`, `WebSocket` or `XMLHttpRequest` (NFR5.25).
2. **No environment anywhere in U8.** No U8 file reads `process.env`, `Bun.env` or `import.meta.env` (NFR5.26). The scripts read `process.argv` and `process.cwd()` only, through their defaults.
3. **U8 never imports GitHub, site or receipts code** (NFR5.27, NFR8.8, ADR-005). It imports `src/lib/brand/`, `src/lib/writing/` and `src/lib/text/`, and the scripts import `src/lib/linkedin/`.
4. **`src/lib/text/` imports only its own files and `src/lib/brand/schema.ts`** (for `DRAFT_PREFIX`), so both profile libraries can depend on it without depending on each other.
5. **Nothing imports `scripts/linkedin/`** except its own files and the tests. U9 calls `render()` from `src/lib/linkedin/render.ts`, never a script.
6. **Entry scripts keep `main()` thin and export it.** Each takes its ports in one `deps` argument, returns the exit code, and runs only under `if (import.meta.main)`, as `scripts/github/render.ts` does (NFR10.28).

- **Chosen: one `deps` object per entry script** (`{ inputs, out, files, loaders }`, plus `clock` for mark published) with a `defaultDeps()` that builds the real ones. U7's scripts take four positional arguments; with a fifth and sixth, positional order becomes a source of test mistakes.
- **Rejected: positional arguments as in `scripts/github/render.ts`.** Consistent with U7, but a test that forgets one argument would silently get the real file port and could write over `out/`.

## Module inventory

### Shared text helpers (moved from U7)

| Module | Exports (signatures) | Responsibility | Rules |
|---|---|---|---|
| `src/lib/text/markdown.ts` | `oneLine(value: string): string`; `escapeText(value: string): string`; `type SiteBase = { kind: 'origin'; origin: string } \| { kind: 'draft' } \| { kind: 'not-origin'; value: string }`; `siteBase(site: string): SiteBase` | One-line text, inline and bare-URL escaping, the site origin rule. The code moves unchanged from `src/lib/github/markdown.ts`. Imports only `DRAFT_PREFIX` from `../brand/schema.ts` | u7 BR1.8, BR1.10; u8 BR1.6, BR4.3, BR7.4 |
| `src/lib/github/markdown.ts` (changed) | re-exports `oneLine`, `escapeText`, `siteBase` and `type SiteBase` from `../text/markdown.ts`; keeps `escapeLineStart`, `encodeTarget` and `linkOrText` | U7's callers (`readme.ts`, `problems.ts`, `report.ts`) import as before | NFR10.32 |

### Pure library

All files are in `src/lib/linkedin/`. "Fails" means returns a value describing the failure, never a throw.

| Module | Exports (signatures) | Responsibility | Rules |
|---|---|---|---|
| `limits.ts` | `type LimitKind = 'headline' \| 'about' \| 'experienceTitle' \| 'experienceDescription'`; `interface FieldLimit { kind: LimitKind; limit: number; checked: string }`; `LIMITS: Readonly<Record<LimitKind, FieldLimit>>`; `measure(text: string): number`; `groupDigits(value: number): string`; `figure(length: number, limit: number): string` | The four limits with their `checked` notes; code-point length with the string iterator; thousands grouped by a digit loop; `<length> / <limit>` plus ` OVER LIMIT by <N>` | BR2.1 to BR2.4, NFR10.24 |
| `fields.ts` | `interface ChecklistField { fieldKey: string; section: string; text: string; length?: number; limitKind?: LimitKind; limit?: number; overLimit?: number }`; `normaliseFieldText(text: string): string`; `currentEntryIndex(experience: readonly ExperienceEntry[]): number \| undefined`; `buildFields(brand: LoadedBrandData, writing: LoadedWriting): ChecklistField[]` | Fields in BR1.1 order, measured. Reads only the profile fields named in `security-design.md`, "Privacy", never `email` | BR1.1 to BR1.6, BR2.2, NFR6.15 |
| `snapshot.ts` | `SNAPSHOT_VERSION = 1`; `FIELD_KEY_PATTERNS: readonly RegExp[]`; `isFieldKey(key: string): boolean`; `isCalendarDate(text: string): boolean`; `interface Snapshot { kind: 'valid'; markedAt: string; fields: ReadonlyMap<string, string> }`; `interface BrokenSnapshot { kind: 'broken'; reason: string }`; `type SnapshotState = { kind: 'absent' } \| Snapshot`; `parseSnapshot(text: string): Snapshot \| BrokenSnapshot`; `snapshotJson(fields: readonly ChecklistField[], markedAt: string): string` | The format, the ordered checks of `security-design.md`, "Reading and validation", and the stable bytes of "Writing: stable bytes" | BR3.1, BR3.3, BR3.4, NFR11.14, NFR11.15, NFR11.17 |
| `changes.ts` | `type Mark = 'new' \| 'changed' \| 'same'`; `interface Change { section: string; kind: 'new' \| 'changed' \| 'removed'; parts?: string[] }`; `compare(fields: readonly ChecklistField[], snapshot: SnapshotState): { marks: ReadonlyMap<string, Mark>; changes: Change[] }` | Exact text compare by key; one line per section; named parts; removed entries from snapshot keys missing in the render | BR3.2, BR4.1 to BR4.4, NFR11.16 |
| `problems.ts` | `type ProblemKind = 'brand-draft' \| 'site-address' \| 'piece-draft' \| 'over-limit' \| 'role-mismatch'`; `interface ChecklistProblem { kind: ProblemKind; where: string; message: string }`; `findProblems(brand: LoadedBrandData, writing: LoadedWriting, fields: readonly ChecklistField[]): ChecklistProblem[]` | Used drafts only, via U2's `findDrafts` output in `brand.drafts`; site address; featured draft pieces; over-limit; role mismatch and no current position; BR6.1 order | BR1.5, BR2.4, BR6.1 |
| `markdown.ts` | `fence(text: string): string`; `renderChecklist(input: { fields: readonly ChecklistField[]; marks: ReadonlyMap<string, Mark>; changes: readonly Change[]; markedAt: string \| undefined }): string` | The template; fences one backtick longer than the longest run, at least three; organisations through `oneLine` then `escapeText`; LF, one blank line between blocks, one final LF | BR4.5, BR6.2, BR7.2, BR7.4, NFR6.17 |
| `render.ts` | `OUT_FILES = { checklist: 'out/linkedin.md', snapshot: 'out/linkedin-published.json' } as const`; `interface RenderResult { fields: ChecklistField[]; changes: Change[]; manual: readonly ManualItem[]; markdown: string; problems: ChecklistProblem[] }`; `render(brand: LoadedBrandData, writing: LoadedWriting, snapshot: SnapshotState): RenderResult`; `normaliseNewlines(text: string): string`; `isStale(result: RenderResult, committed: string \| undefined): boolean` | W1, and the one CRLF-aware compare used by the check and by mark published | BR1.7, BR5.3, BR7.3, NFR10.24, NFR10.25 |
| `copy.ts` | one function or constant per row of the functional spec's "Messages" table, one per broken-snapshot reason (plus `fields must be an object of texts`, `security-design.md` Assumption 1), the headings and header line, `removedLine(company)`, `NOTHING_CHANGED`, `NOTHING_WRITTEN`, and `MANUAL_ITEMS: readonly ManualItem[]` with `interface ManualItem { key: 'photo' \| 'banner' \| 'pinned' \| 'contact'; label: string; note?: string }` | The home of every message, heading and by-hand line, on the U9 content review list; the limit notes are the one other fixed text and live in `limits.ts`, also on that list | BR2.1, BR6.2, NFR7.7 |

`LoadedBrandData` and `LoadedWriting` are type imports from the loaders. `ExperienceEntry` and `DRAFT_PREFIX` come from `../brand/schema.ts`. `featured()` comes from `../writing/order.ts` and `pieceHref()` from `../writing/paths.ts`. All of these are on the allow-list below.

### Entry scripts and ports

All files are in `scripts/linkedin/`.

| Module | Exports (signatures) | Responsibility | Rules |
|---|---|---|---|
| `files.ts` | `type ReadResult = { kind: 'absent' } \| { kind: 'text'; text: string } \| { kind: 'error'; code: string }`; `interface LinkedInFiles { read(path: string): Promise<ReadResult>; write(path: string, text: string): Promise<void> }`; `interface DiskFs { readFile; mkdir; writeFile; rename; rm }`; `temporaryPath(target: string): string`; `diskFiles(fs?: DiskFs): LinkedInFiles`; `reasonOf(error: unknown): string` | The file port and its real implementation: read with `ENOENT` as absent; write through `out/.<name>.tmp` and a rename, with cleanup on failure | NFR11.18, BR3.2, BR3.3 |
| `sources.ts` | `interface SourceInputs { root: string; brandPath: string; termsFile?: string }`; `defaultInputs(root?: string): SourceInputs`; `interface SourceLoaders { loadBrand(path: string): Promise<LoadedBrandData>; loadWriting(root: string, options: LoadOptions): Promise<LoadedWriting> }`; `DEFAULT_LOADERS: SourceLoaders`; `loadSources(inputs: SourceInputs, loaders: SourceLoaders): Promise<{ brand: LoadedBrandData; writing: LoadedWriting }>`; `loaderMessage(error: unknown): string[]`; `readSnapshot(files: LinkedInFiles, root: string): Promise<SnapshotState \| BrokenSnapshot>` | Loads brand data and the writing through U2's and U4's loaders, unchanged; loader failures as `linkedin: ` lines; the three-way snapshot read | BR3.2, BR3.3, NFR8.8 |
| `render.ts` | `interface Output { log(line: string): void; warn(line: string): void; error(line: string): void }`; `interface RenderDeps { inputs: SourceInputs; out: Output; files: LinkedInFiles; loaders: SourceLoaders }`; `defaultDeps(): RenderDeps`; `main(args?: readonly string[], deps?: RenderDeps): Promise<number>` | `bun run linkedin` (W2) and `--check` (W3) | BR7.1, BR7.3, BR7.5 |
| `published.ts` | `interface PublishedDeps extends RenderDeps { clock: () => Date }`; `defaultDeps(): PublishedDeps`; `localDate(date: Date): string`; `main(args?: readonly string[], deps?: PublishedDeps): Promise<number>` | `bun run linkedin:published` (W4), in the step order of `security-design.md`, "Mark published" | BR5.1 to BR5.4, BR7.5, NFR10.29 |

`Output` and `SourceInputs` are declared again in `scripts/linkedin/`, not imported from `scripts/github/`, which U8 may not import. `published.ts` imports `Output`, `RenderDeps` and the shared steps from `render.ts`, so the load, snapshot and render steps exist once.

### Ports

| Port | Interface | Real implementation | Test double |
|---|---|---|---|
| File reader and writer | `LinkedInFiles` | `diskFiles()` over `node:fs/promises` | `tests/linkedin/memory-files.ts`: a `Map` of path to text; records every read and write in order; `failWrite(n, code)` fails the n-th write with an error carrying that `code`; write is one step (no temporary file) |
| Output | `Output` | `console` | `tests/linkedin/harness.ts`: collects `log`, `warn` and `error` lines in one ordered list |
| Clock | `() => Date` | `() => new Date()` in `published.ts`'s `defaultDeps()` only | a function returning a fixed `new Date(2027, 0, 15, 23, 30)` (local time) |
| Source loaders | `SourceLoaders` | `{ loadBrand: loadBrandData, loadWriting }` | the real loaders on fixture paths, optionally wrapped to record their arguments, or a loader that throws for the failure cases |
| File system (inside `diskFiles`) | `DiskFs` | `node:fs/promises` | `disk-files.test.ts` passes the real functions with `rename` replaced by one that throws `EPERM` |

## Dependency direction and lint fences

```mermaid
flowchart TD
  PKG[package.json scripts] --> RS[scripts/linkedin/render.ts]
  PKG --> PS[scripts/linkedin/published.ts]
  PS --> RS
  RS --> SRC[scripts/linkedin/sources.ts]
  RS --> FL[scripts/linkedin/files.ts]
  PS --> FL
  SRC --> FL
  RS --> LIB[src/lib/linkedin]
  PS --> LIB
  SRC --> LIB
  SRC --> BR[src/lib/brand]
  SRC --> WR[src/lib/writing]
  LIB --> TX[src/lib/text]
  LIB --> BR
  LIB --> WR
  TX --> BS[src/lib/brand/schema.ts]
  GH[src/lib/github] --> TX
  U9[U9 consistency check] --> LIB
```

Text version: `package.json` starts the two entry scripts. Mark published reuses the render script's steps. Both scripts use `sources.ts` and `files.ts`, and call the pure library. `sources.ts` calls U2's and U4's loaders and reads the snapshot through the file port. The pure library depends on brand, writing and text. The text module depends only on `src/lib/brand/schema.ts`. U7's library now also depends on text. Nothing in U8 points at `src/lib/github`, `scripts/github`, the site library or receipts code, and nothing points back at `scripts/linkedin/` but the tests.

### Changes to `eslint.config.ts`

Two helpers replace the inline U7 globals list, so the three pure folders share one ban list with folder-specific messages. `githubLibraryGlobals` keeps its exact message text, so U7's block and tests do not change:

```text
// u7 G1, u8: a pure library reads no clock, environment, file or network.
function pureGlobals(folder: string) {
  return ['fetch', 'WebSocket', 'XMLHttpRequest', 'process', 'Bun', 'Date', 'performance', 'globalThis']
    .map((name) => ({ name, message: `${folder} is pure: no network, environment, clock or runtime globals.` }));
}
function pureSyntax(folder: string) {
  return [
    { selector: 'MetaProperty', message: `${folder} is pure: no import.meta.` },
    { selector: 'ImportExpression', message: `${folder} is pure: no dynamic import.` },
  ];
}
const githubLibraryGlobals = pureGlobals('src/lib/github');
```

The U7 G1 block changes in its first pattern only (Module layout step 2); its second pattern, globals and syntax stay as they are:

```text
regex: '^(?!\\./[a-z0-9-]+\\.ts$|\\.\\./(?:brand|text|writing)/[a-z0-9-]+\\.ts$)',
message: 'src/lib/github imports only its own files, src/lib/brand, src/lib/writing and src/lib/text.',
```

Three new blocks are added after U7's blocks. No existing block's `files` matches the new folders, and each new block sets each option once, so flat config never lets a later block silently replace an earlier one for the same file:

```text
{
  // u8 step 3: the shared text helpers are pure and import only brand/schema.ts.
  files: ['src/lib/text/**/*.ts'],
  rules: {
    'no-restricted-imports': ['error', { patterns: [{
      regex: '^(?!\\./[a-z0-9-]+\\.ts$|\\.\\./brand/schema\\.ts$)',
      message: 'src/lib/text imports only its own files and src/lib/brand/schema.ts.',
    }] }],
    'no-restricted-globals': ['error', ...pureGlobals('src/lib/text')],
    'no-restricted-syntax': ['error', ...pureSyntax('src/lib/text')],
  },
},
```

```text
{
  // u8 step 4 (BR1.7, BR7.1, NFR5.27): the checklist library is pure and never imports U7, site or receipts code.
  files: ['src/lib/linkedin/**/*.ts'],
  rules: {
    'no-restricted-imports': ['error', { patterns: [
      { regex: '^(?!\\./[a-z0-9-]+\\.ts$|\\.\\./(?:brand|text|writing)/[a-z0-9-]+\\.ts$)',
        message: 'src/lib/linkedin imports only its own files, src/lib/brand, src/lib/writing and src/lib/text.' },
      { regex: '^\\.\\./(?:brand|writing)/(?!(?:schema|order|paths|types|drafts)\\.ts$)[a-z0-9-]+\\.ts$',
        allowTypeImports: true,
        message: 'From brand and writing, src/lib/linkedin imports values only from schema, order, paths, types and drafts; use import type for the rest.' },
    ] }],
    'no-restricted-globals': ['error', ...pureGlobals('src/lib/linkedin')],
    'no-restricted-syntax': ['error', ...pureSyntax('src/lib/linkedin')],
  },
},
```

```text
{
  // u8 step 5 (NFR5.25 to NFR5.27, NFR8.8): the checklist scripts read and write local files only.
  files: ['scripts/linkedin/**/*.ts'],
  rules: {
    'no-restricted-imports': ['error', {
      paths: bannedImports([...networkModules, 'child_process'], linkedinScriptMessage),
      patterns: [{ regex: linkedinScriptAllowList, message: linkedinScriptMessage }],
    }],
    'no-restricted-globals': ['error', ...['fetch', 'WebSocket', 'XMLHttpRequest', 'Bun']
      .map((name) => ({ name, message: linkedinScriptMessage }))],
    'no-restricted-syntax': ['error', ...linkedinEnvSelectors.map((selector) => ({ selector, message: linkedinEnvMessage }))],
  },
},
```

with these constants next to `githubScriptMessage`:

```text
const linkedinScriptMessage =
  'The LinkedIn checklist scripts import only their own files, src/lib/{brand,linkedin,text,writing}, node:fs/promises and node:path: no network, process or GitHub code.';
const linkedinEnvMessage = 'The LinkedIn checklist scripts read no environment variable.';
const linkedinEnvSelectors = [
  "MemberExpression[object.name='process'][property.name='env']", // process.env
  "MemberExpression[object.name='process'][computed=true]", // process['env']
  "VariableDeclarator[init.name='process'][id.type='ObjectPattern']", // const { env } = process
  "AssignmentExpression[right.name='process'][left.type='ObjectPattern']", // ({ env } = process)
  "MemberExpression[object.type='MetaProperty'][property.name='env']", // import.meta.env
];
const linkedinScriptAllowList =
  '^(?!\\./[a-z0-9-]+\\.ts$|\\.\\./\\.\\./src/lib/(?:brand|linkedin|text|writing)/[a-z0-9-]+\\.ts$|node:(?:fs/promises|path)$)';
```

What the fences give:

- **All three are allow-lists.** Every package and Node built-in not named is refused, so `node:fs` (sync), `node:http`, `child_process`, `undici` and any future network package fail without being listed. The `paths` entry in the scripts block repeats the network and process modules only to give the clearer message.
- **The scripts may call the loaders.** `../../src/lib/brand/load.ts` and `../../src/lib/writing/load.ts` pass the scripts' allow-list, because loading is the scripts' job. The library may only type-import them (second pattern), so the render can never load a file.
- **`process` stays allowed in the scripts** for `process.argv`, `process.cwd()` and `process.exit()`. Only the ways to reach the environment are refused: `process.env`, any computed `process[...]` access, `process` as a destructuring source (`const { env } = process` and `({ env } = process)`), and `import.meta.env`. The `Bun` global ban covers `Bun.env`. `import.meta.main` stays allowed.
- **ESLint 10.17 supports this.** U7 already uses `regex` and `allowTypeImports` in core `no-restricted-imports` patterns.

### Lint test

`tests/linkedin/lint.test.ts` follows `tests/github/lint.test.ts`: it lints snippets with `eslint.lintText(code, { filePath })` and keeps only `no-restricted-imports`, `no-restricted-globals` and `no-restricted-syntax` messages.

| File path the snippet is linted as | Reported (each one on its own) | Allowed |
|---|---|---|
| `src/lib/text/x.ts` | `fetch`, `process.env`, `Date.now()`, `performance.now()`, `globalThis`, `Bun`, `import.meta.env`, `import('x')`, `node:fs`, `../brand/load.ts`, `../writing/order.ts`, `../github/markdown.ts` | `../brand/schema.ts`, `./other.ts` |
| `src/lib/linkedin/x.ts` | `fetch`, `WebSocket`, `XMLHttpRequest`, `process.env`, `Bun.env`, `Date.now()`, `new Date()`, `performance.now()`, `globalThis.fetch`, `import.meta.env`, `import('x')`, `node:fs`, `node:https`, `../github/markdown.ts`, `../site/copy.ts`, `../receipts/load.ts`, a value import of `../brand/load.ts`, a value import of `../writing/load.ts` | `../text/markdown.ts`, `../writing/order.ts`, `../writing/paths.ts`, `../brand/drafts.ts`, `../brand/schema.ts`, `import type` of `../brand/load.ts` and `../writing/load.ts`, `Date` as a type only |
| `scripts/linkedin/x.ts` | `fetch`, `WebSocket`, `XMLHttpRequest`, `Bun.file`, `process.env.HOME`, `process['env']`, `const { env } = process`, `let env; ({ env } = process)`, `import.meta.env`, `node:http`, `node:https`, `node:net`, `undici`, `child_process`, `node:child_process`, `node:fs`, `../github/api.ts`, `../receipts/run.ts`, `../../src/lib/github/markdown.ts`, `../../src/lib/site/copy.ts`, `../../src/lib/receipts/load.ts` | `node:fs/promises`, `node:path`, `../../src/lib/linkedin/render.ts`, `../../src/lib/brand/load.ts`, `../../src/lib/writing/load.ts`, `./files.ts`, `process.argv`, `import.meta.main` |

- One more case calls `eslint.calculateConfigForFile` for `src/lib/text/markdown.ts`, `src/lib/linkedin/render.ts` and `scripts/linkedin/render.ts`. It checks that `no-restricted-imports` holds 1, 2 and 1 patterns, that the scripts' `paths` is not empty, and that `src/lib/github/readme.ts` still holds 2 patterns. That catches a later block replacing them.
- U7's `tests/github/lint.test.ts` and `tests/lint-no-network.test.ts` pass unchanged: U7's cases are filtered by rule id, not message, and the G1 widening only adds `../text/` to what passes.

## Package scripts

| Script | Value | Notes |
|---|---|---|
| `linkedin` | `bun scripts/linkedin/render.ts` | writes `out/linkedin.md` (W2, BR7.1) |
| `linkedin:check` | `bun scripts/linkedin/render.ts --check` | the staleness check (W3, BR7.3) |
| `linkedin:published` | `bun scripts/linkedin/published.ts` | mark published (W4) |
| `check` | `bun run writing:check && bun run profile:check && bun run linkedin:check && bun run typecheck && bun run lint && bun run test && bun run build && bun run verify:built` | `linkedin:check` goes right after `profile:check` (TS-U8-6) |

Check order and why: `writing:check` first proves the writing loads, with its own messages. `profile:check` and `linkedin:check` follow, cheap and offline, and each names the one command to run. The minutes of type check, lint, tests and build come after. `linkedin:check` needs no token and no environment, so it runs unchanged on Oskari's computer, in `check.yml` and on Vercel. No other script changes, and `bun.lock` does not change (TS-U8-7).

## Vitest configuration

`vitest.config.ts` keeps `setupFiles: ['tests/setup/no-network.ts']`, `unstubGlobals: true`, the coverage `include` and every existing threshold. `coverage.thresholds` gains three entries after the two U7 entries (NFR10.30):

```text
        // The two U7 folders hold the floor on their own.
        'src/lib/github/**': { lines: 80 },
        'scripts/github/**': { lines: 80 },
        // The three U8 folders hold the floor on their own.
        'src/lib/linkedin/**': { lines: 80 },
        'scripts/linkedin/**': { lines: 80 },
        'src/lib/text/**': { lines: 80 },
```

`tests/linkedin/config.test.ts` imports `vitest.config.ts`'s default export and fails unless all three globs carry `lines: 80`, and the two U7 entries are still there. It also checks the `package.json` scripts above. `coverage.include` (`src/**/*.ts`, `scripts/**/*.ts`) already covers the new folders, and no exclusion is added.

## Moving the shared helpers

Module layout step 1, in the same Bolt as the fences and floors, so `bun run check` stays green:

1. Create `src/lib/text/markdown.ts` holding `oneLine`, `escapeText` with its three regular expressions, `SiteBase` and `siteBase`, moved without change of behaviour, with a header comment naming u7 BR1.8 and BR1.10 and u8 TS-U8-4.
2. In `src/lib/github/markdown.ts`, delete those definitions and add `export { escapeText, oneLine, siteBase, type SiteBase } from '../text/markdown.ts';`. `escapeLineStart`, `encodeTarget` and `linkOrText` stay. The `DRAFT_PREFIX` import leaves this file if nothing else in it uses it.
3. Move only these cases from `tests/github/markdown.test.ts` to `tests/text/markdown.test.ts`, importing from `../../src/lib/text/markdown.ts`: the `describe('oneLine')` block, the `describe('escapeText (BR1.10)')` block and the `describe('siteBase (BR1.8)')` block. The `lineCount` helper moves with the `escapeText` case, which uses it, and is defined in `tests/text/markdown.test.ts`. The `escapeLineStart (BR1.10)` block and the `encodeTarget and linkOrText (BR1.9, BR1.10)` block stay. Their file's import list drops `oneLine` and `siteBase` and keeps `encodeTarget`, `escapeLineStart`, `escapeText` and `linkOrText` from `src/lib/github/markdown.ts`, and `lineCount` leaves it, so `@typescript-eslint/no-unused-vars` finds nothing unused. The escapeLineStart case that calls `escapeText` keeps importing it from `src/lib/github/markdown.ts`, so it now also proves the re-export works.
4. `tests/text/markdown.test.ts` gains one case: `oneLine`, `escapeText` and `siteBase` imported from `src/lib/github/markdown.ts` are the same functions as those from `src/lib/text/markdown.ts`.
5. No other U7 test changes. `bun run profile:check` must pass on the committed `out/github/` files in the same Bolt (NFR10.32).

## Test plan

Tests live in `tests/linkedin/` and `tests/text/`. Each module has its happy path and at least two error or edge cases, and no test asserts only that a function ran (construction phase rules).

Helpers (not test files, so not run as tests):

- `tests/linkedin/fixtures.ts`: fixture paths and loaders, `golden(name)` reading with CRLF turned into LF (as `tests/github/fixtures.ts` does), and `crlf(text)` for CRLF cases built in the test.
- `tests/linkedin/memory-files.ts`: the in-memory `LinkedInFiles` described under "Ports".
- `tests/linkedin/harness.ts`: `runRender(args, state)` and `runPublished(args, state, clock)`, which always pass the in-memory port and collect output. No command test calls `main()` any other way.

Fixtures in `tests/fixtures/linkedin/` (already in `.prettierignore` through `tests/fixtures`):

| Fixture | Holds |
|---|---|
| `brand-full.yaml` | every field filled, an origin `links.site`, four experience entries with Smartly ongoing and `currentRole` equal to its `role`, `profile.email` set to the sentinel `u8-sentinel(at)example.test`, `é`, `–` and an emoji in the About text |
| `brand-today.yaml` | a copy of today's all-drafts `src/data/brand.yaml`, so the 19-problem refusal never depends on Oskari's edits |
| `brand-site-path.yaml` | `links.site` with a path, for the site-address problem |
| `writing/full/` | a writing root with one featured guide and one ordinary note |
| `writing/featured-draft/` | a writing root whose featured piece is a draft |
| `writing/none-featured/` | a writing root with no featured piece |
| `snapshots/valid.json`, `snapshots/broken-<reason>.json` | one valid snapshot and one file per broken reason (CRLF variants are built in the test, never committed) |
| `golden/linkedin-full.md`, `golden/linkedin-today.md`, `golden/snapshot-full.json` | the golden outputs |

Cases needing odd text (a run of backticks, `Acme [x]*` with a line break, a lone surrogate, an over-limit field) are built in the test by changing a loaded fixture object, not as more YAML files.

| Test file | Happy path | Error and edge cases |
|---|---|---|
| `tests/text/markdown.test.ts` | the moved `oneLine`, `escapeText` and `siteBase` cases | the moved edge cases; the re-export identity case |
| `limits.test.ts` | `measure('abc')` is 3; `figure(105, 220)` is `105 / 220`; each `LIMITS` entry has a non-empty one-line `checked` note | an astral emoji counts 1, `é` counts 1 (BR2.2); `groupDigits(2600)` is `2,600` and `groupDigits(1000000)` is `1,000,000`; at the limit has no OVER mark, one over gives `OVER LIMIT by 1` (BR2.4) |
| `fields.test.ts` | the full fixture gives the BR1.1 order and keys | the current entry's title is `currentRole` (BR1.5); only the first ongoing entry takes it; no ongoing entry; no featured piece gives the site line only; CRLF in brand text becomes LF; `email` is never read (a fixture whose email getter throws still builds) |
| `snapshot.test.ts` | golden `snapshot-full.json`; a valid file parses | each broken reason, including `2027-02-30`, a top-level `[]` and `null` (each exactly `version must be 1 (found nothing)`), a missing `fields` and `__proto__` as a field key; CRLF parses the same as LF; two insertion orders give the same bytes; literal non-ASCII; lone surrogate round-trip; every built key matches a pattern and none is integer-like |
| `changes.test.ts` | absent snapshot: every section `new` (BR3.2) | a changed title and description give `changed (title, description)`; an entry removed from brand data gives the removed line before Featured (BR4.3); an equal snapshot gives "Nothing changed" (BR4.4); a renamed entry id gives one removed and one new |
| `problems.test.ts` | `brand-today.yaml` gives the 19 problems of the functional spec, in order | an unused draft gives no problem; site with a path; featured draft piece; over-limit; role mismatch; no current position (BR6.1, BR1.5) |
| `markdown.test.ts` | golden `linkedin-full.md` and `linkedin-today.md` | About holding a line of three backticks gets a four-backtick fence with the text unchanged (BR7.4); `Acme [x]*` with a line break is one escaped line in the heading and changes line, raw in the company fence; the "By hand" block (BR6.2) |
| `render.test.ts` | `render()` of the full fixture equals the goldens | two fake system times give the same bytes; no `\r`, no BOM, one final `\n` (NFR10.24); `isStale` on a CRLF copy is false, on a changed copy true, on `undefined` true; only same-origin URLs and no `![`, `<img`, `<iframe` (NFR6.17); `render()` on the real files under 1,000 ms (NFR10.27) |
| `copy.test.ts` | every message, reason and by-hand line word for word | no unfilled `<` placeholder in any message; no other U8 file holds a distinctive message phrase (NFR7.7) |
| `sources.test.ts` | the real files load; an absent snapshot reads as absent | an invalid brand fixture gives `linkedin: ` lines; a writing fixture with a fatal issue gives one line per issue; a read error other than `ENOENT` gives `cannot read (<code>)`; the recorded paths stay inside `src/data/`, `src/content/` and `out/linkedin*` (NFR8.8) |
| `disk-files.test.ts` | a write replaces the target and leaves no `.tmp` | directory target; injected `EPERM` rename; crash leftover overwritten; read of a missing file and of a directory (NFR11.18) |
| `render-script.test.ts` | `linkedin` writes the checklist, prints one warning per problem and the done line, exits 0; `--check` on a fresh file exits 0 | stale and missing files exit 1 with the stale message; a CRLF copy passes; up to date with problems exits 0; a loader failure writes nothing and exits 1; `--force` exits 1 before any read; a failed write exits 1 with the reason; the script imports without running |
| `published-script.test.ts` | an absent snapshot and clean brand data: snapshot then checklist written, the "Marked" line, exit 0; written keys equal rendered keys (BR5.1) | one refusal per problem kind with no write; the 19-problem `brand-today.yaml` refusal; nothing changed with two clocks: no second write (BR5.3); CRLF up-to-date checklist: no write; first write fails: both files unchanged; second write fails: the "snapshot written" message, then `linkedin:check` exits 1 (BR5.4); 23:30 and 00:30 local clocks (NFR10.29); `--force` exits 1 |
| `broken-snapshot.test.ts` | a valid snapshot on all three commands proceeds | each broken reason on each of the three commands exits 1 with the message and records no write (NFR11.14) |
| `privacy.test.ts` | the full fixture's outputs hold no sentinel, `@`, `(at)`, `mailto:` or `location` | the committed `out/linkedin.md` and `out/linkedin-published.json`, when present, hold no `@`, `(at)`, `mailto:` or brand data address (NFR6.15) |
| `env.test.ts` | both commands succeed with `process.env = {}` | `process.env` is restored after a failing command too (NFR5.26) |
| `source-scan.test.ts` | today's U8 files pass every scan | fixture strings for each banned word are reported by the scan function itself: `hotmail`, `(at)`, `process.env`, `.env`, `_TOKEN`, `toLocale`, `Intl.`, `localeCompare`, a second `new Date(`, `stubGlobal` in a U8 test, and a U8 test other than `harness.ts` and `disk-files.test.ts` importing `diskFiles` or calling `writeFile`, `rename`, `rm` or `mkdir` (NFR5.26, NFR6.16, NFR10.24, NFR10.29, NFR10.31). The scan skips `source-scan.test.ts` itself, whose fixture strings hold the banned words; one case passes such a string under the name `tests/linkedin/other.test.ts` and expects it reported |
| `config.test.ts` | `package.json` scripts and `check` order; the three thresholds | a `check` with `linkedin:check` in the wrong place, or a threshold below 80, is reported by the checking function (NFR10.26, NFR10.30) |
| `lint.test.ts` | the allowed cases | the reported cases in "Lint test" |

The scan helpers take the text to scan as an argument, so each banned word has a failing case on a fixture string as well as the passing run on the real files.

## Data flow

### Render and check

1. `main(args, deps)` refuses any argument but `--check`.
2. `loadSources` loads brand data and the writing; a failure prints `linkedin: ` lines and exits 1.
3. `readSnapshot` gives absent, valid or broken; broken prints the broken-snapshot message and exits 1.
4. `render(brand, writing, snapshot)` returns the result; each problem is printed as a warning.
5. Without `--check`, `files.write(out/linkedin.md, result.markdown)`. With `--check`, `files.read(out/linkedin.md)`, then `isStale` decides between the stale message (exit 1) and the passed line (exit 0).

### Mark published

Steps 1 to 4 as above, with "any argument" refused. Then, in the order of `security-design.md`, "Mark published": refuse on any problem; the nothing-changed branch; `snapshotJson(result.fields, localDate(clock()))` written first; `render` again with the new snapshot; the checklist written second.

## Failure behaviour

| Where | Failure | Outcome |
|---|---|---|
| all three | unknown option | `linkedin: unknown option <option>`, nothing read or written, exit 1 (BR7.5) |
| all three | brand data or writing loader fails | `linkedin: <loader message>` lines, nothing written, exit 1 |
| all three | snapshot broken | the broken-snapshot message with the first reason, nothing written, exit 1 (BR3.3) |
| `linkedin` | the checklist cannot be written | `linkedin: cannot write out/linkedin.md (<reason>)`, the old file kept, exit 1 |
| `linkedin:check` | the checklist is missing, unreadable or stale | the stale message, exit 1, and `bun run check` stops there |
| `linkedin:published` | any problem | refused, nothing written, exit 1 (BR5.2) |
| `linkedin:published` | the snapshot write fails | "Nothing written.", both files kept, exit 1 |
| `linkedin:published` | the checklist write fails after the snapshot | "snapshot written, but cannot write out/linkedin.md", exit 1; `linkedin:check` fails until `bun run linkedin` runs (BR5.4) |
| any write | `EPERM` or `EBUSY` on Windows | reported as not written with the code; the old file and no temporary file remain; Oskari runs the command again |

Blast radius: every failure stays in this repository. The worst outcome is a stale or half-updated pair of files that `bun run check` refuses until Oskari runs `bun run linkedin`, and git holds the last committed version of both. Nothing is sent anywhere.

## Coverage

- **What is measured.** The three new folders each hold 80% lines on their own, next to the global 80% and the U5 and U7 entries (NFR10.30, `team.md` Testing Posture).
- **No exclusions.** The entry scripts are driven in-process through `main()` with injected ports; the only unreached line in each is the `if (import.meta.main)` call. `files.ts` is covered by `disk-files.test.ts` against real files under `tests/.tmp/`.
- **The floor is not lowered.** If a folder falls under 80%, the fix is more tests or moving logic into `src/lib/linkedin/`, never an exclusion. Build and Test may not lower it.

## Sources

- `security-design.md` (this folder).
- `construction/u8-linkedin-checklist/nfr-requirements/security-requirements.md`: NFR5.25 to NFR5.27, NFR6.15 to NFR6.17, NFR7.7, NFR8.8, NFR9.2, NFR10.24 to NFR10.32, NFR11.11 to NFR11.18, NFR13.5, and its review fixes.
- `construction/u8-linkedin-checklist/nfr-requirements/tech-stack-decisions.md`: TS-U8-1 to TS-U8-7.
- `construction/u8-linkedin-checklist/functional-design/functional-spec.md`: W1 to W4, "Messages", "Module layout" steps 1 to 6 and the script list, "Edge cases", "Hand-offs", both "Review fixes" sections; `rules.md`: BR1.1 to BR7.5; `entities.md`: FieldLimit, ChecklistField, PublishSnapshot, ManualItem, Change, ChecklistProblem, RenderResult.
- `construction/u7-github-profile/nfr-design/logical-components.md` and its "Review fixes" (format; the G1, S1 to S3 blocks; the `calculateConfigForFile` check; `Date` as a type only).
- Code: `eslint.config.ts` (`networkModules`, `bannedImports` with its `message` argument, `githubLibraryGlobals`, `githubScriptMessage`, the G1 block's two patterns), `vitest.config.ts` (thresholds, `setupFiles`, `unstubGlobals`), `package.json` (`check` and the `profile` scripts), `tests/github/lint.test.ts`, `tests/github/markdown.test.ts` (its five `describe` blocks), `tests/github/fixtures.ts`, `src/lib/github/markdown.ts`, `scripts/github/render.ts`, `scripts/github/sources.ts`, `src/integrations/shown-numbers.ts` (`WriteFs`), `scripts/receipts/run.ts`, `src/lib/brand/load.ts` (`loadBrandData`, `LoadedBrandData`), `src/lib/brand/schema.ts` (`DRAFT_PREFIX`, `KEBAB_CASE`, `ExperienceEntry`), `src/lib/writing/load.ts` (`loadWriting`, `LoadOptions`), `src/lib/writing/order.ts` (`featured`), `src/lib/writing/paths.ts` (`pieceHref`, `GUIDES_DIR`, `NOTES_DIR`, `TERMS_PATH`), `.prettierignore`.
- Memory: `team.md` Testing Posture (test-after, 80% lines on new TypeScript, Vitest, one check command) and Code Style (TypeScript strict, ESLint and Prettier configs decide); construction phase rules.

## Assumptions & Open Questions

1. **Interpretation: two small modules beyond the functional spec's proposal.** `scripts/linkedin/files.ts` holds the file port shared by both entry scripts, where U7 kept its simpler port inside `render.ts`. The `SourceLoaders` port in `sources.ts` lets NFR8.8's test see the loaders' paths. Neither adds behaviour.
2. **Interpretation: the shared pure-library ban list becomes the helpers `pureGlobals(folder)` and `pureSyntax(folder)`.** `githubLibraryGlobals` keeps its exact entries and message, so U7's block behaves as before. Copying the list into each new block would also work, but three copies could drift.

## Review fixes (iteration 1, READY: 6 Minor)

These override the text above where they differ; the bodies of both documents are already edited to match.

| # | Severity | Finding | Fix |
|---|---|---|---|
| 1 | Minor | After the move, `tests/github/markdown.test.ts` would keep unused `oneLine`, `siteBase` and `lineCount`, failing `no-unused-vars`; the moved `escapeText` case needs `lineCount` | "Moving the shared helpers" step 3: `oneLine` and `siteBase` leave the staying file's import list, `lineCount` moves to `tests/text/markdown.test.ts` with the `escapeText` case, and `escapeText` stays imported from `src/lib/github/markdown.ts` |
| 2 | Minor | The test-file scan would flag `source-scan.test.ts` itself, which holds the banned words as fixtures | The scan skips `source-scan.test.ts`; a case passes a fixture string under another test file's name and expects it reported (`security-design.md` NFR10.31 row and "No network and no secrets"; the `source-scan.test.ts` row here) |
| 3 | Minor | `const { env } = process` and `process['env']` passed the scripts' env fence | `linkedinEnvSelectors` adds computed `process[...]` access and `process` as a destructuring source (declaration and assignment), each with a lint case; `security-design.md` "No network and no secrets" lists them |
| 4 | Minor | The file-system port was `WriteFs` in one document and `DiskFs` in the other, and `WriteFs` already names the type in `shown-numbers.ts` | `DiskFs` in both documents: the `WriteFs` shape plus `readFile`, declared in `scripts/linkedin/files.ts` under its own name |
| 5 | Minor | "`copy.ts` is the only home of fixed text" ignored the limit notes in `limits.ts` | Fixed text lives in two reviewed files, `copy.ts` and `limits.ts`, both on the U9 list; `limits.test.ts` checks each `checked` note is a non-empty single line |
| 6 | Minor | The reason for a non-object top-level snapshot value was undefined | A top-level array, `null`, text, number or boolean gives exactly `version must be 1 (found nothing)`; `snapshot.test.ts` pins it for `[]` and `null` |
