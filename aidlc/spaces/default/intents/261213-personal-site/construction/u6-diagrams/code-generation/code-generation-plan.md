# Code generation plan: u6-diagrams (diagrams and the live loop graph)

## Summary

- **Builds:** one repair to the finished diagrams, found by Build and Test (loop-back 1, Steps 18 and 19). Everything below it is already built and stays.
  - In the live graph and its legend, each counter line, and each ring's glow, appears at once instead of fading in, so its text is always at full contrast.
- **Already built:** U6's diagrams, all drawn at build time with no script.
  - A pure library in `src/lib/diagrams/` (11 modules):
    - the ring model, the replay timeline and the replay stylesheet generator;
    - four layout functions, the label cutter, the general-diagram constants and the fixed viewBoxes.
  - One site view, `src/lib/site/views/diagrams.ts`. It is the only U6 code that reads fields of the site data and calls `shown()`.
  - Ten diagram components in `src/components/diagrams/`, seven slot wrappers in `src/components/slots/`, and `src/components/slots/filled.ts`, which fills the registry.
  - The static endpoint `src/pages/styles/loops-replay.css.ts`, written to `dist/styles/loops-replay.css`.
  - The global component stylesheet `src/styles/diagrams.css` and seven `--cr-*` tokens.
  - `scripts/verify/diagrams.ts`: twelve fatal checks and the `work-size` warning, wired into `verify:built`.
- **Changes earlier Units' code:**
  - **U3:** `src/lib/receipts/shown.ts` gains two additive source kinds, `lap` and `loopLaps`.
  - **U5 code:**
    - `scripts/verify/css.ts`: `cssBlocks`, `REPLAY_PATH`, and a narrowed `css-motion`;
    - `scripts/verify/a11y.ts`: a narrowed A22, flagged for approval;
    - `scripts/verify/types.ts`: one optional field, flagged;
    - `scripts/verify-built.ts`;
    - `src/components/slots/registry.ts` (split) and `src/components/DiagramSlot.astro` (import split);
    - `src/pages/index.astro` (review fix R-01);
    - `src/lib/site/copy.ts` (U6 wording);
    - `src/styles/tokens.css`.
  - **U5 tests and fixtures:** `slots.test.ts`, `contrast.test.ts`, `headers.test.ts`, `source-guard.test.ts`, `shown.test.ts`, `css.test.ts`, `raw.test.ts`, `a11y.test.ts`, `verify-built-problems.test.ts`, and the built-site fixture.
  - **Config:** `eslint.config.ts` (blocks D1 and D2) and `vitest.config.ts` (one line).
- **Tests:** about 230 new or changed Vitest cases in about 24 files, plus fixtures under `tests/fixtures/diagrams/` and one helper, `tests/diagrams/models.ts`. Every U3 test and every untouched U5 test runs unchanged.

Builds on:
- `construction/u6-diagrams/functional-design/`:
  - `functional-spec.md`: Scope, decisions 1 to 8, W1 to W7, "Change to U3's receipts code", "Change to U5's build checks", "Screen and page states", "Edge cases", both "Review fixes" sections, and the 2026-12-21 confirmation of R-07;
  - `rules.md`: BR1.1 to BR5.4;
  - `frontend-components.md`: hierarchy, view functions, pure modules, components;
  - `functional-design-questions.md`: Q1 to Q8, all A.
- `construction/u6-diagrams/nfr-requirements/`:
  - `performance-requirements.md`: NFR1.7 to NFR1.13, NFR2.9, NFR3.2, NFR10.33;
  - `security-requirements.md`: NFR6.18, NFR6.19, NFR10.34 to NFR10.37, NFR5.28, NFR3.3 to NFR3.5, NFR13.6, NFR13.7, NFR8.9, NFR11.19, NFR7.8, NFR2.6 to NFR2.8, NFR2.10, NFR4.3, NFR12.2, and review fixes R-01 to R-06;
  - `tech-stack-decisions.md`: TS-U6-1 to TS-U6-7.
- `construction/u6-diagrams/nfr-design/`:
  - `performance-design.md`: the generator, the file shape, the five keyframe shapes, LoopLegend, size and fallback, page weight, component stylesheet, element counts, layout shift, build time;
  - `security-design.md`: defence layers, the built-page check table, `cssBlocks`, `css-motion`, record text, numbers and lit parts, accessibility;
  - `logical-components.md`: the authoritative module and file list, lint blocks D1 and D2, the Vitest line, test files and fixtures, and review fixes iterations 1 and 2, which override earlier text.
- `construction/u6-diagrams/infrastructure-design/infrastructure-specification.md`: option A, chosen by Oskari on 2026-12-21. `vercel.json` is unchanged, and `tests/site/headers.test.ts` gains the assertion that no `Cache-Control` rule matches `/styles/`.
- `inception/units-generation/unit-of-work.md` (U6 and its 2026-12-20 note); `inception/requirements-analysis/requirements.md` (FR2.3, FR2.7, FR2.8, FR3.5, FR4.3 to FR4.6, NFR1, NFR3); `inception/refined-mockups/design-system-mapping.md` (the `--cr-*` values).
- The existing code: U3's `shown.ts`, `schema.ts` and `link.ts`; U5's `src/lib/site/` (`shown.ts`, `data.ts`, `types.ts`, `copy.ts`, `views/loop.ts`, `views/home.ts`), `src/components/` (`DiagramSlot.astro`, `slots/registry.ts`, `ShownCount.astro`, `InThisBuildBlock.astro`, `MethodCard.astro`, `GuideCard.astro`), `src/layouts/GuideLayout.astro`, `src/pages/` and `src/styles/`; `scripts/verify/` and `scripts/verify-built.ts`; `eslint.config.ts`, `vitest.config.ts`, `package.json`, `vercel.json`, `astro.config.ts`; and the tests and fixtures named in each step.

Methodology (Testing Contract): **test-after**. Each testable layer is implemented, then its tests are written and run before the next layer starts. The Vitest runner, `tests/setup/no-network.ts` and V8 coverage are already in place from U1, U5 and U7, so no runner is set up. No user stories exist; steps trace to FR, NFR, BR and TS IDs.

The look follows the frontend-design guidance only inside the approved mockups, the control-room tokens and the live CSP:
- no script, inline style, `<style>` element, gradient, `filter` or `backdrop-filter`;
- no Astro `<style>` block in any U6 component.

Oskari tunes the look in the local preview (Q8 A).

**Limits:**
- **Dependencies:** none added (TS-U6-4). `package.json`, `bun.lock` and `astro.config.ts` are unchanged.
- **No network and no secrets:**
  - No step makes a network call, reads a new environment variable, or creates a token, secret, Vercel setting or `.env` entry.
  - No test stubs `fetch`.
- **Export:** `src/data/receipts.json`, `EXPORT_FORMAT_VERSION` (2), the export schema, `scripts/receipts/run.ts` and every receipts fixture are unchanged (NFR11.19).
- **CSP:** `vercel.json` is unchanged byte for byte. `tests/site/headers.test.ts` only gains cases.
- **Email:**
  - In plan text, the address appears only as `oskari.kaipainen(at)hotmail.com`.
  - No U6 source, fixture or test holds Oskari's address in any form.
  - The `privacy-css` test builds its plain address at run time from the existing test helper value, so no fixture holds a plain address.
- **Job title:** Oskari's job title is Software Engineer. Any fixture text that needs an identity line uses `Software Engineer`, never "Applied AI Engineer".
- **Untouched files:**
  - `.gitignore`, `docs/superpowers/specs/2026-12-13-personal-site-design.md`, `vercel.json` and `src/data/brand.yaml`;
  - also `package.json`, `bun.lock`, `astro.config.ts`, `src/data/receipts.json`, `src/pages/work.astro`, `.github/workflows/` and `.prettierignore`.
- **No commits.** Every file stays in the working tree for Oskari to review.

## Step 1: Baseline and runner (TS-U6-7, NFR10.33, NFR10.36)

- [ ] Confirm the runner. Vitest, the no-network setup file and V8 coverage need no change. Record the unit-scoped commands from `unit-test-instructions.md` in `code-summary.md`.
- [ ] Run `bunx vitest run` on the untouched tree and confirm it is green, so any later failure is U6's.
- [ ] Take the NFR10.33 baseline:
  - run `astro build` (`bun run build`) three times on the commit before any U6 code, with the same export, on Oskari's machine;
  - record the median of Astro's printed build time in `code-summary.md`.

## Step 2: Lint fences, coverage floor and the cache-header pin (NFR5.28, NFR10.35, NFR10.36, TS-U6-5; infrastructure option A)

- [ ] `eslint.config.ts`: append block **D1** after the U8 blocks, exactly as in `logical-components.md` "Lint configuration":
  - `files: ['src/lib/diagrams/**/*.ts']`;
  - two `no-restricted-imports` patterns:
    - the allow-list `^(?!\./[a-z0-9-]+\.ts$|\.\./receipts/schema\.ts$)`;
    - `^\.\./receipts/schema\.ts$` with `allowTypeImports: true`;
  - `no-restricted-globals` from `pureGlobals('src/lib/diagrams')`;
  - `no-restricted-syntax` from `pureSyntax('src/lib/diagrams')`.
