<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->

## Deviations
- 2026-12-17T10:35:00Z — Re-check review READY (1 Minor), fixed: the warnings section now names the launch check U9.
- 2026-12-17T00:40:00Z — Revision 2 re-check after the instructional pivot (Oskari chose a quick re-check, message 01e69c05). Nothing changes in U2's pipeline now. One row is amended later by U6. Checked against U1's re-checked infrastructure design, U2's re-checked designs and Units revision 2:

- 2026-12-15T22:00:00Z — Review READY, 1 Medium and 2 Low, all fixed: the repo email test walks the file system (git may be absent in the Vercel build) and fails closed; history options for the plain email named for Oskari; warnings carry a fixed prefix and U8 is the backstop.
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
