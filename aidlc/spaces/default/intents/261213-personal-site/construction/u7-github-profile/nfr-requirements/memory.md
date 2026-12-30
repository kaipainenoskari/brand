<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-12-19T07:25:21Z — no questions file: Functional Design Q1 to Q8 (all A) and both review rounds settle the behaviour; only the token expiry is left open
- 2026-12-19T07:25:21Z — reliability and idempotency rows filed under NFR11 (a change never silently drops data; the profile is a published copy of brand data), publish run time under NFR9 (free Actions minutes), render and check time under NFR10
- 2026-12-19T07:25:21Z — NFR5's inception wording says repository secret; treated the Environment secret from Functional Design review finding 8 as a stricter refinement, recorded as a decision

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2026-12-19T07:25:21Z — no performance, scalability, reliability or observability files: U7 is a library Unit and produces_kinds limits those to service or ui; performance limits are rows in security-requirements.md as the brief asked
- 2026-12-19T07:25:21Z — tech-stack IDs use a fresh TS-U7-n series instead of continuing TS-20, as the brief asked
- 2026-12-19T07:30:46Z — review iteration 1 (READY, 12 Minor) applied: rows NFR5.15, NFR5.17, NFR5.19, NFR5.20, NFR9.1, NFR10.17 to NFR10.21 tightened, accepted-risk row for push access to main added, btoa and Octokit/nock rationale corrected; token expiry settled as 90 days (A, message cc2c5b0a); note appended under NFR5 in requirements.md

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-12-19T07:25:21Z — no actions/cache step in profile.yml: slower install on a rarely run job, in exchange for nothing from other runs reaching the job that holds the token
- 2026-12-19T07:25:21Z — no automatic retry: a timed-out write may have landed, so a retry risks a double write; re-running by hand is safe because every write is compared first
- 2026-12-19T07:25:21Z — Buffer over btoa or Uint8Array.toBase64: btoa silently writes wrong bytes for U+0080 to U+00FF such as the README's middle dot and throws above U+00FF, toBase64 is not in Node 24 where Vitest runs

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
- 2026-12-19T07:25:21Z — token expiry for Oskari: A 90 days (recommended), B 366 days, C 7 to 30 days per publish; NFR5.11 written with A
- 2026-12-19T07:25:21Z — X-GitHub-Api-Version value picked in Code Generation from GitHub's docs; 2022-11-28 unless marked for removal