- [ ] `eslint.config.ts`: append block **D2**:
  - `files: ['src/components/diagrams/**/*.astro', 'src/components/slots/**/*.astro']`;
  - `rules: { 'astro/no-set-html-directive': 'error' }`.
- [ ] No existing block's `files` matches the new folders, and each option is set once per file.
- [ ] `vitest.config.ts`: after the U8 lines, add the comment `// The U6 folder holds the floor on its own.` and `'src/lib/diagrams/**': { lines: 80 },`. Nothing else changes: `include`, `exclude`, `setupFiles`, the global floor and every earlier floor stay.
- [ ] Tests, written after the config:
  - `tests/diagrams/lint.test.ts`, in the style of `tests/linkedin/lint.test.ts` (`ESLint.lintText` with a virtual `filePath`):
    - **reported** at `src/lib/diagrams/x.ts`: `fetch`, `process.env`, `Date.now()`, `performance.now()`, `globalThis`, `Bun`, `import.meta`, `import('x')`, `node:fs`, `../site/data.ts`, a value import of `../receipts/shown.ts`, a value import of `../receipts/schema.ts`;
    - **allowed**: `./replay.ts`, and `import type { ReceiptsExport } from '../receipts/schema.ts'`;
    - at `src/components/diagrams/x.astro` and `src/components/slots/x.astro`, `<div set:html={a} />` reports `astro/no-set-html-directive`, and `<div>{a}</div>` passes;
    - `calculateConfigForFile('src/lib/diagrams/replay.ts')` has 2 patterns, and `src/lib/github/readme.ts` still has 2.
  - `tests/site/headers.test.ts`, one new case (infrastructure option A):
    - every header block that sets `Cache-Control` has a `source` that, read as an anchored pattern (`^` + source + `$`), does not match `/styles/loops-replay.css`;
    - a sanity case: the same matcher does match `/_astro/x.css` against `/_astro/(.*)`, so the assertion cannot pass by accident;
    - the existing four cases stay unchanged, including the two-source list `['/(.*)', '/_astro/(.*)']`.
- [ ] Run `bunx vitest run tests/diagrams/lint.test.ts tests/site/headers.test.ts tests/linkedin/lint.test.ts tests/lint-no-network.test.ts`, and see each pass.

## Step 3: U3 source kinds, `src/lib/receipts/shown.ts` (BR3.5, NFR13.6, NFR11.19)

- [ ] Additive only. `ShownSource` gains:
  - `{ kind: 'lap'; lapRef: string }`;
  - `{ kind: 'loopLaps'; stepKey: string }`.
- [ ] `sourceKey`:
  - `lap` gives `lap:<lapRef>.findings`;
  - `loopLaps` gives `loop:<stepKey>.laps`.
- [ ] `resolve`:
  - `lap` resolves to `{ value: lap.findings, path: lap.reviewHref, folder: false }`;
  - `loopLaps` resolves to `{ value: <laps of that step>, path: step.recordPath, folder: true }`, and only when the export has a loop for the step;
  - each gives `undefined` when the lap, loop or step is missing.
- [ ] Nothing else in `src/lib/receipts/` changes. The header comment names BR3.5 and the U6 plan step.
- [ ] Tests, new cases in `tests/site/shown.test.ts` over the site fixture:
  - **Happy path:** `lap` for `construction/u1-demo/functional-design#1/lap-1` gives value 1, key `lap:…/lap-1.findings` and a `/blob/` href to its `review-01.md`. `loopLaps` for `construction/u1-demo/functional-design#1` gives value 2, key `loop:….laps` and a `/tree/` href to the step folder.
  - **Edge cases:**
    - an unknown `lapRef` and an unknown `stepKey` each return `undefined` and add one `unresolved` entry with that key;
    - a step in the timeline with no loop gives `undefined` for `loopLaps`;
    - a lap with 0 findings resolves to 0, not `undefined`.
- [ ] Run `bunx vitest run tests/site/shown.test.ts tests/lib tests/receipts`. Every existing case passes unchanged (NFR11.19).

## Step 4: Library foundations: `types.ts`, `viewbox.ts`, `general.ts`, `labels.ts` (BR1.6, BR4.1, NFR4.3, NFR7.8)

- [ ] `src/lib/diagrams/types.ts`, types only:
  - `DrawnNumber { key: string; value: number }`;
  - `PartKind = 'light' | 'pulse-round' | 'pulse-exit' | 'gold' | 'counter'`;
  - `BeatKind = 'verify' | 'problem' | 'fix' | 'exit'`;
  - `LapShape { lap; verdict; state: 'lit' | 'gold' | 'grey'; problem: boolean; fix: 'lit' | 'dim' | 'none'; reworked: boolean; oskariChanges: boolean }`;
  - `RingShape { index; laps: LapShape[]; exit: LoopExit; waiting: boolean; gold: boolean }`;
  - `Beat { index; ring; lap; kind: BeatKind; start }`, with `start` in hundredths of a second;
  - `ReplayTimeline { beat; beats: Beat[]; startLit: number[]; total }`, with `beat` and `total` in hundredths;
  - `Breakpoint = 'wide' | 'phone'`;
  - `Part { tag; attrs: Readonly<Record<string, string | number>>; classes: string[]; num?: DrawnNumber; p?: string; beat?: number; kind?: PartKind; text?: string }`;
  - `DiagramLayout { viewBox: readonly [number, number]; parts: Part[] }`;
  - `AgentGraphModel`, `ChartModel`, `PhaseBand`.
  - It imports only `LoopExit` and `Verdict` as types from `../receipts/schema.ts`. It is excluded from coverage by the existing `**/types.ts` pattern.
- [ ] `viewbox.ts`: `VIEWBOX`, the fixed integer viewBoxes per diagram, size and breakpoint:
  - hero wide `[1000, 520]` and phone `[360, 640]`;
  - full, agent graph, chart full and compact, and general at guide, card and thumbnail size;
  - `CONTROL_CORNER`: wide `200 × 70`, phone `150 × 45` units, top right.
- [ ] `general.ts`, the Q3 A constants, with no digit:
  - `GENERAL_AGENT_GRAPH`: nodes `orchestrator`, `lead agent`, `reviewer agent`, `developer agent`, `shared record`. Lines: the orchestrator `directs` each agent and `writes` the shared record, and each agent `reads` it.
  - `GENERAL_LOOP`: `verify`, `problem found`, `fix`; entry "agent writes"; exit "Oskari reviews → next loop".
  - `LEGEND`: the 8 step captions, the four reading notes and the two added lines (W6), and its one-sentence `aria-label`.
  - All of it is on the NFR7.8 content review list.
- [ ] `labels.ts`: `fitLabel(text, max = 22)` returns `{ text, cut }`.
  - The text is counted in code points.
  - It cuts at the last space that leaves room for `…`. A single word longer than the budget is cut hard.
  - It never throws, and an empty string is returned unchanged.
- [ ] Tests:
  - `tests/diagrams/general.test.ts`:
    - **Happy path:** both constants have the listed nodes and parts.
    - **Edge cases:**
      - no label, caption, note or `aria-label` holds a digit (BR4.1);
      - every line verb is `directs`, `writes` or `reads`;
      - every node a line names exists.
  - `tests/diagrams/labels.test.ts`:
    - **Happy path:** a short label is unchanged with `cut: false`.
    - **Edge cases:**
      - exactly 22 characters is unchanged;
      - 23 is cut at a word with `…` and is at most 22;
      - one 30-character word is cut hard;
      - an astral character counts as one;
      - the empty string.
- [ ] Run `bunx vitest run tests/diagrams/general.test.ts tests/diagrams/labels.test.ts` and `bunx eslint src/lib/diagrams`.

## Step 5: The ring model, `loop-model.ts` (BR1.3, BR1.4, BR1.5, BR2.1, NFR13.7)

- [ ] `ringShapes(exported: Pick<ReceiptsExport, 'timeline' | 'loops' | 'laps'>): RingShape[]`:
  - one ring per timeline step that has at least one lap, in `timeline` order (BR2.1);
  - laps sorted by `lap`;
  - `index` 0 upward.
- [ ] Per lap:
  - verify is lit (a lap always has its `reviewHref`, BR1.3);
  - `problem` only on `NOT-READY`;
  - `fix`:
    - `'lit'` for a NOT-READY lap with a later lap or a `fixSource`;
    - `'dim'` for a NOT-READY lap with neither (the list says "fix not recorded");
    - `'none'` for a READY lap;
  - state `'grey'` with `reworked: true` for cause `reworked` or `revisited`;
  - state `'gold'` with `oskariChanges: true` for cause `oskari-changes`.
