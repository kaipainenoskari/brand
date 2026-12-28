## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-12-28
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Minor | src/lib/launch/items/guides.ts > guidePageProblems | Item 6 checks only links whose nearest `h2` reads exactly "In this build". If a built guide page had no such heading, or the template changed its text, no link would be checked and the item would still pass. No test covers this. Today's build is fine (11 and 118 links are seen on the two guides), the source Markdown must hold the heading, and repository links are still checked on the whole page. | Report a problem for a guide page where no link is found under "In this build" (or where the heading is missing), and add that test case. | New |
| R-02 | Minor | tests/receipts/real-record.test.ts > "the committed export" tests that recount the real record | These tests have a 5-second limit and read a record that keeps growing. Here the two recounts took about 0.6 s each, so a failure on GitHub Actions or Vercel is unlikely today, but one timed out once on a busy computer. They run inside `bun run check`, so a timeout would block a publish; it cannot produce a false pass. This does not block this Unit. The risk is in code-summary.md under "Known risk" but not in its list of hand-offs. | Hand it to Build and Test: give these tests a longer limit, and list it with the other hand-offs. | New |
| R-03 | Minor | tests/launch/inputs.test.ts > case "one of the two guides missing" | The expected line is any "could not check:" message, so items 6 and 7 could fail for an unrelated reason and the case would still pass. | Assert the loader's actual message, or the name of the missing guide. | New |
| R-04 | Minor | src/lib/launch/items/links.ts > linksItem, the `originOf(links.site)` call | A draft site value such as "TODO: ..." parses as an address whose origin is the text "null", so the draft test inside `contactProblems` never sees it. The item still fails, but a README that held a "Site" link would be told it "expected 'null'". | Test for the draft before taking the origin. | New |
| R-05 | Minor | aidlc/spaces/default/intents/261213-personal-site/construction/u9-consistency-check/code-generation/code-summary.md > Result and Coverage | The full-check figures (2,166 tests, 98.09% global line coverage) were not re-run in this review, because the full check was left to the checkpoint that follows. U9's own tests and folder coverage were re-run and hold. | Confirm the figures from the checkpoint's full check run. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
| --- | --- | --- |
| `bunx vitest run tests/launch` with coverage limited to the two U9 folders | PASS: 28 files, 387 tests; lines 98.45% overall, 95.5% `scripts/launch`, 100% `src/lib/launch`, 99.33% `items` | Matches the code summary; both 80% floors hold |
| `bunx vitest run tests/site/shown-numbers-integration.test.ts tests/site/fixture-build.test.ts` | PASS: 2 files, 17 tests | The U5 change holds |
| `bunx vitest run tests/receipts/real-record.test.ts` | PASS: 12 tests | Recounts well under the limit on an idle computer |
| `bunx eslint src/lib/launch scripts/launch tests/launch` | PASS | Lint blocks are satisfied |
| Read-only load of the built guide pages through `loadPages` | 11 and 118 "In this build" links seen, no record-link problem | Item 6 has something to compare on the real build |

### Summary

No path was found by which the launch check reports ready on today's code and build while an item's rule is broken. The recorded-run test sees the real loaders' reads and its must-be-caught cases can fail; masking runs before cutting, the exit codes and child command are as specified, and nothing else runs launch. The findings are small hardening items.
