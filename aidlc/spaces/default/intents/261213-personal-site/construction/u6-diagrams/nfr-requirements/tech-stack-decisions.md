Builds on: `construction/u6-diagrams/functional-design/functional-spec.md` ("Decisions taken here" 1 to 8, W2, W5, W7, "Change to U3's receipts code", "Change to U5's build checks", both "Review fixes" sections), `rules.md` (BR1.1, BR2.2 to BR2.5, BR4.1, BR5.1 to BR5.4), `frontend-components.md` ("Pure modules", "Diagram view functions", hierarchy), `functional-design-questions.md` (Q1, Q2, Q4, Q5, Q8, all A), `performance-requirements.md` and `security-requirements.md` in this folder, U5's tech stack (TS-14 to TS-19), U7's and U8's tech-stack decisions (the pure-library lint fences, TS-U7-6, TS-U8-1), and the stack as built by U1 to U8 (`package.json`, `astro.config.ts`, `eslint.config.ts`, `vitest.config.ts`).

# Tech stack decisions: u6-diagrams

U6 adds no dependency. It uses the same runtimes, packages and versions as U5 to U8: Bun 1.4.5, Node 24.x, Astro ^7.5.2 (static output, `inlineStylesheets: 'never'`), TypeScript ~6.0.3 strict, Vitest ^5.1.2 with V8 coverage, ESLint ^10.17.0 with `typescript-eslint` and `eslint-plugin-astro` ^3.2.3, Prettier with its Astro plugin, and `ultrahtml` 1.7.0 for reading built pages in tests. `bun.lock` is installed with `--frozen-lockfile` (U1 NFR5.5) and does not change. The decisions below are a fresh series for this Unit, TS-U6-1 onwards.

| ID | Decision | New dependency |
|---|---|---|
| TS-U6-1 | Pure TypeScript layout functions, drawn by Astro components as inline SVG | none |
| TS-U6-2 | The replay stylesheet is a static Astro endpoint at a fixed path, `/styles/loops-replay.css` | none |
| TS-U6-3 | The replay is CSS only: shared keyframes per part kind, one delay class per beat, twin `-r` keyframes for Replay, checkboxes for Pause and Replay | none |
| TS-U6-4 | No new dependency | none |
| TS-U6-5 | Where the new modules live, and the lint fences around them | none |
| TS-U6-6 | Control-room tokens in `tokens.css`, checked by the existing contrast test | none |
| TS-U6-7 | Test approach: unit tests on pure functions, built-page tests on `dist/`, look judged in previews | none |

## TS-U6-1: Pure TypeScript layout, drawn by Astro as SVG

**Context.** Every diagram is drawn at build time from the receipts (FR4.5), must work with no script (Q1 A) and no inline style (CSP `style-src 'self'`), needs two viewBoxes (wide and phone, NFR4.3), and must be testable for positions, order and honesty (NFR10.36, NFR13.7). Q2 A chose this approach.

**Decision.** Pure functions in `src/lib/diagrams/` (`layoutAgentGraph`, `layoutLoopChart`, `layoutRings`, `layoutGeneral`, `ringsFrom`, `fitLabel`) turn a diagram model into positioned parts for a given viewBox. One Astro component per diagram writes the SVG from those parts, using classes and presentation attributes only (`x`, `y`, `d`, `r`, `fill`, `stroke`, `opacity`, `stroke-dasharray`, `transform` as an attribute). Repeated ring parts may be drawn from `<symbol>` with same-document `<use href="#…">` (NFR1.11); that is NFR Design's call.

**Consequences.** Positions, order and lit states are unit-tested without rendering. Every visual change is code, which Oskari tunes in local previews (Q8 A). Edge routing stays simple because the graphs are small and regular (one orchestrator, up to about 15 agents, up to about 35 rings).

**Alternatives rejected.**
- **Mermaid at build time.** Renders through a headless browser (a large dependency and a slow build step, against NFR10.33), writes a `<style>` element inside its SVG (refused by the CSP and by NFR10.34), and cannot draw the ring-and-lap model or carry `data-value` attributes for BR5.2.
- **D3 (`d3-shape`, `d3-scale`) run at build time.** Would save a little path arithmetic for the loop chart, but adds a dependency for what a few lines of linear scaling do, and its layout helpers (force, hierarchy) suit irregular graphs, not these fixed shapes.
- **A layout library such as ELK or dagre.** Good for large unknown graphs; these graphs have a fixed, designed layout from the mockups, and an automatic layout would fight it.
- **Hand-drawn static SVG files.** Cannot follow the record as it grows, and the numbers would be typed, which BR1.1 forbids.

