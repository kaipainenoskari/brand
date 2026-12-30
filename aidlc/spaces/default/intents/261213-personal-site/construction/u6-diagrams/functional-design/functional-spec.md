**Collaborator:** aidlc-architect-agent

# Functional spec: u6-diagrams (diagrams and the live loop graph)

Builds on: `functional-design-questions.md` (Q1-Q8, all A, message 16998b25), `inception/units-generation/unit-of-work.md` (U6) and `unit-of-work-story-map.md`, `inception/requirements-analysis/requirements.md`, `inception/domain-design/components.md` (Site) and `decisions.md` (ADR-010), `inception/refined-mockups/` (`mockups.md` revision 5 and its review fixes, `interaction-spec.md` AgentGraph, LoopDiagram, LoopChart, LiveLoopGraph rev 4 and rev 5, LoopLegend, `design-system-mapping.md` control-room tokens), U5's functional design (the slot contract, the views, W4 shown numbers), U3's receipts code (`schema.ts`, `loop.ts`, `load.ts`, `shown.ts`).

U6 is a `ui` Unit with no entities of its own: it draws the data U3 exports and U5's views shape. Its rules are in `rules.md` and its components in `frontend-components.md`. No user stories exist for this intent, so this Unit traces FRs.

## Scope

- Fills U5's seven diagram slots through the slot registry (`src/components/slots/registry.ts`) and changes no page.
- Draws every diagram at build time as SVG: the general agent graph and loop (three sizes), AgentGraph full, LoopChart (full and the guide's compact chart), LiveLoopGraph (hero and full) with LoopLegend.
- Generates one stylesheet, `/styles/loops-replay.css`, that plays the replay with CSS only.
- Adds two shown-number source kinds to U3's `shown.ts`, and widens U5's `css-motion` check for the one replay stylesheet (review fixes R-01, R-03).
- Adds U6's built-page checks.
- No script. The Content-Security-Policy in `vercel.json` stays exactly as it is (`script-src 'none'; style-src 'self'`).

## Decisions taken here

| # | Decision | From |
|---|---|---|
| 1 | No script in U6. The scrubber, the hover or tap card and the off-screen stop are dropped. Their content is in the "Every loop" list; hovering or focusing a list item lights its ring with CSS (`:has()`), and browsers without `:has()` lose only that highlight. `replayTimeline` builds only CSS, so there is no clock parity test. ADR-010, FR4.5, FR4.6 and the interaction spec carry a dated note (2026-12-20). The script can come back later as its own small change. | Q1 A |
| 2 | Pure TypeScript layout functions place nodes, rings, lines and labels; one Astro component per diagram writes the SVG with classes and presentation attributes (`x`, `y`, `d`, `r`, `transform` as an attribute) only. No Mermaid, no layout library, no new dependency. | Q2 A |
| 3 | The general diagrams come from one typed constant per method (role names, no numbers), drawn at three sizes. | Q3 A |
| 4 | The replay stylesheet is a static Astro endpoint, `src/pages/styles/loops-replay.css.ts`, built from the export on every build. LiveLoopGraph renders its `<link rel="stylesheet">` itself, just before the graph, so only Home and Work load it and no page file changes. | Q4 A |
| 5 | The replay runs once after 0.8 s and rests lit; a CSS-only Replay checkbox plays it again; Pause stops it at any moment; LoopLegend plays twice and rests. | Q5 A |
| 6 | "Steps approved by Oskari" is the count of loops whose exit is `approved`, read through U3's existing `loopExits` source with exit `approved` (review fix R-07: no new field). `approvedByOskari` keeps its meaning (any recorded approval) and stays in the export, unshown. | Q6 A |
| 7 | The control-room look (`--cr-*` tokens, fixed in both modes) applies only inside the live graph panels: the Home hero and the Work LiveLoopGraph. Every other diagram follows the reader's light or dark setting with the existing tokens. | Q7 A |
| 8 | Tests: unit tests on the pure functions, built-page tests on the output, and the proof rules on every number; the look is judged by Oskari in local previews. | Q8 A |

## Workflows

### W1. Build (inside the check command, after U5's W1 loads the site data)

1. U3's loader reads the export, unchanged (format version 2).
2. Each page renders. Where U5 renders a `DiagramSlot`, the registry now returns U6's component, which receives `{ name, variant, data }` (U5's contract) and draws W2 to W5.
3. The endpoint `/styles/loops-replay.css` is built once from the same site data (W5).
4. At `astro:build:done`, U5's shown-numbers integration writes the full list, now including every diagram number, and runs the proof check (BR1.2). An unresolved number warns; the build succeeds (FR2.3).
5. `verify:built` runs U1's and U5's checks unchanged plus U6's (W7).

