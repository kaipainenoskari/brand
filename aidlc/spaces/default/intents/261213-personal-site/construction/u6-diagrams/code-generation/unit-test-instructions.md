# Unit test instructions: u6-diagrams

Builds on:
- `code-generation-plan.md` (this folder);
- `construction/u6-diagrams/nfr-design/logical-components.md` ("Test configuration", "Test files and fixtures", "Lint configuration", both review-fix sections);
- `security-design.md` ("Which test proves each requirement", "The block-aware CSS reader");
- `performance-design.md` ("Size and the fallback", "Element counts", "Component stylesheet");
- `nfr-requirements/security-requirements.md` (NFR10.36, NFR10.37);
- the Vitest setup from U1, U5 and U7: V8 coverage over `src/**/*.ts` and `scripts/**/*.ts`, a global `lines: 80`, `setupFiles: ['tests/setup/no-network.ts']`, `unstubGlobals: true`.

## Runner

Vitest is already set up. U6 adds no package and no test tooling (TS-U6-4). The tests use only:
- `vitest`;
- `eslint` (the `ESLint` class, as `tests/linkedin/lint.test.ts` does);
- `ultrahtml`, through U5's `scripts/verify/page.ts`;
- `node:fs`, `node:path` and `node:zlib`.

Changes to `vitest.config.ts`:
- one line, `'src/lib/diagrams/**': { lines: 80 }`, after the U8 lines;
- the global floor and every U5, U7 and U8 floor stay, as do `include`, `exclude`, `setupFiles` and `unstubGlobals`;
- no exclusion is added. `src/lib/diagrams/types.ts` is already excluded by `**/types.ts`.

What the tests import:
- `src/lib/diagrams/*`;
- `src/lib/site/views/diagrams.ts`, `src/lib/site/shown.ts` and `src/lib/receipts/shown.ts`;
- `scripts/verify/css.ts`, `diagrams.ts`, `a11y.ts`, `raw.ts`, `page.ts` and `contrast.ts`;
- `scripts/verify-built.ts`;
- `src/components/slots/registry.ts` (never `filled.ts` or any `.astro` file, which Vitest cannot load).

No test imports `astro:content`, starts a child process, runs a build, or stubs `fetch`.

## Commands

All commands run from the repository root, as written.

**1. U6's tests, unit-scoped, without coverage:**

```
bunx vitest run tests/diagrams tests/site/views/diagrams.test.ts tests/site/diagrams-real.test.ts tests/site/shown.test.ts tests/site/slots.test.ts tests/site/contrast.test.ts tests/site/headers.test.ts tests/site/source-guard.test.ts tests/site/copy.test.ts tests/verify
```

**2. Regression for the Units U6 touches.** U3's tests must pass unchanged (NFR11.19), and U5's with only the changes the plan names:

```
bunx vitest run tests/lib tests/receipts tests/site tests/verify tests/verify-built.test.ts tests/lint-no-network.test.ts tests/linkedin/lint.test.ts tests/github/lint.test.ts
```

**3. U6's own coverage floor, unit-scoped.** Run it as its own command, with no step after it:

```
bunx vitest run tests/diagrams tests/site/views/diagrams.test.ts tests/site/diagrams-real.test.ts --coverage '--coverage.include=src/lib/diagrams/**'
```

- The narrowed `include` measures only `src/lib/diagrams/`, so the global 80% and the U6 floor apply to U6's library alone. No threshold is changed.
- If this exits non-zero only because a U5, U7 or U8 per-folder floor matches no file in this run, with every test passing, record that with U6's results. It is not a failed test.
- For the U6 files under existing floors, read the per-file line figures in the report of the full run (Command 5). The working target is 80% or more for each:
  - `src/lib/site/views/diagrams.ts`;
  - `scripts/verify/css.ts`;
  - `scripts/verify/diagrams.ts`;
  - `src/lib/receipts/shown.ts`.

  The folder floors are authoritative.

**4. The real output.** No network and no environment:

```
bun run build
bun run verify:built
```

