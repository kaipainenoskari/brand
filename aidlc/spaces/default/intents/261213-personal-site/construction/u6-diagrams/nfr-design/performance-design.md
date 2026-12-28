Builds on: `construction/u6-diagrams/nfr-requirements/performance-requirements.md` (NFR1.7 to NFR1.13, NFR2.9, NFR3.2, NFR10.33, budget summary), `security-requirements.md` (NFR3.3 to NFR3.5, NFR2.8, and its "Review fixes (iteration 1 ...)" section, which overrides earlier text), `tech-stack-decisions.md` (TS-U6-1 to TS-U6-7), `functional-design/functional-spec.md` (W3, W5, W6, "Screen and page states", both "Review fixes" sections, the 2026-12-21 confirmation of R-07), `rules.md` (BR2.1 to BR2.5, BR5.1), `frontend-components.md`, U5's `nfr-design/performance-design.md` (format and budgets), and the code: `scripts/verify/budgets.ts`, `report.ts`, `css.ts`, `scripts/verify-built.ts`, `astro.config.ts`, `vercel.json`, `src/styles/`, the current `dist/`.

# Performance design: u6-diagrams

The site is static, so performance means three things: what a phone downloads, how much it has to lay out, and what the animation asks of it. There is no server, cache tier or connection pool. Each budget below gets one way it is met and one named check. The check either fails `bun run check` or, where the requirement says so, prints a warning.

U6 adds three things to a page:

- inline SVG, drawn at build time;
- one global component stylesheet, `src/styles/diagrams.css`;
- on Home and Work only, one generated stylesheet, `/styles/loops-replay.css`.

U6 adds no script, no image file and no font.

## Budgets and their checks

| Budget (NFR) | Limit | How it is met | Check | Where |
|---|---|---|---|---|
| Replay stylesheet (NFR1.9) | 7,680 bytes; warning at 6,656 | The generator described below, an estimated 4.3 KB today and 6.1 KB at the cap case (review fix R-02) | `replay-size` (fatal); generator warning | `scripts/verify/diagrams.ts`; `replayCss` |
| Linked CSS per page (NFR1.10, U5 NFR1.3) | 20 KB, unchanged | Site CSS 8.8 KB + tokens 0.3 KB + `diagrams.css` up to 3 KB + replay file | `css-size` (U5, unchanged) | `budgets.ts` |
| U6 component CSS (NFR1.10) | 3,072 bytes | One global file with no Astro scoping, measured at source; byte breakdown in "Component stylesheet" (review fix R-03) | Vitest `tests/diagrams/component-css.test.ts` | |
| Replay file only on Home and Work (NFR1.10) | linked once on `/` and `/work`, nowhere else | LiveLoopGraph writes the link; only those two pages have a live graph | `replay-link` (fatal) | `diagrams.ts` |
| HTML per page (NFR1.11, U5 NFR1.3) | 60 KB gzip, unchanged; Work warns at 57,344 bytes | The markup-slimming techniques below | `html-size`, `page-total` (U5, unchanged); `work-size` warning | `budgets.ts`; `diagrams.ts` |
| Elements added (NFR1.13) | Today: Home 1,400, Work 2,000. Cap case: Home 2,200, Work 3,000 | Few elements per ring, a shared defs SVG, counter lines drawn once | `diagram-elements` (fatal, today); layout unit test (cap case) | `diagrams.ts`; `tests/diagrams/budgets.test.ts` |
| Animated properties (NFR1.12) | `transform` and `opacity` only | Five keyframe shapes, listed below | `replayCss` unit test; built-file test | `tests/diagrams/replay-css.test.ts`; `tests/verify/diagrams.test.ts` |
| Replay timing (NFR3.2) | start 0.8 s; beat 0.4 to 0.8 s in 0.05 s steps; at most 60 s; plays once | `replayTimeline` (BR2.2) | unit tests at 77, 83, 150 and 151 beats | `tests/diagrams/replay.test.ts` |
| JavaScript (U5 NFR1.6) | 0 bytes | No `client:` directive and no script | `no-js`, `script` (unchanged) | `budgets.ts`, `raw.ts` |
| Lighthouse, Home, Work and the two guides (NFR1.7, NFR1.8, NFR2.9, U5 NFR1.1) | performance at least 90; accessibility at least 95; LCP 2.5 s, CLS 0.1, TBT 200 ms | Everything above, plus "Layout shift" | by hand, see "Lighthouse runs" | Build and Test results |
| Build time (NFR10.33, U5 NFR10.13, U1 NFR10.1) | U6 adds at most 5 s to `astro build`; build under 60 s; check under 3 min | Every model built once, see "Build time" | by hand, before and after | Build and Test results |

