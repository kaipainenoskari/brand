<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-12-20T13:36:22Z — read FR8.1 "the build writes" as "every check run proves the committed file is current", following U7's render plus --check pattern; asked as Q3 rather than assumed
- 2026-12-20T13:44:41Z — Q1 A reuses only existing fields, but FR1.2/FR8.3 pass on a current-role change; resolved by making profile.currentRole the LinkedIn title of the first ongoing experience entry, with a role-mismatch problem when it differs from that entry's role (BR1.5); recorded as an assumption for the review gate
- 2026-12-20T13:44:41Z — experience entries split into four snapshot keys (title, company, dates, description) so the changes list can name the changed parts (Q6 A); dates shown but not measured

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2026-12-20T13:36:22Z — proposed dropping the commit hash from the out/linkedin.md header (mockup shows it) so a later commit never makes the committed file stale, matching U7's README header; put to Oskari in Q3
- 2026-12-20T13:44:41Z — appended a note under FR8 in requirements.md that FR8.1's 'the build writes' means the check command (Q3 A); existing text not rewritten
- 2026-12-20T13:52:16Z — review iteration 1 (NOT-READY, 2 Major, 4 Minor) fixed: R-01 settled by Oskari as option A (currentRole is a bare job title, his is "Software Engineer"), so BR1.5 is binding; R-02 added lint fences and 80% coverage floors for src/lib/text, src/lib/linkedin and scripts/linkedin as design steps; R-03 to R-06 narrowed BR1.7's test, escaped snapshot company text, stated the four-key Q4 refinement and the removed-entry edge case

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-12-20T13:36:22Z — recommended reusing existing brand fields (identityLine, longBio + atSmartly, experience summary) over LinkedIn-only text, trading richer LinkedIn descriptions for no drift (Q1)
- 2026-12-20T13:44:41Z — proposed moving siteBase and escapeText to src/lib/text/markdown.ts (re-exported from U7) so LinkedInChecklist does not import GitHubProfile code (ADR-005 cost)
- 2026-12-20T13:44:41Z — mark published with nothing changed writes no snapshot, so markedAt stays the day the texts last changed (BR5.3)

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
- 2026-12-20T13:36:22Z — LinkedIn limits (headline 220, About 2,600, description 2,000, title 100) come from third-party lists; LinkedIn's own help pages could not be fetched, so they need one check in the profile editor (Q2)
- 2026-12-20T13:44:41Z — limits still unverified against LinkedIn's editor, including how emoji are counted; handed to U9 as a by-hand item (BR2.1)
