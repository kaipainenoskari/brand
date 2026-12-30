# Functional spec: u3-receipts

Builds on: `entities.md` and `rules.md` (this folder), `functional-design-questions.md` (Q1 to Q5 all A, plus Oskari's trust-loop request), `inception/units-generation/unit-of-work.md` (U3), `inception/requirements-analysis/requirements.md` (FR2.1 to FR2.6, FR3.4, FR4.1, NFR11), `inception/domain-design/components.md` (Receipts) and `decisions.md` (ADR-002, ADR-003), `inception/refined-mockups/mockups.md` (Work page), and the skeleton and brand data code.

## Purpose

Receipts turns the committed AI-DLC record into every number and timeline step the site shows. Each number links to its record, and nothing is shown without proof (C-06).

## New requirement from Oskari: FR2.7, the trust loop (superseded by "Revision 2" below: FR2.7 is now in the approved requirements, and its approval and series rules are replaced)

**Origin:** Oskari, with his answers on 2026-12-16 (questions file, "Added by Oskari"): "I like to highlight karpathy style high trust loops and graphs".

**FR2.7:** the export carries what is needed to show the build as a tight, checked loop at every step. AI drafts the work, an AI reviewer finds problems, and Oskari decides. Each step also records where Oskari approved it, but only where the committed record shows it (R-17): every gate outside Construction is Oskari's approval. In Construction, after the skeleton checkpoint, Oskari chose to let Units continue automatically, and the record says `not-in-record` for those steps rather than claiming an approval. The export also carries a cumulative series of decisions, findings raised, findings settled and review passes over the timeline (`loop`), for plain graphs.

*Pass:* the export's `loop` has one entry per timeline step. Its last cumulative values equal the receipt counts. No step outside Construction is missing `approval: oskari`, and no Construction step has it.

**Where FR2.7 is recorded (rev F5):** here, with its origin, and as a row in this folder's `traceability.json`. The approved `requirements.md` and `unit-of-work.md` are not reopened mid-Construction. Instead, the site pages Unit (U5) must take FR2.7 as an input: it draws the loop and the graphs as static SVG with no script, under the existing security policy. U5's Functional Design is pointed at this section by its Unit brief, and U8 checks that the graph values match the export.

## Workflows

### W1 Receipts command (`bun run receipts`), extended from the skeleton

1. Read the digest set (R-23). A missing `aidlc-state.md` or an unreadable file stops the command, naming the file.
2. Count stages (R-01). Parse every questions file into decisions (R-02 to R-04), and every review file into findings (R-05 to R-10). Only a broken findings table or an unreadable file stops the command, naming the file and line (R-11).
3. Build the timeline (R-12 to R-16) and the loop (R-17, R-18).
4. Compute the digest. Write `src/data/receipts.json` in format v2, atomically, as in the skeleton. Print each count, the step count, the digest and the run time.
5. The skeleton's limits stay as they were:
   - the command only reads the record;
   - it makes no network call;
   - the git status check comes first;
   - the uncommitted-changes warning stays.

### W2 Build (every `astro build`)

1. Load the export with the v2 Zod schema. An unknown `formatVersion` or `countingRuleVersion` stops the build.
2. Compute the current digest from disk with the same function the command uses. If it is stale, print the one-line notice (R-24) and carry on.
3. For each claim, `receiptState` (R-20) replaces the brand data Unit's matcher. The homepage card draws the counted claims; summary-only claims are drawn by U5.
4. Run `proofWarnings` (R-21) with the claims, the receipts and the numbers the homepage shows. Print each warning prefixed `receipts:`.

### W3 Check (`bun run check`)

- The fixture tests for every counting rule use a fixture record copied in shape from the real one. The expected counts are written in the tests (FR2.6). The fixture covers each case the first review found:
  - both review-table layouts, and the bold `**New findings**` lead-in;
  - a `### New Findings` table followed by a placeholder `### Findings` table;
  - `Resolved`, `Unresolved` and `New` statuses;
  - the same ID in review-01 and review-02;
  - `[Answer]:` mid-line in opening text and in an option;
  - a `## Plan Approval` answer outside any question;
  - multi-letter answers;
  - an answer whose parenthesis holds a default note;
  - an X answer that holds an email address.
- The real-record test changes as R-25 describes.
- A further test runs the rule over the real record and asserts that nothing is fatal and the counts are consistent: settled is never more than raised, and the loop totals equal the counts.

## What changes in existing code

| File | Change |
|---|---|
| `scripts/receipts/count.ts` | Kept for stages. New `decisions.ts`, `findings.ts`, `timeline.ts` and `loop.ts` sit beside it |
| `scripts/receipts/run.ts` | Builds the v2 export, and the digest uses the R-20 set |
| `src/lib/receipts/schema.ts`, `load.ts` | v2 shape, and the version check |
| `src/lib/receipts/match.ts` | Replaced by `state.ts` (`receiptState`) and `proof.ts` (`proofWarnings`, `isStale`). Its test `tests/lib/match.test.ts` moves to `state.test.ts` and `proof.test.ts` |
| `src/lib/brand/warnings.ts` | Takes the missing keys from `receiptState` instead of the matcher (rev L1) |
| `src/lib/receipts/link.ts` | Adds a `/tree/` builder for folders (R-22) |
| `src/pages/index.astro` | Uses `receiptState`, runs `proofWarnings` on the numbers it shows, and prints the staleness notice (rev L1) |
| `scripts/verify-built.ts` and its test | Accepts `/tree/` record links to folders that exist |
| `tests/receipts/count.test.ts`, `run.test.ts` | `run.test` moves to the v2 export and the new digest set. `count.test` is unchanged |
| `tests/receipts/real-record.test.ts` | Follows R-22 |
| `src/data/brand.yaml` | Ownership keys become `[stages-done, decisions, review-findings]`. Trust stays `[review-findings]`, so it becomes counted. A settled count shows on the Work page, not on the card, so the card never shows "0 settled" |
| `src/data/receipts.json` | Regenerated as v2 in the same change (NFR11) |

## Counts the site shows at launch

The values are whatever the rule gives at the launch commit; there are no targets. Today's record has 19 questions files and 21 review files. Their totals come from running the rule; this document gives no estimate (rev L3).

## Errors

| Situation | Result |
|---|---|
| Record file unreadable, or `aidlc-state.md` missing | the receipts command stops, naming the file |
| Malformed questions or review file (R-11) | the receipts command stops, naming the file and line |
| Export missing, invalid, or of an unknown version | the build stops, naming the field |
| Stale export | notice only. The build continues and the check passes. U8 fails on it |
| Missing receipt, untraceable number, too few receipts | named warning. The build continues |

## Out of scope here

- Drawing the Work page timeline, the findings list and the loop graphs (U5).
- The launch check that fails on warnings and on a stale export (U8).

## Revision 2 (2026-12-17): the loop and agent data

Builds on: `functional-design-questions.md` Q6 to Q8 (all A, message a7b59fef); `entities.md` and `rules.md` "Revision 2" (R-26 to R-38); `inception/units-generation/unit-of-work.md` (U3, revision 2); `inception/requirements-analysis/requirements.md` (FR2.1 to FR2.8, FR3.4, FR4.1, FR4.3, FR4.4, FR4.6 rev 5 data side, NFR11); `inception/domain-design/components.md` revision 2 and `decisions.md` (ADR-002, ADR-003, ADR-008); `inception/refined-mockups/mockups.md` revision 5.

### What changes from the pre-pivot design

- **FR2.7 is now in the approved requirements** (rev 2), so the "Where FR2.7 is recorded (rev F5)" note above is history. Its approval logic (R-17) and cumulative series (R-18) are replaced: approvals become `StepLoop.exit` (R-31) and the series becomes `totals` (R-36).
- **New data:** the loops of loops (StepLoop, LoopLap, the six `loopTotals`), the agent graph (AgentRun, SharedContext) and the audit facts they need (`events`).
- **Drawing moves:** U5 draws the timeline, the findings list and the totals chart. U6 draws the loop graph, the agent graph and the legend loop (`replayTimeline` lives in U6 and reads only this export). The launch check is U9 (U8 before revision 2).
- **The export stays `formatVersion: 2`** (never shipped), with `countingRuleVersion: 2`.

### Workflows (revision 2)

**W1 Receipts command**, in place of steps 2 to 4 above:
1. Read the digest set (R-23), the audit shards (R-26) and each step's diary (R-32 only).
2. Count stages, decisions, findings and reviews as in version 1.
3. Build the timeline (R-12 to R-16), then for each step its laps (R-27 to R-29), its loop (R-30 to R-32, R-35), its agents and context (R-33, R-34), and the running totals (R-36). Compute `loopTotals` (R-37).
4. Compute the digest (R-38). Write `src/data/receipts.json` atomically. Print each count, the six loop numbers, the step and lap counts, the digest and the run time. Print any R-27 notice.

**W2 Build:** as above. The loader checks the new fields with the v2 Zod schema, and also checks the export's own consistency:
- every lap's step has a StepLoop;
- the `loopTotals` equal a recount from `loops` and `laps`;
- the last `totals` point equals the receipts.

An inconsistent export stops the build, naming the field. W2 adds no new warnings.

**W3 Check:** fixture tests for R-26 to R-38. The fixture record gains:
- an audit shard with each kept event type, plus a skipped type and an entry whose text fields must not be copied;
- a step with `NOT-READY` then `READY` (cause `fix`, fix source `review`);
- a step with `READY`, then a `gate-rejected`, then `READY` (`oskari-changes`);
- a step with `READY`, then a backward jump, then `READY` (`revisited`, and exit `approved` only from the later approval);
- a step whose last lap failed with a diary fix (`not-checked-again`, fix source `diary`);
- a step with mismatched review events (times null, cause `reworked`);
- a code step with a `**Developer:**` line and one without;
- an automatic checkpoint approval (`Autonomous: true`), which never gives `approved`.

The real-record test also asserts:
- every lap's verdict equals its review file's;
- every agent name is found in its linked file;
- no exit `approved` lacks a `byOskari` event.

### What changes in existing code (revision 2 additions)

| File | Change |
|---|---|
| `scripts/receipts/events.ts` (new) | R-26: reads the audit shards into RecordEvents |
| `scripts/receipts/laps.ts` (new) | R-27 to R-29 |
| `src/lib/receipts/loop.ts` (new, pure) | `lapCause`, `loopExit`, `fixSource`, `loopTotals` (R-30 to R-32, R-37). It sits in `src/lib` because the build re-checks totals with it |
| `scripts/receipts/agents.ts` (new) | R-33, R-34 |
| `scripts/receipts/digest.ts` | R-38 |
| `src/lib/receipts/schema.ts`, `load.ts` | the revision 2 fields and the consistency checks |
| `scripts/receipts/run.ts` | the revision 2 export, replacing `loop` with `totals`, `loops`, `laps`, `agents`, `context`, `loopTotals` and `events` |

### Counts at launch

As above, whatever the rule gives at the launch commit. Today's record has 41 review files. Under the Q7 A standing rule (`inception/delivery-planning/bolt-plan.md`), each failed review from now on gets a second review, so `fixedCheckedAgain` grows and `not-checked-again` exits stay rare. The two U3 design reviews that failed before the pivot are superseded by this revision's reviews.

### Errors (revision 2 additions)

| Situation | Result |
|---|---|
| An audit entry of a kept type without `Timestamp` or `Stage`/`Target` | the receipts command stops, naming the shard and line |
| A review file with no verdict or no reviewer line | the receipts command stops, naming the file |
| A step's review events don't match its review files | notice only. The laps get null times and the cause `reworked` |
| An export whose loop totals or last totals point don't match its own data | the build stops, naming the field |

### Out of scope here (revision 2)

- Drawing anything: U5 (timeline, findings, totals chart), U6 (loop graph, agent graph, legend, `replayTimeline`, the script).
- The launch check, and its failure on warnings, drafts and a stale export: U9.

### Revision 2 review fixes (iteration 1, NOT-READY: 3 Major, 6 Minor)

The rule changes are R-26a, R-30a, R-31a to R-31c, R-32a, R-37a and R-38a in `rules.md`.
- **A step's approval is separate from its exit.** A step that ends on a failed review and was then approved by Oskari (`domain-design`, `refined-mockups`) shows the dashed exit and his approval.
- **Construction progress comes from `UNIT_STARTED` and `UNIT_COMPLETED`.** The state file has no per-Unit current stage.
- **The digest now covers every fact read from outside its files:** audit events, agent names, context paths and diary fix lines.

**W3 fixture additions:**
- a step whose last lap failed and that Oskari approved afterwards (exit `not-checked-again`, approval not null, counted in `approvedByOskari`);
- a `gate-rejected` between a failed lap and the next lap (cause `oskari-changes`);
- a Construction step reopened by a jump and not done again (`reopened`, no approval);
- a waiting Construction step (`unit-started` with no later `unit-completed`);
- a plan approval before the code step's last review (approval kind `plan`);
- a diary line in the real "Review iteration 1 (…, NOT-READY, …), all fixed" form, and one dated before the lap, which is not taken;
- digest tests showing that changing a `**Developer:**` line, a `Builds on:` path or a kept audit event changes the digest.

**Real-record test additions:**
- `domain-design` and `refined-mockups` have approval kind `gate`;
- every step whose exit is `not-checked-again` has a fix source or the "fix not recorded" null.
