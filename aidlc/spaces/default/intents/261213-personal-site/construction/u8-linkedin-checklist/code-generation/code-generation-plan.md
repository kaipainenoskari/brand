# Code generation plan: u8-linkedin-checklist (LinkedIn checklist)

## Summary

- **Builds:** the LinkedInChecklist component.
  - Pure modules in `src/lib/linkedin/` for the limits, fields, snapshot format, changes list, problems, the checklist Markdown and one `render()` that U9 can call. All fixed text lives in `copy.ts`.
  - The three text helpers U7 wrote (`siteBase`, `oneLine`, `escapeText`), moved to a neutral `src/lib/text/markdown.ts` and re-exported from `src/lib/github/markdown.ts`.
  - Three commands:
    - `bun run linkedin` writes `out/linkedin.md`.
    - `bun run linkedin:check` runs inside `bun run check`.
    - `bun run linkedin:published` writes `out/linkedin-published.json`, then the checklist.
  - A file port that writes through `out/.<name>.tmp` and a rename.
- **Touches:**
  - New code: `src/lib/text/markdown.ts`, `src/lib/linkedin/` (8 modules), `scripts/linkedin/` (4 modules).
  - Changed: `src/lib/github/markdown.ts` (re-exports only), `tests/github/markdown.test.ts` (three `describe` blocks move out), `eslint.config.ts`, `vitest.config.ts`, `package.json` (three scripts plus the `check` chain; no dependency change).
  - Tests and fixtures: `tests/text/`, `tests/linkedin/`, `tests/fixtures/linkedin/`.
  - Generated, for Oskari to commit later: `out/linkedin.md`. `out/linkedin-published.json` is not created, because mark published refuses on today's drafts.
- **Tests:** about 200 new Vitest cases in 20 test files, plus three helpers.
  - The tests use an in-memory file port, an injected clock, fixture loaders and golden files.
  - Real-file tests write only under `tests/.tmp/`.
  - The cases moved from `tests/github/markdown.test.ts` run in their new file. Every other existing test runs unchanged.

Builds on:
- `construction/u8-linkedin-checklist/functional-design/`:
  - `functional-spec.md`: Scope and "FR8.1 refined", W1 to W5, "The checklist file" (template and example), "The snapshot file", "Messages" and the broken-snapshot reasons, "Module layout" steps 1 to 6 and the script list, "Edge cases", "Hand-offs", and both "Review fixes" sections, which override earlier text;
  - `rules.md`: BR1.1 to BR7.5;
  - `entities.md`: FieldLimit, ChecklistField, PublishSnapshot, ManualItem, Change, ChecklistProblem, RenderResult;
  - `functional-design-questions.md`: Q1 to Q8, all A.
- `construction/u8-linkedin-checklist/nfr-requirements/`:
  - `security-requirements.md`: NFR5.25 to NFR5.27, NFR6.15 to NFR6.17, NFR7.7, NFR8.8, NFR9.2, NFR10.24 to NFR10.32, NFR11.11 to NFR11.18, NFR13.5 and its review fixes R-01 to R-06;
  - `tech-stack-decisions.md`: TS-U8-1 to TS-U8-7.
- `construction/u8-linkedin-checklist/nfr-design/`:
  - `security-design.md`: defence layers, privacy, no network or secrets, content sources, determinism and line endings, the snapshot (reading, stable bytes, durable writes), mark published, performance, Assumptions 1 to 4;
  - `logical-components.md`: placement rules, the module inventory and signatures, ports, the `eslint.config.ts` changes, the lint test, package scripts, the Vitest configuration, "Moving the shared helpers", the test plan, failure behaviour, and review fixes 1 to 6.
- `construction/u8-linkedin-checklist/infrastructure-design/cicd-pipeline.md`: no new workflow; the `check` order; the committed files; the release routine.
- `inception/units-generation/unit-of-work.md` (U8) and `inception/requirements-analysis/requirements.md` (FR1.2, FR6.3, FR8.1 to FR8.4 and the FR8.1 note, NFR6, NFR11).
- The existing code:
  - U2's `src/lib/brand/` (`loadBrandData`, `LoadedBrandData.drafts`, `findDrafts`, `PLACEHOLDER_DATE`, `DRAFT_PREFIX`, `KEBAB_CASE`, `ExperienceEntry`);
  - U4's `src/lib/writing/` (`loadWriting`, `LoadOptions`, `LoadedWriting`, `formatIssue`, `WritingError`, `featured()`, `pieceHref`, `GUIDES_DIR`, `NOTES_DIR`, `TERMS_PATH`);
  - U7's `src/lib/github/markdown.ts`, `scripts/github/render.ts` (exported `main()`, `reasonOf`, `if (import.meta.main)`) and `scripts/github/sources.ts`;
  - `src/integrations/shown-numbers.ts` (`WriteFs`, temporary file and rename with cleanup) and `scripts/receipts/run.ts`;
  - `eslint.config.ts`, `vitest.config.ts`, `package.json`, `tests/setup/no-network.ts`, `tests/github/markdown.test.ts`, `tests/github/lint.test.ts`, `tests/github/fixtures.ts`.

Methodology (Testing Contract): **test-after**. Code is written, then its tests are written and run. The Vitest runner, `tests/setup/no-network.ts` and V8 coverage are already in place from U1 and U7, so no runner is set up. No user stories exist, so steps trace to FR, NFR, BR and TS IDs.

U8 has no user interface, so no `data-testid` applies.

**Limits:**
- **Dependencies:** no new dependency (TS-U8-7). `bun.lock` is untouched. U8 uses only `node:fs/promises`, `node:path`, the string iterator, `JSON`, and `Date` in `scripts/linkedin/published.ts`'s `defaultDeps()` only. No `Bun.*` API and no Zod in U8 code.
- **No network and no secrets:**
  - No step makes a network call, reads an environment variable, or creates a token, secret, Environment or Vercel setting.
  - No test stubs `fetch`.
  - Nothing is written to `.env`.
- **No commits.** Every file stays in the working tree for Oskari to review and commit, `out/linkedin.md` included.
- **Email:**
  - The address appears in plan text only as `oskari.kaipainen(at)hotmail.com`. It never appears in `src/lib/linkedin/`, `scripts/linkedin/`, `tests/linkedin/`, fixtures or `out/`.
  - The privacy test uses the sentinel `u8-sentinel(at)example.test`. The other fixtures use `someone(at)example.test`.
  - No file contains the plain at-sign form or `mailto:`.
- **Job title:** Oskari's job title is Software Engineer. Fixtures and test examples use `Software Engineer` for the ongoing Smartly entry's `role` and for `profile.currentRole`. No fixture or example holds "Applied AI Engineer" or "Applied-AI engineer".
- **Untouched files:**
  - `.gitignore`, `docs/superpowers/specs/2026-12-13-personal-site-design.md`, `src/data/brand.yaml`, `.github/workflows/check.yml`, `vercel.json`, `.prettierignore` (`out` and `tests/fixtures` are already ignored), and `bun.lock`.
  - The approved design documents under `construction/u8-linkedin-checklist/` are not edited (see Resolved contradiction 7).

## Step 1: Move the shared helpers to `src/lib/text/` and keep U7 green (TS-U8-4, NFR10.32, functional-spec Module layout steps 1 to 3, u7 BR1.8, BR1.10)

- [x] `src/lib/text/markdown.ts`, new:
  - Move `oneLine`, `escapeText` with its three regular expressions (`INLINE_SPECIAL`, `BARE_SCHEME`, `BARE_WWW`), `type SiteBase` and `siteBase` from `src/lib/github/markdown.ts`, character for character.
  - It imports only `DRAFT_PREFIX` from `../brand/schema.ts`.
  - The header comment names u7 BR1.8, BR1.10 and TS-U8-4.
- [x] `src/lib/github/markdown.ts`:
  - Delete the moved definitions and add `export { escapeText, oneLine, siteBase, type SiteBase } from '../text/markdown.ts';`.
  - `escapeLineStart`, `encodeTarget` and `linkOrText` stay.
  - The `DRAFT_PREFIX` import leaves the file, because only `siteBase` used it.
  - `readme.ts`, `problems.ts` and `report.ts` are not touched.
- [x] `eslint.config.ts`, the parts U7 needs in this step:
  - Add `pureGlobals(folder)` and `pureSyntax(folder)` (logical-components "Changes to `eslint.config.ts`").
  - `githubLibraryGlobals` becomes `pureGlobals('src/lib/github')`. Its entries and message text are unchanged.
  - The G1 block's syntax entries stay as they are.
  - The G1 block's first pattern becomes `'^(?!\\./[a-z0-9-]+\\.ts$|\\.\\./(?:brand|text|writing)/[a-z0-9-]+\\.ts$)'`, with the message "src/lib/github imports only its own files, src/lib/brand, src/lib/writing and src/lib/text." Its second pattern is unchanged.
  - Add the `src/lib/text/**/*.ts` block:
    - `no-restricted-imports` with one pattern `'^(?!\\./[a-z0-9-]+\\.ts$|\\.\\./brand/schema\\.ts$)'`;
    - `no-restricted-globals` from `pureGlobals('src/lib/text')`;
    - `no-restricted-syntax` from `pureSyntax('src/lib/text')`.
