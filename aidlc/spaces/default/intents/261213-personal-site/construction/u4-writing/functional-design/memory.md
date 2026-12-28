<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->

## Deviations
- 2026-12-18T09:10:00Z — Review iteration 1 (architecture reviewer, READY, 1 Major, 7 Minor), all fixed: rendering via Astro content collections with built-in Markdown (no new dependency), one line scanner for headings, fences and code (BR2.7), file discovery (BR1.9), published TODO refused (BR1.8), BR2.2 both anchors used, BR2.3 matching defined, kind never in the file, the starter Loops guide names inception/units-generation#1.
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
