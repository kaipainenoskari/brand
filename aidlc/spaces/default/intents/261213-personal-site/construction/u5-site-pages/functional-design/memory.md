<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
- 2026-12-18T12:00:00Z — Step 4 with Q1-Q8 all A: mockups win over FR10.1/FR10.2 wording (note for requirements); header current = home/guides/work/about/none; no added "The idea" h2 (body is rendered whole by U4, an added heading would differ from Oskari's file); Q2 A removes GuideLayout's warn-only no-data state (worked step must exit `approved`); proof.ts gains optional `source` and `shownNumberWarnings`, existing U3 tests unchanged; Ownership shows three counts per brand.yaml; slug clash left to U4 BR1.3, slug `index` refused; loop table says "findings" not "raised"; Work story and unit names join step-lines.yaml; guide general diagram added as a seventh slot (`guide-general`), "Guides page compact graph" merged with the GuideCard thumbnail.
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->

## Deviations
- 2026-12-18T10:45:00Z — Review iteration 1 (READY, 0 Major, 6 Minor), all fixed: shown-numbers list moved to the ignored .astro/ folder, written once from a build-done hook and checked by verify:built; loop chart text table; BR4.5 approval wording only for exit approved; U6 draws approved-by-Oskari from loopExits.approved; CountedOn commit link checked; notes appended to requirements FR10.1/FR10.2 and the mockups guide outline.
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->

## Open questions
- 2026-12-18T12:00:00Z — `loopTotals.approvedByOskari` counts any recorded approval (12) while mockups and components.md define "steps approved by Oskari" as exit `approved` (10); U5 does not draw it, U6 or U3 must settle it before the number goes under the graph.
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
