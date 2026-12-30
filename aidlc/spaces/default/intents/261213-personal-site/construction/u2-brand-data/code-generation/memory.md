<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->

## Deviations

- 2026-12-17T12:10:00Z — Revision 2 re-check (steps 15-18): Applied AI href -> /guides#notes, identityLine made a TODO: draft keeping the old wording, loader test asserts a non-empty identity line instead of the exact text. Fixtures keep their own /notes link (independent test data). Check passes: 133 tests, 90.25% lines, draft warning for profile.identityLine printed.

- 2026-12-16T00:30:00Z — Code review READY; Low findings 2-4 fixed in code (placeholder dates are drafts, %40 decoded, every JPEG checked), check passes with 133 tests. Medium finding 1 (plain email quoted in approved records and an audit shard) left for Oskari at the pre-public step; records are not edited.

- 2026-12-16T00:10:00Z — Build done, coverage 90.22% lines; 7 small deviations in code-summary.md. 27 TODO drafts and placeholder dates 1900-01 left for Oskari; Trust claim left off until U3.
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
