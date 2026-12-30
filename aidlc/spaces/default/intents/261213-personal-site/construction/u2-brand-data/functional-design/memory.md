<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->

## Deviations
- 2026-12-17T10:05:00Z — Re-check review READY (1 Major, 2 Minor), all fixed: the identity line becomes a TODO: draft so the old wording cannot ship silently; the Applied AI link targets /guides#notes (U5 adds the id) and the links table matches; FR3.1 rev 2 is now in Builds on, in U2's Requirements line in unit-of-work.md and in traceability.json.
- 2026-12-17T00:40:00Z — Revision 2 re-check after the instructional pivot (Oskari chose a quick re-check, message 01e69c05). One data change and one content note; the design otherwise holds. Checked against requirements revisions 2 to 5, Refined Mockups revision 5, Domain Design revision 2 and Units revision 2:

- 2026-12-15T21:30:00Z — Review READY with 3 Medium and 3 Low findings, all fixed in functional-spec.md and rules.md: skeleton code adaptation for receiptKeys, LinkedIn URL as TODO draft, the four claim hrefs, zero-card case fails the check on purpose, photo set with alt text, no mailto and generator email tests in U6/U7. Oskari supplied the photo in chat; cropped to 800x800 with metadata removed.
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
