<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->

## Deviations
- 2026-12-17T12:40:00Z — Review iteration 2 (architecture reviewer, READY, 6 Minor): fixed the TS-10 field list, the U8/U9 name in TS-9 and the traceability pointers; superseded rows stay in place, marked, as history.
- 2026-12-17T12:20:00Z — Review iteration 1 (architecture reviewer, NOT-READY, 3 Major, 3 Minor), all fixed: superseded rows marked in place; TS-8 and TS-9 point to the new TS-10 (fact readers in src/lib/receipts/facts, countingRuleVersion 2, one pass over the audit shard); NFR8.4 slug patterns; the threat row says the shard itself is public in the repo; NFR10.10 names every fatal case; traceability lists the new IDs.
- 2026-12-17T12:00:00Z — Revision 2: added NFR6.5 (no audit or diary text in the export), C-06.3 (agents named in their linked file), NFR8.3, NFR10.10; replaced C-06.2 and NFR11.3's pass condition; extended NFR10.6 to the audit shard. No new questions.

- 2026-12-16T01:20:00Z — Review READY, 2 Medium and 7 Low, all fixed: one shared digest file set and node:fs reader with a parity test, lint rule widened to src/lib/receipts, TS-8 and TS-9 completed, v1 field survival checked, no timing assertion, CRLF parity, local-path scrubbing, fuller traceability.
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