Sizes are measured from the files in `dist/` before the host compresses anything. HTML size is `gzipSync` at level 9, as in U5. Every failure line is `<page>: <check>: <message>` and names the number against its limit. All failures are listed before the check exits (U5 NFR10.15).

## The replay stylesheet generator

### Where it runs

`src/pages/styles/loops-replay.css.ts` is a static Astro endpoint (TS-U6-2). It is glue and stays about 20 lines:

1. It calls `getSiteData()`.
2. It builds the ring shapes once with `ringShapes(exported)`. This is pure, and does not call `shown()`: the endpoint is not a page and must record no numbers.
3. It calls `replayTimeline(shapes)` once, then `replayCss(timeline, shapes.length)`.
4. It prints each returned warning with `console.warn`, prefixed `diagrams:`.
5. It returns a `Response` of type `text/css; charset=utf-8`.

Astro writes the result to `dist/styles/loops-replay.css`.

The live graphs draw from the same `ringShapes` output, wrapped by the view function (see `logical-components.md`). So the beat numbers in the markup and in the stylesheet come from one function. A test runs both paths on the real export and asserts the two beat lists are equal. `verify:built`'s `replay-classes` check also asserts that every `b<n>` class used on Home and Work has a rule in the file.

### File shape

The whole file is one `@media (prefers-reduced-motion: no-preference) { … }` block. Nothing sits outside it, so there is nothing for reduced motion to undo (NFR3.3). Inside the block, in this order:

| Part | Content | Bytes (about) |
|---|---|---|
| Beat length | `.graph{--b:.7s}`: the one beat duration, set once | 16 |
| Keyframes | One `@keyframes` per kind (`light`, `pulse-round`, `pulse-exit`, `gold`, `counter`) and an identical twin per kind with the `-r` suffix; `pulse-round` and `pulse-exit` carry three or four frames with `transform` | 700 |
| Kind rules | One per kind, the shorthand `animation: <kind> var(--b) var(--d) <fill>` | 250 |
| Replay overrides | One per kind: `#replay-live:checked~.graph .k-<kind>{animation-name:<kind>-r}` | 350 |
| Pause | `#pause-live:checked~.graph *{animation-play-state:paused}` | 58 |
| Controls shown | `.live .ctl{display:inline-flex}`, the only rule that shows Pause and Replay (NFR2.8, review fix R-04) | 30 |
| Legend | 8 legend step classes, 2 legend name rules, 2 legend replay overrides (see "LoopLegend") | 550 |
| Beat delays | One class per played beat: `.b37{--d:23.65s}` | 16 to 17 a beat |
| List highlights | One grouped selector list, `.live:has(#l4:is(:hover,:focus-within)) .r4,…`, with one shared block, `{opacity:1}` and nothing else (review fix R-04, below) | 45 a ring |
| Controls placed | `.live .ctl` position inside the reserved corner (see "Layout shift"; review fix R-06) | included above |

**What the highlight touches (review fix R-04).** The class `r<i>` sits only on ring i's glow copy: a leaf element (`--cr-glow`) with no `transform` attribute. It is animated: it uses the `counter` kind (see below) and carries the beat class of its ring's exit beat, so it flashes once during that beat; a `startLit` ring's glow has no beat class and does not animate. Its markup default is `opacity:0`, set by `diagrams.css` (review fix 2-R-01: the earlier text said "no beat class", which contradicted the `counter` row). The highlight rule sets `opacity:1` on it, so the ring glows while its list item is hovered or focused. The rule never sets `transform`, and `r<i>` is never on the ring's `<g transform="translate(…)">`, so the highlight cannot move a ring. While the glow's own `counter` animation runs, the animation wins; afterwards the highlight applies. `tests/diagrams/replay-css.test.ts` asserts the highlight block declares only `opacity`, and `tests/diagrams/layout-rings.test.ts` asserts no part carrying an `r<i>` class has a `transform` attribute.

