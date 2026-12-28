<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->

- 2026-12-15T09:00:00Z — Oskari replied "let's continue" without picking options; took all six recommendations and said so at the gate so any can be changed.

## Deviations

- 2026-12-16T23:05:00Z — Revision 5 review (product-lead, NOT-READY, 3 Major, 3 Minor), all fixed: a record-backing table for every part of the three-dot loop, including "fix not recorded" and "reworked"; a look for every exit; the numbers tied to record fields, with "fixed and checked again" separated from "not checked again"; gold only for a recorded decision (A32 amended); a timing floor that is compatible with the 60 s cap; legend lines for grey and waiting exits, with one pause; reduced-motion still for rev 5; the rev 4 hero marked superseded; A33 and A34 strengthened.

- 2026-12-16T22:40:00Z — Oskari requested changes (message 1726c436 onward) and iterated prototypes v3 to v7: findings must stay inside their loop; red only for an open problem; each loop is verify, problem found, fix; a failed check goes back round and a passed one moves on; Oskari's approval travels from him to the loop; and the legend gets one zoomed-in loop. He said "Yes, move on" (243fd47b); fine visual tuning is deferred to the graph's Code Generation with local previews. Revision 5 written; FR4.6 rewritten (rev 5). Open question for the gate: whether a failed check gets a second review from now on.

- 2026-12-16T21:20:00Z — Oskari: "I'm not seeing loops! I want high trust loops!" Built prototype v2 (high-trust-loops.html) from the real record; he approved it ("Yes, design it this way"). Revision 4: LiveLoopGraph replaces LiveAgentGraph; FR4.6 rewritten. The revision 3 review (NOT-READY, 3 High, 5 Medium, 2 Low) is answered inside revision 4: every station backed by a record file, readable timing with a 60 s cap, reduced motion still everywhere, one shared clock, transform and opacity only, checkbox pause with ~, legend, 3:1 resting lines, list carries links.

- 2026-12-16T20:40:00Z — Oskari asked for changes at the gate (live neural-net style graph, striking UI). Q12-Q15 all A. Revision 3: LiveAgentGraph replaying the recorded build with CSS, one 8 KB script for interaction, dark control-room hero; requirements FR4.5 corrected, FR4.6 added, NFR3 pause rule, animated diagrams moved into scope.

- 2026-12-16T20:10:00Z — Revision 2 (Q7-Q11 A). Review NOT-READY (3 High, 8 Medium, 4 Low), all fixed: per-step loop, approval and agents on timeline steps; decorative SVGs with links in text versions; graph lines limited to directs, writes and reads backed by record files; settled and raised words; header spec; responsive SVG rules; label budget; chart tokens; GuideLayout; glosses; fences.
- 2026-12-15T09:00:00Z — Q5 B (links always visible) leaves FR10.2's opening phone menu with nothing to test; recorded in mockups.md for rewording at the next requirements touch.
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
