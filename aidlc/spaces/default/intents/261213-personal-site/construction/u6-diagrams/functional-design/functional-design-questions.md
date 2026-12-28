# Functional design questions: u6-diagrams (diagrams and the live loop graph)

Builds on: `inception/units-generation/unit-of-work.md` (U6: the static diagrams, LiveLoopGraph and LoopLegend, the script, `replayTimeline`, proof, visual tuning) and `unit-of-work-story-map.md` (FR2.3, FR2.7, FR2.8, FR3.5, FR4.3 to FR4.6), `inception/requirements-analysis/requirements.md` (those FRs, NFR1, NFR3), `inception/domain-design/components.md` (Site) and `decisions.md` (ADR-010), `inception/refined-mockups/mockups.md` (revision 5 and its review fixes) and `interaction-spec.md` (AgentGraph, LoopDiagram, LoopChart, LiveLoopGraph rev 4 and rev 5, LoopLegend, the review fixes for the revision 2 components), `ideation/rough-mockups/wireframes.md`, the design brief, and what U5 built: the seven named diagram slots in `src/components/slots/registry.ts` with their text versions (`construction/u5-site-pages/functional-design/frontend-components.md`, "Diagram slots (the U6 contract)"), the design tokens with light and dark mode, and the site's content security policy `script-src 'none'; style-src 'self'`.

Settled upstream, not asked again: which diagram fills which slot (the U5 slot table); every diagram is an `aria-hidden` SVG in a `figure` with a `figcaption`, and its text version (a list or table with the same values and every link) sits beside it, outside the SVG; no diagram link lives inside the SVG; phone and wide layouts are two fixed-viewBox SVGs, one shown per breakpoint by CSS; labels have a 22-character mono budget, cut at a word with `…` and a build warning; the loop shape is revision 5 (three dots: verify, problem found, fix; lap count; the five exits and their looks; gold only for a recorded decision by Oskari; nothing lights without its record file); the hero chain snakes in rows on phones; motion uses only `transform` and `opacity`; the pause is a checkbox that works with no script; with reduced motion the final state shows with nothing moving and the pause is hidden; a beat lasts 0.4 to 0.8 s and the replay is at most 60 s, showing the most recent 60 s when the record outgrows it; every number on a diagram enters ShownNumber and the proof rules, and an untraceable one warns without failing the build (FR2.3); the agent graph shows only agents named in a record file, with the orchestrator linking to the state file (FR2.8); U6 changes no page, only the slot registry.

Two facts of the content security policy shape every answer below: `style-src 'self'` refuses any `style=` attribute and any `<style>` element, including one inside an SVG, so every colour, position delay and keyframe must come from a class in a stylesheet file; and `script-src 'none'` refuses every script until something changes it.

## Q1. The one script on Home and Work

ADR-010, FR4.5, interaction-spec revision 4 and the U6 unit definition plan one self-hosted script, `/scripts/loops.js` (at most 8 KB), which adds the scrubber, the hover or tap card and stopping the replay off screen, and loosens the policy to `script-src 'self'`. Everything FR4.5 and FR4.6 require already works without it: the CSS replay, the pause checkbox, the counter lines and the "Every loop" list with every link. U5 shipped no script, so the live policy today is `script-src 'none'`. (The brief for this stage wrongly said the diagrams must stay within `script-src 'none'`; the approved plan is B. Keeping or changing that plan is your decision.)

A. No script in U6. The policy stays `script-src 'none'` and `verify:built` keeps refusing every script. The scrubber and the hover card are dropped; their content is already in the "Every loop" list, and hovering or focusing a list item lights its ring with CSS only (`:hover`, `:focus-within`, `:has()`). `replayTimeline` builds only the CSS, so the two-clock parity test is not needed. ADR-010, FR4.5, FR4.6 and the interaction spec get a dated amendment saying so, and the script can be added later as its own small change if you miss it after the previews. (recommended) Reason: smallest attack surface and one source of motion, and nothing the requirements test for is lost.
B. Keep the plan as approved: `/scripts/loops.js` on Home and Work only, the policy becomes `script-src 'self'`, `verify:built` allows exactly that script and its JSON data block, and a test checks the CSS keyframes against the script's clock.
C. No script, and use CSS scroll-driven animation (`animation-timeline: view()`) on the Work page so that scrolling through the graph moves the replay, as a scrubber without script; Home keeps the time-based replay. Browsers without scroll-driven animation fall back to the time-based replay.
D. Build the script now but ship it switched off (not linked, policy unchanged), ready to turn on after the visual tuning.
X. Other (please specify)

[Answer]: A

## Q2. How the drawings are made

A. Small layout functions in TypeScript turn each diagram's data (from the slot's props) into positioned nodes, rings and lines, and an Astro component per diagram writes that out as SVG markup using only classes and presentation attributes (`x`, `y`, `d`, `r`), never `style=`. The layout functions are pure, so they are unit tested. (recommended) Reason: full control of the record-backed shapes, no new dependency, and nothing the policy refuses.
B. Mermaid rendered at build time. It needs a headless browser in the build, and its SVG carries a `<style>` element and inline styles that the policy refuses, so its output would have to be rewritten after rendering.
C. A graph layout library at build time (for example ELK or dagre) for node positions, with the same SVG components as A for the drawing.
D. Hand-drawn SVG files for every diagram, with numbers placed into them by the build.
X. Other (please specify)

