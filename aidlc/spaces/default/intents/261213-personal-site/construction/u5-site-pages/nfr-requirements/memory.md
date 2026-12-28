<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->

## Deviations
- 2026-12-18T15:50:00Z — Review iteration 1 (READY, 0 Major, 6 Minor), all fixed in a Review fixes section of tech-stack-decisions.md: 44 px is by-hand, WebP fallback, font version checked at install, collector lazily created, no-.git rule as U3, PSI fallback, Work HTML estimate recorded, syntaxHighlight false.
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->

## Tradeoffs
- 2026-12-18T13:00:00Z — Chose a static ultrahtml scan in verify:built over axe/pa11y (no browser in the push-time check; site-specific items A13, A21, A22 need custom checks anyway); browser-only items (Lighthouse, 375/1280 px width, focus) left to Build and Test's smoke tool
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
