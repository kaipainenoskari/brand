<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->

## Deviations
- 2026-12-18T09:20:00Z — Review iteration 1 (READY, 2 Major, 2 Minor), all fixed: NFR10.10 and NFR11.2 renumbered to NFR10.12 and NFR11.4 (U3 owns the old ones); heading, raw-HTML and privacy checks became rules BR1.10 to BR1.12 that stop the build; terms matched case-sensitively and conductor dropped; traceability widened to NFR2, 6, 7, 8, 10, 11, 13.
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
