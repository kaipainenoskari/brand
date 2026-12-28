# Unit test instructions: u3-receipts (revision 2)

Builds on: `code-generation-plan.md` revision 2 (this folder), `construction/u3-receipts/nfr-design/security-design.md` (precise contracts, revision 2), and the skeleton's Vitest setup (`vitest.config.ts`: V8 coverage over `src/**/*.ts` and `scripts/**/*.ts`, `thresholds.lines: 80`).

## Runner

Vitest is already set up by U1, and nothing new is installed.

## Commands

Unit-scoped run, without coverage:

```
bunx vitest run tests/receipts tests/lib/state.test.ts tests/lib/proof.test.ts tests/lib/schemas.test.ts tests/lib/loaders.test.ts tests/lib/link-commit.test.ts tests/lib/warnings.test.ts tests/lint-no-network.test.ts tests/verify-built.test.ts
```

Full check, including coverage and the real-record test:

```
bun run receipts
bun run check
```

## What the tests must show

| Area | Happy path | Failure and edge cases (at least two) |
|---|---|---|
| Scrubber | email and Windows path rewritten | `/home/…` path; a path with no known folder becomes `<local path>`; text with no email or path left as is |
| Schema and loader | valid v2 loads | v1 refused with the run line; rule version 1 and 3 refused; extra key; non-slug agent; href with a scheme or `..`; inconsistent loop totals or last totals point |
| Receipt state | all keys present is counted | no keys is summary-only; a missing key lists `missingKeys`; a count of 0 is counted |
| Proof rules | no warnings for a matching page | value differs; href wrong; key absent; fewer than three claims |
| Links | `/tree/` for a folder | `..` refused; absolute path refused |
| Loop functions | causes, exits and approvals for the fixture steps | null lap times; an automatic checkpoint never approving; an approval before a reopening jump dropped; `not-checked-again` with a later approval; Oskari's change request before `fix` |
| Totals | six numbers and the series equal the written values | last point equals the counts; a step with no review appears in totals but has no loop |
| Audit event reader | every kept type mapped | missing `Timestamp` or `Stage` fatal with line; `UNIT_*` without `Unit` fatal; marker strings absent from the output; forward jump ignored; CRLF |
| Timeline | step order across phases and Units | `?` and `R` boxes; no initialization step; Construction done, waiting and reopened; equal start and complete times |
| Lap, diary, agent readers | laps with verdicts and reviewers; developer and context found | missing verdict or reviewer fatal; mismatched events give null times; the earlier diary line taken and one before the lap not taken; no developer without the line; diary marker absent |
| Digest | fixture hash equals the hash written in the test | a selected file changed; engine file added with no change; CRLF; a Developer line, Builds-on path, kept event or diary fix line each change it; a skipped event doesn't; missing audit reported |
| Questions parser | single-letter answer with option text | mid-line tag ignored; Plan Approval ignored; multi-letter; default note; X with email; empty answer; CRLF |
| Review parser | New Findings table read | placeholder table and rows skipped; Unresolved raised; same-ID merge; review-10 after review-9; wrong cell count fatal with line; no anchor gives a notice |
| Runner | fixture gives the written counts and six loop numbers | broken table writes nothing; no review files leaves keys absent; missing audit folder writes nothing |
| Built-page check | tree link to an existing folder passes | missing folder fails; untracked in CI fails; untracked locally warns; no-git fallback passes with a notice |
| Lint | `commit.ts` passes | `fetch` in `src/lib/receipts/facts` rejected; `fetch` in `scripts/receipts` still rejected |
| Real record | export valid; nothing fatal; verdicts, agent names and approvals match the record | stale export still passes; settled never more than raised; no U2 checkpoint approval; missing audit skips event assertions with a reason |

No test may always pass regardless of the code. The expected counts and loop numbers for the fixture are written in the tests, not computed by the code under test (FR2.6).