### W2. Drawing a diagram (every slot)

1. The component turns its slot data into a diagram model with U6's view code: the nodes, rings, lines and labels, each number being a ShownNumber made by `shown(page, source, unit)` (BR1.1, BR1.2).
2. A pure layout function places the model twice, once for the wide viewBox and once for the phone viewBox (the interaction spec's two-SVG rule); ids carry `-wide` or `-phone`.
3. Labels over 22 characters are cut at a word with `…`, and the build warns (BR1.6).
4. The component writes a `figure`: the two `aria-hidden` SVGs, then a `figcaption` with one sentence (for example "20 loops: 47 checks by reviewer agents, 8 that failed, 10 steps approved by Oskari"). Every drawn number and label also carries a `data-value` or `data-label` attribute that BR5.2's test reads.
5. The text version follows: U5's text content for every slot except `home-hero` and the LiveLoopGraph on `work-loop`, where U6 renders the "Every loop" list itself (U5's contract).

### W3. The live loop graph (LiveLoopGraph, hero and full)

1. **Model.** From U5's `LoopRow[]` and the export's `loops` and `laps`, build one ring per step with at least one lap, in timeline order (BR2.1). Each ring holds its laps (verdict, findings, reviewer, cause, review link, fix source) and its exit.
2. **Parts and backing.** Apply BR1.3 to BR1.5: verify, problem found and fix light only with their files; gold only for a recorded decision; one look per exit; a `reworked` or `revisited` lap is grey, labelled "reworked".
3. **Timing.** `replayTimeline(rings)` returns an ordered list of beats `{ ringIndex, lap, kind, start, duration }` with kind in verify, problem, fix, exit. It applies BR2.2: beat = min(0.8, 60 / beats) rounded down to the 0.05 s step, floored at 0.4 s; when the floor would pass 60 s, only the most recent beats that fit play and earlier rings are marked `startLit`.
4. **Counter.** One line per beat, stacked in one place, `aria-hidden`; each line shows only during its beat. The final line stays.
5. **Numbers.** The six numbers of BR3.1, the fifth only when above 0.
6. **Controls.** Before the SVG: a Pause checkbox and a Replay checkbox, each with a visible label and ids `pause-live` and `replay-live` (one live graph per page). After them comes one `.graph` wrapper holding the two SVGs, the counter and LoopLegend, so both controls reach the legend too (review fix R-05). Both are hidden under reduced motion (BR2.5).
7. **List.** "Every loop": one item per ring with its passes (reviewer, findings, verdict, review link), its fix source link or "fix not recorded", and its decision line and link. It is a disclosure on Home and open on Work. Each item has the id `loop-<index>-<size>`.
8. **Legend.** LoopLegend under the graph (W6).
9. **Stylesheet link.** The component writes `<link rel="stylesheet" href="/styles/loops-replay.css">` before the panel.

### W4. Static diagrams

