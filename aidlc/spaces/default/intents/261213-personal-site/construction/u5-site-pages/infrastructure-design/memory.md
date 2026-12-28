<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
- 2026-12-18T12:00:00Z — No hosting change beyond one pinned `/_astro/` immutable cache rule in vercel.json (CSP untouched); font copied once and committed rather than copied in the check; shown-numbers path from config.root so the fixture build never overwrites the real list.
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->

## Deviations
- 2026-12-18T18:15:00Z — Review iteration 1 (READY, 1 Major, 3 Minor), all fixed: rehype plugin goes through the Satteri processor option (no markdown-remark), with a fixture test and a plugin-free fallback; asset-hash check plus a 404 cache probe; font package to devDependencies; fixture build timeout and root, excluded from tsc/eslint.
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
