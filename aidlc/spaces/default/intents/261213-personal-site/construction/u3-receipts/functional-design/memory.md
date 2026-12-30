<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->

## Deviations
- 2026-12-17T11:50:00Z — Review iteration 2 (architecture reviewer, READY, 3 Minor), all fixed: superseded rows and sections marked; the diary fix line is the earliest matching one by time, with a fixture; equal unit times count as done, and waiting also covers the first not-done Construction step at the current stage.
- 2026-12-17T11:30:00Z — Review iteration 1 (architecture reviewer, NOT-READY, 3 Major, 6 Minor), all fixed: approval made independent of exit (R-31b, R-31c, R-37a); Construction done and waiting from UNIT_STARTED and UNIT_COMPLETED (R-26a, R-31a); the digest covers every fact read outside its files (R-38a); cause order puts Oskari first (R-30a); the diary fix pattern matches the real lines (R-32a); reopened no longer needs a prior approval; components.md notes the refinements.
- 2026-12-17T11:00:00Z — Revision 2 redesign for the loop and agent data: Q6 to Q8 all A (message a7b59fef). Entities, rules R-26 to R-38 and the spec gain StepLoop, LoopLap, AgentRun, SharedContext, RecordEvent, totals and loopTotals; LoopStep, R-17 and R-18 are superseded. Read the audit log first: the event names are GATE_APPROVED (with Autonomous: true for automatic checkpoints), GATE_REJECTED, PLAN_APPROVAL_RECORDED, STAGE_JUMPED and REVIEW_COMPLETED; the record names no per-stage lead agent, so the lead is the orchestrator linked to the state file.

- 2026-12-16T01:00:00Z — Review NOT-READY (3 High, 6 Medium, 3 Low), tested against the real record. Rules rewritten: anchored [Answer] lines, only question sections, multi-letter answers with default notes, emails redacted; New Findings table chosen with placeholder rows skipped; same-ID findings merged across passes; settled only on Resolved/Fixed status. Loop approval honest (not-in-record in Construction). /tree/ links for folders. Receipts omitted when their sources are absent. FR2.7 traced here and handed to U5. All fixed; no second review pass is available.
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