- [ ] Per ring:
  - `exit` from the loop;
  - `gold` only when the exit is `approved` (BR1.4). `not-checked-again` is never gold, even with an approval;
  - `waiting` when the exit is `waiting`.
- [ ] No names, no numbers and no hrefs: only indices, enums and booleans.
- [ ] Tests, `tests/diagrams/loop-model.test.ts` over `tests/fixtures/site/receipts.json` (loaded with `loadReceiptsExport`) and copies changed in the test:
  - **Happy path:** rings come in timeline order, one per step with laps, and the step with two laps has two `LapShape`s.
  - **Edge cases:**
    - problem only on NOT-READY;
    - fix lit with a later lap, lit with a `fixSource`, and dim with neither;
    - gold on `approved`, and on an `oskari-changes` lap;
    - no gold on `not-checked-again`, `no-gate`, `reopened` or `waiting`;
    - grey on `reworked` and on `revisited`;
    - a waiting ring;
    - an export with no loops or no laps gives `[]`;
    - a loop whose step is missing from the timeline is skipped.

## Step 6: The replay timeline, `replay.ts` (BR2.1, BR2.2, NFR3.2)

- [ ] Constants, all in hundredths internally: `START = 0.8`, `MAX_TOTAL = 60`, `BEAT_MIN = 0.4`, `BEAT_MAX = 0.8`, `BEAT_STEP = 0.05`, `WINDOW = 150`.
- [ ] `replayTimeline(rings)`:
  - **Beats per lap:** verify, then problem and fix on a NOT-READY lap. A fix beat is counted even when the fix part is dim; the dim part keeps its dim default.
  - **Exit beat:** one per ring, after its last lap.
  - **Window:** when there are more than 150 beats, the earliest whole rings are dropped until at most 150 remain. Dropped rings go in `startLit` and get no beat.
  - **Beat length:** `beat = min(80, floor(6000 / played / 5) * 5)`, floored at 40.
  - **Start and total:** `start = i * beat`; `total = played * beat`, never above 6000.
- [ ] Pure, with no floating-point drift. 0 rings gives `{ beat: 80, beats: [], startLit: [], total: 0 }`.
- [ ] Tests, `tests/diagrams/replay.test.ts` with synthetic rings from `tests/diagrams/models.ts`:
  - **Happy path:** 77 beats give a 0.75 s beat and a 57.75 s total.
  - **Edge cases:**
    - 83 beats give 0.70 s;
    - 150 beats give 0.40 s and 60 s;
    - 151 beats give a window of at most 150, the first ring in `startLit` with no beat, and the total within 60 s;
    - 0 rings;
    - 1 ring with 1 READY lap gives 2 beats at 0.8 s;
    - inside a ring the order is verify, problem, fix per lap, then exit;
    - starts strictly increase by `beat`.

## Step 7: The block-aware CSS reader and the narrowed motion check, `scripts/verify/css.ts` (NFR3.5, NFR1.12, BR5.4, TS-U6-4, security review fix R-01)

- [ ] `cssBlocks(css)` returns `{ blocks, error }`:
  - It runs `stripComments` first, then walks the text once, counting brace depth and ignoring braces inside quoted strings.
  - Each `@media` or `@keyframes` block becomes `{ kind, prelude (whitespace collapsed), body, depth, start, end }`.
  - `error: { offset }` is set on an unclosed or stray brace.
- [ ] `export const REPLAY_PATH = 'styles/loops-replay.css'`.
- [ ] `cssFileProblems(path, css)`:
  - **Every other path:** exactly as today.
  - **When `path === REPLAY_PATH` (exact string):**
    - `transition` and `scroll-behavior: smooth` are checked on the whole text;
    - `@keyframes` and `animation` are checked on the text with every qualifying block cut out. A qualifying block is depth 0, kind `media`, with a lower-cased prelude exactly `@media (prefers-reduced-motion: no-preference)`;
    - when `cssBlocks` reports an error, it gives `css-motion`: `dist/styles/loops-replay.css: braces do not balance at <offset>`, and no exception applies.
  - `css-look`, `data-url` and `css-offsite` are unchanged for every file.
- [ ] `cssRules`, `cssTargets`, `touchTargetProblems` and `cssProblems` are unchanged.
- [ ] Tests, extending `tests/verify/css.test.ts` (existing cases unchanged):
  - **`cssBlocks`:**
    - nested `@keyframes` inside `@media` (depth 1);
    - a comment holding `{`;
    - a `}` inside a quoted string;
    - an unclosed brace and a stray `}`, each with its offset.
  - **`css-motion` happy path:** the replay file with motion inside the block passes.
  - **`css-motion` edge cases:**
    - the replay file with `@keyframes` outside the block fails;
    - the replay file with `animation` outside the block fails;
    - the replay file with `transition`, inside or outside the block, fails;
    - `site.css` with `@keyframes` fails;
    - `other/loops-replay.css` and `styles/loops-replay.min.css`, each with motion inside the block, fail;
    - the replay path with an unclosed brace fails closed;
    - a no-preference block nested in another `@media` does not qualify;
    - a prelude with `and (min-width: 40em)` does not qualify.

## Step 8: The replay stylesheet generator, `replay-css.ts` (W5, BR2.3, BR2.4, BR2.5, BR5.1, NFR1.9, NFR1.12, NFR2.8, NFR3.2 to NFR3.4, NFR10.35)

- [ ] Exports: `REPLAY_LIMIT = 7680`, `REPLAY_WARN = 6656`, `KINDS` (the five kinds), and `replayCss(timeline, ringCount, limits = { limit: REPLAY_LIMIT, warnAt: REPLAY_WARN })`, which returns `{ css, warnings, highlights: boolean }`.
- [ ] The whole file is one `@media (prefers-reduced-motion: no-preference){…}`. Inside it, in this order (`performance-design.md` "File shape"):
  1. `.graph{--b:<beat>s}`.
  2. Per kind, `@keyframes <kind>` and its identical `<kind>-r` twin, using only `opacity` and `transform`, as in "The five keyframe shapes".
  3. Per kind, the rule `.k-<kind>{animation:<kind> var(--b) var(--d) <fill>}`, where `counter` takes `backwards` and the rest take `both`.
  4. Per kind, the override `#replay-live:checked~.graph .k-<kind>{animation-name:<kind>-r}`.
  5. Pause: `#pause-live:checked~.graph *{animation-play-state:paused}`.
  6. Controls shown: `.live .ctl{display:inline-flex}`.
  7. The legend:
     - `.lg{--b:1s}` and `.g0` to `.g7`, each with `--d` and `--e`;
     - the two name rules with iteration through two names, never `infinite`;
     - the two `.lg` Replay overrides.
  8. One `.b<n>{--d:<0.8 + start>s}` per played beat. Seconds are written with no leading or trailing zero (`.8s`, `1.25s`, `12s`).
  9. Highlights: one grouped selector list `.live:has(#l<i>:is(:hover,:focus-within)) .r<i>`, one entry per ring including `startLit` rings, sharing one block `{opacity:1}`.
- [ ] Its input type carries no text. Every name it writes is fixed or a number (NFR10.35).
- [ ] Size, measured with `TextEncoder` byte length:
  1. At or under `limit`: use the file. At `warnAt` or over, warn `diagrams: replay stylesheet is N KB of 7.5 KB`.
  2. Over `limit`: rebuild without the highlights, set `highlights: false`, and warn `diagrams: replay stylesheet would be N KB; list highlights left out`. Add the size warning again if the result is still at or over `warnAt`.
  3. Still over `limit`: return it, with a third warning, `diagrams: replay stylesheet is N KB, over the 7.5 KB limit`. `verify:built`'s `replay-size` then fails.
- [ ] Never throws.
- [ ] Tests:
  - `tests/diagrams/models.ts` (helper): `syntheticRings({ rings, lapsPerRing, notReady })`, `syntheticExport(…)` built on a copy of the site fixture, and `hostileExport()`, whose `stageName`s hold `}`, `{`, `<`, `"`, `*/` and `</style>`.
  - `tests/diagrams/replay-css.test.ts`:
    - **Happy path:** today's export (`loadReceiptsExport()`) gives one top-level no-preference block holding everything, read with `cssBlocks`, and no warning.
    - **Edge cases:**
      - every `@keyframes` body sets only `transform` and `opacity`;
      - each of the five kinds has its `-r` twin, its kind rule and its override;
      - the Pause rule is present;
      - `.live .ctl{display:inline-flex}` sits inside the block;
      - the legend has `.g0` to `.g7` and the two names, with no `infinite` anywhere;
      - `startLit` rings have no `.b` class: with 151 beats, the first ring's beats are absent;
      - `hostileExport()` output holds none of the six hostile strings;
      - the cap case (35 rings, 150 beats) is at most 7,680 bytes with no warning;
      - a 60-ring model warns;
      - a 120-ring model has `highlights: false` and the "left out" warning;
      - the highlight block declares `opacity` and nothing else (review fix R-04);
      - an injected `{ limit: 500, warnAt: 400 }` returns the third warning;
      - 0 rings still gives a valid block with no `.b` class.
    - **Measurement:** it prints the byte size for today's export, the cap case and 60 rings with `console.info('diagrams: replay size …')`, for Build and Test's results (review fix R-02).