## TS-U6-2: The replay stylesheet is a static Astro endpoint at a fixed path

**Context.** The replay's delays come from the record, so the CSS must be generated each build. The CSP allows styles only from same-origin files: no `<style>` element, no `style=` attribute (Q4 A). Only Home and Work need it (NFR1.10).

**Decision.** `src/pages/styles/loops-replay.css.ts` exports a `GET` handler that builds the ring model once from the site data, calls `replayTimeline` and `replayCss`, and returns `text/css`. In static output Astro writes it to `dist/styles/loops-replay.css`. LiveLoopGraph writes `<link rel="stylesheet" href="/styles/loops-replay.css">` just before its panel, so only Home and Work link it and no page file or layout changes. The path has no content hash; `vercel.json` gives the `immutable` header only to `/_astro/`, so the host revalidates it and a new build is never served stale.

**Consequences.** One file, built in Astro's own pipeline, visible to `verify:built`'s CSS scans like every other stylesheet. A stylesheet linked in the body is valid HTML; in Chrome it holds back painting of the content after it until it loads, so the graph does not flash its lit state first.

**Alternatives rejected.**
- **Astro scoped `<style>` with `define:vars`.** Writes inline `style=` attributes, which the CSP refuses (NFR10.34).
- **An Astro integration that writes the file at `astro:build:done`.** Works, but the file appears after the pages are built, outside Astro's asset handling, and a second place would have to rebuild the ring model.
- **A hashed file under `/_astro/` through a Vite plugin.** Gains long caching for a file of about 4 KB, at the cost of a plugin and a manifest lookup for the link.
- **Putting the replay rules in U6's component CSS.** Component CSS is static; the per-beat delays depend on the record.

## TS-U6-3: CSS-only replay with shared keyframes, delay classes and twin keyframes

**Context.** Q1 A removed the script, Q5 A asked for a replay that runs once, rests lit, and has Replay and Pause. NFR1.9 caps the file at 7.5 KB, NFR1.12 allows only `transform` and `opacity` to animate, and NFR3.3 needs nothing to move under reduced motion.

**Decision.**
- One keyframes block per part kind (`light`, `pulse-round`, `pulse-exit`, `gold`, `counter`), each animating only `opacity` or `transform`, starting dim and ending at the lit default that the markup already shows (R-10).
- One rule per kind sets `animation-name`, the shared beat `animation-duration` and `animation-fill-mode: both`; one class per beat (`.b37`) sets only `animation-delay` (R-11).
- An identical twin set with an `-r` suffix, and five rules `#replay-live:checked ~ .graph .k-<kind> { animation-name: <kind>-r }`: changing the name restarts the animation, both when checking and when unchecking.
- `#pause-live:checked ~ .graph *` sets `animation-play-state: paused`.
- Everything animated sits inside `@media (prefers-reduced-motion: no-preference)`.

**Consequences.** The file grows by about 27 bytes a beat and 45 bytes a ring, which keeps the cap case at about 6.8 KB. Replay depends on browsers restarting an animation when its name changes; the functional design records that as an accepted assumption, and Build and Test checks it in Chrome, Safari and Firefox (NFR3.4).

**Alternatives rejected.**
- **A small script.** Rejected by Oskari in Q1 A; it would change the CSP and U1's no-script check.
- **SMIL `<animate>` inside the SVG.** Works without script, but CSS media queries cannot turn it off for reduced motion and CSS cannot pause it, so NFR3.3 and NFR3.4 would fail.
- **One keyframes block per beat.** Simplest to write, but about 150 blocks at the cap would pass 7.5 KB several times over.
- **Animating `offset-path` or `filter` for pulses and glow.** Uneven browser support for `offset-path`, and `filter` animation is costly on phones (NFR1.12); a rotated group and an opacity copy do the same.

## TS-U6-4: No new dependency

**Context.** Every dependency is supply-chain risk and lockfile churn for a one-person site, and the earlier Units kept the list short (U1 NFR5.5).

