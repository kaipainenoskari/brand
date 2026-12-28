<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->

- 2026-12-21T10:00:00Z — U9 cannot live inside `bun run check`: check.yml runs it on every push and brand.yaml still holds about 30 `TODO:` drafts, so a draft-failing check there would block every push; asked as Q1 with a separate `bun run launch` recommended
- 2026-12-21T10:00:00Z — "warnings left in the build" (U5 hand-off) read with ADR-003: U9 recomputes each warning class through the same library code rather than parsing the build log; which classes fail is asked as Q5
- 2026-12-21T10:00:00Z — the README has no experience or education list, so FR9.1 item 2 has nothing to compare there; asked in Q3 rather than adding sections to the README
- 2026-12-21T11:00:00Z — the site shows no separate role line, so item 1's "current role" on the site is the ongoing experience entry's title on About (BR2.3); Home's identity line is its h1, so no new marker there
- 2026-12-21T11:00:00Z — LinkedIn has no claim cards: item 3's LinkedIn line asks for no unbacked claim in About and a Featured site link; item 4's asks for site and GitHub in contact info

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2026-12-21T11:00:00Z — added two small markers (data-testid experience-<id> and education-<id>) to About's rows, a U5 code touch made in U9's Code Generation, so item 2 can find rows without depending on layout
- 2026-12-21T12:00:00Z — review 1 NOT-READY (1 Major, 3 Minor) fixed: shown-numbers.json gains `unresolved` (U5 change) so item 5 sees undrawn numbers without reading the log; About row sub-element markers; About identity-line comparison dropped as a recorded deviation from Q3 A; 'fails today' is items 1, 3, 4 and 7
- 2026-12-21T12:30:00Z — review 2 READY (1 Minor) fixed: U5 change now names ShownNumbersPayload and writeShownNumbers (which would drop `unresolved`), the integration test fixtures, and an assertion that `unresolved` is present even when empty
- 2026-12-22 — corrections from NFR Requirements (its review R-06): own masking step, README escapes, staleness `error`, arguments refused, new BR1.8 (nothing to compare fails), record-link rule in pages.ts, more places on the content review list; Q1-Q7 and the assumptions unchanged

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->

- 2026-12-21T10:00:00Z — recommended a terminal-only report (Q6 A) over a committed launch file: a committed result goes stale, and an uncommitted one would need a `.gitignore` change, which is Oskari's file

## Open questions
- 2026-12-21T10:00:00Z — the many launch jobs handed on by U2 to U8 (GitHub runs 2 to 6, first LinkedIn publish, limits confirmation, content review files, leftover .tmp, launch tag) need one home; asked as Q7
- 2026-12-21T10:00:00Z — the export goes stale with every later AI-DLC event in the audit shard, so the launch routine must run `bun run receipts` after the final gate before `bun run launch`; to state in the functional spec
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
- 2026-12-21T11:00:00Z — launch can't pass until Operation sets links.site; U9's Build and Test proves correct FAIL reporting on today's data plus a pass on a complete fixture
- 2026-12-21T11:00:00Z — six interpretive assumptions put to Oskari under Assumption Confirmation in functional-spec.md