[Answer]: A

## Q3. Where the general diagrams come from

The `guide-general`, `method-overview` and `guide-card-thumbnail` slots receive no data from U5 (U5's slot table: "general: role names only"), and LoopLegend plays a generic loop.

A. One small typed constant in U6's code per method: the general agent graph (orchestrator, a few named subagent roles, the shared record, with the three line verbs `directs`, `writes`, `reads`) and the general loop (one ring with its three dots and the exit). It carries role names only and no numbers, so nothing on it is a receipt. The same constant is drawn at three sizes: guide, method card and thumbnail. (recommended) Reason: the guides teach the idea in general terms, and one source keeps the three sizes alike.
B. Drawn from this build's record, scaled down: the real agents and a real ring. Every number on them would then be a receipt.
C. Hand-drawn SVG files committed under `src/assets/diagrams/`, one per method and size.
D. A YAML file in `src/data/` that Oskari edits, validated on load like the step lines.
X. Other (please specify)

[Answer]: A

## Q4. How the generated replay stylesheet reaches the page

The CSS replay is generated from the receipts export (per-ring delays, the counter lines' opacity keyframes). The policy refuses `<style>` in the page, so it must be a stylesheet file.

A. A build-time Astro endpoint writes `/styles/loops-replay.css` from the export on every build, linked only on Home and Work. Each ring, lap and counter line gets a generated class (`.lap-12-2`), and the components use those class names. `verify:built` checks that every class the pages use exists in that file. (recommended) Reason: it is always built from the same export as the page, so it can never be stale, and other pages load nothing extra.
B. The receipts command writes `src/styles/generated/loops-replay.css` and it is committed beside the export, checked by the staleness test.
C. No generated file: a fixed stylesheet with a set number of step classes (for example 60) with fixed delays, and the page assigns steps to them.
X. Other (please specify)

[Answer]: A

## Q5. Replay behaviour on the page

Without a script the browser cannot stop the replay when the graph is off screen.

A. The graph starts drawn and dim, the replay starts after 0.8 s, runs once, and then rests in the fully lit final state. A "Replay" control (a second checkbox beside Pause, working by CSS alone) plays it again, and Pause stops it at any moment. LoopLegend's 8 s loop plays twice and rests in its labelled state. (recommended) Reason: no endless motion beside reading text, no work for the browser once it is done, and NFR3's pause still holds.
B. As interaction-spec revision 4: hold the lit state 3 s, then loop forever, with Pause.
C. As A on Home, and on Work the scroll-driven replay from Q1 C.
D. No autoplay: the graph shows its final state, and the replay runs only when the reader ticks "Play".
X. Other (please specify)

[Answer]: A

## Q6. The "steps approved by Oskari" number

U5 left a mismatch for U6. The receipts field `loopTotals.approvedByOskari` counts every loop with a recorded approval (12 in today's export), but only 10 loops end on the gold `approved` exit; the others carry an approval and end on "not checked again". Mockups M2 define the number as "steps marked done in the state file whose stage has a gate".

A. Show the number of loops whose exit is `approved`, so it equals the gold exits a reader can count on the graph; the two approved loops that end "not checked again" are listed as such in "Every loop". U6 asks U3 for that count as its own receipts field rather than counting in the page, and M2's wording gets a dated note. (recommended) Reason: the number and the picture beside it must agree, or the proof story breaks.
B. Show `approvedByOskari` as it is (every recorded approval), and show the gold pulse on every approved loop, including those whose exit is "not checked again".
C. Show both numbers: "approved by Oskari" and "of which not checked again after the fix".
X. Other (please specify)

[Answer]: A

## Q7. The control-room look

U5 left this open too: mockups revision 3 make the whole homepage a dark "control room", while `design-system-mapping.md` applies the control-room colours only inside the hero graph and the Work graph.

A. Control room only inside the graph panels (hero on Home, LiveLoopGraph on Work): a dark panel with the `--cr-*` colours in both light and dark mode. The rest of every page, the static diagrams included, follow the reader's light or dark setting with the existing tokens. (recommended) Reason: the graph stands out as the one "live instrument", and reading pages keep the calm look and their tested contrast.
B. The whole homepage in the control-room look regardless of the reader's setting; other pages unchanged.
C. No control room: the live graph also follows light and dark mode, with the accent as its signal colour.
X. Other (please specify)

[Answer]: A

## Q8. How the diagrams are tested

The team rule is test-after with at least 80% line coverage on new TypeScript code.

A. Three layers. Unit tests on the pure functions: the layout functions, `replayTimeline` (beat lengths, the 60 s cap, the most-recent-window rule, order equal to the timeline) and the exit and lap rules. Built-page tests on the output: each diagram's values equal its text version, every lit part has its record link in the text version, no `style=` or `<style>` and no script in any page, and every generated class exists. And the proof rules: every diagram number enters ShownNumber. Visual quality is judged by Oskari in local previews. (recommended) Reason: it tests the honesty rules that matter and stays quick and stable while the look is still being tuned.
B. As A, plus snapshot tests of each diagram's SVG markup.
C. As A, plus screenshot comparison of the hero and Work graphs in a headless browser in the check command.
X. Other (please specify)

[Answer]: A