- [ ] Run `bunx vitest run tests/diagrams/replay.test.ts tests/diagrams/replay-css.test.ts tests/verify/css.test.ts`.

## Step 9: Layout functions and the element budget (TS-U6-1, NFR1.8, NFR1.11, NFR1.13, NFR4.3, review fixes R-04 and R-06)

- [ ] `layout-rings.ts`: `layoutRings(rings, timeline, size: 'hero' | 'full', bp)` returns `DiagramLayout`.
  - **Placement:**
    - rings sit in rows (5 a row on phones), scaled to fit the fixed viewBox, with a minimum radius that fits 35 rings;
    - each ring is a `g` with `transform="translate(x y)"` holding parts in identical local coordinates;
    - all coordinates are integers;
    - the `CONTROL_CORNER` stays empty.
  - **Parts:**
    - lit, gold, grey and dim states are written into the markup, as classes `on`, `au`, `gy`, `dm` plus presentation attributes (R-10);
    - `p` (the `data-p` value) is set on lit and gold parts only, `<ring>.<lap>` plus `v`, `p`, `f` or `x`;
    - `beat` and `kind` go only on leaf parts, never on a group, and never on a `startLit` ring;
    - the animated element is always an inner element with no `transform` attribute;
    - the glow copy carries class `r<i>`, kind `counter` and its ring's exit beat. It has no `transform` attribute and is never on the translated group;
    - the lap-count text carries `num` (the `loopLaps` key and value).
  - **Phone SVG:** the same part list, with no `data-*` attributes.
- [ ] `layout-agent-graph.ts`: `layoutAgentGraph(model, bp)`.
  - The orchestrator sits on top, agents in a row (on phones a column, in rows of 10), and context nodes below.
  - Every line has its verb label and the shared marker.
  - Node counts carry `num`.
  - Labels go through `fitLabel`.
- [ ] `layout-loop-chart.ts`: `layoutLoopChart(model, size: 'full' | 'compact', bp)`.
  - Three series paths with dash patterns, rounded to one decimal, using relative commands.
  - End labels carry `num` with the last values.
  - Phase bands cover every step.
  - `compact` adds the worked-step marker and label.
- [ ] `layout-general.ts`: `layoutGeneral(variant, size: 'guide' | 'card' | 'thumbnail')`. No `num` on any part.
- [ ] Every layout:
  - never emits a `style` attribute;
  - emits only same-figure `#…` hrefs;
  - prefixes every id with the figure prefix and `-wide` or `-phone`.
- [ ] Tests:
  - `tests/diagrams/layout-rings.test.ts`:
    - **Happy path:** 20 rings, wide and phone.
    - **Edge cases:**
      - every part is inside the viewBox at 1, 20 and 35 rings;
      - no part falls in the control corner, in either viewBox;
      - no beat on a group;
      - no part with an `r<i>` class has a `transform` attribute;
      - wide and phone have the same parts, apart from `data-*`;
      - integer coordinates;
      - no `style` attribute;
      - every href starts with `#`;
      - a `startLit` ring has no beat.
  - `tests/diagrams/layout-agent-graph.test.ts`:
    - **Happy path:** 8 agents fit inside the viewBox.
    - **Edge cases:**
      - 1 and 15 agents fit inside the viewBox;
      - no two label boxes overlap;
      - every line has a verb;
      - a 30-character agent name is cut and warned;
      - on phones, 15 agents give two rows of the column.
  - `tests/diagrams/layout-loop-chart.test.ts`:
    - **Happy path:** end labels equal the last values.
    - **Edge cases:**
      - bands cover every step index exactly once;
      - the compact marker sits at the worked step;
      - 1 step and 40 steps both fit;
      - no coordinate has more than one decimal;
      - `compact` with no worked row draws no marker.
  - `tests/diagrams/layout-general.test.ts`:
    - **Happy path:** both variants at guide size fit inside the viewBox.
    - **Edge cases:**
      - card and thumbnail fit;
      - no part has `num`;
      - no text part holds a digit.
  - `tests/diagrams/budgets.test.ts`:
    - **Happy path:** today's export, counted the same way, is under 1,400 for Home and 2,000 for Work.
    - **Cap case:** laid-out parts plus the fixed per-ring HTML (12 per list item) and one counter line per beat:
      - Home (35 rings, 150 beats) is at most 2,200;
      - Work (the same, plus a 15-agent graph and a 40-step chart) is at most 3,000.
    - **Edge case:** a 36-ring, 150-beat model still fits the viewBox.
- [ ] Run `bunx vitest run tests/diagrams` and check `src/lib/diagrams/**` at 80% or more lines with Command 3 of `unit-test-instructions.md`.

## Step 10: U6's built-page checks, `scripts/verify/diagrams.ts`, and their wiring (W7, BR5.1 to BR5.3, NFR1.9 to NFR1.13, NFR2.6, NFR2.8, NFR3.3, NFR6.18, NFR6.19, NFR10.34, NFR10.35, NFR10.37, NFR12.2, NFR13.6)

- [ ] `scripts/verify/diagrams.ts` imports only:
  - `page.ts` and `types.ts`;
  - from `css.ts`: `cssBlocks`, `REPLAY_PATH`, `stripComments`;
  - from `raw.ts`: `normaliseForEmail`;
  - from `src/lib/diagrams/replay-css.ts`: `REPLAY_LIMIT`, `REPLAY_WARN`, `KINDS`.

  It exports `diagramProblems(site: SiteFiles, context: VerifyContext): Problem[]` and `workSizeWarning(doc: PageDoc): string | undefined`. "U6 SVG" means any `svg` inside a `.dg` or `.live` element. The checks:
  - `svg-ref`: an `href` or `xlink:href` not starting with `#`; `image`, `foreignObject`, `script`, `a`, `linearGradient`, `radialGradient` or `filter`; any `on*` attribute.
  - `diagram-shape`, any of:
    - an SVG without `aria-hidden="true"`, `viewBox`, `width` and `height`;
    - a `figure.dg` without exactly one `figcaption`;
    - `.lg` without `role="img"` and a non-empty `aria-label`;
    - a focusable element (`a`, `input`, `button`, `[tabindex]`) inside an `aria-hidden` subtree;
    - an id used twice on a page.
  - `diagram-pairs`, any of:
    - a wide-SVG `[data-key][data-value]` with no `[data-shown=<key>]` on the page whose text starts with the value;
    - a `[data-shown]` inside `.live`, or inside the U6 text versions, whose text does not start with its value;
    - a `[data-p]` part whose ring's `li#l<ring>` holds no `a[data-p]` for it. A `p` part is backed by its lap's `v` link.
  - `diagram-controls`:
    - a `.live` panel without `#pause-live` and `#replay-live`, each with a matching `label[for]`, all before the `.graph` element;
    - a `.lg` outside `.graph`;
    - a `.live` panel on a page with no replay `<link>`.
  - `lit-default`: a `[data-p]` part with neither class `on` nor class `au`.
  - `replay-link`: `/styles/loops-replay.css` linked on a page other than `/` and `/work`, or more than once on a page.
  - `replay-size`: `styles/loops-replay.css` over `REPLAY_LIMIT` bytes, naming the file and its size.
  - `replay-classes`: a `b<n>` or `g<n>` class on `/` or `/work` with no rule in the replay file, or a missing file while such classes exist.
  - `replay-css`, in the replay file:
    - a property other than `transform` or `opacity` inside a `@keyframes` body;
    - `infinite`, or an iteration count above 2;
    - a missing `-r` twin or Replay override for any of the five `KINDS`;
    - the `.live .ctl` show rule outside the no-preference block;
    - any `context.recordNames` entry longer than 3 characters. Names equal to a kind name or `graph` are skipped.
  - `diagram-elements`: elements inside `.dg`, `.live` and the list on `/` over 1,400, or on `/work` over 2,000.
  - `privacy-css`: the replay file holds `context.plainEmail` after `normaliseForEmail`, or `mailto:`.
  - `slots-filled`: one of the seven `SLOT_NAMES` with no `[data-slot]` element on any page. The names are written as a local constant list, checked against `registry.ts` by a test, so `scripts/verify` does not import component code.
  - `workSizeWarning`: for `/work`, `diagrams: work is N KB of 60 KB gzip` when `gzipSync` level 9 is 57,344 bytes or more.
