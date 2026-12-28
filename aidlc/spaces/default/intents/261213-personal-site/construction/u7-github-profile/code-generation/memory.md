<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2026-12-20T13:50:00Z — the 13-problem test runs on fixture copies of today's data (brand-today.yaml without the photo, writing/today/), not on the live files, so it does not break when a draft is filled in (contradiction 9); the live files are tested only for loading, timing and profile:check.
- 2026-12-20T13:50:00Z — there is no writing/no-loop fixture folder; U4's loadWriting refuses a guide set that misses a Work anchor, so the "no loop guide" input is derived in the test from the loaded full fixture (fixtures.ts withoutLoopGuide).
- 2026-12-20T13:50:00Z — fixture problem lines name cwd-relative paths such as tests/fixtures/github/writing/today/src/content/guides/loops.md, because U4's loader builds file paths from the working directory (contradiction 8); real runs print the spec's src/content/... paths.
- 2026-12-20T14:00:00Z — problems.ts filters brand.drafts (U2's findDrafts output) against the used-path list instead of calling findDrafts again; drafts.ts is still on the P2 value-import allow-list (contradiction 10).
- 2026-12-20T14:30:00Z — the name scan walks the filesystem with a fixed skip list instead of running git ls-files, because nothing is tracked yet and git may be missing in the Vercel build (contradiction 6).
- 2026-12-20T14:30:00Z — the lint selector did not change: a type-only Date is not reported by no-restricted-globals, so Date and process stay in no-restricted-globals.
- 2026-12-20T14:10:00Z — a failed first README read reports "Nothing changed: README update failed: README read: ... Fields not tried." with exit 1; the spec names no line for that case, and nothing was written.
- 2026-12-20T14:10:00Z — a preflight failure that falls to the generic stop line keeps the failedCheck of the check it happened in (for example token-refused for a rate-limit 403 on the user read); the entities list has no generic value.
- 2026-12-20T14:20:00Z — api.ts redacts the token before and after shapeMessage, so a 200-character cut cannot leave part of a token behind; the plan names redaction after shaping only.
- 2026-12-20T14:20:00Z — the unexpected-error line of the publish script is also appended to the summary page, so every outcome reaches it (BR6.5).
- 2026-12-20T14:40:00Z — applied contradictions 1 to 15 as the plan resolves them: publish() returns the report and the entry script appends the summary (1), .prettierignore gains out (2), no-cache on setup-bun (3), profile-only workflow rules (4), workflow fixtures under tests/fixtures/workflows/ (5), U1's resolveBuildCommit unchanged (7), TextEncoder byte compare (11), one vi.stubEnv test (12), brand loader messages split by line (13), PROFILE_TOKEN only in copy.ts inside src/lib/github (14), pieces.ts, report.ts and sources.ts built (15).
- 2026-12-20T15:30:00Z — code review iteration 1 (READY, 0 Major, 5 Minor):
  - Findings 1 and 4: the entry script now works out the build commit before connecting and hands publish() the short commit, so src/lib/github no longer imports receipts/commit.ts and the G1 fence dropped that allow-list entry. A missing commit stops with "the build commit is unknown" and nothing changed.
  - Finding 2: a field update with no answer re-reads the profile once (as a user read). It reports updated when GitHub holds the sent values, otherwise outcome unknown (new FieldState unknown).
  - Findings 3 and 5 became U9 hand-offs in code-summary.md.

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
