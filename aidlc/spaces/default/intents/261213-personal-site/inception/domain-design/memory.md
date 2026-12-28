<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->

- 2026-12-15T20:10:00Z — Q3 B closes the requirements' open point R-08 (where the check finds build warnings): ADR-003.
- 2026-12-15T20:10:00Z — The "At Smartly" long-form text is placed in BrandData (ADR-006) so pages own no facts; Functional Design settles its shape.

## Deviations
- 2026-12-16T23:40:00Z — Review iteration 1 (architecture reviewer, NOT-READY, 3 Major, 4 Minor), all fixed: the Notes name replaced everywhere, with the new entities in the main tables; owners for the guide checks (Writing fatal at load, Site for numbers, ConsistencyCheck item 6, NFR13); a record source and a named function for every exit and cause; the six numbers mapped to export fields; SharedContext per step; AgentRun kind with a fallback; ShownNumber sources; the parity test owner; the audit event named; traceability targets fixed.
- 2026-12-16T23:20:00Z — Revision 2 after the instructional pivot: Receipts gains StepLoop, LoopLap, AgentRun and SharedContext (ADR-008); Notes becomes Writing, with a Guide entity (ADR-009); Site gains build-time diagrams and one interaction script (ADR-010). No new questions: each choice follows from approved requirements and mockups.
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
