<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->

## Deviations
- 2026-12-18T18:05:00Z — Review iteration 1 (READY, 1 Major, 6 Minor), all fixed: verify-built.ts keeps its full export surface with string wrappers over Problem[]; shown-list skipped when no shownNumbersPath; lint patterns merged; spec note on build-end proof; font in src/assets with resolved compare, no data: URLs, assetsInlineLimit 0; per-file coverage for shown.ts/proof.ts; lockfile commit note; Work size fallback re-gated.
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2026-12-18T12:00:00Z — per-number proof check moved from page front matter (spec W1 step 3) to astro:build:done over the full collector, so numbers made during component render (U6 slots) are checked too; resolveShownSource kept in src/lib/receipts/shown.ts so receipts never imports site code; unresolved sources stay off the written list so verify:built shown-list never fails on an undrawn number.

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
