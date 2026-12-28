<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->

## Deviations
- 2026-12-17T10:15:00Z — Re-check review READY (1 Minor), fixed: the re-check now says the FR3.1 rev 2 wording is judged at content review and by U5, not by NFR7.1.
- 2026-12-17T00:40:00Z — Revision 2 re-check after the instructional pivot (Oskari chose a quick re-check, message 01e69c05). No change to U2's NFR requirements. Checked against requirements revisions 2 to 5, Domain Design revision 2 and Units revision 2, and against U2's re-checked functional design:

- 2026-12-15T21:40:00Z — Review READY, 2 Medium and 5 Low, all fixed. Email now stored only in the parenthesis form (the repo is public, so storing it plain would defeat the anti-scraping intent of Q2); functional design aligned. Photo narrowed to JPEG; JPEG check fully specified with fixtures; TS-5 and TS-6 completed.
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
