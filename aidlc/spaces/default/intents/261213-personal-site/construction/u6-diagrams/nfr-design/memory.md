<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-12-21T15:00:00Z — No questions file: FD Q1-Q8, the NFR review fixes and the R-07 confirmation settle the design. Wrote performance-design.md, security-design.md, logical-components.md (ui kind: no scalability/reliability/observability files). Traceability 52 rows OK; sensor passes.
- 2026-12-21T15:00:00Z — U6 built-page checks live in verify:built (scripts/verify/diagrams.ts, fatal) with fixture-based Vitest tests, because bun run check runs test before build; this is how NFR10.37 is carried out.
- 2026-12-21T15:00:00Z — List item ids settled as l<i> (W5's selector form) across the three spellings in the functional design.

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2026-12-21T15:00:00Z — Beat classes set a custom property (.b37{--d:23.65s}) read by the kind rules, not animation-delay directly: same behaviour, about 11 B a beat less; replay file about 4.0 KB today and 5.8 KB at the cap (the FD estimated 4.3 and 6.8).
- 2026-12-21T15:00:00Z — SLOT_REGISTRY and slotComponent move from registry.ts to a new slots/filled.ts so Vitest (no Astro plugin) can still import registry.ts; DiagramSlot.astro and index.astro change one import line; the empty-registry case in slots.test.ts becomes a source-text check.
- 2026-12-21T15:00:00Z — The diagram library imports only receipts/schema.ts types (narrower than TS-U6-5, which also allowed proof.ts); numbers enter as a structural DrawnNumber.
- 2026-12-21T16:00:00Z — Review 1 NOT-READY (1 Major, 5 Minor), all fixed. R-01: index.astro stops calling loopRows and passes no data to home-hero (narrows FD R-06 "no page changes"); the hero draws only loopGraphView's numbers; tested recorded = drawn on / and /work, plus verify:built shown-list with slots filled. R-02: replay estimates corrected to about 4.3 / 6.1 / 7.4 KB, measured sizes recorded at Build and Test. R-03: the 3 KB component CSS budget is measured on src/styles/diagrams.css at source, not by a built-page sum (Astro chunking cannot isolate U6's share); breakdown about 2,950 B; any raise is Oskari's call. R-04: the highlight sets only opacity on the r<i> glow copy. R-05: the real registry-split edits are stated. R-06: the controls sit absolutely in an empty graph corner, so there is no blank row.
- 2026-12-21T17:00:00Z — Review 2 READY (3 Minor), all fixed: the r<i> glow copy is animated (counter kind, exit-beat class) and both places now agree; headroom corrected (60 rings: 2.7 KB of highlights, total about 7.4 KB, about 0.1 KB under the limit; page CSS headroom about 0.4 to 0.6 KB); the recorded-equals-drawn test covers resolved numbers only.

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-12-21T15:00:00Z — U6 components use one global diagrams.css instead of Astro scoped styles: avoids data-astro-cid-* on about 2,000 elements on Work and makes the 3 KB budget measurable at source; costs selector namespacing under .dg and .live.
- 2026-12-21T15:00:00Z — LoopLegend's second play is a second animation per part (delays --d and --e): the sequence re-flashes in order rather than resetting every part to dim; about 0.55 KB, and it keeps the five shared kinds Pause and Replay rely on.

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
- 2026-12-21T15:00:00Z — An undefined --d in the animation shorthand should leave a part unanimated in Chrome, Safari and Firefox; Build and Test checks a startLit ring. The fallback is var(--d,0s) with no k-* class on parts that are not played.
