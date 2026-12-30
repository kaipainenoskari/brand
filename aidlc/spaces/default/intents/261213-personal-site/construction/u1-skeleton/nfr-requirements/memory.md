<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->

## Deviations
- 2026-12-17T00:40:00Z — Revision 2 re-check after the instructional pivot (Oskari chose a quick re-check, message 01e69c05). No change to U1's NFR requirements. Checked against requirements revisions 2 to 5, Domain Design revision 2 and Units revision 2:

- 2026-12-15T21:05:00Z — Q2 A "Bun everywhere" refined after review: Bun installs and runs every script, but Astro and Vitest run on Node because Vitest V8 coverage needs it. Security rules renumbered under NFR5 (NFR5.6-5.9); NFR6/NFR8 cited only as context, not upstream rows. All review findings fixed after the READY verdict.
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
