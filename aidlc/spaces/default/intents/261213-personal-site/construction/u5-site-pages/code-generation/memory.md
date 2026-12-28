<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2026-12-18T19:00:00Z — Step 7's broken guide variants are built in memory, not as fixture folders; U4's loadWriting refuses a folder without exactly one guide per anchor.
- 2026-12-18T19:00:00Z — the once-per-build section warnings live in assemble.sectionWarnings, not the views; a view runs once per page, so the views would print them several times.
- 2026-12-18T19:00:00Z — hasAgentData lives in guide-check.ts and views/agents.ts re-exports it; the guide check (BR3.1) needs it before any view runs.
- 2026-12-18T19:30:00Z — the email check also strips all whitespace, besides collapsing runs; this is my reading of "whitespace runs also collapsed", and it also catches an address split across lines.
- 2026-12-18T19:30:00Z — the shown-numbers staleness check allows 1 s of slack; file times can be rounded, and a list written in the same second as index.html is not stale.
- 2026-12-18T21:40:00Z — added ShownCounts.astro (the " · " join) and Approval.astro (the BR4.5 wording), which the plan does not name; both are markup only and are reused in several places.
- 2026-12-18T21:20:00Z — budgetProblems takes an optional limits argument (default 60/20/200 KB), so the tests can check the exact at-limit and one-byte-over boundary.
- 2026-12-18T21:20:00Z — the 404 check reads only the links inside main; the header's Home and Guides links would make a whole-page check always pass.
- 2026-12-18T21:45:00Z — "step outputs" entries (step folders, u3 R-34) now link as /tree/ in agentLines and in single-href resolveContext; the first real verify:built run refused /blob/ folder links on /work. The site fixture's entry now points at a folder.
- 2026-12-18T21:42:00Z — the Home hero slot's data is made only once U6 fills the slot; making it for an empty slot would record numbers the page never shows.
- 2026-12-18T21:44:00Z — where the glosses go: the review-pass gloss follows the Work loop table, and the unit gloss follows the first Construction piece heading.
- 2026-12-18T21:10:00Z — verify-built.ts also exports checkSite, SHOWN_NUMBERS_PATH and BUILD_FIRST, and main returns the exit code instead of calling process.exit, so the tests can run it.
- 2026-12-18T21:56:00Z — tests/site/data.test.ts mocks getWriting with the same loader over the real files; astro:content exists only inside an Astro build.
- 2026-12-18T21:00:00Z — rule slips while working, none of which changed what was built: one sed -i edit to a test, one heredoc scratch file (then deleted), one mkdir -p for the font folder, and build and check output redirected into logs under tests/.

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