**5. One area at a time**, for example:

```
bunx vitest run tests/diagrams/replay-css.test.ts
bunx vitest run tests/verify/diagrams.test.ts
bunx vitest run tests/diagrams/lint.test.ts
```

The project-wide `bun run check` runs everything, including `vitest run --coverage` with every floor on the full suite, then the build and `verify:built`. Build and Test runs it once for the assembled project.

## Test files

Each module has its happy path and at least two edge or error cases. The cases are listed in the plan's steps; the intent per file is:

| File | Happy path | Edge and error cases | Covers |
|---|---|---|---|
| `tests/diagrams/lint.test.ts` (new) | `./replay.ts` and `import type` from `../receipts/schema.ts` pass at `src/lib/diagrams/x.ts`; a plain `{a}` passes in `.astro` | `fetch`, `process.env`, `Date.now()`, `performance.now()`, `globalThis`, `Bun`, `import.meta`, `import()`, `node:fs`, `../site/data.ts`, and value imports of `../receipts/shown.ts` and `../receipts/schema.ts` are each reported; `set:html` in `src/components/diagrams/x.astro` and `src/components/slots/x.astro` is reported; the pattern counts from `calculateConfigForFile` | NFR5.28, NFR10.35, TS-U6-5 |
| `tests/site/headers.test.ts` (one new case) | no `Cache-Control` block's source matches `/styles/loops-replay.css` | the matcher does match `/_astro/x.css` against `/_astro/(.*)` (no vacuous pass); the four existing cases are unchanged | infrastructure option A, NFR6.18 |
| `tests/site/shown.test.ts` (new cases) | `lap` and `loopLaps` resolve with value, key and `/blob/` or `/tree/` link | unknown `lapRef`, unknown `stepKey`, a step with no loop: each is undefined and unresolved; a 0-findings lap is 0, not undefined | BR3.5, NFR13.6, NFR11.19 |
| `tests/diagrams/general.test.ts` (new) | the listed nodes and loop parts | no digit anywhere (BR4.1); every verb is in the three; every line's nodes exist | BR4.1, NFR7.8 |
| `tests/diagrams/labels.test.ts` (new) | a short label is unchanged | exactly 22; 23 cut at a word with `…`; one long word cut hard; an astral character counts as one; empty | BR1.6, NFR4.3 |
| `tests/diagrams/loop-model.test.ts` (new) | timeline order, one ring per step with laps | problem only on NOT-READY; fix lit, lit, dim; gold on `approved` and `oskari-changes` only; none on `not-checked-again`; grey `reworked` and `revisited`; waiting; no loops; orphan loop skipped | BR1.3 to BR1.5, BR2.1, NFR13.7 |
| `tests/diagrams/replay.test.ts` (new) | 77 beats: 0.75 s and 57.75 s | 83 beats: 0.70 s; 150 beats: 0.40 s and 60 s; 151 beats: window, first ring `startLit`; 0 rings; 1 ring; order inside a ring | BR2.2, NFR3.2 |
| `tests/verify/css.test.ts` (extended) | the replay file with motion inside the no-preference block passes | `cssBlocks`: nesting, braces in comments and strings, unbalanced; motion outside the block; `transition` anywhere; `site.css` with motion; other paths named `loops-replay.css`; fail-closed; a nested or widened prelude does not qualify | NFR3.5, BR5.4, TS-U6-4 |
| `tests/diagrams/replay-css.test.ts` (new) | today's export gives one no-preference block and no warning | only `transform` and `opacity` in keyframes; twins, kind rules and overrides for five kinds; Pause; controls show rule inside the block; legend with no `infinite`; no `startLit` beats; hostile names absent; cap case at most 7,680; 60 rings warn; 120 rings drop highlights; highlight block is `opacity` only; injected-limit third warning; prints three sizes; counter frames hold only 0 and 1; `step-start` on the counter kind only; today's file under 7,680 bytes; one legend caption at each step of both plays | NFR1.9, NFR1.12, NFR2.8, NFR2.9, NFR3.2 to NFR3.4, NFR10.35 |
| `tests/diagrams/layout-rings.test.ts` (new) | 20 rings, wide and phone | inside the viewBox at 1, 20 and 35; control corner empty; no beat on a group; no `transform` on an `r<i>` part; wide and phone parity; integer coordinates; no `style`; `#` hrefs only | NFR1.8, NFR4.3, R-04, R-06 |
| `tests/diagrams/layout-agent-graph.test.ts` (new) | 8 agents inside the viewBox | 1 and 15 agents; no label overlap; every line has a verb; a long name cut; phone rows of 10 | NFR4.3, BR3.4 |
| `tests/diagrams/layout-loop-chart.test.ts` (new) | end labels equal the last values | bands cover every step; compact marker at the worked step; 1 and 40 steps; at most one decimal; no marker without a row | BR3.3, NFR1.11 |
| `tests/diagrams/layout-general.test.ts` (new) | both variants at guide size fit | card and thumbnail fit; no `num`; no digit | BR4.1 |
| `tests/diagrams/budgets.test.ts` (new) | today's export is under 1,400 (Home) and 2,000 (Work) | cap case at most 2,200 (Home) and 3,000 (Work); a 36-ring model still fits | NFR1.13 |
| `tests/verify/diagrams.test.ts` (new) | `home-ok.html`, `work-ok.html` and `replay-ok.css` give no problem | each bad fixture gives exactly its check; three faults on one page are all listed; escaped name and `rawProblems`; name scan with and without `recordNames`; `privacy-css` (run-time address and `mailto:`); `replay-link` on `/about` and twice; `slots-filled`; the local slot list equals `SLOT_NAMES`; element and size limits at the boundary; `workSizeWarning` at and under 57,344 bytes | BR5.1 to BR5.3, NFR1.9 to NFR1.13, NFR2.6, NFR2.8, NFR3.3, NFR6.18, NFR6.19, NFR10.37, NFR12.2, NFR13.6 |
| `tests/verify/raw.test.ts` (two new cases) | the existing cases | `<svg><style>` and `<circle style=…>` in an `svg` each fail with the page named | NFR10.34 |
| `tests/verify/a11y.test.ts` (new A22 cases) | a figure followed by `div.table-wrap>table` passes; a figure followed by `link`, `div.live`, then the table wrapper passes | a figure followed by `p`, by `div.table-wrap>p`, or only by `div.live` fails | NFR2.6 (Resolved contradiction 1) |
| `tests/verify/verify-built-problems.test.ts` (extended) | the existing cases pass with the fixture's seven slots | `checkSite` reports the `diagram-*` checks on a broken diagram page; Work over 57,344 bytes gzip goes to `notify`, not to problems | NFR1.11, NFR10.37 |
| `tests/site/views/diagrams.test.ts` (new) | five rings and the six numbers with record links at the fixture commit | no loops gives `undefined`; an unresolved `lap` or `loopLaps` is left out and recorded; `fixedNotCheckedAgain` 0 and 1; waiting step; label cut warning; equal beat lists with `replayStylesheet`; `agentGraphModel` keeps the numbers; `phaseBands` covers every step | BR1.1, BR1.2, BR1.6, BR3.1, NFR13.6, NFR8.9 |
| `tests/site/diagrams-real.test.ts` (new) | approved count equals `approved` exits equals gold rings, on the real export | recorded equals drawn (resolved only) on `/` and `/work`; unresolved excluded; real replay file at most 7,680 bytes; `index.astro` has no `loopRows`, `heroData` or `slotComponent` | NFR13.7, BR3.2, R-01, 2-R-03 |
| `tests/site/contrast.test.ts` (extended) | the six `--cr-*` pairs pass in both modes | every existing pair is unchanged; a missing or non-hex `--cr-*` token throws in `parseTokens` | NFR2.7, TS-U6-6 |
| `tests/diagrams/component-css.test.ts` (new) | `diagrams.css` measures at most 3,072 bytes | passes `cssFileProblems`; `.ctl{display:none}`; every selector under `.dg` or `.live`; the measurer counts 3,073 as over | NFR1.10, NFR2.8, R-03 |
| `tests/site/slots.test.ts` (changed) | `filled.ts`, read as text, names all seven slots | it holds no `null`; type-level rejection of an unknown name; variants; `checkVariant` cases unchanged | R-05 |
| `tests/site/source-guard.test.ts` (changed list) | the three stylesheets are clean | the new `.astro` files hold no banned directive; the list now includes `diagrams.css` | NFR10.16, NFR10.35 |
| `tests/site/copy.test.ts` (unchanged cases) | the new U6 words have no digit | the Home-facing U6 words hold no AI-DLC term | NFR7.8 |