**Decision.** U6 uses only Astro, TypeScript and the test tools already installed. Built-page tests read HTML with `ultrahtml` and U5's helpers in `scripts/verify/page.ts`; contrast uses `scripts/verify/contrast.ts`. For CSS, `scripts/verify/css.ts` gains one small function, a brace-depth block reader that returns each `@media` and `@keyframes` block with its name (the at-rule prelude) and its body, after `stripComments`. NFR1.12 (only `transform` and `opacity` inside keyframes), NFR3.3 and NFR3.5 (animation only inside the no-preference block) use it, on the generated string and on the built file. U5's `cssRules` stays for flat rule lookups; it flattens nesting and drops the at-rule names, so it cannot place a declaration inside or outside a block (review fix R-01).

**Alternatives rejected.**
- **A CSS parser such as PostCSS for the stylesheet tests.** More exact for arbitrary CSS, but the generated file has a fixed, shallow shape (one level of `@media` holding rules and `@keyframes`), which a brace-depth reader of a few dozen lines handles and its tests cover; the parser would be a new dev dependency for one file.
- **Playwright or a visual-diff tool for the motion.** Would test what the eye sees, but the team practice leaves smoke-check tooling to Build and Test, and the look is judged by Oskari (Q8 A).

## TS-U6-5: Where the new modules live, and the lint fences

**Context.** BR1.1 lets only U6's view functions read the site data. NFR5.28 and NFR10.36 need the layout code to be pure, and NFR10.35 needs record text kept out of raw HTML. U7 and U8 already fence their pure libraries by lint (TS-U7-6, TS-U8-1).

**Decision.**
- `src/lib/diagrams/`: pure modules (`general.ts`, `loop-model.ts`, `replay.ts`, `replay-css.ts`, `layout-*.ts`, `labels.ts`). An ESLint block applies `pureGlobals('src/lib/diagrams')` and `pureSyntax('src/lib/diagrams')` (no `fetch`, `process`, `Bun`, `Date`, `performance`, `globalThis`, `import.meta`, dynamic import), bans every `node:` import, and bans imports of `src/lib/site/**`. It may import types from `src/lib/receipts/schema.ts` and `src/lib/receipts/proof.ts`.
- `src/lib/site/views/diagrams.ts`: `loopGraphView` and `phaseBands`, the only U6 code that reads `getSiteData()` and calls `shown()`.
- `src/components/diagrams/`: one Astro component per diagram plus LiveControls, LoopNumbers, LoopLegend and EveryLoopList; `src/components/slots/`: the seven small registry wrappers. An ESLint block on both folders turns on `astro/no-set-html-directive` (present in the installed plugin).
- `src/pages/styles/loops-replay.css.ts`: the endpoint.
- `scripts/verify/`: the widened `css.ts` and U6's new checks. Tests go in `tests/diagrams/` (pure modules), `tests/site/views/` (view functions), `tests/verify/` (checks) and `tests/site/` (built-page tests).
- `vitest.config.ts` gains `'src/lib/diagrams/**': { lines: 80 }`; the other new files fall under existing thresholds.

**Alternatives rejected.**
- **Inside `src/lib/site/`.** The site library may read the site data; putting the layout there would lose the lint line between pure drawing code and data access, which BR1.1 relies on.
- **Layout code inside the Astro components.** Not unit-testable without rendering, and `.astro` files fall outside the coverage measure.
- **A review-only rule for `set:html`.** A lint rule costs one line and never forgets.

## TS-U6-6: Control-room tokens in `tokens.css`, checked by the existing contrast test

**Context.** The `--cr-*` colours are fixed in both modes (Q7 A) and must meet the contrast targets in `design-system-mapping.md` (NFR2.7). `parseTokens` in `scripts/verify/contrast.ts` reads a token from both the light `:root` and the dark `:root` and throws if either is missing.

**Decision.** The seven `--cr-*` tokens are declared in `src/styles/tokens.css` in the light `:root` and repeated, with the same values, in the dark block. The Vitest contrast test adds them to its names and its six pairs: `--cr-text` and `--cr-muted` at 4.5:1 on `--cr-bg`; `--cr-line`, `--cr-signal`, `--cr-review` and `--cr-human` at 3:1. `--cr-glow` is decorative and not tested. A failing pair changes its colour, never the target.

