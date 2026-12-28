<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-12-21T18:00:00Z — No hosting change: vercel.json, astro.config.ts, package.json and both workflows untouched. /styles/loops-replay.css matches only the "/(.*)" security block, not the /_astro/ immutable block, so Vercel default revalidation applies, the same as HTML; confirmed by a curl -I probe at Build and Test.
- 2026-12-21T18:00:00Z — U6 checks ride the existing bun run check: lint blocks D1/D2 in lint, tests and fixtures in test, endpoint and warnings in build, diagramProblems and narrowed css-motion in verify:built. Traceability 53 rows, sensor passes.

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2026-12-21T19:00:00Z — Review 1 READY (3 Minor), all fixed: rollback step 3 (promote the revert deployment, since Instant Rollback turns off auto-promotion); option A pinned by a planned headers.test.ts assertion that no Cache-Control rule matches /styles/, A/B still pending Oskari; Safari may need a Vercel login on the iPhone or a check on production after release, with the explicit not-checked SLO exception.

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-12-21T18:00:00Z — Kept the replay file on default revalidation instead of a hashed name or short max-age: one conditional request per Home/Work visit, but release and rollback reach readers at once and page and replay file never mismatch.

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
- 2026-12-21T18:00:00Z — Oskari decides A (no vercel.json change, recommended) or B (explicit max-age=0, must-revalidate block for /styles/ pinned in headers.test.ts). Safari is checked on an iPhone against the preview since Oskari is on Windows; if none is at hand Safari is recorded as not checked.