**Delay through a custom property.** Each beat class sets only `--d`. Each kind rule reads it with `var(--d)`. This is a deviation from the functional spec's literal `.b37{animation-delay:23.65s}`. The behaviour is the same, and it saves about 11 bytes a beat (1.6 KB at the cap case).

**Why this needs no ordering rule.** A part with no beat class has no `--d`, so its `animation` shorthand is invalid at computed-value time and the part does not animate. This applies to `startLit` rings and to every static part. Such a part shows its lit default from the markup, which is exactly what BR2.2 and R-10 ask for.

**Rule placement for `--d`.** `--d` is inherited, so beat classes go only on leaf parts, never on a group that holds other animated parts. The layout unit test asserts this.

**Number format.** Delays are 0.8 s plus the beat's start, on the 0.05 s grid. They are written with no trailing zeros and no leading zero (`.8s`, `1.25s`, `12s`).

### The five keyframe shapes

Each shape uses only `opacity` and `transform` (NFR1.12). Each one ends at the lit default that the markup already shows (R-10). An omitted `to` frame takes the element's own value.

| Kind | Used by | Frames | Fill |
|---|---|---|---|
| `light` | verify, problem-found and fix dots, the ring outline, the legend's dots | `from{opacity:.25}` | `both`: dim during the delay, lit after |
| `pulse-round` | a marker travelling once round a ring, on an inner `<g>` with no `transform` attribute, so CSS `rotate` turns it about the ring centre set by its parent's `translate` | `0%{opacity:0}` then `1%,99%{opacity:1}`, `transform` from `rotate(0)` to `rotate(1turn)`, `100%{opacity:0}` | `both`: hidden before and after |
| `pulse-exit` | the marker moving along the exit line | the same pattern with `translate` along the line's local x axis | `both` |
| `gold` | the gold copy over an `approved` exit | `from{opacity:0}` | `both` |
| `counter` | counter lines and the per-ring glow copy (`--cr-glow`) | `from{opacity:0}to{opacity:1}`, played with `step-start`, which the kind rule sets: `animation: counter var(--b) var(--d) step-start backwards`. There is no value between 0 and 1, so a line's text is always at full contrast (NFR2.9; loop-back 1, F-3) | `backwards` only: a line is hidden until its beat, then fully visible at once. After its beat it returns to its markup default, which is `opacity:0` for every counter line except the last and for every glow, and visible for the final line |

**Why the animated element is always an inner element.** A CSS `transform` on an SVG element replaces that element's `transform` attribute. Every animated element is therefore an inner element with no `transform` attribute, and its parent carries the layout's `translate`.

### LoopLegend (BR2.3, BR2.4)

The legend's 8 s sequence is fixed text, not record data, so its rules are a constant part of the file. The legend has 8 steps of 1 s, and the `.lg` wrapper sets `--b:1s`. Its parts use only the `light` and `counter` kinds.

Each step class sets two delays: `.g3{--d:3.8s;--e:11.8s}`. Two rules give each legend part its kind twice:

- `.lg .k-light{animation-name:light,light;animation-delay:var(--d),var(--e);animation-fill-mode:both,forwards}`;
- the same for `counter`, with fill `backwards,backwards` and the delays the other way round, `var(--e),var(--d)`. Of two animations on one element the last listed wins, so the first play has to come last; otherwise the second play's hidden waiting state covers the first play's captions.

Two Replay overrides keep the second play after a replay. For example, `#replay-live:checked~.graph .lg .k-light{animation-name:light-r,light-r}` is more specific than the graph-wide override, so it wins.

What a reader sees: the sequence plays once in order, then each part flashes from dim to lit again in the same order, and everything rests labelled. The animation count is 2, never `infinite` (BR2.3). Pause reaches the legend because it sits inside `.graph`.

### Size and the fallback

