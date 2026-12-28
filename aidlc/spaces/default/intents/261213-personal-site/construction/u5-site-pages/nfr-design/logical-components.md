Builds on: `performance-design.md` and `security-design.md` (this folder), `construction/u5-site-pages/nfr-requirements/` (`performance-requirements.md`, `security-requirements.md`, `tech-stack-decisions.md` with TS-14 to TS-19 and its "Review fixes"), `functional-design/` (`functional-spec.md` W1 to W5, "Change to U3's proof code", "Derived views", "Review fixes"; `frontend-components.md`; `rules.md`), U4's `construction/u4-writing/nfr-design/logical-components.md` (format), and the code: `src/lib/receipts/proof.ts`, `schema.ts`, `link.ts`, `src/lib/writing/build.ts`, `order.ts`, `src/lib/brand/load.ts`, `src/pages/index.astro`, `src/layouts/BaseLayout.astro`, `src/components/ReceiptCard.astro`, `scripts/verify-built.ts`, `astro.config.ts`, `vercel.json`, `vitest.config.ts`, `eslint.config.ts`, `package.json`.

# Logical components: u5-site-pages

Everything runs at build time or in the check command. Nothing runs when a reader visits. Code is split three ways:

- **Pure TypeScript** holds the logic: views, checks and resolvers. All of it is unit-tested.
- **Thin glue** joins the logic to Astro: a site-data loader and an integration hook. Each glue file is kept short.
- **`.astro` markup** only draws what a view returns.

## Placement rules

These keep the logic testable and the dependencies one-way:

1. **`.astro` files hold no logic.** Front matter calls `getSiteData()` and view functions and passes their results as props. Markup uses only `map`, `&&` and ternaries on view fields. Any rule with a condition lives in a view function.
2. **`src/lib/receipts/` never imports `src/lib/site/`.** U3's proof code stays usable by U9 without the site. A lint rule enforces it.
3. **Only glue files import `astro:*` modules.** Those are `src/lib/writing/build.ts` (U4), `src/lib/site/data.ts` and `src/integrations/shown-numbers.ts`. Everything they call is importable in Vitest.
4. **`scripts/verify/` never imports Astro or page code.** It imports only pure helpers: `pageId` from `src/lib/site/page-id.ts`, the ShownNumber types, `REPO_URL`, and the brand loader for the email and identity line.

- **Chosen: the shown-number resolver goes in U3's folder (`src/lib/receipts/shown.ts`) and the collector in the site's (`src/lib/site/shown.ts`).** The functional spec puts `ShownSource` and `resolveShownSource` beside `proof.ts`, and `shownNumberWarnings` needs the resolver. If the resolver lived in `src/lib/site/`, U3's code would import site code.
- **Rejected: both in `src/lib/site/shown.ts`, as the brief's wording grouped them.** That makes `proof.ts` depend on the site library and breaks rule 2.

## Component inventory

### Site library: `src/lib/site/`