- [ ] Every problem uses U5's form, with page `dist` for the file checks, and all are listed before exit (NFR10.15).
- [ ] `scripts/verify/types.ts`, additive and flagged for approval (Resolved contradiction 3): `VerifyContext` gains `recordNames?: readonly string[]`. When it is missing, only the name part of `replay-css` is skipped.
- [ ] `scripts/verify-built.ts`:
  - `checkSite` adds `...diagramProblems(withCss, context)` after `cssProblems`;
  - `verifyBuiltProblems` sends `workSizeWarning` for the `/work` doc to `context.notify`;
  - `main()` sets `recordNames` from the export it already loads: every timeline `stageName` and every agent slug;
  - `verifyBuilt` (U1's) is unchanged.
- [ ] `scripts/verify/a11y.ts`, A22, narrowed and flagged for approval (Resolved contradiction 1). After a `figure`, A22 now:
  - skips sibling `link` elements and `div.live` panels;
  - accepts a `table`, `ul` or `ol`, or a `div.table-wrap` whose first element child is a `table` (U5's own table wrapper).

  Every other A-item is unchanged.
- [ ] Fixtures in `tests/fixtures/diagrams/`, hand-written, a few hundred bytes each:
  - `home-ok.html` and `work-ok.html`: one live graph, one agent graph and one chart, all checks passing, with data-slot figures;
  - one failing page per check:
    - `svg-href-offsite.html`, `svg-style.html`, `svg-inline-style.html`, `svg-not-hidden.html`;
    - `no-figcaption.html`, `duplicate-id.html`;
    - `pair-missing.html`, `pair-wrong-value.html`, `lit-no-link.html`;
    - `controls-after-graph.html`, `legend-outside-graph.html`, `lit-not-in-markup.html`;
    - `escaped-name.html`, whose step name is `&lt;script&gt;alert(1)&lt;/script&gt;`;
  - replay files: `replay-ok.css`, `replay-motion-outside.css`, `replay-transition.css`, `replay-unbalanced.css`, `replay-infinite.css`, `replay-filter-keyframes.css`, `replay-missing-twin.css`, `replay-with-step-name.css`;
  - `replay-with-email.css`, which holds the placeholder `__EMAIL__`, replaced at run time (see Limits).
- [ ] The U5 passing fixture `tests/fixtures/built-site/site/`:
  - add seven decorative `<div class="dg" data-slot="<name>" aria-hidden="true"><svg aria-hidden="true" viewBox="0 0 10 10" width="10" height="10"></svg></div>` elements across `index.html` and `work/index.html`, so `slots-filled` passes (Resolved contradiction 2);
  - `shown-numbers.json` is unchanged.
- [ ] Tests:
  - `tests/verify/diagrams.test.ts`, which builds `SiteFiles` from the fixtures in memory with `parsePage`:
    - **Happy path:** `home-ok.html` and `work-ok.html` with `replay-ok.css` give `[]`.
    - **Edge cases:**
      - each bad fixture gives exactly its check, naming the page and the item;
      - a page with three faults lists all three;
      - `escaped-name.html` keeps the escaped text, and `rawProblems` finds no `<script`;
      - `replay-with-step-name.css` with `recordNames: ['inception-requirements']` fails `replay-css`, and passes without `recordNames`;
      - the placeholder replaced by the helper's test address, and separately by `mailto:x`, each fail `privacy-css`;
      - a replay link on `/about` and twice on `/` each fail `replay-link`;
      - a missing slot name fails `slots-filled`;
      - the local slot list equals `SLOT_NAMES`;
      - generated pages over 1,400 and 2,000 elements fail `diagram-elements`;
      - generated 7,681- and 7,680-byte replay files fail and pass `replay-size`.
    - **`workSizeWarning`:** warns at a page whose gzip is 57,344 bytes, made from a deterministic pseudo-random string, and returns `undefined` one byte under.
  - `tests/verify/raw.test.ts`, two new cases: `<svg><style>a{}</style></svg>` and `<svg><circle style="opacity:0"/></svg>` each fail with their page named (NFR10.34).
  - `tests/verify/a11y.test.ts`, new A22 cases:
    - **pass:** a figure followed by `div.table-wrap>table`, and a figure followed by `link` and `div.live` and then `div.table-wrap>table`;
    - **fail:** a figure followed by `p`, a figure followed by `div.table-wrap>p`, and a figure followed only by `div.live`.
  - `tests/verify/verify-built-problems.test.ts`:
    - the existing cases pass with the fixture's seven slots;
    - new: `checkSite` on a copy with a broken diagram page includes the `diagram-*` checks;
    - new: a `/work` page over 57,344 bytes gzip sends one line to `notify` and adds no problem.
- [ ] Run `bunx vitest run tests/verify tests/verify-built.test.ts`.

## Step 11: The site view, `src/lib/site/views/diagrams.ts`, and the U6 wording (BR1.1, BR1.2, BR1.6, BR3.1 to BR3.5, NFR13.6, NFR13.7, NFR8.9, R-01)

- [ ] `src/lib/site/copy.ts` gains a `// U6` section of fixed words, with no digits and no record text:
  - `PAUSE`, `REPLAY`, `EVERY_LOOP_SUMMARY` ("Every loop, as a list"), `FIX_NOT_RECORDED`, `MOVED_ON`, `REOPENED_LINE`, `NO_LOOPS_YET` ("No loops in the record yet");
  - the six number labels;
  - `passLine` parts;
  - `loopFigcaption(parts)`, `chartFigcaption`, `agentGraphFigcaption`;
  - the label-cut warning `labelCut(page, label)`.

  The existing `WAITING`, `NOT_CHECKED_AGAIN` and `approvedBy` are reused. All of it is on the NFR7.8 review list.
- [ ] `loopGraphView(data, page): LoopGraphView | undefined`:
  - It builds `shapes = ringShapes(data.exported)` and `timeline = replayTimeline(shapes)`.
  - Per ring:
    - `stepName` (U5's `stepName`) and the label cut by `fitLabel` (one `labelCut` warning per cut);
    - per lap: `findings = shown(page, { kind: 'lap', lapRef }, 'findings')`, the reviewer display name, the verdict, the review href, and the fix href or `'not-recorded'`;
    - `passes = shown(page, { kind: 'loopLaps', stepKey }, 'passes')`;
    - the decision line and href, from `approvalView`.
  - The six numbers (BR3.1): `loopTotals.loops`, `checks`, `checksFailed` and `fixedCheckedAgain`; `fixedNotCheckedAgain` only when the export value is above 0; `{ kind: 'loopExits', exit: 'approved' }`.
  - The figcaption parts and `warnings`.
  - It returns `undefined` when there are no rings.
  - Each source is asked once per page. An unresolved number is left out of the model.
  - Links are built by U3's helpers at the export's commit (NFR8.9).
- [ ] `loopGraphNumbers(view)`: every drawn `ShownNumber` (the resolved totals, each lap's findings, each loop's passes).
- [ ] `phaseBands(data)`: phase name with first and last step index, in timeline order.
- [ ] `agentGraphModel(view: AgentsView)`: model nodes and lines, with counts kept as the view's `ShownNumber`s.
- [ ] `loopChartModel(running, bands, row?)`.
- [ ] `replayStylesheet(exported)`: `ringShapes`, then `replayTimeline`, then `replayCss`. It returns `{ css, warnings }` and calls no `shown()`.
- [ ] Tests:
  - `tests/site/views/diagrams.test.ts`, over the site fixture (`fixtureSite`) and `tests/fixtures/data/receipts-valid.json`:
    - **Happy path:**
      - 5 rings in timeline order;
      - six numbers, minus `fixedNotCheckedAgain` when it is 0;
      - lap findings and passes as `ShownNumber`s with `/blob/` and `/tree/` links at the fixture commit.
    - **Edge cases:**
      - no loops returns `undefined` and records nothing;
      - an unresolved `lap` and an unresolved `loopLaps` (export copy with a lap removed after the model, or a fake `lapRef` injected through the collector) are left out and recorded once as unresolved;
      - `fixedNotCheckedAgain` 0 leaves the fifth number out, and 1 keeps it;
      - the waiting step's ring is `waiting` and its decision line is `WAITING`;
      - a 30-character step name gives one `labelCut` warning, with the full name kept in `stepName`;
      - `replayStylesheet(exported)` and `loopGraphView` give equal beat lists;
      - `agentGraphModel` keeps the view's numbers by identity;
      - `phaseBands` covers every step once.
  - `tests/site/diagrams-real.test.ts`, over the real `src/data/` and `src/content/` (as `real-site.test.ts`):
    - the shown "steps approved by Oskari", the count of `approved` exits and the count of gold rings are equal (NFR13.7, BR3.2);
    - with the collector reset, `beginPage('/')` then `loopGraphView(data, '/')` records, among resolved numbers, exactly `loopGraphNumbers(view)` (same keys and values, nothing more), and the same for `/work`;
    - unresolved entries sit only on `unresolved` and are excluded (review fixes R-01 and 2-R-03);
    - `replayStylesheet` on the real export is at most 7,680 bytes;
    - the `index.astro` assertion is added in Step 14.
  - `tests/site/copy.test.ts`: still passes. The new Home-facing words are added to its term-check list.

## Step 12: Styles, `src/styles/tokens.css` and `src/styles/diagrams.css` (TS-U6-6, NFR1.10, NFR2.7, NFR2.8, NFR12.2, R-03, R-06)

- [ ] `tokens.css`:
  - In the light `:root`, add `--cr-bg: #0b0d10`, `--cr-text: #e8eaed`, `--cr-muted: #8a9099`, `--cr-line: #5a6573`, `--cr-signal: #5cf2c4`, `--cr-glow: #5cf2c4`, `--cr-review: #ff7a7a` and `--cr-human: #ffd166`.
  - Repeat them with the same values in the dark block.
  - The 35% of `--cr-glow` is applied as `fill-opacity` in `diagrams.css`, never as a filter (Resolved contradiction 18).
- [ ] `diagrams.css`, every static rule under `.dg` and `.live` (logical-components "Styles", performance-design byte breakdown):
  - **Sizing and switch:** SVGs at `width:100%;height:auto`, with the `w` and `ph` breakpoint switch.
  - **Part states:** `on`, `dm`, `au`, `gy`; the glow default `opacity:0`.
  - **The panel:** `--cr-bg`, `position:relative`.
  - **Controls:** `.ctl{display:none}` with absolute top-right corner placement, and labels at 44 px.
  - **Focus:** outlines in `--cr-signal` inside the panel.
  - **The rest:** the LoopNumbers row, the "Every loop" list, the legend, stacked counter lines, and the agent graph and chart rules, shared across diagrams.
  - It holds no motion, gradient, filter or `url()`.
  - It is at most 3,072 bytes after stripping comments and collapsing whitespace.
- [ ] Tests:
  - `tests/site/contrast.test.ts`:
    - `NAMES` gains the eight `--cr-*` tokens;
    - `PAIRS` gains the six pairs: `--cr-text` and `--cr-muted` at 4.5:1 on `--cr-bg`; `--cr-line`, `--cr-signal`, `--cr-review` and `--cr-human` at 3:1;
    - both modes are checked;
    - a failing pair changes its colour, never the target.
  - `tests/diagrams/component-css.test.ts`:
    - **Happy path:** the measured size is at most 3,072, printed for the records.
    - **Edge cases:**
      - `cssFileProblems('styles/diagrams.css', …)` is `[]`;
      - a rule with selector `.ctl` declares `display:none`;
      - no selector lacks the `.dg` or `.live` root;
      - the measuring function counts a 3,073-byte string as over.
  - `tests/site/source-guard.test.ts`: its stylesheet list becomes `['src/styles/diagrams.css', 'src/styles/site.css', 'src/styles/tokens.css']`, and every other case is unchanged.

## Step 13: Components, slot wrappers and the registry split (frontend-components; BR1.1, BR1.2, BR2.4, BR4.2, BR5.3; NFR2.6, NFR2.8, NFR10.35; review fix R-05)

- [ ] `src/components/diagrams/`. There is no `<style>` block anywhere. Four of the components (marked below) import `../../styles/diagrams.css`. Front matter calls one view or layout function, markup uses only `map`, `&&` and ternaries, and parts are drawn with a dynamic tag and their attribute record.
  - `DiagramDefs.astro` (`prefix`): a zero-size `aria-hidden` SVG holding the `<symbol>`s and one `<marker>`.
  - `LiveLoopGraph.astro` (`size`, `page`, imports `diagrams.css`):
    - **Data:** it calls `getSiteData()` and passes it to `loopGraphView(data, page)`, prints `view.warnings` with `console.warn`, and calls `loopGraphNumbers` and `layoutRings` for both breakpoints.
    - **Markup:** `<link rel="stylesheet" href="/styles/loops-replay.css">`, then `div.live[data-slot]` holding:
      - `LiveControls`;
      - `figure.dg.graph`, which holds DiagramDefs, the wide SVG (with `data-key`, `data-value`, `data-p`), the phone SVG, the counter `ol aria-hidden`, LoopLegend and the figcaption;
      - then LoopNumbers (a `ul`), then EveryLoopList.
    - **No loops:** U5's hero fallback (hero) or `NO_LOOPS_YET` (full).
  - `LiveControls.astro`: `input.ctl#pause-live`, `label.ctl[for=pause-live]`, `input.ctl#replay-live`, `label.ctl[for=replay-live]`, all `type="checkbox"` and in no `form`.
  - `LoopNumbers.astro`: `ul.loop-numbers` with six `li`, each holding U5's `ShownCount`.
  - `LoopLegend.astro`: `div.lg` with `role="img"` and the `LEGEND` `aria-label`, a `<use>` ring, and caption lines `aria-hidden` with `g<n>` classes.
  - `EveryLoopList.astro`: `ul` with `li#l<i>` per ring, inside a `details` with `EVERY_LOOP_SUMMARY` on Home and open on Work.
    - Each pass: "pass N · reviewer · <ShownCount text="N findings"> · ready or not ready", with the review link `a[data-p="<r>.<lap>v"]`.
    - The fix link `a[data-p="<r>.<lap>f"]`, or `FIX_NOT_RECORDED`.
    - The passes ShownCount, and the decision line with `a[data-p="<r>.x"]` when it has a file.
  - `AgentGraph.astro` (imports `diagrams.css`): `figure.dg[data-slot]` with DiagramDefs, the wide and phone SVGs and the figcaption, from `agentGraphModel` and `layoutAgentGraph`.
  - `LoopChart.astro` (`size`, imports `diagrams.css`): `figure.dg` from `loopChartModel(running, phaseBands(data), row)` and `layoutLoopChart`.
  - `WorkLoop.astro`: LoopChart full (carries `data-slot="work-loop"`), then LiveLoopGraph full with `page` `/work`. It ignores `rows` (review fix R-01).
  - `GeneralDiagram.astro` (`variant`, `size`, imports `diagrams.css`):
    - at guide size, `figure.dg` with a figcaption naming the roles, followed by a `ul` text version of the constant's nodes and lines;
    - at card and thumbnail size, a decorative `div.dg[aria-hidden="true"]` with no figure (BR4.2; Resolved contradiction 4).
- [ ] `src/components/slots/`, seven wrappers that set size, variant, page and `data-slot`:
  - `HomeHero.astro` (LiveLoopGraph hero, page `/`);
  - `MethodOverview.astro` (GeneralDiagram card);
  - `WorkAgentGraph.astro` (AgentGraph with `data`);
  - `WorkLoopSlot.astro` (WorkLoop with `data.running`);
  - `GuideCardThumbnail.astro` (GeneralDiagram thumbnail);
  - `GuideGeneral.astro` (GeneralDiagram guide);
  - `GuideInThisBuildChart.astro` (LoopChart compact with `data.running` and `data.row`).
- [ ] `src/components/slots/filled.ts`: imports the seven wrappers and exports `SLOT_REGISTRY: Record<SlotName, SlotComponent | null>`, with every entry filled, and `slotComponent(name)`.
- [ ] `src/components/slots/registry.ts`: keeps `SLOT_NAMES`, `SLOT_VARIANTS`, `SlotProps`, `SlotComponent`, `SlotName` and `checkVariant`. `SLOT_REGISTRY` and `slotComponent` move out to `filled.ts`.
- [ ] `src/components/DiagramSlot.astro`: `checkVariant` and `type SlotName` come from `./slots/registry.ts`, and `slotComponent` from `./slots/filled.ts`. The markup is unchanged.
- [ ] Tests:
  - `tests/site/slots.test.ts`:
    - the import list drops `SLOT_REGISTRY` and `slotComponent`;
    - "holds the seven names, each empty" becomes a source-text case: `filled.ts`, read as text, names every slot in `SLOT_NAMES` and holds no `null` value;
    - the other three cases are unchanged.
  - `tests/site/source-guard.test.ts` passes over the new `.astro` files.
  - `bun run typecheck` passes, which includes the `.astro` imports in `filled.ts`.
  - `bunx eslint src/components` passes, with D2 active.

## Step 14: The home page and the replay endpoint (R-01, TS-U6-2, W5, NFR1.9)

- [ ] `src/pages/index.astro`:
  - remove the `slotComponent` import, the `loopRows` import, and the `heroData` constant with its comment;
  - the slot becomes `<DiagramSlot name="home-hero" />`;
  - nothing else changes.
- [ ] `src/pages/styles/loops-replay.css.ts`: `export const GET: APIRoute`, which:
  - calls `await getSiteData()` and then `replayStylesheet(data.exported)`;
  - prints each warning with `console.warn`;
  - returns `new Response(css, { headers: { 'Content-Type': 'text/css; charset=utf-8' } })`.

  It is glue of about 10 lines with no branching, covered by the build and `verify:built` (logical-components "Endpoint").
- [ ] `src/pages/work.astro` is unchanged.
- [ ] Tests:
  - `tests/site/diagrams-real.test.ts` gains: `src/pages/index.astro`, read as text, contains neither `loopRows` nor `heroData` nor `slotComponent`, and has `<DiagramSlot name="home-hero" />`.

## Step 15: Real build, `verify:built` and the preview (NFR1.9 to NFR1.13, NFR10.33, NFR10.37, Q8 A)

- [ ] Run `bun run build`. Expect:
  - `dist/styles/loops-replay.css` written;
  - any `diagrams:` warning printed once (label cuts, size);
  - no unresolved diagram number;
  - `.astro/shown-numbers.json` holds the lap and passes numbers for `/` and `/work`.
- [ ] Run `bun run verify:built`:
  - every U1, U5 and U6 check passes on every page, including `shown-list` both ways and `slots-filled`;
  - record the summary lines, the replay file size and Work's gzip size;
  - if `work-size` warns, apply `performance-design.md` "If the warning fires" steps 1 to 3 in order, and ask Oskari before any limit change.
- [ ] Run `astro build` three times more and record the median. The difference from the Step 1 baseline must be at most 5 s (NFR10.33).
- [ ] Run `bun run preview` for Oskari's look review against the mockups (light and dark, reduced motion on and off). Tuning changes stay inside the limits above, and each one re-runs the affected Step 9, 12 or 13 tests.

## Step 16: Full check (NFR10.36, NFR10.37, team Testing Posture)

- [ ] Run `bun run check`. Everything passes:
  - `writing:check`, `profile:check` and `linkedin:check` as before;
  - type check, ESLint (D1 and D2 active) and Prettier;
  - tests with at least 80% lines globally and in `src/lib/diagrams/**`, with the U5, U7 and U8 floors kept (`src/lib/site/**`, `scripts/verify/**`, `src/lib/receipts/shown.ts` included);
  - `build` and `verify:built`.
- [ ] If a floor is missed, add tests or move logic into `src/lib/diagrams/`. Never lower a floor or add an exclusion.
- [ ] Confirm with `git status` that `.gitignore`, `docs/superpowers/specs/2026-12-13-personal-site-design.md`, `vercel.json`, `src/data/brand.yaml`, `src/data/receipts.json`, `package.json`, `bun.lock`, `astro.config.ts` and `src/pages/work.astro` have no U6 change.

## Step 17: Records

- [ ] `code-summary.md` in `<R>/construction/u6-diagrams/code-generation/`:
  - a `**Developer:**` line;
  - files created and changed;
  - the test count and coverage for `src/lib/diagrams/**` and the touched folders;
  - the three replay sizes (today, cap case, 60 rings), Work's gzip size, the before and after build medians, and the `diagrams.css` measured size;
  - the U6 words on the NFR7.8 content review list;
  - the A22 and `recordNames` changes;
  - the Build and Test hand-offs: Lighthouse runs, Pause and Replay in three browsers, the by-hand A-items, and the `curl -I` probe of `/styles/loops-replay.css`.
- [ ] `source-manifest.json`: every created or changed source, test, fixture and config file.
- [ ] `traceability.json`:
  - run `bun .claude/tools/aidlc.ts engine sensor-traceability --stage code-generation --output-path aidlc/spaces/default/intents/261213-personal-site/construction/u6-diagrams/code-generation/traceability.json --write-upstream`;
  - run it again without `--write-upstream` and confirm no gap.
- [ ] `memory.md`, under Deviations, with timestamps: each resolution below that was applied.

## Step 18: Counter lines without a fade (loop-back 1, F-3, NFR2.9)

Fixes F-3 in `construction/build-and-test/test-results.md`. Only `src/lib/diagrams/replay-css.ts` and its tests change, with the matching row in the design. No timing, wording, colour or control changes.

- [x] In `src/lib/diagrams/replay-css.ts`, the `counter` keyframes become `from{opacity:0;animation-timing-function:step-start}to{opacity:1}`. A line is hidden until its beat, then fully visible, with no value in between. The fill stays `backwards`, so lines still replace each other and only the last one rests visible. The ring glow uses the same keyframes, so it also appears at once.
- [x] Then update `tests/diagrams/replay-css.test.ts`: both `counter` and `counter-r` hold exactly these frames; no `counter` frame has an opacity other than 0 or 1; the stylesheet stays under its 7,680-byte limit.
- [x] Update the `counter` row in `nfr-design/performance-design.md`.
- **As built:** the frames are `from{opacity:0}to{opacity:1}`, and `step-start` stands in the `.k-counter` rule. The built-page check allows only `opacity` and `transform` inside keyframes (NFR1.12), and it was not loosened. The behaviour is the same.
- [x] **Legend captions, added when Oskari asked for it (2026-12-28).** In `.lg .k-counter` the two delays swap places, so the captions show in both plays, not only the second. Test: exactly one caption shows at each step of both plays, and the last one stays. Update the legend text in `nfr-design/performance-design.md`.

## Step 19: Check and records (loop-back 1)

- [x] Run `bun run check`.
- [x] In Chrome, sample a counter line's opacity through one beat: only 0 and 1 may appear. Pause and Replay still work. Build and Test repeats the Lighthouse contrast audit and the three-engine replay checks.
- [x] Update `code-summary.md`, `source-manifest.json` and `traceability.json`. `traceability.json` needed no change.

## Resolved contradictions

1. **U5's A22 against U6's figures.**
   - `security-design.md` says U5's A22 is "unchanged". But `scripts/verify/a11y.ts` A22 requires a figure's next element sibling to be a `table`, `ul` or `ol`.
   - U5's own `AgentTable` and `RunningTotalsTable` start with `div.table-wrap`, and on Work the LoopChart is followed by the live graph's `link` and panel.
   - With no change, `verify:built` fails on Work and on the Loops guide.
   - **Resolution, flagged for approval:**
     - A22 also accepts a `div.table-wrap` whose first element child is a table, and skips `link` and `div.live` siblings. It is tested both ways (Step 10).
     - U6 markup takes care of the rest: LoopNumbers is a `ul`, the guide general diagram is followed by its own `ul`, and the card and thumbnail are decorative `div`s.
   - The alternative, restructuring U5's table components, is not chosen.
2. **`slots-filled` against U5's passing built-site fixture.** The fixture has no `data-slot`, so the new check would fail `verify-built-problems.test.ts`'s clean-dist case. **Resolution:** add seven decorative `data-slot` elements to that fixture. Its numbers list and summary-line count are unchanged.
3. **The `replay-css` name scan against "`types.ts`: no change".** The scan needs the export's step and agent names, which `VerifyContext` does not carry. **Resolution:** add an optional `recordNames` field, filled by `main()` from the export it already loads, and skip only the name part without it. Flagged for approval.
4. **Card and thumbnail figures.**
   - `logical-components.md` draws them as figures with aria-hidden content.
   - A figure needs a `figcaption` (`diagram-shape`) and a following list (A22), and a decorative card has neither.
   - **Resolution:** decorative `div.dg[data-slot][aria-hidden]` (BR4.2). `slots-filled` reads any `[data-slot]` element.
5. **List item ids.** The functional spec has `loop-<index>-<size>` and `loop-<index>`; `logical-components.md` settles on `l<i>`. **Resolution:** `l<i>`.
6. **Beat delay.** The functional spec writes `.b37{animation-delay:23.65s}`; `performance-design.md` uses `--d`. **Resolution:** `--d`, the later document.
7. **Replay cap.** Functional review fix R-08 says 8 KB; R-11 and the NFR documents say 7,680 bytes with a warning at 6,656. **Resolution:** 7,680 and 6,656.
8. **The model function.** `frontend-components.md` has `ringsFrom(loops, laps, rows, page)` returning named rings with `ShownNumber`s; `logical-components.md` has `ringShapes(exported)` with no names or numbers, wrapped by the view. **Resolution:** `logical-components.md`.
9. **Imports from `proof.ts`.** TS-U6-5 allows `proof.ts` types; `logical-components.md` narrows the library to `schema.ts` types and `DrawnNumber`. **Resolution:** the narrower fence.
10. **The 151-beat window.** BR2.2 says "the most recent beats that fit play and earlier rings start lit". **Resolution:** drop whole earliest rings, so no ring is half-played. The 151-beat test puts the first ring in `startLit`.
11. **"Only the view reads `getSiteData()`."** The components need the site data to call the view. **Resolution:** components call the memoised `getSiteData()` only to pass it on. Every field read and every `shown()` call is in `views/diagrams.ts`.
12. **"No page changes" (functional R-06) against review fix R-01.** **Resolution:** R-01. `index.astro` loses `loopRows`, `slotComponent` and `heroData`, and nothing else changes.
13. **Built-page tests "in the test run over `dist/`".** **Resolution:** follow `security-design.md`. The checks run in `verify:built` on the real `dist/`, with fixture tests in Vitest.
14. **The `data-label` attributes of W2 step 4.** `performance-design.md` technique 7 limits test attributes to `data-key`, `data-value` and `data-p`. **Resolution:** no `data-label`.
15. **Where U6's fixed words live.** U5 keeps every fixed sentence in `src/lib/site/copy.ts`, while `logical-components.md` names only `general.ts`. **Resolution:** the general and legend words go in `general.ts`, and the panel, list and caption words go in `copy.ts`. Both are on the NFR7.8 list.
16. **The source-guard stylesheet list.** It pins exactly `site.css` and `tokens.css`. **Resolution:** add `diagrams.css` to the expected list.
17. **The fix beat of a dim fix.** BR2.1 counts a fix beat for every NOT-READY lap, while BR1.3 keeps an unrecorded fix dim. **Resolution:** keep the beat for timing parity; the part stays dim.
18. **`--cr-glow` "at 35%" with a drop-shadow filter.** `parseTokens` needs six-digit hex, and NFR12.2 bans `filter`. **Resolution:** a six-digit token, with 35% as `fill-opacity` in `diagrams.css`.

## Requirement coverage

| Requirement | Rules and NFRs | Steps | Code | Tests |
|---|---|---|---|---|
| FR2.3 | BR1.1, BR1.2, BR3.5, NFR13.6 | 3, 11, 13 | `shown.ts`, `views/diagrams.ts` | `shown.test.ts`, `views/diagrams.test.ts`, `diagrams-real.test.ts`, `verify/diagrams.test.ts` (`diagram-pairs`) |
| FR2.7 | BR1.4, BR2.1, BR3.1, BR3.2, NFR13.7 | 5, 11 | `loop-model.ts`, `views/diagrams.ts` | `loop-model.test.ts`, `diagrams-real.test.ts` |
| FR2.8, FR4.3 | BR3.4 | 9, 11, 13 | `layout-agent-graph.ts`, `AgentGraph.astro` | `layout-agent-graph.test.ts`, `views/diagrams.test.ts` |
| FR3.5 | BR4.1, BR4.2 | 4, 9, 13 | `general.ts`, `layout-general.ts`, `GeneralDiagram.astro` | `general.test.ts`, `layout-general.test.ts` |
| FR4.4 | BR3.3 | 9, 11, 13 | `layout-loop-chart.ts`, `LoopChart.astro` | `layout-loop-chart.test.ts` |
| FR4.5 | BR1.6, BR2.6, BR5.1 to BR5.3 | 4, 9, 10, 13, 14 | `labels.ts`, layouts, `verify/diagrams.ts` | `labels.test.ts`, `verify/diagrams.test.ts`, `raw.test.ts` |
| FR4.6 | BR1.3 to BR1.5, BR2.1 to BR2.5, BR5.4 | 5 to 8, 13, 14 | `loop-model.ts`, `replay.ts`, `replay-css.ts`, `css.ts`, endpoint | `loop-model.test.ts`, `replay.test.ts`, `replay-css.test.ts`, `css.test.ts` |
| NFR1.7, NFR1.8, NFR2.9 | | 9, 15 | viewbox, layouts | layout tests; Lighthouse at Build and Test |
| NFR1.9 to NFR1.13 | BR5.1 | 8, 9, 10, 12 | `replay-css.ts`, `diagrams.css`, `verify/diagrams.ts` | `replay-css.test.ts`, `component-css.test.ts`, `budgets.test.ts`, `verify/diagrams.test.ts` |
| NFR3.2 to NFR3.5 | BR2.2 to BR2.5, BR5.4 | 6, 7, 8 | `replay.ts`, `replay-css.ts`, `css.ts` | `replay.test.ts`, `replay-css.test.ts`, `css.test.ts` |
| NFR2.6 to NFR2.8 | BR2.4, BR5.3 | 10, 12, 13 | components, `tokens.css`, `diagrams.css`, `a11y.ts` | `verify/diagrams.test.ts`, `contrast.test.ts`, `component-css.test.ts`, `a11y.test.ts` |
| NFR4.3 | BR1.6 | 4, 9 | layouts, `labels.ts` | layout and label tests |
| NFR5.28, NFR10.35, NFR10.36 | TS-U6-5 | 2, 8 | `eslint.config.ts`, `vitest.config.ts` | `tests/diagrams/lint.test.ts`, `replay-css.test.ts` |
| NFR6.18, NFR6.19, NFR10.34, NFR12.2 | | 2, 10 | `verify/diagrams.ts` | `headers.test.ts`, `verify/diagrams.test.ts`, `raw.test.ts` |
| NFR8.9, NFR11.19 | BR3.5 | 3, 11 | `shown.ts` | `shown.test.ts`, `tests/lib`, `tests/receipts` unchanged |
| NFR10.33, NFR10.37 | | 1, 10, 15 | `verify-built.ts` | `verify-built-problems.test.ts`; build timings at Build and Test |
| NFR7.8 | | 4, 11 | `general.ts`, `copy.ts` | content review by hand |
| Infrastructure option A | | 2 | none (`vercel.json` unchanged) | `headers.test.ts` |

## Sources

- `construction/u6-diagrams/functional-design/` `functional-spec.md`, `rules.md`, `frontend-components.md`, `functional-design-questions.md`, both review-fix sections.
- `construction/u6-diagrams/nfr-requirements/` `performance-requirements.md`, `security-requirements.md` (review fixes R-01 to R-06), `tech-stack-decisions.md`.
- `construction/u6-diagrams/nfr-design/` `performance-design.md`, `security-design.md`, `logical-components.md` (review fixes iterations 1 and 2).
- `construction/u6-diagrams/infrastructure-design/infrastructure-specification.md` and `memory.md` (option A, 2026-12-21).
- `inception/units-generation/unit-of-work.md` (U6 and its 2026-12-20 note); `inception/requirements-analysis/requirements.md`; `inception/refined-mockups/design-system-mapping.md` (control-room tokens).
- Format: U8's `code-generation-plan.md` and `unit-test-instructions.md`, U5's `code-generation-plan.md`.
- Code read:
  - **Receipts:** `src/lib/receipts/shown.ts`, `schema.ts`.
  - **Site library:** `src/lib/site/shown.ts`, `data.ts`, `types.ts`, `views/loop.ts`.
  - **Components and pages:** `src/components/slots/registry.ts`, `DiagramSlot.astro`, `InThisBuildBlock.astro`, `MethodCard.astro`, `LoopTable.astro`, `ShownCount.astro`, `AgentTable.astro`, `RunningTotalsTable.astro`; `src/layouts/GuideLayout.astro`; `src/pages/index.astro`, `work.astro`; `src/styles/tokens.css`.
  - **Checks:** `scripts/verify/css.ts`, `contrast.ts`, `types.ts`, `page.ts` (`nextElementSibling`), `a11y.ts` (A22, A23); `scripts/verify-built.ts`.
  - **Config:** `eslint.config.ts`, `vitest.config.ts`, `package.json`, `vercel.json`, `astro.config.ts`.
  - **Tests and fixtures:** `tests/site/slots.test.ts`, `headers.test.ts`, `contrast.test.ts`, `source-guard.test.ts`, `shown.test.ts`, `fixture.ts`, `real-site.test.ts`; `tests/verify/css.test.ts`, `helpers.ts`, `verify-built-problems.test.ts`; `tests/linkedin/lint.test.ts`; `tests/fixtures/site/receipts.json`; `tests/fixtures/built-site/`.

## Assumptions & Open Questions

1. **Open question for Oskari (A22).**
   - Approve the narrowed A22 in `scripts/verify/a11y.ts` (Resolved contradiction 1).
   - The alternative is to change U5's table components so a `table` is the first element after each figure. That is a larger U5 markup change, which also shifts U5's `region` and `tabindex` wrappers (A20/A21 styling).
   - Default if no answer: the narrowed A22.
2. **Open question for Oskari (`recordNames`).** Approve the optional `VerifyContext.recordNames` field (Resolved contradiction 3). Without it, the second net of NFR10.35 (the built-file name scan) is dropped, and only the `replayCss` input type and its hostile-name unit test remain.
3. **Vitest and `.astro` files.** Vitest cannot import `.astro` files, so `filled.ts` and the components are not unit-tested. They are covered by `typecheck`, the build and `verify:built`. `filled.ts` and the endpoint count against the global 80% only.
4. **`--d` and the shorthand.** An undefined `--d` leaves a part unanimated in Chrome, Safari and Firefox (`performance-design.md` assumption). If Build and Test finds otherwise, the kind rules gain `var(--d,0s)`, and parts with no beat drop their `k-*` class.
5. **Real export headroom.** Today's export is expected to fit within 1,400 (Home) and 2,000 (Work) elements, 7,680 bytes of replay CSS, and 60 KB gzip on Work. Step 15 records the actual numbers. If one is exceeded, the documented fallbacks apply; no limit is raised without Oskari.
6. **Command 3 of the test instructions.** As in U8, a unit-scoped coverage run may exit non-zero only because an earlier Unit's per-folder floor matches no file. The authoritative floor check is the full `bun run test`.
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
