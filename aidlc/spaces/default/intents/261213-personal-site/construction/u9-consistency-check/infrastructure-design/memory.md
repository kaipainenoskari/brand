<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-12-28T12:00:00Z — U9 is a library Unit, so only cicd-pipeline.md and traceability.json are owed; no infrastructure-specification or monitoring-design.
- 2026-12-28T12:00:00Z — check.yml runs on every push with no filter, so pushing the launch tag starts one more check run; harmless, recorded.
- 2026-12-28T12:00:00Z — Oskari's git has core.autocrlf true and there is no .gitattributes, so U9's golden report test must read CRLF as LF, as U7's golden() does.
- 2026-12-28T12:00:00Z — nothing of U1 to U8 is committed or pushed; check.yml has never run and GitHub lists no deployment. The release and rollback sections say so and recommend committing U1 to U8 before U9's code.
- 2026-12-28T13:00:00Z — review iteration 1 (READY, 4 Minor) fixed: a revert keeps aidlc/ and commits the regenerated export; the smoke check depends on a Vercel project and the own domain; the workflow ban matches only what runs launch (NFR10.38 corrected); NFR7.9 traces to by-hand.test.ts.

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2026-12-28T12:00:00Z — no questions file: the brief, Q1 A and the NFR design settle every infrastructure choice.

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-12-28T12:00:00Z — launch stays a local rule and not a lock: Vercel still publishes any main commit that passes the check. A launch workflow or a gated production build was rejected.
- 2026-12-28T12:00:00Z — rejected a .gitattributes file forcing LF: it touches every Unit's files for something the tests already handle.

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
- 2026-12-28T12:00:00Z — none for Oskari. The run time U9's tests add is unknown until Build and Test; inputs.test.ts builds one fixture copy per case.
