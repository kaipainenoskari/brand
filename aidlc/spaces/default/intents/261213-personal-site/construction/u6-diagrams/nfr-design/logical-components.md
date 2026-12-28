Builds on: `performance-design.md` and `security-design.md` (this folder), `construction/u6-diagrams/nfr-requirements/` (`performance-requirements.md`, `security-requirements.md` with its "Review fixes (iteration 1 ...)" section, `tech-stack-decisions.md` TS-U6-1 to TS-U6-7), `functional-design/` (`functional-spec.md` W1 to W7, "Change to U3's receipts code", "Change to U5's build checks", both "Review fixes" sections; `rules.md`; `frontend-components.md` "Pure modules", "Diagram view functions", hierarchy), U5's `nfr-design/logical-components.md` (format, placement rules), and the code: `src/lib/receipts/shown.ts`, `proof.ts`, `schema.ts`, `src/lib/site/shown.ts`, `src/lib/site/types.ts`, `src/lib/site/views/`, `src/components/slots/registry.ts`, `src/components/DiagramSlot.astro`, `src/pages/index.astro`, `src/styles/tokens.css`, `scripts/verify/` (`css.ts`, `raw.ts`, `shown.ts`, `budgets.ts`, `page.ts`, `types.ts`), `scripts/verify-built.ts`, `eslint.config.ts`, `vitest.config.ts`, `package.json`, `tests/site/slots.test.ts`, `tests/linkedin/lint.test.ts`.

# Logical components: u6-diagrams

Everything runs at build time or in the check command. Nothing runs when a reader visits. As in U5, code is split three ways:

- **Pure TypeScript** holds the logic: models, timing, layout, the stylesheet generator and the checks. All of it is unit-tested.
- **Thin glue** joins it to Astro: one endpoint and the view function's calls into the site data.
- **`.astro` markup** only draws what a layout function returns.

U6 adds no dependency (TS-U6-4), no environment variable, and no file outside `src/`, `scripts/verify/` and `tests/`. `vercel.json`, `astro.config.ts` and `package.json` do not change.

## Placement rules

1. **`src/lib/diagrams/` is pure.** It has no I/O, no clock, no globals and no site data. It imports only its own files, plus types from `src/lib/receipts/schema.ts`, and this is enforced by lint.
   - It does not import `ShownNumber` from `proof.ts`. A drawn number enters as the structural type `DrawnNumber { key: string; value: number }`, which every `ShownNumber` already satisfies.
   - This is one import narrower than TS-U6-5 allowed, and nothing needs more.
2. **`src/lib/site/views/diagrams.ts` is the only U6 code that reads `getSiteData()` or calls `shown()`** (BR1.1). It turns site data and U5's slot data into the pure library's models.
3. **`.astro` files hold no logic** (U5 rule 1). Front matter calls one view or layout function. Markup uses only `map`, `&&` and ternaries on part fields.
4. **No U6 component has a `<style>` block.** Styles live in `src/styles/diagrams.css`, under `.dg` and `.live` (`performance-design.md`, technique 1).
5. **`scripts/verify/` never imports Astro or page code** (U5 rule 4). `diagrams.ts` imports only `page.ts`, `css.ts`, `raw.ts` (`normaliseForEmail`), `types.ts`, and the constants `REPLAY_LIMIT`, `REPLAY_WARN` and `KINDS` from `src/lib/diagrams/replay-css.ts`.

## Dependency directions

```mermaid
flowchart LR
  RS[src/lib/receipts/schema.ts] -->|types| DL[src/lib/diagrams/]
  RSH[src/lib/receipts/shown.ts] --> SS[src/lib/site/shown.ts]
  SD[src/lib/site/data.ts] --> VD[src/lib/site/views/diagrams.ts]
  SS --> VD
  DL --> VD
  VD --> C[src/components/diagrams/*.astro]
  DL --> C
  C --> W[src/components/slots/*.astro wrappers]
  W --> F[src/components/slots/filled.ts]
  F --> DS[DiagramSlot.astro and index.astro]
  VD --> EP[src/pages/styles/loops-replay.css.ts]
  DL -->|constants| VF[scripts/verify/diagrams.ts]
```

Text version:

- The pure diagram library depends only on the receipts schema's types.
- The site's view function depends on the site data, the shown-numbers helper and the diagram library.
- The Astro components depend on the view function and the library.
- The slot wrappers depend on the components, and `filled.ts` depends on the wrappers. `DiagramSlot` and the home page read `filled.ts`.
- The replay endpoint depends on the view function.
- The built-page check reads only the library's size and kind constants.

Nothing points back. The receipts library never imports the diagram library: it is upstream and has no reason to. This is not fenced by lint, because a fence would mean editing three existing receipts blocks for a direction no code takes.

