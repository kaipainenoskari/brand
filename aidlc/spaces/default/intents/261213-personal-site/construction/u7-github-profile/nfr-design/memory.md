<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-12-19T07:41:00Z — Preflight failures no rule names (a rate-limit 403, an unexpected answer) stop with 'Stopped before any change: <operation>: GitHub answered <status> <message>'; 429 is grouped with 5xx as 'GitHub did not answer'. A rejected fetch is reported as the fixed text 'network error' so the runtime's message (which can carry the URL) never reaches a line.
- 2026-12-19T07:42:00Z — ESLint 10.17 core no-restricted-imports supports regex and allowTypeImports in patterns, so src/lib/github gets a regex allow-list (own files, brand, writing, receipts/commit.ts) plus a type-only rule for loaders; globalThis and dynamic import() are also banned there because they bypass the global and import bans.
- 2026-12-19T07:38:00Z — U7 is a library Unit, so only security-design.md, logical-components.md and traceability.json apply (produces_kinds); performance, scalability, reliability and observability designs are not produced. Run-time and test-time NFRs (NFR9.1, NFR10.17 to NFR10.23) are designed in logical-components.md.
- 2026-12-19T07:40:00Z — The token never enters src/lib/github: publish() receives a connect() callback, and scripts/github/api.ts connectFromEnv reads PROFILE_TOKEN, deletes it from the env object it was given (so a later git child process cannot inherit it) and keeps it only in the client closure. publish() gets a picked PublishEnv without the token.

## Deviations
- 2026-12-20 — Review fixes (iteration 1, READY, 4 Minor): drafts helper allowed in the github lint fence, Date type-use lint case, redaction of raw and trimmed token, tests inject env and never touch ambient process.env.
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2026-12-19T07:43:00Z — publish() returns the PublishReport and the entry script appends the summary, instead of taking a summary writer argument as NFR10.18 words it; recorded as Assumption 1 in logical-components.md. Added small modules pieces.ts, report.ts (src/lib/github) and sources.ts (scripts/github) beyond the functional spec's layout.
- 2026-12-19T07:43:30Z — METHOD_TITLES moves to src/lib/writing/schema.ts and pieceHref to src/lib/writing/paths.ts, with re-exports left in src/lib/site/copy.ts and views/home.ts: tests/site/copy.test.ts reads every copy.ts export with import * as copy, so deleting the copy.ts export would silently drop the titles from its checks.

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-12-19T07:44:00Z — Each new ESLint block sets each restricted-* option once and S2/S3 split the scripts globals by ignores, so no file is matched by two blocks setting the same option (flat config would replace, not merge); a lint test checks calculateConfigForFile keeps paths and patterns together.
- 2026-12-19T07:44:30Z — The throwing fetch is assigned directly in tests/setup/no-network.ts with unstubGlobals: true, so restoring after a test returns to the throwing stub, not the real fetch; no existing test uses fetch and the Astro fixture build runs in a child process, so nothing existing breaks.

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
- 2026-12-19T07:45:00Z — No decision for Oskari came up: every choice here follows the approved requirements and functional design. traceability.json passes (44 rows: 37 OK, 7 N/A for earlier-Unit NFRs).
