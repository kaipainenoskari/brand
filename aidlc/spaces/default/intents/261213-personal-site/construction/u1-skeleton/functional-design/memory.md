<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->

- 2026-12-15T20:50:00Z — Q1 A read literally: the done-stage count includes the 3 setup stages, so it differs by 3 from the "x of 22" progress line; flagged in the spec for Unit 3's counting rule.
- 2026-12-15T20:50:00Z — Q4 A: link uses VERCEL_GIT_COMMIT_SHA on Vercel, else the checked-out commit; the export's own commit is reference only because it predates committing the records.

## Deviations
- 2026-12-17T00:40:00Z — Revision 2 re-check after the instructional pivot (Oskari chose a quick re-check, message 01e69c05). No change to U1's functional design. Checked against requirements revisions 2 to 5, Domain Design revision 2 and Units revision 2:

- 2026-12-15T20:58:00Z — After the READY review, all 8 advisory findings were fixed in the spec: exact Stage Progress line grammar with fixture, LF-normalised digest, build-commit order (Vercel, GitHub Actions, HEAD), dirty-record warning and demo precondition, a real-record test in the check, rename failure, unknown formatVersion. FR1.1 handed to u2-brand-data in traceability (U1 does only a thin part); NFR5 and NFR10 are covered in the spec but are not FR rows, so the coverage file does not list them.
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