- [x] Tests:
  - `tests/github/markdown.test.ts`:
    - Move the `describe('oneLine')`, `describe('escapeText (BR1.10)')` and `describe('siteBase (BR1.8)')` blocks out, with the `lineCount` helper.
    - The import list keeps `encodeTarget`, `escapeLineStart`, `escapeText` and `linkOrText` from `src/lib/github/markdown.ts`. `escapeText` stays because the `escapeLineStart` case calls it.
    - `oneLine`, `siteBase` and `lineCount` leave the file, so `no-unused-vars` finds nothing.
  - New `tests/text/markdown.test.ts`:
    - the three moved blocks, importing from `../../src/lib/text/markdown.ts`, with `lineCount` defined here;
    - one new case: `oneLine`, `escapeText` and `siteBase` imported from `src/lib/github/markdown.ts` are `toBe` the same functions as those from `src/lib/text/markdown.ts`.
- [x] Run, and see each pass:
  - `bunx vitest run tests/text tests/github tests/lint-no-network.test.ts`;
  - `bun run profile:check`, which must report `out/github` up to date with its 13 warnings, so U7's output is unchanged byte for byte;
  - `bun run typecheck`;
  - `bunx eslint src/lib/text src/lib/github`.

## Step 2: Limits and fixed text, `src/lib/linkedin/limits.ts` and `copy.ts` (BR2.1, BR2.2, BR2.3, BR2.4, BR6.2, NFR7.7, NFR10.24, NFR13.5, TS-U8-2)

- [x] `limits.ts` (entity FieldLimit: `kind`, `limit`, `checked`):
  - `type LimitKind = 'headline' | 'about' | 'experienceTitle' | 'experienceDescription'`;
  - `interface FieldLimit { kind: LimitKind; limit: number; checked: string }`;
  - `LIMITS: Readonly<Record<LimitKind, FieldLimit>>`:
    - headline 220, about 2600, experienceTitle 100, experienceDescription 2000;
    - each `checked` note is "third-party list, late 2025; not yet confirmed in LinkedIn's editor".
  - No other module holds one of the four numbers (BR2.1).
- [x] Measuring and showing lengths, in `limits.ts`:
  - `measure(text: string): number` is `Array.from(text).length`, so it counts code points (BR2.2). The text it gets is already trimmed and LF-only.
  - `groupDigits(value: number): string` puts a comma every three digits from the right with a digit loop, with no `Intl` or `toLocaleString` (BR2.3).
  - `figure(length: number, limit: number): string` gives `<length> / <limit>`, plus `overLimitMark(length - limit)` from `copy.ts` when `length > limit`. A field exactly at its limit is not over (BR2.4).
- [x] `copy.ts`, one export per row of the functional spec's "Messages" table:
  - **Problems:**
    - `draftProblem(path)`;
    - `siteAddressProblem(value)`;
    - `pieceDraftProblem(file)`;
    - `overLimitProblem(where, length, limit, over)`, with numbers already grouped;
    - `roleMismatchProblem(organisation, currentRole, role)`;
    - `NO_CURRENT_POSITION`.
  - **Command lines:**
    - `warningLine(problem)` gives `linkedin: warning: <problem>`;
    - `renderDone(n)`;
    - `CHECK_STALE`;
    - `checkPassed(n)`;
    - `loaderFailure(message)`;
    - `brokenSnapshot(reason)`;
    - `refused(n)`;
    - `refusedProblemLine(problem)` (Assumption 2);
    - `NOTHING_WRITTEN` (`Nothing written.`);
    - `nothingChanged(markedAt)`;
    - `marked(markedAt, n)`;
    - `snapshotWriteFailed(reason)`;
    - `checklistWriteFailedAfterSnapshot(reason)`;
    - `cannotWriteChecklist(reason)`;
    - `unknownOption(option)`.
  - **Broken-snapshot reasons:**
    - `cannotRead(code)`;
    - `NOT_JSON`;
    - `versionMustBe1(found)`, where `found` is `nothing` or the value's `JSON.stringify`;
    - `MARKED_AT_NOT_DATE`;
    - `unknownKey(key)`;
    - `FIELDS_NOT_OBJECT` (`fields must be an object of texts`, security-design Assumption 1);
    - `fieldNotText(key)`;
    - `unknownFieldKey(key)`.
  - **Template text:**
    - `GENERATED_COMMENT`, `TITLE`, `headerLine(markedAt | undefined)`;
    - `CHANGES_HEADING`, `FIELDS_HEADING`, `BY_HAND_HEADING`;
    - `NOTHING_CHANGED`;
    - the section names `HEADLINE`, `ABOUT`, `experienceSection(organisation)`, `FEATURED`;
    - the part labels `Title:`, `Company:`, `Dates:`, `Description:`;
    - `SITE_LABEL` (`Site`) and `PRESENT` (`present`);
    - `changeLine(change)`, `removedLine(company)`, `overLimitMark(n)`.
  - **By-hand items:**
    - `interface ManualItem { key: 'photo' | 'banner' | 'pinned' | 'contact'; label: string; note?: string }` (entity ManualItem);
    - `MANUAL_ITEMS`: Photo, Banner, GitHub pinned repositories, then Contact info with the note "email in LinkedIn's own field, never in About" (BR6.2).
- [x] `copy.ts` and `limits.ts` are the only files in U8 that hold fixed words. Both are on the U9 content review list (NFR7.7).

## Step 3: Fields, `src/lib/linkedin/fields.ts` (BR1.1 to BR1.6, BR2.2, BR6.3, NFR6.15, FR1.2, FR8.1)

- [x] Write the exports (entity ChecklistField: `fieldKey`, `section`, `text`, `length`, `limitKind`, `limit`, `overLimit`):
  - `interface ChecklistField { fieldKey: string; section: string; text: string; length?: number; limitKind?: LimitKind; limit?: number; overLimit?: number }`;
  - `normaliseFieldText(text: string): string`: CRLF becomes LF, then trim (BR1.2, BR1.3);
  - `currentEntryIndex(experience: readonly ExperienceEntry[]): number | undefined`: the first entry with no `end` (BR1.5);
  - `buildFields(brand: LoadedBrandData, writing: LoadedWriting): ChecklistField[]`.
- [x] Field order and keys (BR1.1):
  - `headline`, `about`;
  - per experience entry, in file order: `experience/<id>/title`, `/company`, `/dates`, `/description`;
  - `featured`.
- [x] Field values:
  - The headline is `identityLine` (BR1.2).
  - About is `longBio`, LF LF, then `atSmartly`, with blank lines inside `longBio` kept (BR1.3).
  - Experience fields (BR1.4):
    - the title is `role`, except that the current entry's title is `profile.currentRole` (BR1.5);
    - the company is `organisation`;
    - the dates are `<start> – <end>`, or `<start> – present` with an en dash and a space on each side;
    - the description is `summary`.
- [x] Featured (BR1.6):
  - The labels are `Site` and then each piece of `featured([...writing.guides, ...writing.notes])`.
  - With a `siteBase(links.site)` of kind `origin`, the text is the origin followed by `<origin><pieceHref(slug)>` per piece, one per line.
  - Otherwise the text is `links.site` as stored followed by `pieceHref(slug)` per piece.
- [x] Measuring:
  - Headline, about, title and description get `length = measure(text)`, the limit from `LIMITS`, and `overLimit` (BR2.2, BR2.4).
  - Company, dates and featured are not measured.
- [x] Privacy and sections:
  - `buildFields` reads only `identityLine`, `longBio`, `atSmartly`, `currentRole`, `links.site`, `experience` and the featured pieces. It never reads `profile.email`, `displayEmail` or `plainEmail` (BR6.3, NFR6.15).
  - `section` is `Headline`, `About`, `experienceSection(organisation)` or `Featured`, from `copy.ts`.

## Step 4: The snapshot format, `src/lib/linkedin/snapshot.ts` (BR3.1, BR3.3, BR3.4, BR3.5, NFR11.14, NFR11.15, NFR11.17, NFR10.25, TS-U8-3)

