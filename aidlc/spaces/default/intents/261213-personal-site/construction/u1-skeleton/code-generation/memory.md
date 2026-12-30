<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->

## Deviations

- 2026-12-15T21:05:00Z — Build done; 11 small deviations listed in code-summary.md, the main one TypeScript pinned to 6.0.3 because typescript-eslint and @astrojs/check do not support TS 7. Coverage 81.14% lines: the margin over the 80% floor is thin.
- 2026-12-17T10:40:00Z — Revision 2 re-check: no code change. The U1 files still match the approved plan, and the four design re-check sections ask nothing of U1 now (CSP and verify-built changes are U6's, the token workflow is U7's). `bun run check` exit 0: 133 tests in 14 files pass (101 in U1's nine files, the rest U2's), lines 90.25% (361/400) against the unchanged 80% floor, 1 page built, verify:built passes, and the real-record test passes with stages-done 15.
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
