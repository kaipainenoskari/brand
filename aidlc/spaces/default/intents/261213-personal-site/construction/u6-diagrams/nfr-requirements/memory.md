<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-12-21T12:00:00Z — No questions file: FD Q1-Q8, review fixes and the R-07 confirmation settle every NFR point. IDs continue each series after U1-U8's highest (NFR1.7, NFR2.6, NFR3.2, NFR4.3, NFR5.28, NFR6.18, NFR7.8, NFR8.9, NFR10.33, NFR11.19, NFR12.2, NFR13.6); NFR9 N/A. Wrote performance-requirements.md (ui kind), security-requirements.md and tech-stack-decisions.md (TS-U6-1..7); no scalability/reliability/observability files (service kind only). Traceability passes.

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2026-12-21T12:00:00Z — U5's NFR6.7 expected U6 to add a script to the CSP and update the header test; with Q1 A the CSP and that test stay unchanged (NFR6.18). U5's planned script budget is replaced by 0 bytes of JavaScript on Home and Work.
- 2026-12-21T13:00:00Z — Review 1 READY with 6 Minor, all fixed: css.ts gains a brace-depth block reader for keyframes/no-preference checks (R-01, TS-U6-4 rationale corrected); NFR1.10 sums corrected, worst case about 19.6 KB of 20 KB (R-02); Work cap-case HTML about 57.6 KB gzip with a non-fatal 56 KB warning, Work cap-case element limit 3,000 (R-03); Pause/Replay shown only by a no-preference rule in loops-replay.css (R-04); NFR10.34 relies on raw.ts's existing style check, tests only (R-05); build time measured locally before/after (R-06).

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-12-21T12:00:00Z — Kept U5's 60 KB gzip HTML limit for Work instead of raising it: baseline Work is 35.6 KB gzip, U6 budgeted at 20 KB, leaving about 4 KB; shared <symbol>/<use> left to NFR Design. Raising the limit would be Oskari's call, recorded as an assumption, not asked now.
- 2026-12-21T12:00:00Z — --cr-* tokens repeated in the dark :root so U5's parseTokens/contrast test covers them unchanged (TS-U6-6), rather than scoping them to .live and writing a second parser.

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
- 2026-12-21T12:00:00Z — Firefox may paint the lit graph before the body-linked replay stylesheet applies the dim start (a brief visual flash, not layout shift); Build and Test checks it with Pause and Replay in three browsers.