- [x] Write the exports (entity PublishSnapshot: `version`, `markedAt`, `fields`):
  - `SNAPSHOT_VERSION = 1`;
  - `FIELD_KEY_PATTERNS`: `headline`, `about` and `featured` exactly, and `experience/<KEBAB_CASE id>/(title|company|dates|description)`;
  - `isFieldKey(key)`;
  - `isCalendarDate(text)`: `YYYY-MM-DD`, month 1 to 12, day 1 to the month's length with the Gregorian leap-year rule, done in arithmetic with no `Date`;
  - `interface Snapshot { kind: 'valid'; markedAt: string; fields: ReadonlyMap<string, string> }`;
  - `interface BrokenSnapshot { kind: 'broken'; reason: string }`;
  - `type SnapshotState = { kind: 'absent' } | Snapshot`;
  - `parseSnapshot(text: string): Snapshot | BrokenSnapshot`;
  - `snapshotJson(fields: readonly ChecklistField[], markedAt: string): string`.
- [x] `parseSnapshot` checks in this order (security-design "Reading and validation"), and the first failing check gives the reason:
  1. `JSON.parse` throws: `not valid JSON`.
  2. A top-level value that is not a plain object, or a missing `version`, gives `version must be 1 (found nothing)`. Any version other than the number 1 gives `version must be 1 (found <JSON>)`.
  3. `markedAt` is not a real calendar date: `markedAt must be a date YYYY-MM-DD`.
  4. A top-level key other than `version`, `markedAt`, `fields`: `unknown key <key>`.
  5. `fields` is missing or not a plain object: `fields must be an object of texts`.
  6. A field value that is not text, keys in file order: `fields.<key> must be text`.
  7. A field key matching no pattern: `unknown field key <key>`.
- [x] Parsing details:
  - Valid fields are returned as a `Map`, so `__proto__` is just an unknown field key.
  - CRLF between JSON tokens parses like LF (NFR10.25).
- [x] `snapshotJson`:
  - It builds a new object with keys `version`, `markedAt`, `fields`, in that order.
  - It fills `fields` in `[...keys].sort()` order, which is UTF-16 code-unit order.
  - It returns `JSON.stringify(object, null, 2) + '\n'`. Non-ASCII stays literal, and a lone surrogate is written as `\uXXXX` (BR3.4, NFR11.15).
- [x] Only version 1 is read. BR3.3's version check is the only standing test for NFR11.17 and BR3.5.

## Step 5: The changes list, `src/lib/linkedin/changes.ts` (BR3.2, BR4.1 to BR4.4, NFR11.16, FR8.3, FR8.4)

- [x] Write the exports (entity Change: `section`, `kind`, `parts`):
  - `type Mark = 'new' | 'changed' | 'same'`;
  - `interface Change { section: string; kind: 'new' | 'changed' | 'removed'; parts?: string[] }`;
  - `compare(fields: readonly ChecklistField[], snapshot: SnapshotState): { marks: ReadonlyMap<string, Mark>; changes: Change[] }`.
- [x] Per field (BR4.1): `marks` is keyed by `fieldKey`. A key missing from the snapshot is `new`, a different text is `changed`, and the same text is `same`. With an absent snapshot every field is `new` (BR3.2).
- [x] Per section (BR4.2):
  - Sections are Headline, About, each experience entry (grouped by `<id>`), and Featured.
  - All fields new gives `new`.
  - Any changed field gives `changed`. A new field beside existing ones also counts as changed, with that part named.
  - Experience parts are listed in the order title, company, dates, description.
  - All same leaves the section out.
- [x] Removed entries (BR4.3):
  - Every snapshot `experience/<id>/` group with no brand entry of that id gives one `removed` Change.
  - Its section text is the snapshot's company text, or the id when the company key is missing.
  - These come in snapshot key order, after the last experience change and before Featured.
- [x] An empty `changes` array means "Nothing changed" (BR4.4).

## Step 6: Problems, `src/lib/linkedin/problems.ts` (BR6.1, BR1.5, BR1.6, BR2.4, FR8.2)

- [x] Write the exports (entity ChecklistProblem: `kind`, `where`, `message`):
  - `type ProblemKind = 'brand-draft' | 'site-address' | 'piece-draft' | 'over-limit' | 'role-mismatch'`;
  - `interface ChecklistProblem { kind: ProblemKind; where: string; message: string }`;
  - `findProblems(brand: LoadedBrandData, writing: LoadedWriting, fields: readonly ChecklistField[]): ChecklistProblem[]`.
- [x] The problems come in this order:
  1. `brand-draft` for each path in `brand.drafts`, which is U2's `findDrafts` output and counts `1900-01`. Only these paths count, in file order: `profile.identityLine`, `profile.currentRole`, `profile.longBio`, `profile.atSmartly`, `profile.links.site` and `experience.<n>.(organisation|role|start|end|summary)`. Other drafts, such as `nowLine` or claims, are ignored.
  2. `site-address` when `siteBase(links.site)` is `not-origin`.
  3. `piece-draft` for each featured piece with `draft: true`, in Featured order, naming `piece.file`.
  4. `over-limit` for each measured field over its limit, in checklist order. `where` is the fieldKey.
  5. `role-mismatch`: the current entry's `role` differs from `profile.currentRole` (BR1.5). If no entry is ongoing, `NO_CURRENT_POSITION` is used instead.
- [x] Messages come from `copy.ts`. Every organisation passed into a message goes through `oneLine`.

## Step 7: The checklist Markdown, `src/lib/linkedin/markdown.ts` (BR7.2, BR7.4, BR4.5, BR6.2, BR1.7, NFR6.17)

- [x] Write the exports:
  - `fence(text: string): string`: backticks one longer than the longest run of backticks in `text`, and at least three;
  - `renderChecklist(input: { fields: readonly ChecklistField[]; marks: ReadonlyMap<string, Mark>; changes: readonly Change[]; markedAt: string | undefined; featuredLabels: readonly string[] }): string` (see Resolved contradiction 9 for `featuredLabels`).
- [x] The blocks follow the functional spec's template exactly:
  - the comment, `# LinkedIn update`, and the header line with `markedAt` or `never` (BR7.2);
  - `## What changed since the last publish`, with one `- ` line per Change, or the single line `Nothing changed`;
  - `## Fields`, with:
    - `### [ ] Headline   <figure><mark>`;
    - `### [ ] About   <figure><mark>`;
    - one `### [ ] Experience: <organisation>   description <figure> · title <figure><mark>` per entry, with `Title:`, `Company:`, `Dates:` and `Description:` each followed by a fence;
    - `### [ ] Featured<mark>`, with a numbered label list and one fence;
  - `## By hand`, with one `- [ ] <label>[: <note>]` line per `MANUAL_ITEMS` entry (BR6.2).
- [x] Change marks (BR4.5): `<mark>` is ` - new` or ` - changed`, taken from the section's Change, so the heading uses the same word as the changes list. A section that is the same has no mark.
- [x] Escaping (BR7.4, BR4.3):
  - Fenced text is written as it is.
  - Every section name or organisation in a heading or a changes line, the removed line's company text, and every Featured label go through `oneLine` then `escapeText`.
- [x] The file is UTF-8 with no BOM and LF line endings, has one blank line between blocks and ends with exactly one LF.
- [x] There is no image, HTML or link syntax. URLs appear only inside the Featured fence (NFR6.17).

## Step 8: One render, `src/lib/linkedin/render.ts` (W1, BR1.7, BR5.3, BR7.3, NFR10.24, NFR10.25, NFR10.27)

- [x] Write the exports (entity RenderResult: `fields`, `changes`, `manual`, `markdown`, `problems`):
  - `OUT_FILES = { checklist: 'out/linkedin.md', snapshot: 'out/linkedin-published.json' } as const`;
  - `type RenderedField = ChecklistField & { changed: Mark }`;
  - `interface RenderResult { fields: RenderedField[]; changes: Change[]; manual: readonly ManualItem[]; markdown: string; problems: ChecklistProblem[] }`;
  - `render(brand, writing, snapshot: SnapshotState): RenderResult`;
  - `normaliseNewlines(text)`, which turns CRLF into LF;
  - `isStale(result, committed: string | undefined): boolean`. `undefined` is stale.
- [x] `render` steps:
  1. Run `buildFields`.
  2. Run `compare`.
  3. Run `findProblems`.
  4. Build `featuredLabels` from `featured()` titles.
  5. Run `renderChecklist`.
- [x] `render` reads no file, clock, environment or commit (BR1.7).

## Step 9: The file port, `scripts/linkedin/files.ts` (NFR11.18, BR3.2, BR3.3, TS-U8-3)

- [x] Write the exports:
  - `type ReadResult = { kind: 'absent' } | { kind: 'text'; text: string } | { kind: 'error'; code: string }`;
  - `interface LinkedInFiles { read(path): Promise<ReadResult>; write(path, text): Promise<void> }`;
  - `interface DiskFs { readFile; mkdir; writeFile; rename; rm }`: `WriteFs`'s shape plus `readFile`, declared here under its own name;
  - `temporaryPath(target)`, which gives `join(dirname(target), '.' + basename(target) + '.tmp')`;
  - `diskFiles(fs: DiskFs = node:fs/promises): LinkedInFiles`;
  - `reasonOf(error)`: the error's string `code`, else its message.
