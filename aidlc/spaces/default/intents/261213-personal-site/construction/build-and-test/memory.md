<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-12-28T14:00:13Z — Targets that name the Vercel preview or a GitHub run stay Unverified even when a local run passed; a failure seen locally that comes from the page itself is Not Met.
- 2026-12-28T14:00:13Z — Firefox and WebKit results come from Playwright builds; WebKit is not counted as Safari.
- 2026-12-28T20:06:39Z — Second run: NFR2.5, NFR2.9 and NFR2.10 moved from Not Met to Unverified, not Met, because they also name the preview or a person's check.

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2026-12-28T14:00:13Z — No separate performance or security instruction file; the browser and preview checks are in integration-test-instructions.md.
- 2026-12-28T14:00:13Z — The offline test run was not made, because it needs a change to the computer network settings.

- 2026-12-28T14:02:37Z — Loop-back 1: reopened code generation for u5-site-pages and u6-diagrams to fix sideways scroll, small touch targets and fading counter lines.
- 2026-12-28T20:06:39Z — Second run reran only the U5, U6 and config test commands; the full check covers the other Units, and launch and command timings were kept from the first run.

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-12-28T14:00:13Z — Browser checks used a scratch script with drivers already on disk instead of adding a browser test tool to the project; the checks are not repeatable from the repository.

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
- 2026-12-28T14:00:13Z — Oskari: replace or accept the plain email in the audit shard and the requirements questions file before the record is committed. Closed the same day: masked in all three places.
- 2026-12-28T14:00:13Z — No later EXECUTE stage names Lighthouse on the preview; performance-validation is SKIP. Handed to deployment-execution, the first stage with a deployed site.
