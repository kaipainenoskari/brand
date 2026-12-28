<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-12-20T01:07:19Z — U7 is kind library, so only cicd-pipeline.md and traceability.json are owed; no infrastructure-specification or monitoring-design.
- 2026-12-20T01:07:19Z — read oven-sh/setup-bun action.yml at the pinned SHA: it caches the Bun program by default (restore plus post-step save); set no-cache: true in profile.yml to meet NFR5.17 "no hidden cache"; adds one workflow-test rule.
- 2026-12-20T01:07:19Z — main guard also appends its line to GITHUB_STEP_SUMMARY so a refused run explains itself on the run page.

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2026-12-20T01:07:19Z — setup order changed: create the profile Environment before the first run, because GitHub auto-creates a missing Environment with no branch rule.

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-12-20T01:07:19Z — token rotation: renew when a publish needs it rather than on a fixed 90-day calendar; an expired token in the secret is harmless and fails safely with BR4.3.
- 2026-12-20T01:07:19Z — expired-token run uses a deleted throwaway token (same 401) instead of waiting 90 days.

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
- 2026-12-20T01:07:19Z — NFR10.23 real-GitHub runs cannot reach preflight while links.site, links.linkedin and claims are drafts (BR3.3); options A defer to first draft-free publish (recommended), B temporary values now, C preflight-only mode; traceability marks NFR10.23 Deferred pending Oskari.