- [x] `read` gives `absent` on `ENOENT`, `error` with the code on any other failure, and `text` otherwise.
- [x] `write` runs `mkdir(dirname, { recursive: true })`, then `writeFile(temporary, text, 'utf8')` with no `wx`, then `rename(temporary, target)`.
- [x] On any failure, `write` runs `rm(temporary, { force: true })`, ignores that call's own error, and rethrows. There is no retry and no fsync.

## Step 10: Sources, `scripts/linkedin/sources.ts` (NFR8.8, BR3.2, BR3.3, W2 step 2)

- [x] Write the exports:
  - `interface SourceInputs { root: string; brandPath: string; termsFile?: string }`;
  - `defaultInputs(root?)`, which uses `process.cwd()` and `BRAND_DATA_PATH`;
  - `interface SourceLoaders { loadBrand(path): Promise<LoadedBrandData>; loadWriting(root, options: LoadOptions): Promise<LoadedWriting> }`;
  - `DEFAULT_LOADERS = { loadBrand: loadBrandData, loadWriting }`;
  - `loadSources(inputs, loaders)`;
  - `loaderMessage(error): string[]`: one `linkedin: ` line per `WritingIssue` through `formatIssue`, and one per non-blank line of any other loader message;
  - `readSnapshot(files: LinkedInFiles, root: string): Promise<SnapshotState | BrokenSnapshot>`, where absent gives `absent`, an error gives `cannotRead(code)`, and text goes through `parseSnapshot`.
- [x] `SourceInputs`, the loader port and the output port are declared here and in `render.ts`. Nothing is imported from `scripts/github/` (NFR5.27).

## Step 11: `bun run linkedin` and `linkedin:check`, `scripts/linkedin/render.ts` (W2, W3, BR7.1, BR7.3, BR7.5, BR2.4, NFR10.26, NFR10.28)

- [x] Write the exports:
  - `interface Output { log; warn; error }`;
  - `interface RenderDeps { inputs: SourceInputs; out: Output; files: LinkedInFiles; loaders: SourceLoaders }`;
  - `defaultDeps()`, which uses `defaultInputs()`, `console`, `diskFiles()` and `DEFAULT_LOADERS`;
  - `prepare(deps)`, exported for `published.ts`. It loads the sources, reads the snapshot and renders. It returns `{ result, snapshot }` or an exit code after printing the loader or broken-snapshot lines;
  - `main(args = process.argv.slice(2), deps = defaultDeps()): Promise<number>`, run only under `if (import.meta.main)`.
- [x] `main` behaviour:
  1. Any argument other than `--check` prints `unknownOption` and exits 1 before anything is read (BR7.5).
  2. A loader failure prints its lines and exits 1 without writing.
  3. A broken snapshot prints the broken-snapshot message and exits 1 without writing (BR3.3).
  4. Each problem is printed with `out.warn(warningLine(...))`.
  5. Without `--check`, the script writes `join(root, OUT_FILES.checklist)`. A failed write gives `cannotWriteChecklist(reasonOf(error))` and exit 1. Otherwise it prints `renderDone(n)` and exits 0, even with problems (BR2.4).
  6. With `--check`, the script reads the checklist. Absent, an error and stale each give `CHECK_STALE` and exit 1. Up to date gives `checkPassed(n)` and exit 0. It never writes (BR7.3, security-design Assumption 4).

## Step 12: `bun run linkedin:published`, `scripts/linkedin/published.ts` (W4, BR5.1 to BR5.4, BR7.5, NFR11.11 to NFR11.13, NFR10.29, TS-U8-5)

- [x] Write the exports:
  - `interface PublishedDeps extends RenderDeps { clock: () => Date }`;
  - `defaultDeps()`, whose `() => new Date()` is the only `new Date(` in `scripts/linkedin/`;
  - `localDate(date)`, which formats `getFullYear()`, `getMonth() + 1` and `getDate()` zero-padded;
  - `main(args, deps)`.
- [x] `main` follows security-design's "Mark published" table, in order:
  1. Any argument prints `unknownOption` and exits 1.
  2. Run `prepare`.
  3. Any problem prints `refused(n)`, each `refusedProblemLine`, then `NOTHING_WRITTEN`, and exits 1 with no write (BR5.2).
  4. If the snapshot is valid and `changes` is empty, the script writes the checklist only if `isStale`. A failed write there gives `cannotWriteChecklist` and exit 1 (security-design Assumption 2). Otherwise it prints `nothingChanged(markedAt)` and exits 0 (BR5.3).
  5. It writes `snapshotJson(result.fields, localDate(clock()))`. A failure prints `snapshotWriteFailed` and exits 1 (BR5.4).
  6. It renders again with the new snapshot and writes the checklist. A failure prints `checklistWriteFailedAfterSnapshot` and exits 1.
  7. It prints `marked(markedAt, fields.length)` and exits 0 (BR5.1).

## Step 13: Lint fences for U8 in `eslint.config.ts` (BR1.7, BR7.1, NFR5.25, NFR5.26, NFR5.27, NFR8.8, NFR10.28, TS-U8-1, functional-spec Module layout steps 4 and 5)

- [x] Add the `src/lib/linkedin/**/*.ts` block, as in logical-components:
  - two `no-restricted-imports` patterns:
    - the allow-list of own files plus `../(brand|text|writing)/`;
    - values from brand and writing only from `schema`, `order`, `paths`, `types` and `drafts`, with `allowTypeImports: true`;
  - `pureGlobals('src/lib/linkedin')`;
  - `pureSyntax('src/lib/linkedin')`.
- [x] Add the `scripts/linkedin/**/*.ts` block:
  - `paths: bannedImports([...networkModules, 'child_process'], linkedinScriptMessage)`;
  - the pattern `linkedinScriptAllowList`;
  - the globals `fetch`, `WebSocket`, `XMLHttpRequest` and `Bun`;
  - `no-restricted-syntax` from `linkedinEnvSelectors` with `linkedinEnvMessage`, covering `process.env`, `process[...]`, `const { env } = process`, `({ env } = process)` and `import.meta.env`.
- [x] Add the constants `linkedinScriptMessage`, `linkedinEnvMessage`, `linkedinEnvSelectors` and `linkedinScriptAllowList` next to `githubScriptMessage`.
- [x] No existing block's `files` matches the new folders, and each option is set once per file.

## Step 14: Coverage floors in `vitest.config.ts` (NFR10.30, TS-U8-1)

- [x] After the two U7 entries, add the comment "The three U8 folders hold the floor on their own." and these three entries:
  - `'src/lib/linkedin/**': { lines: 80 }`;
  - `'scripts/linkedin/**': { lines: 80 }`;
  - `'src/lib/text/**': { lines: 80 }`.
- [x] Nothing else changes: `setupFiles`, `unstubGlobals`, `include`, `exclude`, the global 80% floor and the U5 and U7 entries stay. No exclusion is added.

## Step 15: Package scripts in `package.json` (BR7.3, BR7.5, NFR10.26, TS-U8-6)

- [x] `scripts` gains:
  - `"linkedin": "bun scripts/linkedin/render.ts"`;
  - `"linkedin:check": "bun scripts/linkedin/render.ts --check"`;
  - `"linkedin:published": "bun scripts/linkedin/published.ts"`.
- [x] `check` becomes `bun run writing:check && bun run profile:check && bun run linkedin:check && bun run typecheck && bun run lint && bun run test && bun run build && bun run verify:built`.
- [x] Neither `dependencies` nor `devDependencies` changes, and neither does `bun.lock`.

## Step 16: Test helpers, fixtures and golden files (NFR10.25, NFR10.31, logical-components "Test plan")

- [x] `tests/linkedin/fixtures.ts`:
  - `FIXTURES = 'tests/fixtures/linkedin'`;
  - `golden(name)`, which reads with CRLF turned into LF;
  - `crlf(text)`;
  - `brandPath(name)`, `writingRoot(name)`, `loadBrand(name)` and `loadWritingFixture(name)`, which pass `termsFile: TERMS_PATH`;
  - `withData(brand, change)`, which returns a copy and recomputes `drafts` with `findDrafts`, so test-built drafts count.
- [x] `tests/linkedin/memory-files.ts`, a `LinkedInFiles` over a `Map`:
  - it records every read and write in order;
  - `failWrite(n, code)` fails the n-th write;
  - `failRead(path, code)` gives a read error;
  - a write is one step, with no temporary file.
- [x] `tests/linkedin/harness.ts`:
  - `runRender(args, state)` and `runPublished(args, state, clock)`;
  - both always pass the in-memory port, fixture `inputs` and `DEFAULT_LOADERS` (or an injected loader);
  - both return `{ code, lines, files }`, with `log`, `warn` and `error` in one ordered list;
  - no command test calls `main()` any other way.
