<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-12-20T16:30:00Z — U8 is kind library, so only security-design.md, logical-components.md and traceability.json are produced (produces_kinds)
- 2026-12-20T16:30:00Z — NFR8.8's "every file the port opens" cannot see U2/U4 loader reads; injected the loaders as a SourceLoaders port and record their paths
- 2026-12-20T16:30:00Z — snapshot with missing or non-object fields gets a new reason `fields must be an object of texts`; checks run in the listed order, keys in file order
- 2026-12-20T16:30:00Z — entry scripts take one deps object (inputs, out, files, loaders, clock) instead of U7's positional args, so a test cannot fall back to the real port by omission
- 2026-12-20T16:30:00Z — NFR10.24 two-clock test uses Vitest fake system time, since render() takes no clock

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2026-12-20T16:30:00Z — added scripts/linkedin/files.ts (shared file port) beyond the functional spec's module list; no behaviour added
- 2026-12-20T16:30:00Z — U7's inline githubLibraryGlobals list becomes pureGlobals(folder)/pureSyntax(folder) helpers with the same entries and message for U7
- 2026-12-20T16:30:00Z — scripts/linkedin lint is an allow-list (own files, src/lib brand/linkedin/text/writing, node:fs/promises, node:path) rather than only the step-5 ban list; it also bans scripts/receipts
- 2026-12-20T17:10:00Z — review iteration 1 (READY, 6 Minor) applied: test import cleanup in the helper move, source scan skips itself, env fence covers process[...] and destructuring, DiskFs naming, limits.ts named as second fixed-text home, non-object snapshot pinned to `version must be 1 (found nothing)`

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-12-20T16:30:00Z — fixed temp names out/.<name>.tmp over unique names: at most one crash leftover, accepted with .gitignore untouched; concurrent runs accepted as residual risk
- 2026-12-20T16:30:00Z — CRLF fixtures are built in tests, never committed, because core.autocrlf=true would normalise a committed CRLF fixture
- 2026-12-20T16:30:00Z — exact eslint blocks run slightly over the 15-line snippet guide because the brief asked for them verbatim; shown as text fences so the code sensors do not type-check fragments

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
- 2026-12-20T16:30:00Z — none needing Oskari; the new snapshot reason and the nothing-changed checklist-write message are recorded as interpretations for review
