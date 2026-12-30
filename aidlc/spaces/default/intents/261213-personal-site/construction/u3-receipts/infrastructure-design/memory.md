<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->

## Deviations
- 2026-12-17T13:30:00Z — Review iteration 1 (architecture reviewer, READY, 2 Major, 2 Minor), all fixed: the missing-audit fallback became rule R-39 (functional design) with an NFR design row; the release routine orders receipts last and commits export, record and shard together; Oskari commits the record; verify:built falls back to a working-tree check where there is no .git.
- 2026-12-17T13:15:00Z — Revision 2: still no pipeline or hosting change; the build reads the committed audit shard, diaries and code summaries for the extended digest; the untracked-link check covers the new links; the audit-privacy question is carried to Operation, with a missing-audit fallback (notice, not failure) built now.

- 2026-12-16T02:00:00Z — Review NOT-READY (1 High, 2 Medium, 2 Low), all fixed: eslint.config.ts does change (commit.ts exempt like git.ts), record must be committed with the export, verify:built checks links against tracked files (fails in CI, warns locally), rollback order, traceability.
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
