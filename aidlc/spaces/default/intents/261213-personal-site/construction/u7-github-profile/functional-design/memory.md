<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-12-18T20:25:04Z — Q5 A "never a draft" read as: the README lists the same three pieces as Home (drafts included, so U9 can compare) and any draft among them, or among the two method guides, is a problem that stops publish; skipping drafts would make README and Home disagree (Q5 B's direction).
- 2026-12-18T20:25:04Z — the README holds no commit, date or count, so byte-compare and the out/github staleness check stay stable; the short commit goes only into the publish commit message (BR1.1, BR5.4).
- 2026-12-18T20:25:04Z — README headings reuse Home's wording ("The method", "The proof", "Latest guides and notes") plus "Now" and "Contact", so the README mirrors Home for U9; claim links reuse each claim's own link.href, the same target Home's ReceiptCard links to.

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2026-12-18T20:25:04Z — GitHubProfile no longer reads the receipts export: Domain Design listed Receipts as a dependency for counts, but Q3 A puts no numbers in the README; only resolveBuildCommit from src/lib/receipts/commit.ts is used.
- 2026-12-18T20:25:04Z — added rules beyond Q1-Q8 for safety: the token's login must equal profile.handle (BR4.3), publish refuses outside GitHub Actions (BR4.1), links.site must be an origin (BR1.8), and stored field values are verified after the write (BR2.3); PROFILE_TOKEN is scoped to the publish step, narrower than Q7 A's "only this job".
- 2026-12-18T20:35:16Z — review iteration 1 (NOT-READY, 1 Major, 9 Minor): per Oskari's decision (message caba9b63, option A) the README now shows currentRole at the top of "Now", which deviates from FR7.1's list and the wireframe so FR1.2's pass example holds. The token moved from a repository secret to the GitHub Environment `profile`, limited to main, beyond Q7 A's wording. Also added: BR1.12 (shared METHOD_TITLES), the README re-read with "Outcome unknown", a probe that sends only non-null values, the exact push-check request, a noreply commit author, wider escaping, and an appended Receipts-dependency correction in inception/domain-design/components.md.

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-12-18T20:25:04Z — push permission is checked through GitHub's push advertisement rather than the repository's permissions.push field, which shows the account's role (admin) and not the fine-grained token's Contents permission; safety does not depend on it because the README write goes first and its refusal changes nothing.
- 2026-12-18T20:25:04Z — no automatic retries on GitHub errors: every write is compare-first, so re-running the workflow is the recovery and keeps the client simple.

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
- 2026-12-18T20:25:04Z — FR1.2's pass example changes the current role, but FR7.1 and the wireframe keep currentRole out of the README; settled 2026-12-18: Oskari chose A (message caba9b63), the role is the first line of "Now" (BR1.5).
- 2026-12-18T20:25:04Z — confirm in Build and Test, against real GitHub, that a token without Contents write is refused at the push advertisement and one without Profile write is refused at the same-values probe.
- 2026-12-18T20:25:04Z — Code Generation must add out to .prettierignore (prettier --check would fight the generated files) and should move pieceHref to src/lib/writing/paths.ts so src/lib/github never imports the site library.