- [x] Brand fixtures under `tests/fixtures/linkedin/`:
  - `brand-full.yaml`:
    - **Profile:**
      - nothing is a draft;
      - `identityLine` is "Software Engineer who takes ownership and builds trust.";
      - `currentRole` is `Software Engineer`;
      - the About text holds `é`, `–` and one astral emoji;
      - `links.site` is `https://example.test`;
      - `profile.email` is the sentinel `u8-sentinel(at)example.test`;
      - there is no photo.
    - **Experience:** four entries, in this order:
      - `smartly`, Smartly, `Software Engineer`, from 2025-02, ongoing;
      - `example-oy`, Example Oy, `Junior Developer`, 2023-01 to 2024-06;
      - `course-assistant`, Example University, `Course assistant`;
      - `team-project`, Team Project 3, `Scrum Master`.
  - `brand-today.yaml`: a copy of today's `src/data/brand.yaml` with these changes:
    - the photo is removed;
    - the email is `someone(at)example.test`;
    - `identityLine` is `'TODO: identity line'` (Resolved contradiction 4);
    - every other draft and `1900-01` date stays as it is.
  - `brand-site-path.yaml`: `brand-full.yaml` with site `https://example.test/blog`.
  - `brand-invalid.yaml`: `profile.shortBio` over 160 characters.
- [x] Writing fixtures, each with both method guides so U4's loader accepts them (Resolved contradiction 3):
  - `writing/full/`: two guides and two notes. One guide (2026-11-01) and one note (2026-12-01) have `featured: true`, and none is a draft.
  - `writing/featured-draft/`: one featured guide with `draft: true`.
  - `writing/none-featured/`: no featured piece.