| Case | Fixed | Beat delays | Highlights | Total |
|---|---|---|---|---|
| Today (about 83 beats, 20 rings) | 2.0 KB | 1.4 KB | 0.9 KB | about 4.3 KB |
| Cap case (150 beats, 35 rings) | 2.0 KB | 2.5 KB | 1.6 KB | about 6.1 KB |
| Warning reached (150 beats, about 60 rings) | 2.0 to 2.2 KB | 2.5 KB | 2.7 KB | about 7.4 KB |

These are estimates (review fix R-02: the first version put the fixed part at 1.7 KB, which undercounted the keyframes and overrides). The cap case stays under the 6.5 KB warning, but the 60-ring case (60 rings at 45 bytes = 2.7 KB of highlights) sits only about 0.1 KB under the 7.5 KB limit, so the drop-highlights fallback is the expected path well before 120 rings. Code Generation adds a test that prints the measured size of the generated file for today's export, the cap case and a 60-ring model, and Build and Test records the three numbers in its results.

The beat delays stop growing at 150, because only the most recent 150 beats play (BR2.2). The highlights grow with every ring, `startLit` rings included. So the long-run risk is ring count, and the fallback acts on exactly that part.

`replayCss` builds the full file, then checks it in this order:

1. **Full file at most 7,680 bytes.** Use it. If it is 6,656 bytes or more, add the warning "diagrams: replay stylesheet is N KB of 7.5 KB".
2. **Over 7,680 bytes.** Rebuild without the list-highlight selector list and its block. Add the warning "diagrams: replay stylesheet would be N KB; list highlights left out". If the result is still 6,656 bytes or more, also add the size warning. Nothing else is lost: the list still holds every value and link, and the rings still light.
3. **Still over 7,680 bytes.** Return it anyway with a third warning. `verify:built`'s `replay-size` check then fails, naming `dist/styles/loops-replay.css` and its size.

The size is counted with `TextEncoder` byte length, which is pure and matches the file on disk. Unit tests cover:

- the cap case at or under 7,680 bytes with no warning;
- a 60-ring model that warns;
- a 120-ring model that drops the highlights and warns;
- a forced-oversize model, built with an injected limit, that returns the third warning.

## Page weight: keeping Work under 60 KB gzip

Work's gzipped HTML was 35.6 KB before U6, and U6's budget there is 20 KB gzip today. The techniques below are part of the design, not a reaction to the warning. Each one is checked by a unit test of the layout output or by the `diagram-elements` check.

