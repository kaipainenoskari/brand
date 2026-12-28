<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-12-22 — U9 is kind `library`, so only security-requirements.md and tech-stack-decisions.md apply (as for U7 and U8); run time sits in security-requirements.md as NFR10.44.
- 2026-12-22 — IDs continue each series after the highest used in U1-U8 (NFR2.10, NFR5.28, NFR6.19, NFR7.8, NFR8.9, NFR9.2, NFR10.37, NFR11.19, NFR13.7); NFR1, NFR3, NFR4 and NFR12 are N/A.
- 2026-12-22 — No questions file: Functional Design Q1 to Q7, the accepted assumptions and two review rounds settle behaviour; every remaining choice is technical.
- 2026-12-22 — "No network" and "writes nothing" cover launch's own code; the child `bun run check` stays as it is today.

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2026-12-22 — BR10.4 names "U2's email normaliser", but `normaliseForEmail` turns text into the `@` form to detect it; U9 gets its own small masking step with the same outcome (TS-U9-6, NFR6.20).
- 2026-12-22 — The README holds Markdown escapes (`&` is `\&`), so BR2.2 and BR2.3 compare after removing them, or a correct README would fail (NFR13.10, TS-U9-3).
- 2026-12-22 — `currentDigest()` can throw, which BR1.3's three states don't cover; the error is kept and fails item 8 (NFR10.42).
- 2026-12-22 — Additions to the functional spec: `scripts/launch/pages.ts` (page facts), `src/lib/diagrams/general.ts` on the content review list (U6 NFR7.8), and an unknown argument is refused with exit 1 (as U7 and U8).
- 2026-12-22 — Review iteration 1 (READY, 1 Major, 8 Minor) fixed: reads and writes are proved by recording `node:fs` around the real loaders instead of launch's own port, loaders banned by lint in `src/lib/launch/`, fixture uses the site's own photo; functional design corrected to match (new BR1.8).

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-12-22 — Pages become plain facts in scripts/ before the items see them: one more layer, but src/ never imports scripts/ and items need no HTML in tests.
- 2026-12-22 — README read by a small line reader over reusing U7's `escapeText` on the expected side: the check stays independent of the code it checks.
- 2026-12-22 — 5 s limit for launch's own part, against 0.54 s (digest) and 0.09 s (10 pages) measured on Oskari's computer; room for start-up and slower disks.

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
- 2026-12-22 — Build and Test needs a clean tree to prove "nothing written"; most of the repo is still untracked, so a scratch copy may be needed.