| Component | File | Responsibility | Inputs | Outputs | Failure behaviour | Tests |
|---|---|---|---|---|---|---|
| Site data (glue) | `data.ts` | W1: memoised `getSiteData()`. It calls U2 `loadBrandData`, U4 `getWriting`, U3 `loadReceiptsExport`, `currentDigest`, `resolveBuildCommit` and `loadStepLines`, then hands everything to `assembleSiteData`. It prints warnings once and registers the proof context on the collector. At most about 40 lines | the loaders | `Promise<SiteData>` | rethrows the loaders' fatal errors; throws `SiteError` from `assembleSiteData` | covered by the real-content and fixture-build tests; not unit-tested, because it imports `astro:content` through `getWriting` |
| Site data (pure) | `assemble.ts` | Builds `SiteData` from loaded parts. Runs the guide and slug checks, step-line warnings, the staleness line and the claim-level proof warnings. Builds the lookup indexes (step, loop, findings and agents by step key) | brand, writing, export, step lines, current digest, commit | `{ data: SiteData; warnings: string[] }` | throws one `SiteError` listing every fatal problem (BR1.3, BR3.1, BR3.2) | `tests/site/assemble.test.ts`: happy path, one fatal of each kind, several fatals in one message |
| Guide check | `guide-check.ts` | W3: BR3.1, BR3.2, BR1.3 (`index` slug) | guides, notes, export | `SiteProblem[]` (fatal) | never throws | `tests/site/guide-check.test.ts`: approved step passes; not in export, no loop, wrong exit, no agent data and `index` slug each fail; problems from several guides are collected |
| Shown numbers | `shown.ts` | `shown(page, source, label)`: resolve, link, record. Also `beginPage(page)` (clears that page's list, so dev reloads do not grow it), `collected()`, `resetCollector()`, `setProofContext()`. The collector lives on `globalThis[Symbol.for('brand.shownNumbers')]`, created on first use (TS-17) | export, commit, a `ShownSource`, a label | `ShownNumber \| undefined` (undefined when the source does not resolve; the number is not drawn) | never throws. An unresolved source goes on the collector's separate `unresolved` list, not into `numbers`. `astro:build:done` prints it as an `untraceable-number` warning (FR2.3). Because it is never in the written list, `verify:built`'s `shown-list` check does not fail on a number that was never drawn | `tests/site/shown.test.ts`: each source kind; unresolved source; two module instances see one collector (two dynamic imports with a cache-busting query) |
| Page id | `page-id.ts` | `pageId(pathOrDistFile)`: `/work/`, `/work` and `work/index.html` all map to `/work`; `index.html` maps to `/`; `404.html` maps to `/404` | a path | a string | never throws | `tests/site/page-id.test.ts` |
| Step lines | `step-lines.ts` | BR4.1, BR4.2: `stepLinesSchema` (strict Zod: `story: string[]`, `units: Record<slug, string>`, `lines: Record<stepKey, string>`, each line single-line and at most 100 characters); `loadStepLines(path)` reads the file, missing means empty; `stepLineWarnings(lines, timeline)` | file text, timeline | `StepLines`, warnings | `SiteError` naming the file and the field path on a parse or schema failure; never guesses | `tests/site/step-lines.test.ts`: valid file; missing file; bad YAML; unknown key; a two-line value; a 101-character line; unknown step key and `TODO:` line warnings |
| Views | `views/home.ts`, `views/guides.ts`, `views/worked-step.ts`, `views/agents.ts`, `views/loop.ts`, `views/timeline.ts`, `views/findings.ts`, `views/counted-on.ts` | The "Derived views" table: `CardView`, `MethodCardView`, `LatestItem`, `GuideListView`, `WorkedStepView`, `AgentSummary`, `ContextSummary`, `AgentLine`, `LoopRow`, the running totals, `TimelineGroup`, `TimelineStepView`, `FindingRow`, `CountedOn`; BR2.6, BR3.3 to BR3.5, BR4.2 to BR4.7, BR5.1 to BR5.3 | `SiteData`, page id | plain view objects, every count a `ShownNumber` | pure; missing data gives an empty section plus a warning (BR4.7, BR5.2, BR3.4), never a throw | `tests/site/views/*.test.ts` over `tests/fixtures/data/receipts-valid.json` and a small site fixture: happy path and at least two edge cases each (empty export section, reopened step, 0 findings, waiting step, no guides) |
| Text helpers | `first-sentence.ts`, `names.ts` | BR4.4 first sentence (quotes and brackets do not end it); display names (`aidlc-` and `-agent` dropped); unit names from the slug (BR4.3) | strings | strings | pure | `tests/site/first-sentence.test.ts`, `names.test.ts`: the functional spec's edge cases (quoted text, no sentence end, whitespace runs) |
| Fixed copy | `copy.ts` | Every fixed sentence: the outcome note, the honest line, the glosses, the Home hero fallback, "No notes yet.", Page not found text | none | string constants and small template functions | none | `tests/site/copy.test.ts`: the outcome note matches BR3.5 word for word; no AI-DLC term in the general-facing strings (U4's term list) |
| Code region plugin | `rehype-code-region.ts` | Wraps each `pre` as a region: `tabindex="0"`, `role="region"`, `aria-label="Code example"` plus the language (CodeBlock) | hast tree | the same tree, changed in place | pure; a `pre` without `code` is left alone | `tests/site/rehype-code-region.test.ts`: with language, without language, no `pre` |

### U3 proof extension: `src/lib/receipts/`

| Component | File | Responsibility | Inputs | Outputs | Failure behaviour | Tests |
|---|---|---|---|---|---|---|
| Shown sources | `shown.ts` (new) | The `ShownSource` union (W4 table), `sourceKey(source)` for the canonical key, `resolveShownSource(exported, source)` | export, source | `{ value, path, folder } \| undefined` | pure, never throws | `tests/lib/shown-source.test.ts`: per source kind, a match plus an unresolvable key; the record-folder fallback |
| Proof rules | `proof.ts` (extended) | `ShownNumber` gains optional `source?` and `label?`. New `shownNumberWarnings({ shown, receipts, commit, exported? })`. `ProofInput` gains optional `exported`. `proofWarnings` delegates its number checks to `shownNumberWarnings` | as today, plus `exported` | `ProofWarning[]` | pure, never throws; a sourced number with no export warns | the unchanged `tests/lib/proof.test.ts` and `state.test.ts`, plus `tests/lib/proof-sourced.test.ts`: match, wrong value, wrong link and unresolvable for each source kind, and the no-export case |

```ts
// The shape only; the full union follows the functional spec's W4 table.
export type ShownSource =
  | { kind: 'receipt'; key: string }
  | { kind: 'loopTotals'; name: string }
  | { kind: 'step'; stepKey: string; measure: 'decisions' | 'reviews' | 'findings' | 'settled' | 'unsettled' }
  | { kind: 'group'; phase: string; unit?: string; measure: 'steps' | 'decisions' | 'findings' | 'settled' | 'reviews' }
  | { kind: 'findings'; measure: 'total' | 'settled' | 'unsettled' }
  | { kind: 'loopExits'; exit: string }
  | { kind: 'agent'; role: string; agent: string }
  | { kind: 'context'; label: string };
```

### Integration: `src/integrations/shown-numbers.ts`

| Responsibility | Inputs | Outputs | Failure behaviour | Tests |
|---|---|---|---|---|
| `shownNumbers()` Astro integration (TS-17), added to `integrations` in `astro.config.ts`. `astro:build:start` resets the collector. `astro:build:done` runs `shownNumberWarnings` over the complete list, grouped by page, adds one `untraceable-number` warning per `unresolved` entry, prints each warning, then writes `{ builtAt, commit, numbers }` sorted by page and key to `.astro/shown-numbers.json` through `<file>.tmp` and a rename. The pure parts, `checkCollected(collector)` and `writeShownNumbers(path, payload, fs)`, are exported | the collector and its registered proof context | the file and the warning lines | a write or rename error throws, so the build fails naming the path (BR2.4); warnings never fail | `tests/site/shown-numbers-integration.test.ts` calls the hooks with fake arguments and a temporary directory (write, a failed write, sorting). `tests/site/fixture-build.test.ts` runs `astro build` as a child process on `tests/fixtures/site-build/` (two pages) and asserts the file holds both pages' numbers, which proves the single-process collector |

- **Chosen: run the per-number proof check once, in `astro:build:done`, over the complete list.** It sees every number, including any U6's slot components create while rendering, after the page's front matter has run. It also prints the warnings in one block, sorted by page.
- **Rejected: run the check in each page's front matter (the functional spec's W1 step 3 wording).** That misses numbers created later in the same page's render, and its output depends on page render order. The outcome the spec asks for is kept: the same warnings, the same codes, and never a build failure.

### Built-page check: `scripts/verify/` and `scripts/verify-built.ts`

`scripts/verify-built.ts` stays the entry point (`bun run verify:built`). It lists `dist/`, reads `.astro/shown-numbers.json`, parses each page once into a `PageDoc { page, file, html, tree }`, runs every check, prints every problem and exits 1 if there are any. The current regex functions move into `raw.ts`. `verify-built.ts` re-exports `verifyPage`, `normaliseForEmail`, `isTracked` and `trackedFiles`, so U1's test imports still resolve. The homepage-only `data-testid="receipt-link"` test cases move to the every-page `record-link` check, as functional spec W5 step 3 requires.

Each check is a pure function, `(doc: PageDoc, ctx: VerifyContext) => Problem[]` or `(site: SiteFiles, ctx) => Problem[]`, where `Problem` is `{ page, check, message }`.

| Module | Checks | Requirement | Tests (`tests/verify/`, HTML and CSS fixtures under `tests/fixtures/built-site/`) |
|---|---|---|---|
| `page.ts` | loads and parses pages with `ultrahtml`; `SiteFiles` (every file with its size) | TS-15 | a page that does not parse is reported, not thrown |
| `raw.ts` | `script`, `style`, `email`, `mailto` | NFR10.16, NFR6.9 | U1's existing cases, kept |
| `a11y.ts` | A1, A2, A3, A7, A11, A13, A17, A18, A20 (static part), A21, A22, A23, `viewport`, `home-h1` | NFR2.3, NFR4.1, BR6.1 | one passing page; per item, at least two failing fixtures |
| `links.ts` | `offsite`, `target`, `http-link` | NFR6.7, NFR6.10 | each resource attribute; protocol-relative URL; an off-site anchor allowed |
| `record-links.ts` | `record-link`, `commit-link` | NFR8.6, BR2.5 | existing, missing, `..`, untracked in CI and locally, no `.git`, wrong commit |
| `shown.ts` | `shown-list` | NFR13.3, BR2.5 | agree; missing file; stale `builtAt`; page-only number; list-only number; value or href differ |
| `budgets.ts` | `html-size`, `css-size`, `no-js`, `page-total` | NFR1.3, NFR1.6 | at, under and one byte over each limit; a page with two stylesheets |
| `assets.ts` | `font`, `photo` | NFR1.4, NFR1.5 | two fonts; oversize font; a missing preload; preload and `@font-face` URLs differ; an oversize or JPEG photo; a missing `width` |
| `css.ts` | `css-motion`, `css-look`, `css-offsite`, `touch-target` | NFR3.1, NFR12.1, NFR6.7, NFR4.2 | each banned property; a comment containing a banned word is not a failure; the minified `min-height:44px` form passes |
| `not-found.ts` | `404` | BR1.8 | present with both links; missing; one link missing |
| `contrast.ts` | `parseTokens(css)` and `contrastRatio(a, b)`; used by the Vitest contrast test, not by `verify:built` | NFR2.4, TS-16 | black on white is 21:1; a non-hex token is an error; a missing token is an error |
| `report.ts` | formats `<page>: <check>: <message>`, sorted by page then check; the summary lines | NFR10.15 | a `dist/` fixture with several broken pages lists every problem |

- **Chosen: `scripts/verify/`.** TS-15 names that folder. The checks belong to the check command, not to the site, and `scripts/**/*.ts` is already inside the coverage `include`.
- **Rejected: `src/lib/verify/`.** That would put check-command code beside site code that Astro may bundle, and it blurs which code ships.

### Styles

| File | Responsibility | Checked by |
|---|---|---|
| `src/styles/tokens.css` | colour roles (light in `:root`, dark in `prefers-color-scheme: dark`), spacing and type tokens; colours as six-digit hex only | `tests/site/contrast.test.ts` (A8, A9, A25 pairs, both modes) |
| `src/styles/site.css` | imports tokens; the one `@font-face`; base, layout, header (`.site-nav a { min-height: 44px }`), footer, skip link, tables, code regions, focus `outline` | `css-size`, `css-motion`, `css-look`, `css-offsite`, `touch-target`, `font` |
| scoped `<style>` in components | component-only rules, compiled to linked CSS | the same CSS checks on every chunk |

### Components and pages: `src/components/`, `src/layouts/`, `src/pages/`

All markup only. Props come from views. None of these load data, except that page front matter calls `getSiteData()`.

| Component | Inputs (props) |
|---|---|
| `layouts/BaseLayout.astro` | `title`, `description`, `current`, `noindex`; imports `site.css` and the font `?url` for the preload |
| `SkipLink`, `SiteHeader`, `SiteFooter`, `ContactLine` | `current`; brand profile and links (draft links as text) |
| `ShownCount` | `number: ShownNumber`, optional `text`; renders `data-shown`, `aria-label "<value> <label>, source record"` |
| `ReceiptCard` (grows U1's) | `CardView` |
| `MethodCard`, `NoteListItem`, `GuideCard`, `CountedOn`, `OutcomeNote` | their view objects |
| `GuideLayout`, `NoteLayout`, `InThisBuildBlock`, `SourcesList`, `BackLink`, `GuideBackLink` | piece fields, `WorkedStepView` or agents block, sources |
| `AgentTable`, `LoopTable`, `TimelineStep`, `FindingRow` | `AgentSummary[]`, `ContextSummary[]`, `AgentLine[]`, `LoopRow[]`, `TimelineStepView`, `FindingRow` |
| `DiagramSlot` with `slots/registry.ts` | `name`, `variant`, slot data; the registry maps each of the seven slot names to `null` in U5 (U6 fills them) |
| `pages/index.astro`, `guides/index.astro`, `guides/[slug].astro` (`getStaticPaths` from `getWriting`), `work.astro`, `about.astro`, `404.astro` | `getSiteData()` and views |

`slots/registry.ts` is TypeScript and covered by `tests/site/slots.test.ts`: all seven names are present, and an unknown name is a type error.

### Data and config

| File | Owner | Notes |
|---|---|---|
| `src/data/step-lines.yaml` | Site (BR4.1) | hand-written; on the content review list |
| `astro.config.ts` | U1, changed | adds `integrations: [shownNumbers()]`, `markdown: { syntaxHighlight: false, rehypePlugins: [rehypeCodeRegion] }` |
| `vitest.config.ts` | U1, changed | adds per-folder line thresholds (see "Coverage") |
| `eslint.config.ts` | U1, changed | adds the `src/lib/receipts/**` rule against importing `../site/*` |
| `package.json` | U1, changed | `@fontsource-variable/source-sans-3` and `ultrahtml` (dev), exact versions (TS-14, TS-15) |
| `vercel.json` | U1, unchanged | pinned by `tests/site/headers.test.ts` |

### Guard tests

| Test | Fails on |
|---|---|
| `tests/site/source-guard.test.ts` | `client:`, `is:inline`, `define:vars`, `set:html`, `<script`, `style=` in `src/**/*.astro`; an `@fontsource` CSS import anywhere under `src/` |
| `tests/site/headers.test.ts` | any change to the CSP string or a missing security header in `vercel.json` |
| `tests/site/contrast.test.ts` | a token pair under its WCAG target in either mode |
| `tests/site/real-site.test.ts` | `assembleSiteData` on the real `src/data/` and `src/content/` has a fatal problem, or the Loops guide's worked step is not approved |

## Data flow

```mermaid
flowchart LR
  B[brand.yaml] --> SD[getSiteData]
  W[writing] --> SD
  E[receipts.json] --> SD
  SL[step-lines.yaml] --> SD
  SD --> AS[assembleSiteData: checks, indexes]
  AS --> V[views]
  V --> SH[shown: resolve and record]
  SH --> C[(globalThis collector)]
  V --> P[.astro pages and components]
  P --> D[dist/ pages and CSS]
  C --> I[build:done: proof check, write file]
  I --> F[.astro/shown-numbers.json]
  D --> VB[verify:built]
  F --> VB
  F --> U9[U9 launch check]
```

Text version: the four data files are loaded once into the site data, where the guide, slug and step-line checks run and the indexes are built. Each page asks the view functions for its parts. Every number goes through `shown()`, which records it on the build-wide collector. The pages render to `dist/`. When the build ends, the integration checks every recorded number against the export, prints any warnings, and writes the list to `.astro/shown-numbers.json`. `verify:built` then reads the built pages, the CSS and that list together. U9 reads the same list later.

## Failure behaviour

| Where | Failure | Outcome |
|---|---|---|
| Build | brand, writing or export loader fatal | the build stops with that loader's message (U2, U3, U4) |
| Build | guide check, `index` slug, bad `step-lines.yaml` | one `SiteError` listing every fatal problem with its file and field |
| Build | shown-numbers file write or rename fails | the build stops, naming the path |
| Build | untraceable number, stale export, missing receipt, missing step line, empty Work section | one `receipts:` or `site:` line each; the build carries on |
| Check | any `verify:built` check | every problem listed as `<page>: <check>: <message>`, then exit 1 |
| Check | `dist/index.html` or `.astro/shown-numbers.json` missing | one clear line ("run `bun run build` first") and exit 1 |
| Check | a page that `ultrahtml` cannot parse | reported as a problem for that page; the other pages are still checked |
| Test | CSP changed, contrast under target, a forbidden directive in source | that test fails |

Blast radius: every failure is a build-time or check-time failure, before merge. A broken build never reaches readers, because Vercel publishes only when `bun run check` passes (`vercel.json` `buildCommand`).

## Coverage

The team floor is 80% line coverage on new TypeScript (NFR10.14). It is kept as follows:

- **What is measured.** `vitest.config.ts` already measures `src/**/*.ts` and `scripts/**/*.ts`. U5 adds per-folder thresholds, so new code cannot hide behind U1 to U4's well-covered files: `'src/lib/site/**': { lines: 80 }`, `'scripts/verify/**': { lines: 80 }`, `'src/integrations/**': { lines: 80 }`, plus the existing global `lines: 80`. `src/lib/receipts/shown.ts` and the extended `proof.ts` fall under the global floor and are tested to the same standard.
- **Excluded by construction.** `.astro` files (pages, layouts, components) are not in the coverage `include`. They are covered by the build itself, `verify:built`'s structural and accessibility checks, the fixture build, and the smoke check chosen in Build and Test. Placement rule 1 keeps logic out of them, so excluding them costs no logic coverage.
- **Glue is small and named.** `src/lib/site/data.ts` stays measured, not excluded, and is kept to about 40 lines of calls with no branching, so it cannot pull its folder under 80%. The integration's hook bodies are one-line calls into the exported pure functions, which the integration test calls directly. If `data.ts` alone drops `src/lib/site/**` under the floor, the fix is to move logic out of it into `assemble.ts`, never to exclude it.
- **Test shape.** Each module has the happy path and at least two error or edge cases (the "Tests" columns above). No test asserts only that a function ran.

## Review fixes (iteration 1, READY: 0 Critical, 1 Major, 6 Minor)

### Major: U1's `verify-built.ts` interface stays as it is

- **Kept exports.** `scripts/verify-built.ts` keeps every export it has today, with the same names and signatures:
  - `VerifyContext`
  - `isTracked`, `normaliseForEmail`
  - `verifyPage(html, context): string[]`
  - `verifyHtml(...)`, with its current parameters
  - `trackedFiles`
  - `verifyBuilt(distDir = 'dist', context?): Promise<string[]>`
- **New interface beside it.** The `scripts/verify/*` modules work on `Problem { page, check, message }`. A new `verifyBuiltProblems(distDir, context?): Promise<Problem[]>` runs them all. The old `verifyBuilt` and `verifyHtml` become thin wrappers that run the same checks and map each `Problem` to the string they print today, `<page>: <message>`. Every case in `tests/verify-built.test.ts` therefore passes unchanged. The one exception is U1's homepage-only receipt-link cases: they keep their inputs, and the every-page `record-link` check gives the same message for the homepage.
- **A missing shown-numbers file.** `VerifyContext` gains an optional `shownNumbersPath`. When it is left out, which is the case in U1's fixtures and `tests/verify-built.test.ts`, the `shown-list` check is skipped. The real command, `scripts/verify-built.ts main()`, always passes `.astro/shown-numbers.json`. There, a missing file, or one older than `dist/index.html`, is a failure. A test covers all three cases: skipped, missing, and stale.

### Minor fixes

- **Import direction lint.**
  - The "receipts never imports site" rule goes into the existing `no-restricted-imports` options for `src/lib/receipts/**`, in the same `paths` list as the network ban, so it no longer replaces that ban.
  - It adds `patterns: ['**/site/**', '**/lib/site', '**/lib/site/**']`, which also catch `../../lib/site` and alias paths.
  - A fixture test in `tests/lint-no-network.test.ts` lints one file that imports site code and expects the error, and checks that the network ban still fires.
- **Proof check at build end.**
  - The per-number proof check runs once, in `astro:build:done`, and the functional spec now says so. The change is appended to `functional-spec.md` for W1 step 3, W4 and BR2.2.
  - Homepage receipt warnings still come from `proofWarnings` during page rendering, so U3's tests and the build line don't change.
  - Under `astro dev`, the per-number warnings are not shown; the homepage receipt warnings still are.
- **Font address.**
  - The font file is copied into `src/assets/fonts/` by default and imported from there with `?url` for the preload. `site.css` uses the same relative `url()`.
  - The `font` check resolves both addresses against the page's URL before comparing them.
  - `css-offsite` and a new `data-url` scan refuse `data:` addresses in built CSS and HTML.
  - `astro.config.ts` sets `vite.build.assetsInlineLimit: 0`, so Vite never inlines a font or image under 4 KB.
- **Coverage.**
  - Vitest 5.1.2 glob thresholds hold the per-folder floors.
  - `src/lib/receipts/shown.ts` and `src/lib/receipts/proof.ts` get per-file 80% line entries, so they can't drop below the floor unnoticed inside the global total.
- **Pinning.**
  - The two new packages are pinned exactly. `@fontsource-variable/source-sans-3` is installed at 5.3.2 if that version exists; otherwise the newest 5.x is pinned and the choice is recorded.
  - Existing dependencies keep their ranges. The lockfile is the pin for them.
  - `bun.lock` must be committed together with `package.json`, because `vercel.json` installs with `--frozen-lockfile`. This goes in the release notes for Oskari's first commit.
- **Work page size fallback.**
  1. Step 1 only trims wrapper markup and whitespace, so nothing shown on the page changes. It is not gated.
  2. Dropping the repeated step name from rows changes what the page shows, so it moves to step 2 and is decided with Oskari before it is done.
  3. If `/work` is still over 60 KB after both steps, the `html-size` check keeps failing. It is not silenced. Oskari then picks between raising the Work page's budget with a recorded reason and splitting the findings onto a page of their own.
