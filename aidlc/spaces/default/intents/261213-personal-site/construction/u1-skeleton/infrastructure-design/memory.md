<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->

## Deviations
- 2026-12-17T10:45:00Z — Revision 2 re-check review READY (1 Major, 3 Minor), all fixed: the Unit 6 references now name U7 for the token workflow and U6 for the script changes; the built-page check amendment allows the graph's JSON data block on Home and Work; setting styles from script is allowed (only style attributes are refused); the Networking and built-page rows point to the U6 amendment.
- 2026-12-17T00:40:00Z — Revision 2 re-check after the instructional pivot (Oskari chose a quick re-check, message 01e69c05). Nothing changes in U1 now. Two items are amended later by U6. Checked against requirements revisions 2 to 5, Domain Design revision 2 (ADR-010) and Units revision 2:

- 2026-12-15T21:25:00Z — All review findings fixed after READY. The important one: Astro inlines styles by default, which the strict CSP would block on the live site only; fixed with inlineStylesheets 'never' plus a built-page check for inline styles. Noted that the real-record test will often fail builds until U3 moves it out; the routine is receipts → check → commit.
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
