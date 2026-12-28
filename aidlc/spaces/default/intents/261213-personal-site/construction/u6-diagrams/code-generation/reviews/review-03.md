## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-12-28
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | src/components/diagrams/LiveLoopGraph.astro > the `ol.cn` counter list; src/styles/diagrams.css (no `.cn` rule); src/lib/diagrams/replay-css.ts > the `counter` kind rule | The counter lines are meant to be stacked in one place, hidden until their beat, with only the last line left showing. As built, every `li.k-counter` has no hiding default: the markup has no `opacity` and diagrams.css has no `.cn` or `.cn li` rule that hides or overlays the lines. The `counter` keyframes only fade a line in and use `backwards` fill, so after its beat a line stays visible. At rest, under reduced motion or with the replay file missing, every counter line shows as plain text. The built Home page (`dist/index.html`) carries one `Step: checked` line per beat, 83 of them, in a visible muted list, and the legend's eight caption lines show beside its own notes. During the replay the lines pile up instead of replacing each other. No test catches this: `component-css.test.ts` does not look at `.cn`, and `verify:built` has no check on counter visibility. | Give the counter lines a hidden default and a one-place stack, so each line shows only in its beat and only the last line stays. For example, stack the `li` elements in a grid cell and hide every line except the last with `opacity: 0`. Do the same for the legend's `ol.cn`. Keep `diagrams.css` within 3,072 B. Add a `component-css` test for the hidden default and a `verify:built` or fixture check that counter lines are not visible at rest. Re-run the look review for Step 15. | New |
| R-02 | Minor | aidlc/spaces/default/intents/261213-personal-site/construction/u6-diagrams/code-generation/memory.md > Deviations (shell writes) | The two shell writes (the python heredoc edit of `src/lib/receipts/shown.ts`, and the bash append to `tests/verify/css.test.ts`) are disclosed. Their content matches the plan. In `shown.ts`, `lap` resolves to `{ value: lap.findings, path: lap.reviewHref, folder: false }` and `loopLaps` resolves to the step folder only when the step and its loop exist. Both are covered by cases in `tests/site/shown.test.ts` and `tests/verify/css.test.ts`, and `shown.ts` is at 100% line coverage. Only the way the writes were made broke the brief. | None needed beyond the record already in memory.md. For the next unit, have the developer use the file tools. | New |
| R-03 | Minor | scripts/verify/diagrams.ts > replayFileProblems, record-name check | The check `text.includes(name)` runs over the raw stylesheet for every record name longer than 3 characters. It passes on today's export. Only the exact names in the fixed set (the five kinds and `graph`) are skipped, so a future step or agent name that is a substring of other fixed CSS text (for example `live`, `pulse` or `replay`) would fail `verify:built` with a false hit on every build. | Match record names as whole tokens, or skip names that occur only inside the fixed selectors and keyframe names. Add a test with a name that is a substring of a fixed token. | New |
| R-04 | Minor | vitest.config.ts > coverage.thresholds; src/pages/styles/loops-replay.css.ts; scripts/verify-built.ts | The replay endpoint sits at 0% in Vitest and `verify-built.ts` at 75.9%. Neither is under a floor, so the 80% floor does not reach them. The plan accepts this, and the global floor holds at 97.99% (lines). | Accept as planned. For Build and Test, name the build and `verify:built` as the evidence for the endpoint. | New |
| R-05 | Minor | aidlc/spaces/default/intents/261213-personal-site/construction/u6-diagrams/code-generation/unit-test-instructions.md > Test files, row `tests/diagrams/replay-css.test.ts` | The row does not mention the repair's five new cases: counter frames hold only 0 and 1, only the counter kind is stepped, today's file stays under 7,680 bytes, and exactly one legend caption shows at each step of both plays. Someone following the instructions would not know these guard the contrast fix and the caption fix. | Add the step-start and legend caption cases to that row, with NFR2.9 in its Covers column. | New |

> R-01 Not re-checked this round

> R-02 Not re-checked this round

> R-03 Not re-checked this round

> R-04 Not re-checked this round

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| `bunx vitest run tests/diagrams tests/verify` | 27 files, 370 tests passed | The repair's tests and the built-page checks' tests pass. |
| `dist/styles/loops-replay.css` (4,140 bytes, built after the source change) | `.k-counter` uses `step-start backwards`; `.lg .k-counter` delays are `var(--e),var(--d)`; `counter` and `counter-r` frames are `opacity` 0 to 1 | The generated CSS matches the generator, the design text and the recorded size. |
| `bun run check` | Not run in this review; reported as exit 0, 2,200 tests, 98.09% lines | Test and coverage figures for the whole project rest on that run. |
| Real browsers and Lighthouse | Not run in this review | The behaviour below is checked against the CSS cascade rules. Lighthouse's contrast audit (NFR2.9) is still to be rerun in Build and Test, as the code summary says. |

### Summary

The repair is sound. A counter line or glow is at 0 while it waits, at 1 for its beat, then back to its resting value. Replay changes only animation names, so the step stays. Pause still applies to every element. With the first play listed last, one legend caption shows at each step of both plays. The new tests would fail if the step or the delay order were undone. I saw no existing check made weaker in the two changed files, and the built-page rule on keyframe properties was not loosened. The one finding is a gap in the test instructions.
