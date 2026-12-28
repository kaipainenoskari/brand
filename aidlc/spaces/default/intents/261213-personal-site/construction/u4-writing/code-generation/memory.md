<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-12-18 — the loader's core-schema YAML reads an unquoted date as text, so it checks the YAML node: a plain date scalar is fatal, matching Astro's refusal of a Date.
- 2026-12-18 — BR1.12 reads fenced code too (code blocks are published); BR1.8 and BR1.10 skip fences; BR1.11 also skips inline code.

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2026-12-18 — the CRLF and BOM ok fixtures are written by load.test.ts into tests/.tmp at run time instead of being stored, because git may rewrite line ends on checkout.
- 2026-12-18 — added a mailto-link.md broken fixture, since NFR6.6 names mailto: with the plain email and utm_.

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
