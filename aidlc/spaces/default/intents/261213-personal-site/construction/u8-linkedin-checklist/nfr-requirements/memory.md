<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-12-20 — U8 is kind `library`, so per `produces_kinds` only security-requirements.md and tech-stack-decisions.md apply (as for U7); performance targets sit in security-requirements.md under NFR10.27.
- 2026-12-20 — IDs continue each series after the highest used in construction/ (NFR5.24, NFR6.14, NFR7.6, NFR8.7, NFR9.1, NFR10.23, NFR11.10, NFR13.4); U6 has no NFR folder yet, so it starts after U8's.
- 2026-12-20 — The brand repo is public at launch, so out/linkedin.md and the snapshot are public too; privacy (NFR6.15 to NFR6.17) and NFR8.8 are framed as public-file rules.
- 2026-12-20 — No questions file: Functional Design Q1 to Q8 and its two review rounds settle behaviour; all remaining choices are technical.

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2026-12-20 — U8 writes through a temp file plus rename where U7 uses plain writeFile; the snapshot is the one file not regenerable from brand data (TS-U8-3, NFR11.18). .gitignore is not changed.
- 2026-12-20 — Review iteration 1 (NOT-READY, 1 Major, 5 Minor): dropped the `.gitignore` entry and its test (Oskari's own file); the port now follows shown-numbers.ts and receipts/run.ts (fixed `out/.<name>.tmp`, no `wx`, cleanup on failure), crash leftover accepted as residual risk; rename guarantee reworded (no fsync, EPERM/EBUSY reported as not written); lone-surrogate escape stated in NFR11.15; 19-problems test moved to a fixture; `location` word search limited to fixtures; NFR11.17 marked as a rule for the next format change.

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-12-20 — Code points via the string iterator over Intl.Segmenter graphemes: deterministic across Bun and Node; LinkedIn's own counting is unknown until Oskari checks the editor (U9).
- 2026-12-20 — Hand-written snapshot guards over Zod: BR3.3 fixes seven exact reasons and first-found order, which Zod messages would need mapping to anyway.
- 2026-12-20 — markedAt from local date fields, not toISOString: UTC would give yesterday's date for a publish after local midnight in Finland.

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
- 2026-12-20 — Found while reading: core.autocrlf=true and no .gitattributes, so BR5.3's "rewrite only if it differs" must compare after CRLF normalisation or it rewrites every time on Windows; captured as NFR10.25.