| From | May import | May not import | Enforced by |
|---|---|---|---|
| `src/lib/diagrams/**` | `./*.ts`; `../receipts/schema.ts` as types | `node:*`, `src/lib/site/**`, any value from `src/lib/receipts/**`, globals in `pureGlobals`, `import.meta`, dynamic import | ESLint block D1 |
| `src/lib/site/views/diagrams.ts` | `src/lib/diagrams/**`, `src/lib/site/**`, `src/lib/receipts/**` | `astro:*` (it receives `SiteData`; only `data.ts` is glue) | U5 rule 3, review |
| `src/components/diagrams/**`, `src/components/slots/**` | views, library, U5 components (`ShownCount`) | `set:html` (plus U5's source-guard list) | ESLint block D2; `tests/site/source-guard.test.ts` |
| `scripts/verify/diagrams.ts` | `scripts/verify/*`, `src/lib/diagrams/replay-css.ts` constants | Astro, `src/lib/site/**` | U5 rule 4, review |

## Component inventory

### Pure library: `src/lib/diagrams/`

| Module | Exports | Responsibility | Failure behaviour | Tests |
|---|---|---|---|---|
| `types.ts` | `DrawnNumber`, `LapShape`, `RingShape`, `PartKind` (`'light' \| 'pulse-round' \| 'pulse-exit' \| 'gold' \| 'counter'`), `BeatKind` (`'verify' \| 'problem' \| 'fix' \| 'exit'`), `Beat`, `ReplayTimeline`, `Breakpoint` (`'wide' \| 'phone'`), `Part`, `DiagramLayout`, `AgentGraphModel`, `ChartModel` | Shared shapes. `Part` is a positioned element: tag, local coordinates, classes, optional `num: DrawnNumber`, optional `p` (the `data-p` value), optional `beat` | types only, excluded from coverage | type-checked |
| `viewbox.ts` | `VIEWBOX` | Fixed viewBox per diagram, size and breakpoint (for example, hero wide `[1000, 520]`, hero phone `[360, 640]`) | constants | `layout-*.test.ts` read it |
| `general.ts` | `GENERAL_AGENT_GRAPH`, `GENERAL_LOOP` | Q3 A constants: role names, line verbs, the loop's three parts, entry and exit text | constants | `general.test.ts`: no digit in any label (BR4.1); every verb is `directs`, `writes` or `reads` |
| `loop-model.ts` | `ringShapes(exported: Pick<ReceiptsExport, 'timeline' \| 'loops' \| 'laps'>)` returning `RingShape[]` | W3 steps 1 and 2: one ring per step with at least one lap, in timeline order (BR2.1). Each lap is lit, dim, gold or grey and carries its fix state (BR1.3 to BR1.5). Each ring has its exit look and whether it is waiting. It holds no names and no numbers: just indices, enums and booleans | pure; an empty export gives `[]` | `loop-model.test.ts`: order; lit verify only with a review file; problem only on NOT-READY; fix lit, dim with `fix: 'not-recorded'`; gold on `approved` and `oskari-changes` only, not on `not-checked-again`; grey `reworked`; waiting ring; no loops |
| `replay.ts` | `replayTimeline(rings: readonly RingShape[])` returning `ReplayTimeline { beat, beats, startLit, total }`; `START = 0.8`, `MAX_TOTAL = 60`, `BEAT_MIN = 0.4`, `BEAT_MAX = 0.8`, `BEAT_STEP = 0.05` | BR2.1, BR2.2: the beats in order. Beat length is `min(0.8, 60 / beats)` rounded down to the step, floored at 0.4 s; at the floor, only the most recent 150 beats play. Arithmetic is in whole hundredths, so 0.05 steps never drift | pure | `replay.test.ts`: 77 beats (0.75 s, 57.75 s), 83 (0.70 s), 150 (0.40 s, 60 s), 151 (window of 150, first ring in `startLit`); 0 rings; order inside a ring |
| `replay-css.ts` | `replayCss(timeline: ReplayTimeline, ringCount: number, limits?: { limit: number; warnAt: number })` returning `{ css, warnings, highlights }`; `REPLAY_LIMIT = 7680`, `REPLAY_WARN = 6656`, `KINDS` | W5 and `performance-design.md` "The replay stylesheet generator": one no-preference block; keyframes and twins; kind rules; overrides; Pause; controls shown; legend; `--d` beat classes; grouped highlights; the drop-highlights fallback | pure; never throws; warnings returned for the endpoint to print | `replay-css.test.ts` (list below) |
| `layout-rings.ts` | `layoutRings(rings, timeline, size: 'hero' \| 'full', bp: Breakpoint)` returning `DiagramLayout` | Rings in rows (5 a row on phone), radius scaled to fit the fixed viewBox, parts in local coordinates, beat index on leaf parts only, the top-right control corner kept empty (200 by 70 units wide, 150 by 45 phone), `r<i>` only on the glow copy | pure | `layout-rings.test.ts`: every part inside the viewBox at 1, 20 and 35 rings; no part in the control corner; no beat on a group; no `transform` attribute on any part with an `r<i>` class; wide and phone have the same parts; integer coordinates |
| `layout-agent-graph.ts` | `layoutAgentGraph(model: AgentGraphModel, bp)` | Orchestrator on top, agents in a row (on phone, a column in rows of 10), context nodes below, lines with verb labels and one shared marker | pure | `layout-agent-graph.test.ts`: inside the viewBox at 1, 8 and 15 agents; no label overlap; every line has a verb |
| `layout-loop-chart.ts` | `layoutLoopChart(model: ChartModel, size: 'full' \| 'compact', bp)` | Three series with dash patterns and end labels, phase bands, the compact worked-step marker; paths rounded to one decimal | pure | `layout-loop-chart.test.ts`: end labels equal the last values; bands cover every step; marker at the worked step; 1 step and 40 steps |
| `layout-general.ts` | `layoutGeneral(variant: 'agent-graph' \| 'loop', size: 'guide' \| 'card' \| 'thumbnail')` | The general diagrams at three sizes, with no numbers | pure | `layout-general.test.ts`: inside the viewBox; no `num` on any part |
| `labels.ts` | `fitLabel(text, max = 22)` returning `{ text, cut }` | BR1.6: cut at a word with `…` | pure | `labels.test.ts`: short text unchanged; cut at a word; one long word cut hard; exactly 22 |

`replay-css.test.ts` covers:

- one top-level no-preference block holding everything (read with `cssBlocks`);
- every `@keyframes` setting only `transform` and `opacity`;
- each of the five kinds having a twin, a kind rule and an override;
- the Pause rule;
- the controls' show rule;
- the legend's 8 step classes, with iteration 2 and no `infinite`;
- `startLit` rings getting no beat class;
- the hostile-name model (`security-design.md`);
- size at the cap case at or under 7,680 bytes;
- the warning at a 60-ring model;
- highlights dropped at 120 rings;
- the highlight block declaring `opacity` and nothing else (review fix R-04);
- the measured size printed for today's export, the cap case and 60 rings, for Build and Test's results (review fix R-02);
- the third warning with an injected small limit.

### Site view: `src/lib/site/views/diagrams.ts`

| Export | Returns | Notes |
|---|---|---|
| `loopGraphView(data: SiteData, page: string)` | `LoopGraphView \| undefined`: `shapes` (from `ringShapes`), `timeline` (from `replayTimeline`), per ring the step name, the label cut by `fitLabel`, `laps` (each lap's findings as `ShownNumber` from `{ kind: 'lap' }`, reviewer, verdict, review href, fix href or `'not-recorded'`), `passes` (`{ kind: 'loopLaps' }`), the decision line and href; the six numbers (BR3.1, the fifth only above 0, "steps approved by Oskari" from `{ kind: 'loopExits', exit: 'approved' }`); the figcaption parts; `warnings` (label cuts) | Calls `shown()` once per number per page. Returns `undefined` when there are no rings, so the component renders U5's fallback |
| `loopGraphNumbers(view: LoopGraphView)` | `ShownNumber[]`: every number the live graph draws (the six totals that resolved, each lap's findings, each loop's passes) | The components draw from these objects, and the test below compares them with what `loopGraphView` recorded (review fix R-01) |
| `phaseBands(data: SiteData)` | `PhaseBand[]`: phase name, first and last step index | For LoopChart |
| `agentGraphModel(view: AgentsView)` | `AgentGraphModel` | U5's `AgentsView` to the library's model; counts stay the view's `ShownNumber`s |
| `loopChartModel(running: RunningTotalRow[], bands: PhaseBand[], row?: LoopRow)` | `ChartModel` | Series from U5's running totals; the worked step from `row` |
| `replayStylesheet(exported: ReceiptsExport)` | `{ css, warnings }` | `ringShapes`, then `replayTimeline`, then `replayCss`. It calls no `shown()`, so the endpoint records no numbers |

Tested in `tests/site/views/diagrams.test.ts`, over `tests/fixtures/data/receipts-valid.json` and the site fixture:

- the happy path;
- no loops returns `undefined`;
- an unresolved `lap` and an unresolved `loopLaps` are left out of the model and recorded as unresolved;
- `fixedNotCheckedAgain` of 0 leaves the fifth number out;
- a waiting step;
- a label cut produces a warning;
- `replayStylesheet` and `loopGraphView` give equal beat lists.

### Endpoint: `src/pages/styles/loops-replay.css.ts`

A static `GET` that calls `getSiteData()` and then `replayStylesheet(data.exported)`. It prints each warning with `console.warn('diagrams: …')` and returns the CSS as `text/css; charset=utf-8`. It is glue of about 10 lines with no branching. It is covered by the build and by `verify:built`'s `replay-*` checks, not by a unit test, because it imports `data.ts`, which imports `astro:content` (as with U5's `data.ts`).

### Components: `src/components/diagrams/` and `src/components/slots/`

| Component | Draws | Reads |
|---|---|---|
| `LiveLoopGraph.astro` (`size: 'hero' \| 'full'`) | the replay `<link>`, the `.live` panel, `LiveControls`, `.graph` (the defs SVG, wide and phone SVGs, the counter list, `LoopLegend`), `LoopNumbers`, `EveryLoopList`; the fallback when the view is `undefined`. It takes no numbers from slot data: the hero gets none, and the full graph ignores `rows` (review fix R-01) | `loopGraphView`, `loopGraphNumbers`, `layoutRings` |
| `LiveControls.astro` | two `input.ctl` and two `label.ctl`, ids `pause-live` and `replay-live` | none |
| `LoopNumbers.astro` | the six numbers as U5's `ShownCount` | the view |
| `LoopLegend.astro` | `.lg` with `role="img"` and an `aria-label`; the ring by `<use>`; captions as `aria-hidden` lines with `g<n>` classes | `GENERAL_LOOP`, fixed text |
| `EveryLoopList.astro` | `ul` with one `li#l<i>` per ring: passes, fix, decision; `ShownCount`s for findings and passes; a `details` on Home, open on Work | the view |
| `AgentGraph.astro` | figure with the defs, wide and phone SVGs | `agentGraphModel`, `layoutAgentGraph` |
| `LoopChart.astro` (`size: 'full' \| 'compact'`) | figure with the defs, wide and phone SVGs | `loopChartModel`, `phaseBands`, `layoutLoopChart` |
| `WorkLoop.astro` | `LoopChart` full, then `LiveLoopGraph` full | none |
| `GeneralDiagram.astro` (`variant`, `size`) | figure (card and thumbnail: decorative, `aria-hidden` figure content) | `layoutGeneral` |
| `DiagramDefs.astro` (`prefix`) | the zero-size `aria-hidden` defs SVG: `<symbol>`s and one `<marker>` | none |
| `src/components/slots/*.astro` (seven wrappers: `HomeHero`, `MethodOverview`, `WorkAgentGraph`, `WorkLoopSlot`, `GuideCardThumbnail`, `GuideGeneral`, `GuideInThisBuildChart`) | each sets the size or variant for its slot and adds `data-slot="<name>"` on the figure root | U5's `SlotProps` |

The list items use `id="l<i>"`, which is the form W5's highlight selector names. That settles the functional design's three spellings (`loop-<index>-<size>`, `loop-<index>`, `#l<i>`): there is one live graph per page, so `l<i>` is unique.

### Styles

| File | Change |
|---|---|
| `src/styles/diagrams.css` (new) | Every static diagram style, under `.dg` and `.live`: sizes (`width:100%;height:auto`), the breakpoint switch between wide and phone SVGs, part states (`on`, `dm`, `au`, `gy`), the control-room panel with `--cr-*` (`position:relative`), the controls placed absolutely in the reserved top-right corner with 44 px labels, and `.ctl{display:none}`; the glow default `opacity:0`; focus outlines, list layout. No motion. At most 3,072 bytes, measured at source (`tests/diagrams/component-css.test.ts` strips comments and collapses whitespace; it also asserts `.ctl` is `display:none` here and that `diagrams.css` passes `cssFileProblems`). Byte breakdown in `performance-design.md` "Component stylesheet". Imported in the front matter of `LiveLoopGraph`, `AgentGraph`, `LoopChart` and `GeneralDiagram`; Astro bundles it into the pages' CSS files |
| `src/styles/tokens.css` | Seven `--cr-*` tokens in the light `:root`, repeated with the same values in the dark block (TS-U6-6) |

**Class map.** These are the fixed class names U6 writes, and the stylesheet that styles each one:

| Class | Meaning | Styled by |
|---|---|---|
| `dg` | every U6 figure root | `diagrams.css` |
| `live` | the control-room panel | `diagrams.css`, replay file |
| `graph` | the wrapper reached by Pause and Replay | replay file (`--b`) |
| `ctl` | a control and its label | both |
| `w`, `ph` | the wide and phone SVG | `diagrams.css` |
| `r<i>` | ring i's glow copy: a leaf with no `transform` attribute, animated by the `counter` kind on its ring's exit beat, and the only target of the list highlight (`opacity:1`) | replay file (highlight), `diagrams.css` (default `opacity:0`) |
| `k-<kind>` | an animated part of one kind | replay file |
| `b<n>` | beat n's delay | replay file |
| `lg`, `g<n>` | the legend and its step n | replay file |
| `on`, `dm`, `au`, `gy` | lit, dim, gold, grey | `diagrams.css` |

### U3 change: `src/lib/receipts/shown.ts`

`ShownSource` gains two members, `{ kind: 'lap'; lapRef: string }` and `{ kind: 'loopLaps'; stepKey: string }` (BR3.5). `sourceKey` and `resolveShownSource` gain one case each:

- `lap` has key `lap:<lapRef>.findings`, and resolves to the lap's findings with its review file as the link;
- `loopLaps` has key `loop:<stepKey>.laps`, and resolves to the loop's lap count with the step folder as the link;
- each resolves to `undefined` when the lap or loop is missing.

Nothing else in `src/lib/receipts/` changes. The export, the schema, the fixtures and `scripts/receipts/run.ts` stay as they are (NFR11.19). Tests are new cases in `tests/site/shown.test.ts`: resolve, key and unresolved, for each kind.

### U5 changes

| File | Change |
|---|---|
| `scripts/verify/css.ts` | Adds `cssBlocks(css)` returning `{ blocks, error }`, and the constant `REPLAY_PATH = 'styles/loops-replay.css'`. `cssFileProblems` narrows `css-motion` for that exact path, as in `security-design.md`, and fails closed on an unbalanced file. `cssRules`, `cssTargets`, `touchTargetProblems` and `cssProblems` are unchanged |
| `scripts/verify/diagrams.ts` (new) | `diagramProblems(site: SiteFiles, context: VerifyContext): Problem[]`: the checks `svg-ref`, `diagram-shape`, `diagram-pairs`, `diagram-controls`, `lit-default`, `replay-link`, `replay-size`, `replay-classes`, `replay-css`, `diagram-elements`, `privacy-css`, `slots-filled` (each of the seven `data-slot` names on at least one page). Also `workSizeWarning(doc)`, which returns the `work-size` line or nothing |
| `scripts/verify-built.ts` | `checkSite` adds `...diagramProblems(site, context)`. `verifyBuiltProblems` sends `workSizeWarning` for `/work` to `context.notify`. `verifyBuilt` (U1's) is unchanged |
| `scripts/verify/shown.ts` | **No change.** Diagram numbers reach it as ordinary `data-shown` ShownCounts in the text versions. SVGs use `data-key` and `data-value`, which it does not read |
| `scripts/verify/raw.ts`, `budgets.ts`, `report.ts`, `types.ts` | No change |
| `src/components/slots/registry.ts` | Keeps `SLOT_NAMES`, `SLOT_VARIANTS`, `SlotProps`, `SlotName` and `checkVariant`, and stays importable in Vitest. `SLOT_REGISTRY` and `slotComponent` move to a new `src/components/slots/filled.ts`, which imports the seven wrappers. The reason: Vitest has no Astro plugin and cannot import `.astro` files, and `tests/site/slots.test.ts` imports `registry.ts` |
| `src/components/DiagramSlot.astro` | Its one import from `./slots/registry.ts` is split in two: `checkVariant` and `type SlotName` stay on `registry.ts`, and `slotComponent` comes from `./slots/filled.ts` (review fix R-05). The markup is unchanged |
| `src/pages/index.astro` | **Review fix R-01.** The page stops making the hero's numbers. Removed: the `loopRows` import, the `slotComponent` import, and the `heroData` constant with its comment. The slot becomes `<DiagramSlot name="home-hero" />`, with no data. The hero gets nothing from the page: `LiveLoopGraph` (size `hero`) reads everything through `loopGraphView(data, '/')`, which records only the numbers it draws. Why: `loopRow` calls `shown()` for four numbers per step (about 80 on `/`), and the hero, by the functional design, draws the six totals, each lap's findings and each loop's passes, not per-step rows. Drawing 80 per-step counts on Home would add content the mockups do not have; making them and not drawing them fails U5's `shown-list` check ("every listed number is on its page"). Nothing else on the page changes |
| `tests/site/slots.test.ts` | Its import list drops `SLOT_REGISTRY` and `slotComponent` (they leave `registry.ts`; importing `filled.ts` would pull in `.astro` files) and keeps `checkVariant`, `SLOT_NAMES`, `SLOT_VARIANTS` and `type SlotName` (review fix R-05). The case "holds the seven names, each empty" becomes a source-text test that reads `filled.ts` as text and asserts it names every slot and holds no `null`. The other cases are unchanged |
| `src/pages/work.astro` | No change. It still passes `{ rows, running }` to `work-loop`, and those numbers are drawn by U5's `LoopTable` and `RunningTotalsTable` on the same page. `WorkLoop` passes `running` to `LoopChart`; `LiveLoopGraph` (size `full`) ignores `rows` and reads `loopGraphView(data, '/work')` |
| `tests/site/contrast.test.ts` | Adds the seven `--cr-*` names and the six pairs |

## Data flow

```mermaid
flowchart LR
  E[receipts.json] --> SD[getSiteData]
  SD --> VD[loopGraphView and phaseBands]
  VD --> SH[shown: resolve and record]
  VD --> RM[ringShapes and replayTimeline]
  RM --> L[layout functions]
  L --> C[diagram components]
  SH --> C
  C --> P[dist pages]
  SD --> EP[replay endpoint]
  EP --> RC[replayCss]
  RC --> CSS[dist/styles/loops-replay.css]
  P --> VB[verify:built incl. diagramProblems]
  CSS --> VB
```

Text version:

1. The export is loaded once into the site data.
2. The view function builds the ring shapes and the timeline, and records every number through `shown()`.
3. The layout functions place the parts, and the components draw them into the pages.
4. Separately, the endpoint builds the same shapes and timeline from the same export, without recording numbers, and writes the replay stylesheet.
5. `verify:built` reads the pages and the stylesheet together.

## Failure behaviour

| Where | Failure | Outcome |
|---|---|---|
| Build | an unresolved diagram number | not drawn; one `untraceable-number` warning; the build carries on |
| Build | a label cut | one `diagrams:` warning naming the label; the build carries on |
| Build | the replay file at 6.5 KB or over, or the highlights dropped | one `diagrams:` warning each; the build carries on |
| Build | no loops in the export | the hero shows U5's fallback; Work shows "No loops in the record yet"; the replay file still builds, with no beat classes |
| Check | any `diagramProblems` check, or a changed `css-motion` | every problem listed as `<page>: <check>: <message>`, then exit 1 |
| Check | Work at 56 KB gzip or more | one `notify` line; the check passes |
| Test | a fence broken, a budget passed at the cap case, a contrast pair under target | that test fails |

Blast radius: every failure happens at build or check time, before merge. Vercel publishes only when `bun run check` passes.

## Lint configuration (`eslint.config.ts`)

Two blocks are appended after the U8 blocks. They reuse the existing `pureGlobals` and `pureSyntax` helpers.

**D1, the pure diagram library** (NFR5.28, TS-U6-5):

```text
{
  // u6 TS-U6-5 (NFR5.28): the diagram library is pure; own files, and receipts/schema.ts as types only.
  files: ['src/lib/diagrams/**/*.ts'],
  rules: {
    'no-restricted-imports': ['error', { patterns: [
      { regex: '^(?!\\./[a-z0-9-]+\\.ts$|\\.\\./receipts/schema\\.ts$)',
        message: 'src/lib/diagrams imports only its own files and src/lib/receipts/schema.ts.' },
      { regex: '^\\.\\./receipts/schema\\.ts$', allowTypeImports: true,
        message: 'src/lib/diagrams imports src/lib/receipts/schema.ts as types only.' },
    ] }],
    'no-restricted-globals': ['error', ...pureGlobals('src/lib/diagrams')],
    'no-restricted-syntax': ['error', ...pureSyntax('src/lib/diagrams')],
  },
},
```

**D2, no raw HTML in U6 markup** (NFR10.35):

```text
{
  // u6 NFR10.35: record text reaches U6 markup only through escaped interpolation.
  files: ['src/components/diagrams/**/*.astro', 'src/components/slots/**/*.astro'],
  rules: { 'astro/no-set-html-directive': 'error' },
},
```

`tests/diagrams/lint.test.ts` follows `tests/linkedin/lint.test.ts`: `ESLint.lintText` with a virtual `filePath`.

- It reports, as `src/lib/diagrams/x.ts`: `fetch`, `process.env`, `Date.now()`, `performance.now()`, `globalThis`, `Bun`, `import.meta`, dynamic `import()`, `node:fs`, `../site/data.ts`, a value import from `../receipts/shown.ts`, and a value import from `../receipts/schema.ts`.
- It passes: `./replay.ts`, and `import type` from `../receipts/schema.ts`.
- For `src/components/diagrams/x.astro`, `<div set:html={a} />` reports `astro/no-set-html-directive`, and a plain `{a}` passes.

## Test configuration (`vitest.config.ts`)

One line is added to `coverage.thresholds`, after the U8 lines. Nothing else changes, including `include`, `exclude`, `setupFiles` and the global floor:

```text
        // The U6 folder holds the floor on its own.
        'src/lib/diagrams/**': { lines: 80 },
```

The other new and changed files fall under thresholds that already exist:

- `src/lib/site/views/diagrams.ts` under `'src/lib/site/**': { lines: 80 }`;
- `scripts/verify/css.ts` and `diagrams.ts` under `'scripts/verify/**': { lines: 80 }`;
- U3's change under `'src/lib/receipts/shown.ts': { lines: 80 }`;
- the endpoint under the global `lines: 80`.

`src/lib/diagrams/types.ts` is excluded by the existing `**/types.ts` pattern. `.astro` files are outside `include`, as before.

## Test files and fixtures

| File | Kind | Covers |
|---|---|---|
| `tests/diagrams/general.test.ts` | unit | BR4.1, line verbs |
| `tests/diagrams/loop-model.test.ts` | unit | BR1.3 to BR1.5, BR2.1, edge cases |
| `tests/diagrams/replay.test.ts` | unit | BR2.2, NFR3.2 |
| `tests/diagrams/replay-css.test.ts` | unit | NFR1.9, NFR1.12, NFR3.2 to NFR3.4, NFR2.8, NFR10.35 |
| `tests/diagrams/layout-rings.test.ts`, `layout-agent-graph.test.ts`, `layout-loop-chart.test.ts`, `layout-general.test.ts` | unit | NFR4.3, NFR1.8 (inside viewBox), integer coordinates, wide and phone parity |
| `tests/diagrams/labels.test.ts` | unit | BR1.6 |
| `tests/diagrams/budgets.test.ts` | unit | NFR1.13 cap case (35 rings, 150 beats, 15 agents, 40 steps) |
| `tests/diagrams/component-css.test.ts` | source | NFR1.10 (3 KB), no motion in `diagrams.css` (through `cssFileProblems`), `.ctl` hidden by default |
| `tests/diagrams/lint.test.ts` | lint | blocks D1 and D2 |
| `tests/site/views/diagrams.test.ts` | unit | NFR13.6 (unresolved), BR3.1, the beat-list equality |
| `tests/site/diagrams-real.test.ts` | real data | NFR13.7: approved count = `approved` exits = gold exits, over `src/data/receipts.json`. Review fix R-01: with the collector reset, `beginPage('/')` then `loopGraphView(data, '/')` records, among the numbers that resolved, exactly those in `loopGraphNumbers(view)` (same keys and values, nothing more), and the same for `/work`; sources that did not resolve sit only on the collector's `unresolved` list, are drawn nowhere and are excluded from the comparison (review fix 2-R-03); and `src/pages/index.astro`, read as text, no longer calls `loopRows` |
| `tests/site/shown.test.ts` | unit (extended) | BR3.5, the `lap` and `loopLaps` kinds |
| `tests/site/slots.test.ts` | unit (changed case) | registry names and variants; `filled.ts` complete |
| `tests/site/contrast.test.ts` | unit (extended) | NFR2.7 |
| `tests/verify/css.test.ts` | unit (extended) | `cssBlocks`, NFR3.5 both directions |
| `tests/verify/raw.test.ts` | unit (extended) | NFR10.34 SVG fixtures |
| `tests/verify/diagrams.test.ts` | unit | every `diagramProblems` check fails on its fixture and passes on the good one; `workSizeWarning` at 57,344 bytes |
| `tests/verify/verify-built-problems.test.ts` | unit (extended) | `checkSite` includes `diagramProblems`; the warning goes to `notify`, not to problems |

Fixtures (new) in `tests/fixtures/diagrams/`:

- `home-ok.html` and `work-ok.html`: small pages with one live graph, one agent graph and one chart, all checks passing;
- one bad page per check: `svg-href-offsite.html`, `svg-style.html`, `svg-inline-style.html`, `svg-not-hidden.html`, `no-figcaption.html`, `duplicate-id.html`, `pair-missing.html`, `pair-wrong-value.html`, `lit-no-link.html`, `controls-after-graph.html`, `legend-outside-graph.html`, `lit-not-in-markup.html`, `escaped-name.html`;
- `replay-ok.css`, `replay-motion-outside.css`, `replay-transition.css`, `replay-unbalanced.css`, `replay-infinite.css`, `replay-filter-keyframes.css`, `replay-missing-twin.css`, `replay-with-step-name.css`, `replay-with-email.css`.

Each fixture is a few hundred bytes and written by hand. The size and element checks are tested with generated strings, not files.

## Review fixes (iteration 1, NOT-READY: 1 Major, 5 Minor)

- **R-01 (Major), the Home hero's unused numbers.** `index.astro` built `heroData = { rows: loopRows(data, HOME_PAGE) }` once the slot was filled, so about 80 per-step numbers were recorded on `/` and drawn nowhere, which U5's `shown-list` check fails. Chosen: `index.astro` stops calling `loopRows` and passes no data to `home-hero` ("U5 changes"). This fits the functional design: the hero draws the six totals, the lap findings and the lap counts, all from `loopGraphView` (BR1.1, BR3.1, BR3.5). It also fits FR2.3: every number made on a page is drawn there, and nothing untraced is drawn. Rejected: drawing the per-step `LoopRow` counts on Home as ShownCounts, which adds about 80 numbers of content the mockups do not show, and HTML weight. This narrows the functional spec's R-06 statement that no page changes: one page loses three lines and one prop. The proof:
  - `tests/site/diagrams-real.test.ts` asserts that the resolved numbers `loopGraphView` records equal `loopGraphNumbers(view)` on `/` and `/work`, and that `index.astro` no longer calls `loopRows`;
  - the U6 Bolt's `bun run check` runs `verify:built`'s `shown-list` on the real `dist/` with all seven slots filled (`slots-filled` proves they are), so `/` and `/work` must agree both ways before merge.
- **R-02, replay size estimate.** The fixed part is about 2.0 KB, not 1.7 KB: the totals are about 4.3 KB today, 6.1 KB at the cap case and 7.4 KB at 60 rings (about 0.1 KB under the limit). The limits and the fallback are unchanged. `replay-css.test.ts` prints the measured sizes for Build and Test's results (`performance-design.md`).
- **R-03, component CSS at source.** The 3 KB budget is measured on `src/styles/diagrams.css` at source, because Astro's chunking does not let a built-page sum isolate U6's share. This is recorded as a deviation. `performance-design.md` "Component stylesheet" gives a byte breakdown (about 2,950 bytes) and makes any raise of the 3 KB budget Oskari's call.
- **R-04, the list highlight.** It sets only `opacity:1`, on ring i's glow copy (`r<i>`), a leaf with no `transform` attribute. It never sets `transform`, and `r<i>` is never on the ring's translated group. Tested in `replay-css.test.ts` and `layout-rings.test.ts`.
- **R-05, the registry split's edits.** `DiagramSlot.astro` splits its import across `registry.ts` and `filled.ts`. `tests/site/slots.test.ts` changes its import list as well as one case. `index.astro` no longer imports `slotComponent` at all (R-01).
- **R-06, no empty controls row.** The controls are placed absolutely in a top-right corner that every live-graph viewBox keeps empty. Hidden controls leave no blank row, and showing them moves nothing. `layout-rings.test.ts` asserts the corner stays empty.

## Review fixes (iteration 2, READY: 3 Minor)

- **R-01, the glow copy.** The glow copy is meant to be animated: it uses the `counter` kind and carries its ring's exit-beat class, while a `startLit` ring's glow has none. `performance-design.md` ("What the highlight touches") and the class map now say so, in line with the `counter` row.
- **R-02, headroom figures.** The 60-ring highlights are 60 × 45 bytes = 2.7 KB, and that case's total of about 7.4 KB is about 0.1 KB under the 7.5 KB limit. A page with a live graph has about 0.4 to 0.6 KB of CSS headroom under 20 KB with the replay file at its limit. Limits and fallbacks are unchanged.
- **R-03, the recorded-equals-drawn test.** The equality in `tests/site/diagrams-real.test.ts` covers resolved numbers only. Unresolved sources are recorded on the collector's `unresolved` list, drawn nowhere, and left out of the comparison.

## Sources

- `performance-design.md`, `security-design.md` (this folder).
- `reviews/review-02.md` (this folder).
- `reviews/review-01.md` (this folder): R-01 to R-06.
- `src/pages/index.astro` (`heroData`, `loopRows(data, HOME_PAGE)`), `src/pages/work.astro` (`LoopTable`, `RunningTotalsTable` draw `rows` and `running`), `src/lib/site/views/loop.ts` (`loopRow` calls `shown()` four times per step).
- `tech-stack-decisions.md`: TS-U6-1, TS-U6-2, TS-U6-4, TS-U6-5, TS-U6-6, TS-U6-7.
- `security-requirements.md` NFR5.28, NFR10.35 to NFR10.37 and its review fixes; `performance-requirements.md` NFR1.9 to NFR1.13.
- `functional-spec.md`: W2, W3, W5, W7, "Change to U3's receipts code", "Change to U5's build checks", review fixes R-03, R-05, R-06, R-07, R-09.
- `frontend-components.md`: "Pure modules", "Diagram view functions", component tables, the hierarchy.
- U5 `nfr-design/logical-components.md`: placement rules, inventory form, coverage approach.
- Code: `src/lib/receipts/proof.ts` (`ShownNumber` fields `page`, `key`, `value`, `href`), `shown.ts` (`ShownSource`, `sourceKey`, `resolveShownSource`), `schema.ts` (`loops`, `laps`), `src/lib/site/types.ts` (`LoopRow`, `RunningTotalRow`, `AgentsView`), `src/components/slots/registry.ts`, `DiagramSlot.astro`, `src/pages/index.astro` (imports `slotComponent`), `tests/site/slots.test.ts` (imports `registry.ts`), `scripts/verify-built.ts` (`checkSite`), `scripts/verify/types.ts`, `eslint.config.ts`, `vitest.config.ts`, `tests/linkedin/lint.test.ts` (`lintText` pattern).
- Memory: `team.md` Testing Posture (80% floor, Vitest) and Code Style (TypeScript strict, ESLint with the Astro plugin).

## Assumptions & Open Questions

- [assumption] Vitest, configured without Astro's Vite plugin, cannot import `.astro` files. That is why `SLOT_REGISTRY` moves to `filled.ts`. If Code Generation finds Vitest can load them, the move is still harmless and keeps `registry.ts` free of component imports.
- [assumption] `ReceiptsExport` exposes `timeline`, `loops` and `laps` with the fields `ringShapes` needs (verdict, cause, review path, fix source, exit), as U3's schema and the functional spec's derived view describe. Code Generation reads the exact field names from `schema.ts`.