**Consequences.** No change to `contrast.ts`; about 0.3 KB more in the site stylesheet, counted in NFR1.10's sums (worst case about 19.6 KB of 20 KB).

**Alternatives rejected.**
- **Declare them only on the panel (`.live { --cr-bg: … }`).** Keeps them out of the global stylesheet, but `parseTokens` reads only `:root`, so the test would need a second parser.
- **Declare them once in `:root` and teach `parseTokens` an "either mode" flag.** Changes U5's helper for one case; repeating seven lines is simpler and still checked.

## TS-U6-7: Test approach

**Context.** Team practice is test-after with an 80% line floor on new TypeScript, Vitest, and one check command (`team.md` Testing Posture). Q8 A chose unit tests on pure functions, built-page tests on the output, the proof rules on every number, and Oskari's preview judgement for the look.

**Decision.**
- **Unit tests** (Vitest) for `ringsFrom` (lit, dim, gold, exit looks), `replayTimeline` (77, 83, 150 and 151 beats; order; `startLit`), `replayCss` (twins and overrides, no `infinite`, only `transform` and `opacity` in keyframes, everything inside the no-preference block, both read with `css.ts`'s block reader, no record text, size at the cap case and the 6.5 KB warning), the layout functions (inside the viewBox, no label overlap, element count at 35 rings), `fitLabel`, the general constants (no digits), the view functions (unresolved sources), U3's two new source kinds, and the widened `css-motion` check in both directions, and the new block reader itself (nested blocks, comments, an unclosed brace).
- **Built-page tests** over `dist/` in the same test run: BR5.2, BR5.3, the controls and their labels, no `style` element in SVG, element counts, duplicate ids, the stylesheet linked on Home and Work only, and the lit state present in the markup.
- **By hand** at Build and Test: Lighthouse (NFR1.7, NFR2.9), Pause and Replay in three browsers, the checklist items of NFR2.10, and the look against the mockups.

**Alternatives rejected.**
- **Snapshot tests of the SVG markup.** Break on every visual tweak during Oskari's tuning and do not say what is wrong.
- **Rendering components in unit tests with Astro's container API.** Possible, but the built pages are the real output and are already read by U5's helpers; one route to test is enough.
- **A clock-parity test between script and CSS.** There is no script (Q1 A).

## Sources

- `functional-spec.md` "Decisions taken here" (Q1 A no script, Q2 A pure layout, Q4 A static endpoint, Q5 A once and Replay, Q7 A control room in the panel, Q8 A tests), W5 (shared keyframes, delay classes, twins, Pause, no-preference block, lit default R-10, size R-11), W7, "Change to U5's build checks".
- `rules.md` BR1.1 (only the view functions read site data), BR2.2 to BR2.5, BR4.1, BR5.1 to BR5.4.
- `frontend-components.md` "Pure modules (`src/lib/diagrams/`)", "Diagram view functions", the hierarchy (`src/pages/styles/loops-replay.css.ts`).
- `performance-requirements.md` and `security-requirements.md` in this folder (NFR1.9 to NFR1.13, NFR2.7, NFR3.3 to NFR3.5, NFR5.28, NFR10.33 to NFR10.37).
- U7 and U8 `tech-stack-decisions.md` (TS-U7-6, TS-U8-1: pure libraries fenced by lint).
- Code: `package.json` (dependencies and versions), `astro.config.ts`, `eslint.config.ts` (`pureGlobals`, `pureSyntax`), `vitest.config.ts`, `scripts/verify/css.ts`, `contrast.ts`, `page.ts`, `src/styles/tokens.css`, `vercel.json`, `node_modules/eslint-plugin-astro` 3.2.3 (has `no-set-html-directive`).
- Memory: `team.md` Testing Posture and Code Style; `project.md` Forbidden (no secrets).

## Assumptions & Open Questions

- [assumption] Browsers other than Chrome may paint the lit graph before the body-linked replay stylesheet applies the dim start, giving a brief visual flash (not a layout shift, NFR1.8). It costs nothing in the reduced-motion or no-CSS cases; Build and Test looks for it in Safari and Firefox with NFR3.4's checks, and NFR Design may move the link into the head if it shows.