Helper, not a test file: `tests/diagrams/models.ts`, with:
- `syntheticRings({ rings, lapsPerRing, notReady })`, for any beat count (77, 83, 150, 151, the cap case, 60 and 120 rings);
- `syntheticExport(…)`, a copy of `tests/fixtures/site/receipts.json` grown in memory;
- `hostileExport()`, whose `stageName`s hold `}`, `{`, `<`, `"`, `*/` and `</style>`.

Expected values are written in the tests, never computed by the code under test.

## Fixtures

New fixtures are under `tests/fixtures/diagrams/`. They are hand-written, a few hundred bytes each, and committed.

| Fixture | Holds |
|---|---|
| `home-ok.html`, `work-ok.html` | one live panel (controls before `figure.graph`, legend inside it, LoopNumbers `ul`, the "Every loop" list with `data-p` links), one agent graph and one chart; every slot's `data-slot`; all checks pass |
| `svg-href-offsite.html`, `svg-style.html`, `svg-inline-style.html`, `svg-not-hidden.html` | `svg-ref`, and the raw `style` checks inside SVG, and `diagram-shape` |
| `no-figcaption.html`, `duplicate-id.html` | `diagram-shape` |
| `pair-missing.html`, `pair-wrong-value.html`, `lit-no-link.html` | `diagram-pairs` |
| `controls-after-graph.html`, `legend-outside-graph.html` | `diagram-controls` |
| `lit-not-in-markup.html` | `lit-default` |
| `escaped-name.html` | a step name of `&lt;script&gt;alert(1)&lt;/script&gt;`, as text |
| `replay-ok.css` | a small valid replay file: one no-preference block, five kinds with twins and overrides, Pause, the show rule, the legend, two beat classes |
| `replay-motion-outside.css`, `replay-transition.css`, `replay-unbalanced.css`, `replay-infinite.css`, `replay-filter-keyframes.css`, `replay-missing-twin.css` | one `replay-css` or `css-motion` failure each |
| `replay-with-step-name.css` | the text `inception-requirements` inside a rule, for the name scan |
| `replay-with-email.css` | the placeholder `__EMAIL__`, replaced at run time with the existing test helper's address, or with `mailto:x` |

