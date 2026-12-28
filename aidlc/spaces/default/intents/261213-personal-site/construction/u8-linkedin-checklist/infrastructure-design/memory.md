<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-12-20T12:00:00Z — U8 is a library Unit, so only cicd-pipeline.md and traceability.json are owed; no infrastructure-specification or monitoring-design.
- 2026-12-20T12:00:00Z — vercel.json buildCommand is `bun run check`, so linkedin:check also runs in every Vercel build; a stale checklist holds back a site release, the same trade-off U7 accepted for out/github/.
- 2026-12-20T12:00:00Z — U8 Bolt commit must include a freshly rendered out/linkedin.md, since a missing checklist counts as stale; the snapshot first appears at the first mark published.

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2026-12-20T12:00:00Z — no questions file: the brief and upstream designs settle every infrastructure choice (no workflow, no secret, no dependency, no hosting).

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-12-20T12:00:00Z — rejected a separate linkedin.yml workflow: U8 has no secret to isolate, so it rides check.yml with no edit.

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
- 2026-12-20T12:00:00Z — none new; ignoring out/.*.tmp in .gitignore stays Oskari's decision (security-design.md).
