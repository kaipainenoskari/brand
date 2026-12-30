<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-12-20T00:30:00Z — Wrote rules.md (BR1-BR5), functional-spec.md, frontend-components.md for a ui Unit without entities.md. Q6 A becomes `loopTotals.loopsApproved` in U3's export, with EXPORT_FORMAT_VERSION 2 -> 3 and the export regenerated in the same commit by U6's code generation; `approvedByOskari` kept. The replay stylesheet is a static endpoint linked by LiveLoopGraph itself, so no page changes. Traceability passes (8 FRs, no orphans).
- 2026-12-21T01:00:00Z — Correction to the line above: `loopTotals.loopsApproved` and the format bump were dropped in review fix R-07; "steps approved by Oskari" uses U3's existing `loopExits.approved` source, pending Oskari's confirmation that this narrowing of Q6 A is fine.

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2026-12-20T00:30:00Z — Q1 A drops the script approved in ADR-010 / FR4.5 / FR4.6 / interaction-spec rev 4-5; appended dated notes to decisions.md, requirements.md, interaction-spec.md and mockups.md (M2 wording for Q6 A) without rewriting them. CSP in vercel.json unchanged.
- 2026-12-21T00:00:00Z — Review 1 NOT-READY (3 Major, 5 Minor), all fixed. Reversed my own iteration-0 choice of a new `loopTotals.loopsApproved` field and a format bump 2->3: U3's existing `loopExits.approved` source already gives the count from the export, so I dropped the field (no export, fixture or version change), corrected the notes I had appended to requirements/interaction-spec/mockups, and flagged this to the coordinator because it narrows Q6 A's wording. Added BR3.5 (lap, loopLaps source kinds in U3's shown.ts) and BR5.4 (U5 css-motion check allows motion only in loops-replay.css inside no-preference). Appended a dated note to unit-of-work.md.
- 2026-12-21T01:00:00Z — Review 2 READY with 3 Minor, all fixed: ShownCount text holds only the number's phrase (R-09); lit state is the markup default with the dim start only inside the no-preference block (R-10); replay stylesheet cap 7.5 KB, about 6.8 KB at the 150-beat/35-ring case, per-page CSS at most about 19.3 KB of 20 KB (R-11).

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
- 2026-12-20T00:00:00Z — Wrote functional-design-questions.md (Q1-Q8). Upstream (ADR-010, FR4.5, interaction-spec rev 4, U6 unit definition) plans one script `/scripts/loops.js` and `script-src 'self'`, but U5 shipped `script-src 'none'` and the stage brief asks for no client script; put to Oskari as Q1 (recommended: no script, amend ADR-010/FR4.5/FR4.6 with a dated note). Also carried U5's two open items for U6: the approvedByOskari count (12) against gold `approved` exits (10) as Q6, and the control-room scope as Q7. `style-src 'self'` means the replay keyframes must be a stylesheet file (Q4).
