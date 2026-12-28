Builds on: `functional-design-questions.md` (Q1-Q8, all A, message 16998b25), `inception/units-generation/unit-of-work.md` (U6), `inception/requirements-analysis/requirements.md` (FR2.3, FR2.7, FR2.8, FR3.5, FR4.3 to FR4.6, NFR1, NFR3), `inception/domain-design/components.md` (Site) and `decisions.md` (ADR-010 and its 2026-12-20 note), `inception/refined-mockups/mockups.md` (revision 5 and its review fixes) and `interaction-spec.md`, U5's slot contract (`construction/u5-site-pages/functional-design/frontend-components.md`), U3's receipts code (`src/lib/receipts/schema.ts`, `loop.ts`, `shown.ts`).

# Rules: u6-diagrams

U6 is a `ui` Unit. These numbered rules exist because the diagrams carry honesty checks with fixed outcomes (draw, dim, warn or fail the build), and the traceability check needs stable IDs for them. The workflows that apply them are in `functional-spec.md`; the components are in `frontend-components.md`.

"Fatal" means the build stops with one message naming the diagram, the page and the problem. "Warn" means one build line starting `diagrams:` (or `receipts:` for proof warnings), and the build carries on.

```yaml
rules:
  # BR1: what a diagram may draw
  - id: BR1.1
    statement: A diagram draws only from its slot data, from U6's diagram view functions, or from the general-diagram constants, and never computes a count of its own (review fix R-06)
    category: constraint
    applies_to: [AgentGraph, LoopDiagram, LoopChart, LiveLoopGraph, LoopLegend]
    trigger: build, each slot render
    logic: AgentGraph uses its slot data (U5's AgentsView); LoopChart uses its slot data (`running`, and `row` in the guide) plus `phaseBands(data)`; LiveLoopGraph uses `loopGraphView(data, page)`. These view functions, in U6's `src/lib/site/views/diagrams.ts`, are the only U6 code that reads U5's build-scoped `getSiteData()`, and every number they return is made by `shown(page, source, unit)`. Components never read the export
    violation: a number drawn from anywhere else is a programming error caught by BR5.2 (the built-page parity test)
    source: FR2.3, FR4.5
  - id: BR1.2
    statement: Every number drawn in an SVG, a counter line or a figcaption is the value of a ShownNumber that is also drawn, with its record link, as a ShownCount in the visible text version on the same page (review fix R-03)
    category: policy
    applies_to: [every diagram number]
    trigger: build
    logic: the view function makes the ShownNumber once and both the text version (as a ShownCount, a `data-shown` link) and the drawing (as plain text with `data-value`) use it; so the number is in `.astro/shown-numbers.json`, U5's `verify:built` shown check finds its `data-shown` element, and the proof check covers it. IF its source does not resolve THEN `shown()` returns undefined, the number is drawn nowhere (the ring or row shows its parts without that count), U3's proof rules print a named warning, and the build succeeds
    violation: warning only for an unresolved source (FR2.3); a number drawn in an SVG without its ShownCount on the page fails BR5.2's test
    source: FR2.3
  - id: BR1.3
    statement: Nothing lights without its record file
    category: policy
    applies_to: [LiveLoopGraph]
    trigger: build
    logic: IF a lap exists THEN its "verify" dot lights, backed by its review file; IF its verdict is NOT-READY THEN "problem found" lights; IF it failed and either a later lap exists or the lap's fixSource is set THEN "fix" lights, backed by that file; IF it failed with neither THEN "fix" is drawn dim with the label "fix not recorded"
    violation: a lit part with no record link in the text version fails BR5.2
    source: FR4.6
  - id: BR1.4
    statement: Gold means a recorded decision by Oskari
    category: policy
    applies_to: [LiveLoopGraph]
    trigger: build
    logic: IF a loop's exit is `approved` THEN the gold approval pulse runs from the Oskari node to the ring; IF a lap's cause is `oskari-changes` THEN the gold dashed lap labelled "Oskari's changes" runs before it; OTHERWISE no gold is drawn on that loop
    violation: a gold part on a loop whose exit is not `approved` and with no `oskari-changes` lap fails the unit test of the loop model
    source: FR2.7, FR4.6
  - id: BR1.5
    statement: Each exit has exactly one look, from the mockups' exit table
    category: calculation
    applies_to: [LiveLoopGraph]
    trigger: build
    logic: approved -> gold pulse then on along the chain; no-gate -> grey pulse along the chain; reopened -> grey with a "reopened" tag; waiting -> pulse stops on the ring and the Oskari node outline pulses once; not-checked-again -> dashed exit labelled "not checked again". A lap whose cause is `reworked` or `revisited` is drawn grey and labelled "reworked"
    violation: an exit value outside the five is refused earlier by U3's schema
    source: FR4.6
  - id: BR1.6
    statement: A label longer than 22 mono characters is cut at a word with an ellipsis, and the build warns
    category: validation
    applies_to: [every diagram label]
    trigger: build
    logic: IF a label exceeds 22 characters THEN cut at the last word boundary that fits, add the ellipsis, and warn "diagrams: label cut on <page>: <full label>"; the full label stays in the text version
    violation: warning only
    source: FR4.5

  # BR2: the replay (CSS only, Q1 A, Q5 A)
  - id: BR2.1
    statement: The replay order equals the receipts' timeline order, one ring per step with at least one lap
    category: calculation
    applies_to: [replayTimeline]
    trigger: build
    logic: rings follow `timeline` order; inside a ring, laps follow `lap`; each lap is the beats verify, then (NOT-READY) problem found and fix, then the exit beat after the last lap
    violation: the unit test of replayTimeline fails
    source: FR2.7, FR4.6
  - id: BR2.2
    statement: A beat lasts 0.4 to 0.8 s and the whole replay lasts at most 60 s
    category: calculation
    applies_to: [replayTimeline]
    trigger: build
    logic: the 60 s runs from the first beat; the 0.8 s start delay is outside it. beat = min(0.8, 60 / beats), rounded DOWN to the 0.05 s step (review fix R-04), so beats x beat never passes 60; IF that is below 0.4 THEN beat = 0.4 and only the most recent floor(60 / 0.4) = 150 beats play, while earlier rings start already completed and lit. Test cases include 77 beats (0.75 s, 57.75 s), 83 beats (0.70 s), 150 beats (0.40 s, 60 s) and 151 beats (window)
    violation: the unit test of replayTimeline fails
    source: FR4.6, NFR3
  - id: BR2.3
    statement: The replay starts 0.8 s after load, runs once, and rests in the fully lit final state
    category: policy
    applies_to: [LiveLoopGraph, LoopLegend]
    trigger: page load
    logic: the graph is drawn dim; after 0.8 s the beats play once; every animated part keeps its final state; LoopLegend's 8 s sequence plays twice and rests in its labelled state
    violation: the built-page test of the generated stylesheet fails (no infinite iteration count anywhere)
    source: FR4.6, NFR3
  - id: BR2.4
    statement: Pause and Replay are checkboxes that work with CSS alone
    category: policy
    applies_to: [LiveLoopGraph]
    trigger: reader
    logic: both checkboxes come before one `.graph` wrapper that holds the SVGs, the counter and LoopLegend (review fix R-05). IF Pause is checked THEN `#pause-live:checked ~ .graph *` pauses every animation, the legend's included; IF Replay changes state THEN one override rule per part kind (light, pulse-round, pulse-exit, gold, counter) switches that kind's `animation-name` to its `-r` twin, which restarts the replay from the start; the legend's beats use the same kinds, so it restarts too
    violation: the stylesheet test fails when a kind lacks its `-r` twin or its override rule; the built-page test fails when a graph lacks either control before its `.graph` wrapper or the legend is outside it
    source: FR4.6, NFR3
  - id: BR2.5
    statement: With reduced motion requested, nothing moves and the final state shows
    category: policy
    applies_to: [LiveLoopGraph, LoopLegend, every static diagram]
    trigger: prefers-reduced-motion reduce
    logic: animations are off; each ring shows its lap count, "problem found" outlined red on any ring with a failed lap, each exit in its look, and the legend fully labelled with the whole sequence in one caption; Pause and Replay are hidden
    violation: the built-page test of the stylesheet fails when any animation is outside a `prefers-reduced-motion: no-preference` block
    source: NFR3
  - id: BR2.6
    statement: The page ships no script
    category: constraint
    applies_to: [every page]
    trigger: build
    logic: no `script` element, no event-handler attribute and no `javascript:` URL in any built page; the Content-Security-Policy stays `script-src 'none'`
    violation: fatal in `verify:built` (U1's existing check, unchanged)
    source: FR4.5

  # BR3: numbers under and beside the graphs
  - id: BR3.1
    statement: The live graph shows six numbers, each from one export field
    category: calculation
    applies_to: [LiveLoopGraph]
    trigger: build
    logic: loops = loopTotals.loops; checks by reviewer agents = loopTotals.checks; checks that failed = loopTotals.checksFailed; findings fixed and checked again = loopTotals.fixedCheckedAgain; findings fixed, not checked again = loopTotals.fixedNotCheckedAgain, shown only when above 0; steps approved by Oskari = the ShownSource `loopExits` with exit `approved` (BR3.2)
    violation: a missing field fails U3's export schema on load
    source: FR2.7, FR4.6
  - id: BR3.2
    statement: "Steps approved by Oskari" counts loops whose exit is approved, read through U3's existing `loopExits` source, and equals the gold exits on the graph (Q6 A, review fix R-07)
    category: calculation
    applies_to: [the "steps approved by Oskari" number]
    trigger: build
    logic: the page uses `{ kind: 'loopExits', exit: 'approved' }`, which U3's `shown.ts` resolves as the number of exported loops whose exit is `approved`, linked to the state file. No new export field and no format bump. `approvedByOskari` keeps its meaning (any recorded approval) and is not shown. U9 compares the shown number with `loopExits.approved`
    violation: an unresolved source warns (FR2.3); a test asserts the shown value equals the count of `approved` exits in the export
    source: FR2.7, FR4.6
  - id: BR3.3
    statement: The loop chart's final values equal the receipt counts shown on the same page
    category: calculation
    applies_to: [LoopChart]
    trigger: build
    logic: the last point of each series is the last `totals` point; its labels are ShownNumbers with the same sources as the Work receipt counts
    violation: U3's load check already fails when the last totals point differs from the receipts; BR5.2 catches a drawing mismatch
    source: FR4.4
  - id: BR3.4
    statement: The agent graph's node counts equal the receipts, and an agent with no record file is not drawn
    category: calculation
    applies_to: [AgentGraph]
    trigger: build
    logic: nodes and lines come from U5's AgentsView (agents, context, lines); each node's count is that view's ShownNumber; the orchestrator node links (in the text version) to the state file
    violation: BR5.2 fails on a drawn node absent from the text version
    source: FR2.8, FR4.3
  - id: BR3.5
    statement: Per-lap findings and per-loop lap counts get their own shown-number sources in U3's `shown.ts` (review fix R-03)
    category: calculation
    applies_to: [ShownSource]
    trigger: build
    logic: two kinds are added. `{ kind: 'lap', lapRef }` resolves to that lap's `findings`, linked to its `reviewHref` (a file); key `lap:<lapRef>.findings`. `{ kind: 'loopLaps', stepKey }` resolves to the number of laps of that step's loop, linked to the step's `recordPath` (a folder); key `loop:<stepKey>.laps`. Either resolves to undefined when the lap or loop is not in the export. The "Every loop" list draws both as ShownCounts whose text starts with the value and holds only the number's own phrase ("7 findings", "3 passes"); any surrounding words such as "pass 2 ·" sit outside the ShownCount, because U5's `verify/shown.ts` reads the first digit run of a `data-shown` element (review fix R-09), and the ring's "×3" and the counter's "7 findings" use the same ShownNumbers (BR1.2)
    violation: an unresolved source warns and the number is not drawn (FR2.3)
    source: FR2.3, FR2.7, FR4.6

  # BR4: general diagrams (Q3 A)
  - id: BR4.1
    statement: The general agent graph and the general loop come from one typed constant each, carry role names only and no numbers, and are drawn at three sizes from the same constant
    category: constraint
    applies_to: [method-overview, guide-card-thumbnail, guide-general, LoopLegend]
    trigger: build
    logic: sizes are guide (full), card (compact) and thumbnail; IF a general diagram would show a digit THEN the unit test fails
    violation: the unit test fails
    source: FR3.5
  - id: BR4.2
    statement: On Home, each method card's diagram is decorative and its card links carry the meaning
    category: policy
    applies_to: [method-overview]
    trigger: build
    logic: the compact SVG is `aria-hidden`; the card's guide link and Work link (U5's) stay the way to the guide and to /work#agent-graph or /work#loop
    violation: U5's existing card link checks
    source: FR3.5

  # BR5: build checks added by U6
  - id: BR5.1
    statement: No inline style anywhere, and the replay stylesheet is a file linked only where a live graph is drawn
    category: constraint
    applies_to: [every built page, /styles/loops-replay.css]
    trigger: verify:built
    logic: no `style=` attribute and no `style` element (inside or outside SVG) on any page; `/styles/loops-replay.css` is linked on Home and Work only; every generated class a page uses exists in that file; the file is at most 7.5 KB (review fixes R-08, R-11; about 4.3 KB today, about 6.8 KB at 150 beats and 35 rings; the generator warns at 6.5 KB and leaves out the list-highlight rules before it would pass 7.5 KB), and the page's linked CSS stays within U5's existing 20 KB `css-size` limit
    violation: fatal, naming the page and the class, element or size
    source: FR4.5, NFR1
  - id: BR5.4
    statement: Motion is allowed in exactly one stylesheet, and only where reduced motion is not asked for (review fix R-01)
    category: constraint
    applies_to: [every CSS file in dist/]
    trigger: verify:built (U5's `scripts/verify/css.ts`, check `css-motion`)
    logic: IF the file is `styles/loops-replay.css` THEN `@keyframes` and `animation` / `animation-*` declarations are allowed only inside `@media (prefers-reduced-motion: no-preference)` blocks, and `transition` and `scroll-behavior: smooth` stay refused; for every other file the check is unchanged and refuses all four
    violation: fatal, naming the file and what it uses
    source: FR4.6, NFR3
  - id: BR5.2
    statement: Each diagram's values equal its text version, and every lit part has its record link in the text version
    category: validation
    applies_to: [every filled slot]
    trigger: built-page test in the check command
    logic: for each figure, the numbers and labels marked in the SVG (data attributes on the drawn text) equal the matching entries of the text version beside it; for each lit ring part, the "Every loop" list holds its link; for each number drawn in an SVG, counter line or figcaption, the page holds a `data-shown` ShownCount with the same key and value in the text version (BR1.2); and every `data-shown` element in a diagram's text version has text that starts with its value (R-09)
    violation: test failure, naming the page and the value
    source: FR4.3, FR4.4, FR4.5, FR4.6
  - id: BR5.3
    statement: Each diagram's SVG is aria-hidden, sits in a figure with a figcaption, and holds no link
    category: validation
    applies_to: [every filled slot]
    trigger: built-page test
    logic: IF an `svg` in a diagram figure is not `aria-hidden="true"`, has no sibling figcaption, or contains an `a` element THEN fail; LoopLegend is the exception, with `role="img"` and an `aria-label` stating its sequence
    violation: test failure
    source: FR4.5
```

## Rules summary

| Group | Rules | What they guard |
|---|---|---|
| BR1 What a diagram may draw | BR1.1-BR1.6 | Data only from the slot or the general constants; every number a ShownNumber; nothing lit without a file; gold only for Oskari's recorded decisions; one look per exit; label budget |
| BR2 The replay | BR2.1-BR2.6 | Timeline order; beat and 60 s limits; play once and rest; Pause and Replay by CSS; reduced motion; no script |
| BR3 Numbers | BR3.1-BR3.5 | The six numbers and their sources; "approved by Oskari" from `loopExits.approved`; chart end values; agent counts; the lap and lap-count sources |
| BR4 General diagrams | BR4.1-BR4.2 | One constant per method, no numbers; decorative card diagrams |
| BR5 Build checks | BR5.1-BR5.4 | No inline style and the stylesheet budget; values equal the text version; accessible figure shape; motion only in the replay stylesheet |
