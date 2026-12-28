<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->

## Deviations
- 2026-12-17T10:25:00Z — Re-check review READY (1 Major, 1 Minor), both fixed: the NFR11.1 test no longer pins the identity-line text (code step updates loaders.test.ts); the launch check (U9) is named as the gate that fails on a remaining draft.
- 2026-12-17T00:40:00Z — Revision 2 re-check after the instructional pivot (Oskari chose a quick re-check, message 01e69c05). No change to U2's NFR design. Checked against U2's re-checked functional design and NFR requirements, Domain Design revision 2 and Units revision 2:

- 2026-12-15T21:50:00Z — Review READY, 2 Medium and 7 Low, all fixed in a "Precise contracts" section: every dist page checked, entity-aware case-insensitive plain-email match, repo-wide email test, loader signatures, walker edge cases and limits, photo path containment, section-level traceability.
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