1. **No Astro scoped styles in U6 components.** Astro's default scoped CSS adds a `data-astro-cid-…` attribute (about 25 bytes) to every element of a component that has a `<style>` block. Across roughly 2,000 SVG and list elements on Work, that would be the largest single cost. U6's components therefore have no `<style>` block. They import one global stylesheet, `src/styles/diagrams.css`, whose selectors all sit under the diagram roots (`.dg` on every figure, `.live` on the panel) so they cannot clash with `site.css`.
2. **Shared `<symbol>` with `<use>` for static geometry.** Each figure writes one zero-size, `aria-hidden` defs SVG first. It holds `<symbol>` elements for the parts every ring repeats and nothing animates (the track circle, the tick marks, the exit shaft), and one `<marker>` for the arrowhead. Rings and the legend draw these with `<use href="#<fig>-ring">`. Ids carry the figure prefix, so they stay unique per page. Parts that animate or change state stay real elements, because page CSS cannot reach individual parts inside a `<use>` copy.
3. **Rings drawn in local coordinates.** Each ring is `<g transform="translate(x y)">`, and its dots, arcs and labels use the same small local coordinates in every ring. Ring markup is then almost identical from ring to ring, and gzip stores each repeat as a short back-reference.
4. **Integer coordinates.** Every viewBox is a fixed integer grid: rings, nodes and dot offsets fall on whole units. Only the loop chart's series paths keep one decimal. Paths use relative commands. A layout test fails on any coordinate with more than one decimal.
5. **One SVG per breakpoint, two in all.** Each diagram has one wide and one phone SVG, and CSS shows one at a time. The phone SVG carries no `data-*` attributes, because the tests read the wide one and a layout test asserts both get the same part list. Things that do not depend on the viewBox are written once, outside both SVGs: the counter lines are one HTML list inside `.graph`, and the numbers, legend captions and list are HTML too.
6. **Short class names, defaults in CSS.** Fixed classes: `k-<kind>`, `b<n>` (beat), `r<i>` (ring i's glow copy, the highlight target), `g<n>` (legend step), `ctl`, and short state classes `on`, `dm`, `au`, `gy`. `class-map` in `logical-components.md` lists every one. Stroke widths, `fill="none"` on outlines, and font settings come from `diagrams.css`. Presentation attributes are written only for a part's lit final state (R-10).
7. **Test attributes only where a test reads them.**
   - In the wide SVG, numbers drawn as text carry `data-key` and `data-value`.
   - Lit parts carry one short `data-p="<ring>.<lap><v|p|f|x>"`.
   - No SVG carries an `href` or a record URL. The record links live once, in the list.
   - `data-shown` is never used inside an SVG: U5's shown check reads every `data-shown` element and expects a link on it.
8. **Astro's `compressHTML`** stays on, its default, so the whitespace between elements is gone.

**If the warning fires.** When Work passes 56 KB gzip (57,344 bytes), `verify:built` prints "diagrams: work is N KB of 60 KB gzip" and passes. The response, in order:

1. Round the chart paths to whole units.
2. Draw the phone ring view from the wide parts with a fixed `transform` instead of a separate layout, where the shapes allow it.
3. Move the per-pass rows of Work's "Every loop" list behind a `details` per ring. This changes no value.

Raising Work's 60 KB limit is not a design step. It is Oskari's call, and it is raised only if all three steps are not enough.

## Component stylesheet (NFR1.10, review fix R-03)

**How it is measured.** NFR1.10 asks for a built-page test that sums the CSS the U6 components add. That cannot isolate U6's share: Astro and Vite merge CSS imported by several pages into shared chunk files (today every page links one `BaseLayout` file), so a page's CSS files do not split by component. The design measures `src/styles/diagrams.css` at source instead, after stripping comments and collapsing whitespace. Because the file is global (no scoping suffixes) and the build minifies it, the built bytes are at most the measured bytes, so the source measure is conservative. This is a deviation from the requirement's wording, recorded in `memory.md`. The page-level total stays checked on the built output by U5's `css-size` (20 KB).

**Planning breakdown** (minified, bytes, about):

| Part | Bytes |
|---|---|
| Roots, SVG sizing (`width:100%;height:auto`), wide and phone switch at one breakpoint | 250 |
| Part states `on`, `dm`, `au`, `gy` for dots, outlines and exits; the glow default `opacity:0` | 450 |
| Control-room panel: `--cr-*` background, text, border, padding, `position:relative` | 250 |
| Controls: `.ctl{display:none}`, absolute corner placement, 44 px labels | 230 |
| Focus outlines inside the panel and the list | 120 |
| LoopNumbers row (one row wide, two on phones, mono font) | 200 |
| "Every loop" list: items, passes, "fix not recorded", `details` summary | 450 |
| LoopLegend layout and captions | 300 |
| Counter lines stacked in one place | 150 |
| Agent graph and chart: nodes, lines, series dashes, phase bands, labels | 550 |
| Total | about 2,950 |

That is about 0.1 KB under 3,072 bytes, so the budget is tight. Code Generation keeps rules shared across diagrams (one rule for all node labels, one for all lines) and uses the existing tokens rather than new custom properties.

**If it passes 3 KB.** The test fails and the file is trimmed first. If trimming would cost something Oskari approved in the mockups, raising the 3 KB budget is Oskari's call, as for Work's HTML limit. It cannot be raised freely: with the replay file at its 7.5 KB limit, a page with a live graph has only about 0.4 to 0.6 KB left under U5's 20 KB `css-size` limit (8,840 + about 300 + 3,072 + 7,680 bytes against 20,480), and less as the site stylesheet grows.

## Element counts (NFR1.13)

Planning estimate, per live graph:

- **Each ring** is about 10 elements per SVG: one `g`, one `use`, three dots, the exit, the lap-count text, about 2.4 lap arcs and the glow.
- **Each list item** is about 12 elements.
- **Each played beat** adds one counter line.

| Page and case | Live graph SVGs | List | Counter | Legend, numbers, defs | Agent graph and chart (Work) | Total | Limit |
|---|---|---|---|---|---|---|---|
| Home today (20 rings, 83 beats) | 400 | 240 | 83 | 70 | none | about 790 | 1,400 |
| Work today | 400 | 240 | 83 | 70 | about 520 | about 1,310 | 2,000 |
| Home cap (35 rings, 150 beats) | 700 | 420 | 150 | 70 | none | about 1,340 | 2,200 |
| Work cap | 700 | 420 | 150 | 70 | about 520 | about 1,860 | 3,000 |

`verify:built`'s `diagram-elements` check counts every element inside `.dg` figures, the live panel and the list on `/` and `/work`. It fails over today's limits, naming the page and the count. `tests/diagrams/budgets.test.ts` lays out a synthetic 35-ring, 150-beat model, plus a 15-agent graph and a 40-step chart. It counts the parts the layout functions return, with the fixed per-ring HTML added, and fails over the cap limits.

## Layout shift (NFR1.8)

- **A fixed viewBox for each size and breakpoint.** For example, the hero is `0 0 1000 520` wide and `0 0 360 640` on phones. The constants live in `src/lib/diagrams/viewbox.ts`. The record never changes a viewBox. The ring layout scales the ring radius to fit the ring count, with a minimum radius that still fits 35 rings, so the box is the same today and at the cap.
- **Size reserved by attributes, not by the replay file.** Each SVG has `viewBox`, `width` and `height` attributes taken from those constants. `diagrams.css` sets `width:100%;height:auto` on them, so the browser reserves the box from the aspect ratio before any stylesheet arrives. Both rules are in the component stylesheet, which loads with the site CSS in the head.
- **The replay file never changes size or position.** It animates only `transform` and `opacity`, which do not count as layout shift.
- **The controls never shift the page, and leave no empty row (review fix R-06).** Pause and Replay are not in a row of their own. `.live` is `position:relative`, and the controls sit `position:absolute` in the graph's top-right corner, which every live-graph viewBox keeps free of parts. The reserved corner is 200 by 70 units in the wide viewBox and 150 by 45 units in the phone viewBox, enough for two 44 px targets at the narrowest width each SVG is shown at. Showing or hiding the controls therefore changes no box size. Under reduced motion, or with no replay file, the controls are `display:none` and the corner is simply part of the graph's empty space: there is no blank 44 px row. `tests/diagrams/layout-rings.test.ts` asserts that no part falls inside the reserved corner, at 1, 20 and 35 rings, for both viewBoxes.
- **The "Every loop" disclosure on Home is closed by default.** Opening it is a reader action, so Lighthouse does not count it.
- **Checks.** A layout test fails on an SVG part outside its viewBox. `verify:built`'s `diagram-shape` check fails on an SVG in a `.dg` figure without `viewBox`, `width` and `height`. The CLS figure comes from the Lighthouse runs.
- **The stylesheet link in the body.** LiveLoopGraph links the replay file just before its panel. Chrome holds back painting of the content after the link until the file loads, so there is no lit-then-dim flash. If Safari or Firefox shows a flash (a repaint, not a shift), the fallback is a `head` slot in BaseLayout that the page fills when it has a live graph. That is recorded as an assumption, not done now.

## Lighthouse runs (NFR1.7, NFR1.8, NFR2.9)

- **Where.** The Vercel preview of the Bolt that finishes U6, in Chrome's Lighthouse panel, in a fresh incognito window. Mobile, default simulated throttling, Performance and Accessibility categories, normal motion.
- **Pages.** Home, Work, the Loops guide and the Agent graphs guide.
- **Runs.** Three per page. The median score and the median LCP, CLS and TBT go into Build and Test's results.
- **What to look at.** The LCP element should be Home's h1 (performance requirements' assumption). If an SVG shape becomes LCP, note it; it is not a failure while LCP stays within 2.5 s. Note any U6 element in the layout-shift list. Note any failing audit among `color-contrast`, `label`, `aria-hidden-focus`, `image-alt`, `svg-img-alt` and `duplicate-id-aria`.
- **Again before launch,** with U5's NFR1.1 runs.

