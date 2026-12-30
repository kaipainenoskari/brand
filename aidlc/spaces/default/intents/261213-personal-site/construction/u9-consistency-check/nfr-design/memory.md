<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-12-28T12:50:00Z — U9 is kind library, so only security-design.md, logical-components.md and traceability.json are produced
- 2026-12-28T12:50:00Z — NFR10.41's row for a missing guide holds only when both guides are missing; with one missing, loadWriting throws (U4 BR2.2) and items 6 and 7 say could not check; one missing note fails item 7 only. Confirmed by running the loader; the upstream table is corrected in review iteration 1
- 2026-12-28T12:50:00Z — TS-U9-8 "one change held in memory" is used for the item tests; the NFR10.41 cases change a file in a temporary fixture copy, because they must prove how the loaders react
- 2026-12-28T12:50:00Z — the summary's to-confirm number counts the printed tick boxes, not the four BY HAND lines

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2026-12-28T12:50:00Z — scripts/launch lint is an allow-list, stricter than TS-U9-7's ban list; every ban on that list still holds
- 2026-12-28T12:50:00Z — five ESLint blocks instead of TS-U9-7's two, because items/ sits one folder deeper and check-process.ts needs its own import rule
- 2026-12-28T12:50:00Z — added items/index.ts and items/need.ts beyond the module layout; no behaviour added
- 2026-12-28T13:30:00Z — review iteration 1 (READY, 4 Minor) applied: NFR10.41 rows corrected upstream, page-id.ts and currentEntryIndex allowed in the library fence (two files beyond TS-U9-7's list), writing paths made relative to root in sources.ts, exact patterns for the started-check scan

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-12-28T12:50:00Z — the complete fixture is built by a helper under tests/.tmp/, because git ignores dist/, .astro/ and .aidlc-engine/ folders and a committed copy would be missing in GitHub Actions
- 2026-12-28T12:50:00Z — export, README and shown numbers in the fixture come from the real U3 and U7 code, so a counting or layout change can't leave them out of date
- 2026-12-28T12:50:00Z — the exact eslint blocks run over the short-snippet guide because the brief asked for them; shown as text fences so the code sensors skip them

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
- 2026-12-28T12:50:00Z — none needing Oskari; Ctrl+C through bun run on Windows stays a Build and Test check