Changed fixture: `tests/fixtures/built-site/site/` gains seven decorative `div.dg[data-slot][aria-hidden="true"]` elements with a tiny `svg`, so U5's clean-dist case passes `slots-filled`. Its `shown-numbers.json` is unchanged.

Reused fixtures:
- `tests/fixtures/site/receipts.json`, with exits `approved`, `reopened`, `waiting`, `no-gate` and `not-checked-again`, a two-lap loop, and `review` and `diary` fix sources;
- `tests/fixtures/data/receipts-valid.json`;
- the real `src/data/receipts.json` and `src/content/`, read-only, in `diagrams-real.test.ts`, `replay-css.test.ts` and `budgets.test.ts`.

Fixture rules:
- **Odd data is built in the test.** Cases needing a lap with cause `oskari-changes`, `reworked` or `revisited`, no loops, a waiting step, or a long or hostile name change a copy of a loaded fixture (`copyExport`) rather than adding JSON files. The receipts fixtures are not edited (NFR11.19).
- **Size and element limits are tested with generated strings**, not committed files.
- **No fixture holds** Oskari's address in any form, any plain email address, `mailto:` outside the run-time replacement, or the words "Applied AI Engineer". Any identity line in a fixture uses `Software Engineer`.
- **CRLF:** the HTML and CSS readers in `scripts/verify` are line-ending agnostic, so no CRLF copy is committed.