## Build time (NFR10.33)

- **Each model is built once.** `loopGraphView` runs once per live graph: once on Home, once on Work. The endpoint runs `ringShapes` and `replayTimeline` once per build. Layout runs once per viewBox. Every layout function is linear in parts, so no step is repeated once per ring. `getSiteData()` is already memoised (U5).
- **Measured locally.** Run `astro build` three times on the commit before U6 and three times on U6's Bolt, with the same export, on one machine. The difference between the median build times Astro prints must be at most 5 s, and goes into Build and Test's results. The Actions job time is only a sanity check against 60 s for the build and 3 minutes for `bun run check` (U5 NFR10.13, U1 NFR10.1).

## Prior-Unit requirements that still hold

| ID | What U6 does to keep it |
|---|---|
| NFR1.1 (U5) | The pages' Lighthouse runs now include the diagrams, as in "Lighthouse runs" |
| NFR1.6 (U5) | No script, so 0 bytes of JavaScript on Home and Work too; `no-js` and `script` unchanged |
| NFR3.1 (U5) | No motion anywhere except the one replay file, and only inside its no-preference block (NFR3.5, `security-design.md`) |
| NFR4.1 (U5) | Each SVG scales to its container width, and only one of each pair shows at a time; the 375 px and 1280 px width check covers Home and Work |
| NFR10.13 (U5), NFR10.1 (U1) | See "Build time" |
| NFR10.15 (U5) | Every new `verify:built` check uses the `<page>: <check>: <message>` form and lists every failure before exit |