- **AgentGraph full (`work-agent-graph`).** From U5's `AgentsView`: the orchestrator at the top, one node per agent with its run count, one node per context kind with its file count, and the three line verbs (`directs`, `writes`, `reads`), each with a written arrow label. On phones the agent row becomes a column (rows of 10 under the orchestrator). Counts equal the receipts (BR3.4).
- **LoopChart full (`work-loop`).** From U5's running totals: x is the steps in timeline order with phase bands; three series (decisions, findings raised, findings settled), told apart by colour (`--series-1..3`), dash pattern and an end label, never by colour alone. End labels are the final values (BR3.3). The live graph follows it in the same slot.
- **LoopChart compact (`guide-in-this-build-chart`).** The same chart at guide width, with a vertical marker and label at the worked step from the slot's `LoopRow`.
- **General diagrams (`guide-general`, `method-overview`, `guide-card-thumbnail`).** From the constants of Q3 A (`frontend-components.md`), at guide, card and thumbnail sizes, by variant `agent-graph` or `loop`. No numbers (BR4.1). Under reduced motion and without CSS animation they are already still: none of them animates.

### W5. The replay stylesheet (`/styles/loops-replay.css`)

1. The endpoint builds the ring model once from the site data and calls `replayTimeline` once. Hero and full show the same rings in the same order, so one file serves both pages; ids are the same on both (`pause-live`, `replay-live`, `loop-<i>`).
2. It writes:
   - a small shared set of keyframes, one per part kind (`light`, `pulse-round`, `pulse-exit`, `gold`, `counter`), and an identical twin set with an `-r` suffix (for Replay);
   - one rule per part kind (`.k-light`, `.k-gold` and so on) that sets its `animation-name`, the shared `animation-duration` (one beat) and `animation-fill-mode: both`;
   - one class per beat (`.b37`) that sets only its `animation-delay` (0.8 s plus the beat's start; review fix R-11);
   - `startLit` rings get no beat class, so they show their lit default from the start;
   - five Replay rules, one per part kind (review fix R-05): `#replay-live:checked ~ .graph .k-light { animation-name: light-r }`, and the same for `pulse-round`, `pulse-exit`, `gold` and `counter`; switching the name restarts the animation, and unchecking switches back and restarts again;
   - the Pause rule: `#pause-live:checked ~ .graph *` sets `animation-play-state: paused` (the legend is inside `.graph`);
   - the list highlight: one grouped selector list, `.live:has(#l<i>:is(:hover,:focus-within)) .r<i>` per ring, sharing one declaration block (about 45 bytes a ring);
   - everything animated wrapped in `@media (prefers-reduced-motion: no-preference)` (BR2.5).

   **Where the lit state comes from (review fix R-10).** The lit final state is the default. The component writes each part's final state into the markup, as classes styled by U6's component CSS and as SVG presentation attributes (`fill`, `stroke`, `opacity`, `stroke-dasharray`). Nothing in the replay file is needed to show it. The dim start exists only inside the no-preference block: each kind's keyframes start dim and end at the lit default, and `animation-fill-mode: both` holds the dim 0% frame during the beat's delay. So with reduced motion, without the replay file, or with no CSS at all, the graph shows its final lit state; none of these adds bytes to the replay file.
3. No `animation-iteration-count: infinite` appears anywhere; LoopLegend's two plays are an iteration count of 2 (BR2.3).
4. **Size (review fixes R-08, R-11).** The beat duration is set once per kind; each beat class sets only its delay (`.b37{animation-delay:23.65s}`, about 27 bytes). Counter lines reuse the beat classes. The list highlights share one declaration block (about 45 bytes a ring). Keyframes, twins, Pause and Replay are about 1.2 KB.

   | Case | Delays | Highlights | Fixed | Total |
   |---|---|---|---|---|
   | Today (about 83 beats, 20 rings) | 2.2 KB | 0.9 KB | 1.2 KB | about 4.3 KB |
   | Cap (150 beats, 35 rings) | 4.0 KB | 1.6 KB | 1.2 KB | about 6.8 KB |

   BR5.1 caps the file at 7.5 KB, which leaves about 0.7 KB at the cap case. The generator warns at 6.5 KB ("diagrams: replay stylesheet is N KB of 7.5 KB"). If the file would pass 7.5 KB (for example far more rings), the generator leaves out the list-highlight rules, which are an enhancement, and warns; if it is still over, `verify:built` fails naming the size. Per page, the linked CSS is site CSS (about 8.8 KB today) plus U6's component CSS, budgeted at 3 KB, plus the replay file: about 16.3 KB today and at most 19.3 KB at the cap, so at least 0.7 KB (3.5%) under U5's unchanged 20 KB `css-size` limit.
5. The file is the only generated CSS; the static diagrams use ordinary component styles, which Astro writes as files (`inlineStylesheets: 'never'`).

### W6. LoopLegend

One large ring with the three labelled dots, "agent writes", "reviewer agent" on verify and "Oskari reviews → next loop" on the exit; a caption line per beat; four short reading notes; and the two added lines (grey exit means "moves on by itself", a stopped pulse means "waiting for Oskari"). Its 8 s generic sequence plays twice and rests (BR2.3). It shares its graph's Pause and Replay. It has `role="img"` and an `aria-label` with the whole sequence; the caption is `aria-hidden`. Under reduced motion it is a still, fully labelled diagram with one caption sentence.

### W7. U6's checks in `verify:built` and the built-page tests

- `verify:built` (fatal): BR2.6 (unchanged U1 check), BR5.1 (no `style=` and no `style` element anywhere, inside SVG included; the replay stylesheet linked on Home and Work only, at most 7.5 KB; every generated class used exists in the file), BR5.4 (the widened `css-motion` check, a change to U5's `scripts/verify/css.ts`), and U5's shown check, unchanged, which now also finds every diagram number's ShownCount in the text versions (BR1.2).
- Built-page tests (in the check command's test run over `dist/`): BR5.2 (values equal the text version; every lit part's link is in the list), BR5.3 (figure shape), and the stylesheet checks of BR2.3 to BR2.5 (no infinite iteration, every animation inside the no-preference block, both controls present before each live SVG).

## Change to U3's receipts code (Q6 A, review fixes R-03 and R-07)

U6's code generation makes these changes to U3's code, with their tests, in U6's commit.

- **No new export field and no format bump.** "Steps approved by Oskari" uses U3's existing `{ kind: 'loopExits', exit: 'approved' }` source, which already counts the exported loops whose exit is `approved` (10 today) and links the state file. This narrows Q6 A, whose wording asked for "its own receipts field": there is no new field, and the existing `loopExits.approved` count is used instead (review fix R-07). Oskari is being asked to confirm this. `approvedByOskari` stays in the export with its meaning (any recorded approval) and is not shown. A test asserts the shown value equals the count of `approved` exits in the export.
- **`src/lib/receipts/shown.ts` gains two source kinds (BR3.5):** `lap` (a lap's findings, linked to its review file, key `lap:<lapRef>.findings`) and `loopLaps` (a loop's lap count, linked to its step folder, key `loop:<stepKey>.laps`). Both are additive; `sourceKey` and `resolveShownSource` gain one case each, and `tests/site/shown.test.ts` covers resolve, key and the unresolved case for each.
- The export, its schema, its fixtures and `scripts/receipts/run.ts` do not change.

## Change to U5's build checks (review fix R-01)

- **`scripts/verify/css.ts`, check `css-motion` (BR5.4):** `cssFileProblems(path, css)` allows `@keyframes` and `animation` / `animation-*` only when `path` is `styles/loops-replay.css` and only inside `@media (prefers-reduced-motion: no-preference)` blocks. `transition` and `scroll-behavior: smooth` stay refused everywhere, and every other file is checked exactly as today. Tests cover both directions: the replay file with motion inside the block passes; the replay file with motion outside the block fails; any other file with `@keyframes` or `animation` fails; the replay file with `transition` fails.
- **`scripts/verify/` gains U6's checks (BR5.1):** no `style` element (inside SVG included) on any page, the replay stylesheet linked on Home and Work only and at most 7.5 KB, and every generated class a page uses exists in it. U1's no-script check and the `style=` check are unchanged.
- **The slot registry (`src/components/slots/registry.ts`):** U6 fills its seven entries with small wrapper components under `src/components/slots/`, as U5's contract planned. No page file changes and the slot data U5 passes is unchanged (review fix R-06).

## Derived views

### Data the diagrams read (derived from U3's `entities.md` and U5's views; U6 adds no entity)

```mermaid
erDiagram
  TIMELINE_STEP ||--o| STEP_LOOP : "has a loop when reviewed"
  STEP_LOOP ||--|{ LOOP_LAP : "goes round"
  TIMELINE_STEP ||--o{ AGENT_RUN : "worked on by"
  TIMELINE_STEP ||--o{ SHARED_CONTEXT : "read"
  TIMELINE_STEP ||--|| TOTALS_POINT : "running totals after"
  RECEIPTS_EXPORT ||--|| LOOP_TOTALS : "carries"
```

Text version: a timeline step has at most one loop; a loop has one or more laps; a step has agent runs and shared context; each step has one running-totals point; the export carries one `loopTotals` block, unchanged by U6.

## Rules summary (derived from `rules.md`)

| Group | Rules |
|---|---|
| What a diagram may draw | BR1.1-BR1.6 |
| The replay, CSS only | BR2.1-BR2.6 |
| Numbers | BR3.1-BR3.5 |
| General diagrams | BR4.1-BR4.2 |
| Build checks | BR5.1-BR5.4 |

## Screen and page states

| State | What shows |
|---|---|
| Normal motion | Graph drawn dim, replay after 0.8 s, runs once, rests lit; Pause and Replay visible |
| Paused | Every animation of that graph and its legend frozen where it is |
| Replay toggled | The replay starts again from the beginning |
| Reduced motion | Final state, still; Pause and Replay hidden; legend still with one caption |
| CSS not loaded | The SVGs show their final lit state from their presentation attributes (review fix R-10); the list and text versions carry every value and link |
| No loops in the export | The hero shows U5's fallback sentence and link (the slot stays empty, because U6's component returns U5's fallback when there are no rings); Work shows its text version and a one-line note "No loops in the record yet" |
| `:has()` unsupported | No ring highlight from the list; nothing else changes |

## Edge cases

- **The record grows past 60 s at 0.4 s a beat.** Only the most recent beats play; earlier rings start lit (BR2.2).
- **A failed last lap with neither a later lap nor a diary fix.** "Fix" dim, labelled "fix not recorded"; the exit follows the export's exit value (BR1.3).
- **An approved loop that ends `not-checked-again`.** No gold (BR1.4); the list says "fixed, not checked again"; it is not in "steps approved by Oskari" (BR3.2).
- **The current step is waiting.** Its open lap shows; the pulse stops on the ring; the Oskari node outline pulses once (BR1.5).
- **`fixedNotCheckedAgain` is 0.** That number is left out (BR3.1).
- **A label over budget.** Cut and warned; full in the list (BR1.6).
- **Two live graphs on one page.** Never: Home has the hero, Work the full graph, so the shared ids `pause-live` and `replay-live` are unique on each page.
- **An unresolvable diagram number.** Warning, named number and page; the build succeeds (FR2.3).

## Requirement coverage

| Requirement | Covered by |
|---|---|
| FR2.3 diagram numbers traced, warn not fail | BR1.1, BR1.2, BR3.5; W1 step 4 |
| FR2.7 the loop data, no unrecorded approval | BR1.4, BR2.1, BR3.1, BR3.2, BR3.5; change to U3's receipts code |
| FR2.8 the agents, only from the record | BR3.4; W4 AgentGraph |
| FR3.5 method overview, two small diagrams with links | BR4.1, BR4.2; W4 general diagrams |
| FR4.3 Work agent graph | BR3.4, BR5.2; W4 |
| FR4.4 loop chart, final values equal the receipts | BR3.3, BR5.2; W4 |
| FR4.5 build-time SVG, text version, CSS motion (no script, 2026-12-20 note) | BR1.1, BR1.6, BR2.6, BR5.1, BR5.2, BR5.3; W2, W5 |
| FR4.6 loops of loops, rev 5 | BR1.3-BR1.5, BR2.1-BR2.5, BR3.1, BR5.4; W3, W5, W6 |
| NFR1 Lighthouse mobile at least 90 | No script; one stylesheet on two pages; animation of `transform` and `opacity` only; no `filter` animated (performance budget detailed in NFR Design) |
| NFR3 reduced motion and pause | BR2.3-BR2.5 |

## Hand-offs

- **U3:** the two new shown-number kinds above, made by U6's code generation with their tests. The export does not change.
- **U5:** none of its pages change. Its `css-motion` check is widened for the one replay stylesheet (BR5.4), U6's checks join `scripts/verify/`, and the registry is filled. Its `approvalsView` and guide check already use `exit = approved`.
- **U9:** compares the hero's and Work's "steps approved by Oskari" with `loopExits.approved`, and the other five numbers with their `loopTotals` fields.
- **U1:** nothing changes. `vercel.json` and `verify:built`'s no-script rule stay as they are; U6 only adds checks.
- **NFR Requirements / NFR Design (U6):** the performance budget for the replay stylesheet and the SVG size, and the contrast test for the `--cr-*` pairs.
- **Visual tuning:** Oskari tunes the look in local previews during Code Generation, using the Scrolltide and frontend-design skills within this spec (no script, no inline style).

## Review fixes (iteration 1, NOT-READY: 3 Major, 5 Minor)

- **R-01 (Major), motion refused by U5's check.** New BR5.4 and "Change to U5's build checks": U5's `scripts/verify/css.ts` `css-motion` scan allows `@keyframes` and `animation` only in `styles/loops-replay.css` and only inside `@media (prefers-reduced-motion: no-preference)`; every other file is checked as before. Tests cover both directions. W7 now names this change.
- **R-02 (Major), the Unit definition.** A dated 2026-12-20 note is appended to the U6 section of `inception/units-generation/unit-of-work.md` and under its artefact table: no script, CSP and the no-script check unchanged, no parity test, plus U6's changes to U3's `shown.ts` and U5's `css-motion` check. `unit-of-work-story-map.md` names no script, so it needs no note.
- **R-03 (Major), numbers drawn only in SVG.** New BR3.5: U3's `shown.ts` gains the `lap` and `loopLaps` source kinds. BR1.2 now says every number in an SVG, counter or figcaption is the value of a ShownNumber that is also drawn as a ShownCount (with its record link) in the visible text version on the same page, so U5's shown check finds it; an unresolved source draws nothing, warns, and the build succeeds (FR2.3). BR5.2's test checks the pairing.
- **R-04 (Minor), the 60 s cap.** BR2.2 rounds the beat down to the 0.05 s step, and the 60 s runs from the first beat, with the 0.8 s start delay outside it. The test cases include 77, 83, 150 and 151 beats.
- **R-05 (Minor), Replay and Pause selectors.** Five Replay overrides, one per part kind, and LoopLegend now sits inside the `.graph` wrapper, so Pause and Replay reach it (BR2.4, W3, W5). The stylesheet test checks every `-r` twin and its override.
- **R-06 (Minor), one data path.** The slot data and U5's pages are unchanged. U6's view functions `loopGraphView(data, page)` and `phaseBands(data)` in `src/lib/site/views/diagrams.ts` are the only U6 code that reads `getSiteData()` (BR1.1); LoopChart takes its phase bands from `phaseBands`. Filling the registry with wrapper components is the planned U6 registry change.
- **R-07 (Minor), the version bump and two sources.** The new export field and the 2 to 3 bump are dropped. U3's existing `loopExits.approved` source already counts loops whose exit is `approved` (10 today) from the export, in U3's code rather than the page, which keeps Q6 A's intent. One source means U9 has one answer, and none of the eleven files the bump would have touched changes: `tests/fixtures/data/receipts-valid.json`, `receipts-version-1.json`, `tests/fixtures/site/receipts.json`, `tests/receipts/__snapshots__/fixture-export.json`, `tests/lib/loaders.test.ts`, `tests/lib/schemas.test.ts`, `tests/receipts/real-record.test.ts`, `loop.test.ts`, `run.test.ts`, `tests/site/shown.test.ts` (except the new kinds' tests) and `scripts/receipts/run.ts`. The dated notes appended earlier to `requirements.md`, `interaction-spec.md` and `mockups.md` are corrected to name `loopExits.approved`.
- **R-08 (Minor), the stylesheet size.** One shared file for Home and Work (same rings, same ids), with the beat duration set once and only delays per beat: about 5 KB today, about 8 KB at the 150-beat cap. BR5.1 caps it at 8 KB in `verify:built`; U5's 20 KB per-page `css-size` limit is unchanged and still holds (W5 step 4).

## Review fixes (iteration 2, READY: 3 Minor)

- **R-09, ShownCount text.** Only the number's own phrase sits inside a ShownCount, with the value first ("7 findings", "3 passes"); words such as "pass 2 ·" stay outside, because U5's `verify/shown.ts` reads the first digit run (BR3.5, EveryLoopList). BR5.2's built-page test adds a check that every `data-shown` element in a diagram's text version starts with its value.
- **R-10, the lit state.** The lit final state is the default, written into the markup as classes and SVG presentation attributes; the dim start exists only inside the no-preference block through keyframes that start dim and `animation-fill-mode: both` (W5). Reduced motion, a missing replay file and no CSS at all therefore all show the lit state, at no cost to the replay file. The "CSS not loaded" state now says lit.
- **R-11, size and wording.** Recomputed with shorter highlight rules (one grouped selector list, about 45 bytes a ring): about 4.3 KB today and about 6.8 KB at 150 beats and 35 rings. BR5.1's cap is now 7.5 KB, with a warning at 6.5 KB and the list highlights left out before the cap would be passed. Per-page linked CSS is at most about 19.3 KB, at least 0.7 KB under U5's unchanged 20 KB limit, with U6's component CSS budgeted at 3 KB. W5's beat-class bullet now sets only the delay, and W3 step 3 says "rounded down".
- **Q6 A wording.** "Change to U3's receipts code" no longer says the design is what Q6 A asked for: R-07 narrows Q6 A (no new field; the existing `loopExits.approved` count), and Oskari is being asked to confirm.

## Sources

- `functional-design-questions.md` in this folder: Q1 to Q8, all answered A by Oskari (message 16998b25). Q1 was answered knowing the approved plan had the script (option B).
- `inception/units-generation/unit-of-work.md` U6; `requirements.md` FR2.3, FR2.7, FR2.8, FR3.5, FR4.3-FR4.6, NFR1, NFR3; `decisions.md` ADR-010; `mockups.md` revision 5 and review fixes; `interaction-spec.md` revisions 2, 4 and 5; `design-system-mapping.md` control-room tokens
- U5 functional design: the slot contract, W4, the review-fix note on `approvedByOskari`
- Code read: `src/components/slots/registry.ts`, `src/components/DiagramSlot.astro`, `src/lib/receipts/schema.ts`, `shown.ts`, `src/lib/site/types.ts`, `astro.config.ts`, `vercel.json`
- Memory: `team.md` (Testing Posture: test-after, 80% line coverage on new TypeScript; Deployment: the receipts export changes in the same commit and never drops a field; Code Style), `project.md` Forbidden (no secrets; U6 has none).

## Assumptions & Open Questions

- [assumption] A `<link rel="stylesheet">` written in the body by LiveLoopGraph is acceptable HTML and loads before the graph paints; if Lighthouse flags it, NFR Design may move it into BaseLayout's head behind a flag the slot sets.
- [assumption] A drawn number made by a second `shown()` call for the same source and page is accepted by U5's proof rules as the same number; NFR Design or Code Generation confirms against `proof.ts`.
- [assumption] Restarting CSS animations by switching to an identical twin keyframes name works in current Chrome, Safari and Firefox; if one fails, Replay is hidden in that browser and nothing else is lost.

## Assumption Confirmation

A. Accept assumptions
B. Convert to follow-up questions

[Answer]: A

- 2026-12-21: Oskari confirmed R-07 (message 8ee901e2): the pages use the existing `loopExits.approved` count; no new receipts field and no export version change.
