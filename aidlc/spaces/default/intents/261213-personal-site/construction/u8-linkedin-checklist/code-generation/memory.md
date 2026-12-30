<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-12-20T18:25:00Z — ran the project's own `prettier --write` on the new U8 folders (`src/lib/linkedin`, `scripts/linkedin`, `tests/linkedin`) to apply the repo format; it changed layout only, as U7 did.
- 2026-12-20T18:25:00Z — one shared `sectionMark` helper in `changes.ts` decides a section's heading mark (all same: no mark; all new: `new`; else `changed`), so the heading and the changes list always use the same word (BR4.5).
- 2026-12-20T18:25:00Z — `featuredLabels` in the render input holds the piece titles only; `markdown.ts` puts `Site` in front, so the label list and the URL fence always line up.
- 2026-12-20T18:40:00Z — `published.ts` re-renders against a valid snapshot built straight from the fields it just wrote, instead of parsing the written text again, so a parse quirk can never give a silent `never` header.
- 2026-12-20T18:47:00Z — Assumption 6 answered: the unit-scoped coverage run (command 3) passed with the U5 and U7 per-folder floors matching no file in it; Vitest did not fail it.

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2026-12-20T18:05:00Z — the moved `oneLine` test in `tests/text/markdown.test.ts` uses the plain string `Software Engineer` instead of U7's earlier sample title, to honour the rule that Oskari's title is Software Engineer everywhere. The assertion is otherwise unchanged.
- 2026-12-20T18:25:00Z — Resolved contradiction 1 applied: code first (Steps 2 to 15), then tests file by file in layer order (Steps 16 to 19); still test-after, no test before its code.
- 2026-12-20T18:45:00Z — Resolved contradiction 2 applied: `out/linkedin.md` is rendered and left in the working tree, not committed.
- 2026-12-20T18:30:00Z — Resolved contradictions 3 to 14 applied as the plan writes them: own `writing/full` fixture with two featured pieces; `brand-today.yaml` with `TODO: identity line` (`19 / 220`); cwd-relative piece paths in problems; both lint samples for NFR5.27; the added reason `fields must be an object of texts`.
- 2026-12-20T18:35:00Z — the changes module's header comment no longer quotes the changes heading word for word, so that heading lives only in `copy.ts` (NFR7.7 scan).

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
- 2026-12-20T18:45:00Z — the real `out/linkedin.md` shows today's `identityLine` draft as stored in `src/data/brand.yaml`, which still names the old job title. U8 may not edit brand data (Assumption 4): the rewrite around Software Engineer is the U2 content hand-off, after which `bun run linkedin` must be run again and the file committed.