## Not designed here

- The caching of `/styles/loops-replay.css`. Its path has no hash and gets no `immutable` header, because `vercel.json` gives that header only to `/_astro/` and is unchanged. Infrastructure Design confirms the host's default revalidation.
- Which tool runs the 375 px and 1280 px width check (Build and Test).

## Sources

- `performance-requirements.md`: NFR1.7 to NFR1.13, NFR2.9, NFR3.2, NFR10.33, budget summary, "Not set here".
- `security-requirements.md`: NFR2.8, NFR3.3 to NFR3.5, and "Review fixes (iteration 1 ...)" (R-01 to R-06).
- `tech-stack-decisions.md`: TS-U6-1 to TS-U6-4, TS-U6-7, and its assumption on the body-linked stylesheet.
- `functional-spec.md`: W3 (structure, `.graph` wrapper), W5 (keyframes per kind, twins, delay classes, Pause, highlights, lit default, size table), W6 (LoopLegend), "Screen and page states", review fixes R-05, R-08, R-10, R-11.
- `rules.md`: BR2.1 to BR2.5, BR5.1. `frontend-components.md`: the hierarchy, LiveLoopGraph, LiveControls, EveryLoopList.
- U5 `nfr-design/performance-design.md`: budget table form, gzip level 9, summary line.
- Code: `scripts/verify/budgets.ts` (`HTML_GZIP_LIMIT`, `CSS_LIMIT`, `budgetProblems`), `report.ts` (`pageCssBytes`, `summaryLine`), `scripts/verify-built.ts` (`checkSite`, `notify`), `astro.config.ts` (`inlineStylesheets: 'never'`), `vercel.json`, `dist/` (one linked stylesheet per page today, `BaseLayout.DIibiC_S.css` 8,840 bytes).
- Memory: `team.md` Testing Posture (test-after, one check command) and Deployment (preview as staging).

## Assumptions & Open Questions

- [assumption] Astro's default scoped styles add a `data-astro-cid-*` attribute to every element of a styled component. That is why U6 uses one global `diagrams.css` with no `<style>` blocks. If Code Generation finds the project configured otherwise, the stylesheet choice still holds, because it is also what makes the 3 KB budget measurable at source.
- [assumption] An `animation` shorthand that refers to an undefined `--d` leaves the part unanimated in Chrome, Safari and Firefox, so a part with no beat class shows its lit default. Build and Test checks a `startLit` ring in all three with NFR3.4's checks. If one browser differs, the kind rules gain an explicit `animation-delay` fallback (`var(--d,0s)`), and parts with no beat get no `k-*` class.
- [assumption] The legend's second play reads as the sequence playing again, because each part flashes dim to lit in the same order. Oskari judges it in the local preview (Q8 A).
- [assumption] The body-linked replay stylesheet causes no visible flash in Safari and Firefox. If it does, a `head` slot in BaseLayout takes the link (see "Layout shift").