- [x] Snapshot fixtures: `snapshots/valid.json` (2027-01-15, the full fixture's fields), plus one `snapshots/broken-<reason>.json` per reason:
  - `not-json`, `version-missing`, `version-text`, `version-2`, `top-array`, `top-null`;
  - `marked-at-feb-30`, `marked-at-month-13`;
  - `unknown-key`, `fields-missing`, `fields-not-text`, `unknown-field-key`, `proto-key`.
- [x] CRLF variants are built in the test with `crlf()` and never committed. A read error is made through `failRead`.
- [x] Golden files under `tests/fixtures/linkedin/golden/`, written by hand from the functional spec's template and example rather than produced by the code:
  - `linkedin-full.md`: the full fixture with `writing/full/`, no snapshot, every section `new`;
  - `linkedin-today.md`: `brand-today.yaml` with `writing/none-featured/`. It matches the functional spec's example except for the headline, which is `TODO: identity line` at `19 / 220`, and the experience sections, which are written in full;
  - `snapshot-full.json`: the full fixture's fields with `markedAt` 2027-01-15.

## Step 17: Library tests, `tests/linkedin/` (test-after for Steps 2 to 8)

Each file is written and then run on its own (`bunx vitest run tests/linkedin/<file>`) before the next.

- [x] `limits.test.ts`:
  - Happy path:
    - `measure('abc')` is 3;
    - `figure(105, 220)` is `105 / 220`;
    - `LIMITS` has exactly the four kinds with 220, 2600, 100 and 2000, each `checked` a non-empty single line (BR2.1).
  - Edge cases:
    - `'aé'` is 2, one astral emoji is 1, `'a\r\nb'` after `normaliseFieldText` is 3, and `'a\n\nb'` is 4 (BR2.2);
    - 87, 1240, 2600, 12345 and 1000000 give 87, 1,240, 2,600, 12,345 and 1,000,000 (BR2.3);
    - 220 / 220 has no mark, and 230 / 220 gives `OVER LIMIT by 10` (BR2.4);
    - no other `src/lib/linkedin/` file holds `220`, `2600` or `2000` as a number literal.
- [x] `copy.test.ts`:
  - Happy path: every row of "Messages", each broken-snapshot reason, the header line and the four by-hand lines, word for word.
  - Edge cases:
    - no filled message keeps a `<` placeholder;
    - no other file under `src/lib/linkedin/` or `scripts/linkedin/` holds `refusing to mark published`, `is out of date`, `What changed since the last publish`, `Contact info` or `OVER LIMIT by` as a literal (NFR7.7).
- [x] `fields.test.ts`:
  - Happy path: the full fixture gives the BR1.1 keys in order and each text equals its source (BR1.2 to BR1.4).
  - Edge cases:
    - `2023-01 – 2024-06` and `2025-02 – present`;
    - the current entry's title is `currentRole` `Software Engineer`, and only the first ongoing entry takes it (BR1.5);
    - with no ongoing entry, every title is its role;
    - a two-paragraph `longBio` with CRLF gives LF only (BR1.3);
    - featured gives three lines in `featured()` order (BR1.6);
    - no featured piece gives the site line only;
    - a draft site gives the draft text and two paths;
    - a brand object whose `profile.email` getter throws still builds (BR6.3).
- [x] `snapshot.test.ts`:
  - Happy path:
    - `valid.json` parses;
    - the full fixture's `snapshotJson` equals `snapshot-full.json` (BR3.1, BR3.4).
  - Edge cases:
    - one case per broken fixture, with exactly its reason. `top-array` and `top-null` each give `version must be 1 (found nothing)`, `2027-02-30` is refused and `2028-02-29` passes (BR3.3, NFR11.14);
    - a CRLF copy parses to the same Map (NFR10.25);
    - two insertion orders give the same bytes;
    - `é`, `–` and the emoji are stored literally;
    - a lone surrogate is written as `\u` and reads back the same (NFR11.15);
    - every built key matches a pattern and none is integer-like.
- [x] `changes.test.ts`:
  - Happy path: an absent snapshot gives every field `new` and one `new` line per section (BR3.2).
  - Edge cases:
    - a snapshot taken from the fixture with `currentRole` then changed gives exactly `Experience: Smartly: changed (title)` (BR1.5, FR8.3);
    - changing one entry's summary and role gives `changed (title, description)`;
    - a headline change comes before experience lines (BR4.2);
    - one-character edit, identical text and missing key give changed, same and new (BR4.1);
    - a snapshot entry `bonwal-oy` the brand no longer has gives one removed line before Featured (BR4.3);
    - an equal snapshot gives `[]` (BR4.4);
    - a renamed id gives one removed and one new.
- [x] `problems.test.ts`:
  - Happy path: `brand-today.yaml` with `writing/none-featured/` gives exactly the functional spec's 19 problems in order, with `profile.identityLine` first and the role mismatch last (BR6.1).
  - Edge cases:
    - `brand-full.yaml` gives none;
    - a draft `nowLine` gives none;
    - `brand-site-path.yaml` gives one `site-address`;
    - `writing/featured-draft/` gives one `piece-draft` naming the cwd-relative file;
    - a 230-code-point headline gives one `over-limit`;
    - role `Developer` against `currentRole` `Software Engineer` gives one `role-mismatch`, and both `Software Engineer` give none;
    - every entry ended gives `NO_CURRENT_POSITION` (BR1.5).
- [x] `markdown.test.ts`:
  - Happy path: `linkedin-full.md` and `linkedin-today.md` equal the goldens (BR7.2, BR7.4).
  - Edge cases:
    - About holding a line of three backticks gets a four-backtick fence with the text unchanged;
    - organisation `Acme [x]*` with a line break gives one escaped line in its heading and changes line, and is raw in the Company fence (BR7.4);
    - a removed company `Acme [x]*\nCo` from a snapshot is one escaped line (BR4.3);
    - only changed sections carry a mark, the same word as the changes list (BR4.5);
    - the "By hand" block is exactly the four lines (BR6.2, NFR6.16).
- [x] `render.test.ts`:
  - Happy path: `render()` of the full fixture equals `linkedin-full.md`.
  - Edge cases:
    - two fake system times (2027-01-15, 2031-07-01) give byte-identical output (BR1.7, NFR10.24);
    - the three header lines are the fixed text with only `markedAt` or `never` filled in (BR1.7, BR7.2);
    - no `\r`, no leading EF BB BF, exactly one final `\n`;
    - `isStale` is false on a CRLF copy, true on a changed copy and true on `undefined` (NFR10.25);
    - there is no `![`, `<img` or `<iframe`, and every URL is on `https://example.test` (NFR6.17);
    - fields carry `changed`;
    - `render()` on the real files takes under 1,000 ms with `performance.now()` (NFR10.27).

## Step 18: Port and entry-script tests, `tests/linkedin/` (test-after for Steps 9 to 12)

- [x] `disk-files.test.ts`, with real files under `tests/.tmp/u8-disk/<case>/` only:
  - Happy path: a write replaces the target and leaves no `.tmp`.
  - Edge cases:
    - a directory target rejects, leaves the directory and no `.tmp`;
    - an injected `rename` throwing `EPERM` leaves the target unchanged and no `.tmp`, and `reasonOf` gives `EPERM`;
    - a leftover `.linkedin-published.json.tmp` is overwritten;
    - a missing file reads as `absent`, and a directory read gives `error` with its code (NFR11.18).
- [x] `sources.test.ts`:
  - Happy path: the real files load, and an absent snapshot reads as `absent`.
  - Edge cases:
    - `brand-invalid.yaml` gives `linkedin: ` lines naming `profile.shortBio`;
    - U4's `tests/fixtures/writing/broken` gives one line per fatal issue;
    - an `EACCES` read gives `cannot read (EACCES)`;
    - `main()` on the real root, with recording loaders and the in-memory port, touches only paths in `src/data/`, `src/content/` and `out/linkedin*` (NFR8.8).
- [x] `render-script.test.ts`:
  - Happy path:
    - `[]` with `brand-today.yaml` writes the checklist, prints 19 warning lines and `linkedin: wrote out/linkedin.md (19 warning(s))`, and exits 0 (BR7.1);
    - `--check` on a fresh file exits 0 with the passed line.
  - Edge cases:
    - stale and missing files exit 1 with `CHECK_STALE`, and an unreadable file does too;
    - a CRLF copy passes;
    - an up-to-date file with an over-limit field exits 0 and prints the warning (BR2.4, BR7.3);
    - a loader failure writes nothing and exits 1;
    - `--force` exits 1 before any read (BR7.5);
    - a failed write exits 1 with the reason;
    - two runs under different fake system times write identical bytes;
    - importing the module does not run it (NFR10.28).
- [x] `published-script.test.ts`:
  - Happy path: with an absent snapshot and `brand-full.yaml`:
    - the snapshot is written, then the checklist;
    - the "Marked" line is printed and the exit is 0;
    - the snapshot's keys equal the rendered keys;
    - `markedAt` is the clock's date;
    - the checklist shows `Nothing changed` and that date (BR5.1, NFR11.16).
  - Edge cases:
    - one refusal per problem kind (used draft, site address, featured draft piece, over limit, role mismatch, no current position), each with no write (BR5.2, NFR11.11);
    - `brand-today.yaml` refuses with 19 problems;
    - a second run with a clock a day later records no write and keeps `markedAt` (BR5.3, NFR11.13);
    - an up-to-date checklist on disk, also as a CRLF copy, gives no write;
    - a failure on the first write leaves both files unchanged;
    - a failure on the second write prints the "snapshot written" line, then `linkedin:check` on that state exits 1 (BR5.4, NFR11.12);
    - the snapshot written by mark published after BR4.3's removed entry has no `experience/bonwal-oy/` key;
    - 23:30 and 00:30 local clocks (`new Date(2027, 0, 15, 23, 30)` and `new Date(2027, 0, 15, 0, 30)`) give `2027-01-15` (NFR10.29);
    - `--force` and `--check` each exit 1 with no read.
- [x] `broken-snapshot.test.ts`:
  - Happy path: `valid.json` lets all three commands proceed.
  - Edge cases: each broken fixture, plus an `EACCES` read, on `linkedin`, `linkedin:check` and `linkedin:published`, exits 1 with `linkedin: out/linkedin-published.json cannot be used: <reason>. Restore it from git; nothing was written.` and records no write (BR3.3, NFR11.14).
- [x] `env.test.ts`:
  - Happy path: with `process.env = {}`, both commands succeed on the fixtures through the harness.
  - Edge case: `process.env` is restored in `finally`, also after a failing command (NFR5.26).

## Step 19: Fence, configuration, scan and privacy tests, `tests/linkedin/` (NFR5.25 to NFR5.27, NFR6.15, NFR6.16, NFR10.24, NFR10.26, NFR10.29 to NFR10.31)

- [x] `lint.test.ts`, in the style of `tests/github/lint.test.ts` (`lintText`, `filePath`, filtered by rule id):
  - **At `src/lib/text/x.ts`:**
    - each reported: `fetch`, `process.env`, `Date.now()`, `performance.now()`, `globalThis`, `Bun`, `import.meta.env`, `import('x')`, `node:fs`, `../brand/load.ts`, `../writing/order.ts`, `../github/markdown.ts`;
    - each allowed: `../brand/schema.ts`, `./other.ts`.
  - **At `src/lib/linkedin/x.ts`:**
    - each reported:
      - the globals `fetch`, `WebSocket`, `XMLHttpRequest`, `process.env`, `Bun.env`, `Date.now()`, `new Date()`, `performance.now()`, `globalThis.fetch`, `import.meta.env`, `import('x')`;
      - the modules `node:fs`, `node:https`;
      - the imports `../github/markdown.ts`, `../../scripts/github/api.ts`, `../site/copy.ts`, `../receipts/load.ts`, and value imports of `../brand/load.ts` and `../writing/load.ts`;
    - each allowed: `../text/markdown.ts`, `../writing/order.ts`, `../writing/paths.ts`, `../brand/drafts.ts`, `../brand/schema.ts`, `import type` of both loaders, and `Date` as a type only.
  - **At `scripts/linkedin/x.ts`:**
    - each reported:
      - the globals `fetch`, `WebSocket`, `XMLHttpRequest`, `Bun.file`;
      - the environment reads `process.env.HOME`, `process['env']`, `const { env } = process`, `let env; ({ env } = process)`, `import.meta.env`;
      - the modules `node:http`, `node:https`, `node:net`, `undici`, `child_process`, `node:child_process`, `node:fs`;
      - the imports `../github/api.ts`, `../receipts/run.ts`, `../../src/lib/github/markdown.ts`, `../../src/lib/site/copy.ts`, `../../src/lib/receipts/load.ts`;
    - each allowed: `node:fs/promises`, `node:path`, `../../src/lib/linkedin/render.ts`, both loaders, `./files.ts`, `process.argv`, `import.meta.main`.
  - `calculateConfigForFile`:
    - `src/lib/text/markdown.ts` has 1 pattern;
    - `src/lib/linkedin/render.ts` has 2;
    - `scripts/linkedin/render.ts` has 1 and non-empty `paths`;
    - `src/lib/github/readme.ts` still has 2.
- [x] `config.test.ts`:
  - Happy path:
    - the `check` steps split on `&&` have `bun run linkedin:check` directly after `bun run profile:check`;
    - the three scripts equal Step 15;
    - `vitest.config.ts`'s default export has the three U8 globs at `lines: 80` and both U7 globs still present (NFR10.26, NFR10.30).
  - Edge cases: the checking functions report a `check` with `linkedin:check` misplaced or missing, and a threshold of 79.
- [x] `source-scan.test.ts`, whose scan functions take text and a file name:
  - Happy path: today's U8 files pass every scan.
  - Edge cases, each a fixture string that must be reported:
    - in `src/lib/linkedin/` or `scripts/linkedin/`: `hotmail`, `(at)`, `process.env`, `.env`, `_TOKEN` (NFR5.26, NFR6.16);
    - in `src/lib/linkedin/` or `src/lib/text/`: `toLocale`, `Intl.`, `localeCompare` (NFR10.24);
    - a second `new Date(` in `scripts/linkedin/` (NFR10.29);
    - `stubGlobal` in a U8 test (NFR5.25);
    - a U8 test other than `harness.ts` and `disk-files.test.ts` importing `diskFiles` or calling `writeFile`, `rename`, `rm` or `mkdir` (NFR10.31).
  - The scan skips `source-scan.test.ts` itself. One case passes a banned string under the name `tests/linkedin/other.test.ts` and expects it reported.
- [x] `privacy.test.ts`:
  - Happy path: the full fixture's checklist and `snapshotJson` hold no sentinel, `@`, `(at)`, `mailto:` or `location` (BR6.3, NFR6.15).
  - Edge case: when the committed `out/linkedin.md` and `out/linkedin-published.json` exist, they hold no `@`, `(at)`, `mailto:`, or the address `loadBrandData` returns, in its stored or plain form. The plain form is worked out at run time and never written in the test source.

## Step 20: Produce the checklist to commit (BR7.1, BR7.3, NFR10.26)

- [x] Run `bun run linkedin`. It prints the 19 `linkedin: warning:` lines of the functional spec's example, in order, then `linkedin: wrote out/linkedin.md (19 warning(s))`.
- [x] Check `out/linkedin.md`:
  - It has the template's layout with `Last marked published: never` and every section `- new`.
  - The headline fence holds today's `identityLine` draft exactly as stored in `src/data/brand.yaml`, at `105 / 220`. U8 does not rewrite it (Assumption 4).
  - The experience sections are written in full.
  - Featured lists the site draft only.
  - It holds no `@`, `(at)` or `mailto:`.
- [x] Run `bun run linkedin:check`. It exits 0 with `linkedin:check: out/linkedin.md is up to date (19 warning(s))`.
- [x] `out/linkedin-published.json` is not created. `bun run linkedin:published` is not run here: it would refuse, and the one refusal on the real data is a Build and Test observation (NFR11.11).
- [x] Nothing is committed. `out/linkedin.md` stays in the working tree for Oskari to commit with the U8 Bolt (Resolved contradiction 2).

## Step 21: Full check (NFR10.26, NFR10.30, NFR10.32)

- [x] Run `bun run check`. Everything passes:
  - `writing:check` prints its warnings;
  - `profile:check` prints `out/github is up to date (13 warning(s))`;
  - `linkedin:check` prints its passed line with 19 warnings;
  - type check, ESLint and Prettier pass;
  - tests pass with at least 80% lines globally, in `src/lib/linkedin/**`, `scripts/linkedin/**` and `src/lib/text/**`, with the U5 and U7 floors kept;
  - `build` and `verify:built` pass as before.
- [x] If a floor is missed, add tests or move logic into `src/lib/linkedin/`. Never add an exclusion or lower a floor.
- [x] Confirm with `git status` that `.gitignore`, `docs/superpowers/specs/2026-12-13-personal-site-design.md`, `src/data/brand.yaml`, `bun.lock`, `check.yml`, `vercel.json` and `.prettierignore` have no U8 change.

## Step 22: Records

- [x] `code-summary.md` in `<R>/construction/u8-linkedin-checklist/code-generation/`:
  - a `**Developer:**` line;
  - the files created and changed;
  - the test count and coverage per folder;
  - the added reason `fields must be an object of texts`;
  - the reminder that `out/linkedin.md` is committed with any brand data, featured-writing or snapshot change;
  - the Build and Test hand-offs: the three command timings, the `check.yml` run time, the offline run, the one real-data refusal, and smoke items 3 and 4.
- [x] `source-manifest.json`: every created or changed source, test, fixture and config file, plus `out/linkedin.md`.
- [x] `traceability.json`:
  - run `bun .claude/tools/aidlc.ts engine sensor-traceability --stage code-generation --output-path aidlc/spaces/default/intents/261213-personal-site/construction/u8-linkedin-checklist/code-generation/traceability.json --write-upstream`;
  - then run it again without `--write-upstream` and confirm it reports no gap.
- [x] `memory.md`, under Deviations, with timestamps: each resolution below that was applied.

## Resolved contradictions

1. **Step order against the Testing Contract's ordering.**
   - The caller's build order puts all library and script code first (Steps 2 to 12), then configuration (Steps 13 to 15), then the tests (Steps 16 to 19).
   - The Testing Contract's test-after ordering asks for each layer's tests before the next layer.
   - **Resolution:** follow the caller's order, which the stage lets the developer adapt "without changing the methodology". It stays test-after: no test is written before its code.
   - Mitigations:
     - Step 1 keeps its own test-after cycle, so U7 is proven green before U8 code starts.
     - The fences and floors (Steps 13 to 14) exist before the first U8 test runs.
     - Steps 17 and 18 write and run tests file by file in layer order (library before ports and scripts), so a library failure is fixed before any script test is written.
   - If the reviewer wants strict per-layer interleaving, Step 17's sub-steps move to directly after Step 8 with no other change.
2. **"Commit `out/linkedin.md`".** `cicd-pipeline.md` says Code Generation runs `bun run linkedin` and commits the result, and the caller's brief says "render and commit". The limits say nothing is committed. **Resolution:** Step 20 renders the file and leaves it in the working tree. Oskari commits it with the Bolt, which still satisfies `linkedin:check` (a missing file is stale, a present uncommitted file is not).
3. **The `writing/full/` fixture.**
   - `logical-components.md` gives it "one featured guide and one ordinary note".
   - BR1.6's test needs two featured pieces (one guide, one note, different dates).
   - U4's loader refuses a guide set that misses a Work anchor.
   - **Resolution:** `writing/full/` holds both method guides and two notes, with one guide and one note featured on different dates. `writing/none-featured/` and `writing/featured-draft/` also hold both guides.
4. **The `brand-today.yaml` fixture.**
   - `security-design.md` and `security-requirements.md` NFR11.11 call it "a copy of today's all-drafts brand data".
   - Today's `identityLine` draft names a different job title than Oskari's (Software Engineer), and fixtures must never hold that wording.
   - **Resolution:** the fixture keeps every draft path and `1900-01` date, so all 19 problems and their order are unchanged. Its `identityLine` is `'TODO: identity line'`, its email `someone(at)example.test`, and it has no photo, as U7's copy does. `linkedin-today.md` therefore shows `19 / 220` for the headline instead of the example's `105 / 220`. The real `out/linkedin.md` (Step 20) still renders `brand.yaml` as stored.
5. **The ban list of the `src/lib/text/**` block.** Functional-spec Module layout step 3 says it "uses `githubLibraryGlobals`". `logical-components.md` gives it `pureGlobals('src/lib/text')`, with a folder-specific message and the same names. **Resolution:** follow `logical-components.md`, the later stage. `githubLibraryGlobals` keeps its exact text, so U7's block and tests do not change.
6. **The `scripts/linkedin/**` fence.** Module layout step 5 lists banned modules and imports. `logical-components.md` makes it an allow-list plus the same `paths` and globals, and adds environment selectors. **Resolution:** follow `logical-components.md`. It refuses everything step 5 refuses, and more.
7. **The added reason `fields must be an object of texts`.** `security-design.md` Assumption 1 says Code Generation adds it "to `copy.ts` and to the Messages list". This stage writes application code and its own record, not earlier stage documents. **Resolution:** add it to `copy.ts`, test it in `copy.test.ts` and `snapshot.test.ts`, and record it in `code-summary.md`. `functional-spec.md` is not edited.
8. **ChecklistField's `changed` attribute.** `entities.md` makes `changed` a required attribute of ChecklistField. `logical-components.md`'s `ChecklistField` interface has no `changed`, and `compare()` returns a separate `marks` map. **Resolution:** keep both signatures. `render.ts` returns `RenderedField = ChecklistField & { changed: Mark }`, so the RenderResult U9 reads has the entity's shape.
9. **Featured titles.** The template lists `1. Site` and `2. <featured piece title>`, but `renderChecklist`'s input in `logical-components.md` carries no titles. **Resolution:** `renderChecklist` takes one more input, `featuredLabels`, built in `render.ts` from `featured()`. No entity or data-model element is added.
10. **"OVER LIMIT by" in `limits.ts`.** `figure()` in `limits.ts` writes ` OVER LIMIT by <N>`, but NFR7.7 and logical-components review fix 5 keep fixed text in `copy.ts`, apart from `limits.ts`'s notes. **Resolution:** `figure()` takes the words from `copy.overLimitMark(n)`, and `copy.test.ts` scans for the phrase elsewhere.
11. **`process.env` in `env.test.ts`.** U7's rule says no test changes the ambient `process.env`, and `security-design.md` asks `env.test.ts` to assign `process.env = {}`. **Resolution:** U7's rule covers U7's tests. `env.test.ts` saves `process.env` and restores it in `finally`, and Vitest isolates test files, so no other file sees the change.
12. **"Two injected clocks" for BR1.7.** BR1.7's test names two clocks, `render()` takes none, and TS-U8-5 rejects fake timers. **Resolution:** follow `security-design.md`. The determinism test sets Vitest's fake system time to two dates, because that is the only clock a clock-free function could read by accident. TS-U8-5's rejection is about `markedAt`, which uses the injected `clock` argument.
13. **Piece paths in problems.** The functional spec shows repository paths. U4's loader builds `file` relative to `process.cwd()`, so fixture runs name `tests/fixtures/linkedin/writing/featured-draft/src/content/...`. **Resolution:** keep U4's loader, and let tests expect the cwd-relative path, as U7 did (u7 contradiction 8).
14. **The lint samples for NFR5.27.** `security-requirements.md` samples `../../scripts/github/api.ts` from the library, and `security-design.md` samples `../github/api.ts` from the scripts. **Resolution:** test both, in their own folders (Step 19).

## Requirement coverage

| Requirement | Rules and NFRs | Plan steps | Code | Tests |
|---|---|---|---|---|
| FR1.2 (checklist side) | BR1.2 to BR1.5, BR7.3 | 3, 5, 6, 11, 15 | `fields.ts`, `changes.ts`, `problems.ts`, `scripts/linkedin/render.ts` | `fields.test.ts`, `changes.test.ts` (currentRole change gives `changed (title)`), `render-script.test.ts` |
| FR8.1 | BR1.1 to BR1.7, BR2.1 to BR2.3, BR7.1 to BR7.5 | 2, 3, 7, 8, 11, 15, 20 | `limits.ts`, `fields.ts`, `markdown.ts`, `render.ts`, `scripts/linkedin/render.ts`, `package.json` | `limits.test.ts`, `fields.test.ts`, `markdown.test.ts`, `render.test.ts`, `render-script.test.ts`, `config.test.ts` |
| FR8.2 | BR2.4, BR5.2 | 2, 6, 11, 12 | `limits.ts`, `problems.ts`, both scripts | `limits.test.ts`, `problems.test.ts`, `render-script.test.ts` (exit 0 with a warning), `published-script.test.ts` (refusal) |
| FR8.3 | BR1.5, BR4.1 to BR4.5, BR6.2 | 2, 5, 7 | `changes.ts`, `markdown.ts`, `copy.ts` | `changes.test.ts`, `markdown.test.ts` |
| FR8.4 | BR3.1 to BR3.3, BR4.4, BR5.1 to BR5.4 | 4, 5, 10, 12 | `snapshot.ts`, `changes.ts`, `sources.ts`, `published.ts` | `snapshot.test.ts`, `changes.test.ts`, `published-script.test.ts`, `broken-snapshot.test.ts` |
| FR6.3, NFR6 | BR6.3, NFR6.15, NFR6.16, NFR6.17 | 2, 3, 7, 19 | `fields.ts`, `copy.ts`, `markdown.ts` | `privacy.test.ts`, `source-scan.test.ts`, `markdown.test.ts`, `render.test.ts` |
| NFR11 | BR3.3 to BR3.5, NFR11.11 to NFR11.18 | 4, 9, 12 | `snapshot.ts`, `files.ts`, `published.ts` | `snapshot.test.ts`, `disk-files.test.ts`, `published-script.test.ts`, `broken-snapshot.test.ts` |
| NFR5.25, NFR5.27 | BR7.1, TS-U8-1, TS-U8-4 | 1, 13 | `eslint.config.ts`, `src/lib/text/markdown.ts` | `lint.test.ts`, `source-scan.test.ts` (`stubGlobal`) |
| NFR5.26 | | 13 | `eslint.config.ts` (environment selectors) | `lint.test.ts`, `source-scan.test.ts`, `env.test.ts` |
| NFR7.7 | BR2.1, BR6.2 | 2 | `copy.ts`, `limits.ts` | `copy.test.ts`, `limits.test.ts` |
| NFR8.8 | BR1.1, BR7.1 | 10, 13 | `sources.ts` (`SourceLoaders`) | `sources.test.ts`, `lint.test.ts` |
| NFR9.2, NFR10.27 | | 8, 21 | `render.ts` | `render.test.ts` (under 1,000 ms); command and `check.yml` timings at Build and Test |
| NFR10.24 | BR1.7, BR2.3, BR3.4, TS-U8-2 | 2, 4, 8 | `limits.ts`, `snapshot.ts`, `render.ts` | `render.test.ts`, `source-scan.test.ts` |
| NFR10.25 | BR5.3, BR7.3 | 4, 8, 11, 12 | `render.ts` (`normaliseNewlines`, `isStale`) | `render-script.test.ts`, `published-script.test.ts`, `snapshot.test.ts` |
| NFR10.26 | BR7.3, TS-U8-6 | 11, 15, 20 | `package.json`, `scripts/linkedin/render.ts` | `config.test.ts`, `render-script.test.ts` |
| NFR10.28 | BR1.7 | 11, 12, 13 | both scripts (`main()`, `import.meta.main`) | `lint.test.ts`, `render-script.test.ts`, `published-script.test.ts` |
| NFR10.29 | BR5.1, TS-U8-5 | 12 | `published.ts` (`localDate`, `defaultDeps`) | `published-script.test.ts`, `source-scan.test.ts` |
| NFR10.30 | | 14, 21 | `vitest.config.ts` | `config.test.ts`; the floors in `bun run test` |
| NFR10.31 | | 16, 19 | `tests/linkedin/memory-files.ts`, `harness.ts` | `source-scan.test.ts`; offline run at Build and Test |
| NFR10.32 | TS-U8-4 | 1, 21 | `src/lib/text/markdown.ts`, `src/lib/github/markdown.ts` | `tests/text/markdown.test.ts`, `tests/github/*`, `profile:check` |
| NFR13.5 | BR2.2, BR2.3, BR1.7 | 2, 8 | `limits.ts`, `render.ts` | `limits.test.ts`, `render.test.ts` |

| Rule group | Steps | Tests |
|---|---|---|
| BR1.1 to BR1.7 | 3, 7, 8 | `fields.test.ts`, `render.test.ts`, `markdown.test.ts` |
| BR2.1 to BR2.4 | 2, 3, 6 | `limits.test.ts`, `problems.test.ts`, `render-script.test.ts` |
| BR3.1 to BR3.5 | 4, 10 | `snapshot.test.ts`, `broken-snapshot.test.ts` (BR3.5: only the `version must be 1` case until a version 2 exists) |
| BR4.1 to BR4.5 | 5, 7 | `changes.test.ts`, `markdown.test.ts` |
| BR5.1 to BR5.4 | 12 | `published-script.test.ts` |
| BR6.1 to BR6.3 | 2, 3, 6, 7 | `problems.test.ts`, `markdown.test.ts`, `privacy.test.ts` |
| BR7.1 to BR7.5 | 7, 11, 12, 13, 15 | `render-script.test.ts`, `published-script.test.ts`, `markdown.test.ts`, `lint.test.ts`, `config.test.ts` |

## Sources

- `construction/u8-linkedin-checklist/functional-design/functional-spec.md`, `rules.md`, `entities.md`, `functional-design-questions.md`, including both "Review fixes" sections.
- `construction/u8-linkedin-checklist/nfr-requirements/security-requirements.md` (and review fixes R-01 to R-06), `tech-stack-decisions.md`.
- `construction/u8-linkedin-checklist/nfr-design/security-design.md`, `logical-components.md` (and review fixes 1 to 6).
- `construction/u8-linkedin-checklist/infrastructure-design/cicd-pipeline.md` (and its review fixes).
- `inception/units-generation/unit-of-work.md` (U8); `inception/requirements-analysis/requirements.md` (FR1.2, FR6.3, FR8.1 to FR8.4 and the FR8.1 note, NFR6, NFR8, NFR11).
- U7's `code-generation/code-generation-plan.md` (format; contradictions 8 and 9) and `unit-test-instructions.md`.
- `.claude/aidlc-common/stages/construction/code-generation.md` Steps 1 and 2.
- Code read:
  - config: `package.json`, `eslint.config.ts`, `vitest.config.ts`, `.prettierignore`, `.gitignore`;
  - test setup and U7 tests: `tests/setup/no-network.ts`, `tests/github/markdown.test.ts`, `tests/github/lint.test.ts`, `tests/github/fixtures.ts`, `tests/fixtures/github/brand-today.yaml`, `tests/fixtures/github/writing/`;
  - library code: `src/lib/github/markdown.ts`, `src/lib/brand/schema.ts`, `load.ts`, `drafts.ts`, `src/lib/writing/order.ts`, `paths.ts`, `load.ts`, `types.ts`;
  - scripts and integrations: `scripts/github/render.ts`, `scripts/github/sources.ts`, `src/integrations/shown-numbers.ts`, `scripts/receipts/run.ts`;
  - content and data: `src/data/brand.yaml`, `src/content/guides/`, `src/content/notes/` (no piece is featured; all are drafts).

## Assumptions & Open Questions

1. **The over-limit message for Headline and About.**
   - The message pattern is `<section> <part> is over LinkedIn's limit: …`.
   - For an experience field, `<section> <part>` is `Experience: <organisation> title` or `… description`.
   - For Headline and About, which have one part, it is the section alone, for example `Headline is over LinkedIn's limit: 230 / 220 (OVER LIMIT by 10)`.
2. **The refusal's problem lines.**
   - After `linkedin: refusing to mark published: <n> problem(s)`, each problem is printed as `linkedin: <problem>`, not as a warning, so every printed line starts with fixed text.
   - The last line is exactly `Nothing written.`, as the "Messages" table and BR5.2 write it.
   - All refusal lines go to standard error.
3. **"Nothing changed" in the changes block** is a plain line, not a `- ` list item, as the template's "(or the single line: Nothing changed)" says.
4. **The real checklist renders today's drafts as they are.** `out/linkedin.md` (Step 20) shows the current `identityLine` draft from `src/data/brand.yaml`, which is not edited. Rewriting that draft around Oskari's title, Software Engineer, is the U2 content and U9 review hand-off. The next `bun run linkedin` after that edit shows the headline as changed.
5. **Fixture reuse.** U8 keeps its own brand fixtures under `tests/fixtures/linkedin/` rather than reading U7's, so a U7 fixture edit never breaks U8. The one shared fixture is U4's `tests/fixtures/writing/broken`, used for the writing-loader failure.
6. **Open question for Build and Test:** whether Vitest fails a unit-scoped coverage run when the U5 and U7 per-folder floors match no file in it. See `unit-test-instructions.md`. The authoritative floor check is the full `bun run test`.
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