Estimated volume: about 230 cases in about 24 files. Standard strategy is 5 to 8 per component as a minimum, with more where a rule has several fixed outcomes (BR1.3 to BR1.5, BR2.2, each `diagramProblems` check).

## The offline and no-secret guarantee

- `tests/setup/no-network.ts` makes `fetch` throw in every test file. No U6 test stubs `fetch`.
- No U6 test needs a network, a token or an environment variable.
- Tests that call `shown()` reset the collector first (`fixtureSite`, or `resetCollector` plus `setProofContext`), so the global collector never leaks between tests.
- No U6 test writes outside `tests/.tmp/`. `verify-built-problems.test.ts` keeps its existing temporary copies there.

## Coverage floors

- 80% lines globally, as before.
- 80% lines in `src/lib/diagrams/**`, on its own (NFR10.36, team Testing Posture).
- U6's other new and changed TypeScript sits under floors that already exist:
  - `src/lib/site/views/diagrams.ts` under `src/lib/site/**`;
  - `scripts/verify/css.ts`, `diagrams.ts` and `a11y.ts` under `scripts/verify/**`;
  - U3's change under `src/lib/receipts/shown.ts`;
  - the endpoint and `src/components/slots/*.ts` under the global floor.
- `.astro` files are outside `include`, as before. The endpoint and `filled.ts` cannot be imported by Vitest. They are proved by `typecheck`, the build and `verify:built`.
- No exclusion is added and no floor is lowered. If a folder falls short, add tests or move logic into `src/lib/diagrams/`.
- Build and Test checks every floor on the full suite with `bun run test`. Command 3 is U6's own look at its library.

## Expected results

- **Commands 1 and 2:** every test passes.
  - U3's tests need no edit (NFR11.19).
  - U5's tests change only where the plan says: the new cases, `slots.test.ts`'s import list and one case, the stylesheet list in `source-guard.test.ts`, and the seven slots in the built-site fixture.
- **Command 3:** every test passes, and `src/lib/diagrams/**` reports at least 80% lines.
- **Command 4:**
  - the build prints any `diagrams:` warning once and writes `dist/styles/loops-replay.css`;
  - `verify:built` prints one summary line per page and `verify:built: every page in dist/ passed`, with no `diagram-*`, `replay-*`, `privacy-css` or `slots-filled` problem;
  - a `work-size` line, if one is printed, is a notice and not a failure.
- **`replay-css.test.ts`** prints three `diagrams: replay size …` lines (today, cap case, 60 rings), and **`component-css.test.ts`** prints the measured `diagrams.css` size. Both go into Build and Test's results.
- **No test output** contains a plain email address, a token-shaped string or an HTTP request.

## Home redesign (2026-12-28)

The tests for the rings, the replay, the legend and the loop model are gone with their code. New or rewritten:

```
bunx vitest run tests/diagrams tests/scripts tests/site tests/verify tests/verify-built.test.ts
```

| Files | What they prove |
|---|---|
| `tests/diagrams/{vec,thread,camera,story-timing,still}.test.ts` | one curl per check, sizes, colours that resolve only at a later pass, the ring in view on both screens, chapters one at a time |
| `tests/site/home-story.test.ts`, `tests/site/views/thread.test.ts` | the story follows the record, and the build stops when it does not |
| `tests/scripts/*.test.ts` | the script with a small stand-in page (`fake-page.ts`): story, exploring, keyboard, reduced motion, missing or lost graphics |
| `tests/verify/{budgets,raw,diagrams,css,a11y}.test.ts` | the one allowed script, its limits, and drawn totals against listed totals |

`tests/scripts` stubs browser names with `vi.stubGlobal`; the earlier line that no test stubs them applies to `fetch` only.
