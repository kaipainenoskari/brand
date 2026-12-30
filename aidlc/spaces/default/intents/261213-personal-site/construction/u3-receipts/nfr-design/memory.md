<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->

## Deviations
- 2026-12-17T13:05:00Z — Review iteration 1 (architecture reviewer, READY, 2 Major, 4 Minor), all fixed: the step list moved to src/lib/receipts/timeline.ts so the build can recompute the full digest; a link-shape and existence pattern for every revision 2 href (NFR8.3); the C-06.2 real-record assertions; superseded v1 lines and the first diagram marked; the facts paths override the spec file table; totals naming aligned.
- 2026-12-17T12:50:00Z — Revision 2: fact readers in src/lib/receipts/facts (events, laps, diary, agents), pure loop and totals modules, extended digest and schema; the Honest approval pattern and the Loop builder row are replaced; patterns for facts-not-text, links-not-lines, approval only from Oskari events, names proven by their file, slugs, loud format drift.

- 2026-12-16T01:40:00Z — Review READY (1 High, 5 Medium, 3 Low), all fixed: receiptStates replaces matchClaims with its three importers named; pattern-only path scrub; lint test path parameter; real digest test and listing rule; numeric review order; failure gaps; notice shape; diagram edge; C-06 traced.
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
