# Rules: u3-receipts (counting rule version 1)

Builds on:
- `entities.md` (this folder);
- `functional-design-questions.md` (Q1 to Q5 all A, plus the trust-loop request);
- `inception/requirements-analysis/requirements.md` (FR2.1 to FR2.6, FR3.4, FR4.1, NFR11);
- the skeleton's counting rule for `## Stage Progress` (`construction/u1-skeleton/functional-design/functional-spec.md`), kept as written.

**Revision note.** The first review (NOT-READY) tested these rules against the 21 real review files and 19 real questions files. The rules below fix every case it found. Each fix is marked "(rev F<n>)", after the finding it answers.

All reads are of committed record files under R. Nothing is ever written there. Before any parsing, line endings are made LF. "Line" below means a whole line after that.

## Counting (FR2.1, FR2.6)

| ID | Rule |
|---|---|
| R-01 | **Stages done.** The skeleton rule is unchanged: count `- [x] <slug> — EXECUTE\|SKIP` lines in `## Stage Progress` of `R/aidlc-state.md`. Its errors stay fatal |
| R-02 | **Questions files** are every `R/**/<stage>-questions.md` outside `audit/` and `.aidlc-*` folders. A **question section** starts at a line matching `^## Q\d+\. ` and runs to the next line starting `## `. Text outside question sections is ignored (rev F2) |
| R-03 | **The answer line** of a question section is its first line matching `^\[Answer\]:`, anchored at the start of the line. A `[Answer]:` written mid-line (in an option or in the opening text) is never an answer. One with nothing after the colon, or no answer line at all, gives no decision. A `[Answer]:` line outside any question section is ignored: there is no error, and this covers the `## Plan Approval` blocks (rev F2) |
| R-04 | **A decision** is a question section with an answer. Its `choice` is read from the answer text as follows (rev F4): <br>• **The letters:** the leading option letters (`A`, `A, B`, `A, C, D`, `A, B, C, D (all four)`). For each letter, the text of the option line `^<letter>\. ` in the section is taken, and the texts are joined with "; ". <br>• **Answer `X`:** the text after `X.` or `X` is the choice. <br>• **No leading letter:** the whole answer text is the choice. <br>• **The parenthesis after the letters:** `recommended: true` when it starts with `recommended`. Any further text in it (for example `Oskari said "let's continue" without picking…`) is kept as `note`, so a default taken for Oskari is shown as such. <br>• **Email addresses** in a choice or note are rewritten to the `(at)` form before they reach the export (FR6.3) |
| R-05 | **Review files** are every `R/**/reviews/review-NN.md` (NN is two or more digits) outside `audit/` and `.aidlc-*`. Engine review files under `.aidlc-engine/` are never read |
| R-06 | **Which table is read (rev F3, F6).** Look for an anchor, then take the first Markdown table after it. That table must have a `Finding` column and an `#` or `ID` column. The anchors are tried in this order: <br>1. a heading (any level) or a bold lead-in line (`**…**`) whose text is `New Findings` or `New findings`; <br>2. failing that, a heading whose text is `Findings`. <br>Any later table (for example the `### Findings` table under a `### New Findings`) is not read. With no anchor or no matching table, there are 0 findings and the command prints a notice; this is not fatal |
| R-07 | **A review finding** is one row of that table. A placeholder row is skipped (rev F3): its Finding cell, after trimming, is empty, `-`, `—`, `None`, `None.` or `No findings` (case ignored), or its ID cell is `-` or `—` |
| R-08 | **Same finding, several passes (rev F1).** Within one step, rows with the same ID across that step's review files are one finding. The row from the highest-numbered review file wins. It supplies the text, the severity and the status |
| R-09 | **Settled (rev F1).** A finding is settled only when its winning row has a `Status` column whose cell matches `^\s*(resolved\|fixed)\b`, case ignored. So `Unresolved`, `New` and an empty cell are not settled. Reviewer notes are not read for outcome. A layout without a `Status` column gives `raised`. These are honest outcomes: a fix made after a review is not in that review file |
| R-10 | **Reviews** is the number of review files. **Cell text is plain:** backticks, `**` and Markdown links are reduced to their text, an escaped `\|` stays in its cell, and email addresses take the `(at)` form |
| R-11 | **Fatal, naming the file and line:** a row in the chosen table whose cell count differs from the header, or a record file that cannot be read. Nothing else in a questions or review file is fatal (rev F2) |

## Timeline (FR4.1, Q5)

| ID | Rule |
|---|---|
| R-12 | Steps outside Construction come from `## Stage Progress`: one per stage line whose box is `x`, `-`, `?` or `R` (rev L2), and whose folder `R/<phase>/<stage>/` exists. The initialization stages have no folder and give no step |
| R-13 | Construction steps come from the folders `R/construction/<unit>/<stage>/`: one per folder that holds a questions file or a review file |
| R-14 | The step key is as in `entities.md`, and the attempt is 1 |
| R-15 | **Order:** phases in Stage Progress order, then stages within a phase in that order. In Construction the order is by Unit, sorted by the number in its slug, then stage order |
| R-16 | A step's decisions come from its folder's questions file, in question order. Its findings come from its folder's review files after R-08, in first-seen order |

## Trust loop (FR2.7, rev F5)

| ID | Rule |
|---|---|
| R-17 | Each step gets a LoopStep: `reviewed` (it has a review file), `decisions` (its count), `findingsRaised` and `findingsSettled` (after R-08), and `approval`. The approval value is: <br>• `oskari` for a stage outside Construction whose Stage Progress box is `x`. Every gate there is Oskari's approval; <br>• `not-in-record` for every Construction step. Unit approvals live in engine files that are not committed. After the skeleton, Construction ran under Oskari's choice to continue automatically, which the record states as "Autonomy Mode: autonomous". <br>Nothing on the site may say "Oskari approved" for a step whose value is `not-in-record` |
| R-18 | The cumulative series has one point per step: decisions, findings raised, findings settled and reviews, all after R-08. Its last point equals the export's counts |

## Receipt states and proof rules (FR2.2 to FR2.5, FR3.4; pure functions, ADR-003)

| ID | Rule |
|---|---|
| R-19 | **Which receipts are in the export (rev F5).** `stages-done` is always present. `decisions` is present when at least one questions file exists. `review-findings` and `reviews` are present when at least one review file exists. `findings-settled` is present when at least one finding has a `Status` column. A count of 0 with its sources present is shown as 0. So deleting all review files makes `review-findings` missing, which leaves Trust off with a warning. A settled count of 0 is never drawn (U5) |
| R-20 | `receiptState(claim, receipts)` gives: <br>• `summary-only` for a claim with no keys; <br>• `counted` when every key is in the export; <br>• otherwise `missing`, with `missingKeys` |
| R-21 | `proofWarnings({ claims, receipts, shown })` returns: <br>• `missing-receipt` for each missing claim (FR2.4); <br>• `untraceable-number` for a shown number whose key is not in the export, whose value differs from it, or whose href is not that receipt's record link (FR2.3), naming the page and number; <br>• `too-few-receipts` when fewer than three claims are counted or summary-only (FR3.4). <br>It never throws, and the build prints each warning and carries on |
| R-22 | **Record links (rev F4).** A receipt whose source is one file (`stages-done` → `aidlc-state.md`) links to `…/blob/<commit>/<path>`. Aggregate counts link to the record folder `…/tree/<commit>/<R>`. Each timeline step links to its folder with `/tree/`. Each decision links to its questions file, and each finding to its review file, with `/blob/`. The built-page check accepts `/tree/` links to existing folders. FR2.2's "record file" becomes "record file or folder" for aggregate counts, which no single file can back. This is noted for U8 |

## Digest and staleness (ADR-002, Q4, NFR11)

| ID | Rule |
|---|---|
| R-23 | **The digest set** is `R/aidlc-state.md`, every questions file (R-02) and every review file (R-05), and nothing else |
| R-24 | `isStale(exported, current)` is true when the digests differ. The build prints one line, `receipts: export is stale; run bun run receipts`, and carries on. A removed record therefore keeps its old counts until the export is regenerated. Only the launch check (U8) fails on a stale export, which is the unit-of-work constraint |
| R-25 | The real-record test in `bun run check` asserts that the export is valid. Only when its digest matches the record on disk does it also assert that the export equals a fresh recount. A stale export does not fail the check |

## Revision 2 (2026-12-17): counting rule version 2, the loop and the agent graph

Builds on: `functional-design-questions.md` Q6 to Q8 (all A), `entities.md` "Revision 2", `inception/domain-design/components.md` revision 2 (ADR-008, the exit and cause table) and `inception/requirements-analysis/requirements.md` (FR2.7 rev 2, FR2.8, FR4.3, FR4.4, FR4.6 rev 5).

**Superseded:** R-17 and R-18 (the `LoopStep` approval and cumulative series) are replaced by R-31 and R-36. **Amended:** R-23 (the digest set) is extended by R-38, and R-05 still reads only `reviews/review-NN.md` files. The rest of version 1 stands.

### Record events (Q6 A, Q7 A, Q8 A; ADR-008 widened by Q7)

| ID | Rule |
|---|---|
| R-26 | **Which events are read.** The command reads every `R/audit/*.md` shard. It splits a shard into entries at `## ` headings, reads each entry's `**Field**: value` lines, and keeps only these types: <br>• `GATE_APPROVED` → `gate-approved`; <br>• `GATE_REJECTED` → `gate-rejected`; <br>• `PLAN_APPROVAL_RECORDED` → `plan-approved` when `Details` starts with `Approve`, else `plan-changes`. The Unit comes from `Plan Target: unit:<slug>`; <br>• `STAGE_JUMPED` with `Direction: BACKWARD` → `stage-jumped`, with `stage` = its `Target`; <br>• `REVIEW_COMPLETED` → `review-completed`, with its `Stage` and `Unit`. <br>Only `type`, `at`, `stage`, `unit`, `stages` and `byOskari` are kept. Feedback, replies, summaries and every other field are never copied (ADR-008, NFR6). An entry with a known type but no `Timestamp` or `Stage` (or `Target`) is fatal, naming the shard and line. Unknown types are skipped silently |
| R-27 | **Laps and their times.** A step's laps are its review files in number order (`review-01` is lap 1). Lap n's `at` is the time of the n-th `review-completed` event for the step's stage and Unit. When the step's event count differs from its review-file count, every lap of that step gets `at: null`, and the command prints `receipts: review times do not match review files for <stepKey>` (not fatal) |
| R-28 | **Verdict.** The first line matching `^\*\*Verdict:\*\*\s*(READY\|NOT-READY)\b` or `^Verdict:\s*(READY\|NOT-READY)\b`. A review file with no verdict is fatal, naming the file (FR4.6 needs every lap's pass or fail) |
| R-29 | **Reviewer.** The first line matching `^\*\*Reviewer:\*\*\s*(\S+)`. A review file with no reviewer line is fatal, naming the file (FR2.8) |

### Loop functions (pure, ADR-008; each with fixture tests: the happy path plus at least two edge cases)

| ID | Rule |
|---|---|
| R-30 | (superseded in part by R-30a, see "Revision 2 review fixes" below) **`lapCause(prev, lap, events)`.** <br>• `first` for lap 1; <br>• `fix` when the previous lap is `NOT-READY`; <br>• otherwise, look at the step's events strictly between the two laps' times: `oskari-changes` when a `gate-rejected` or `plan-changes` event for this step is there; else `revisited` when a `stage-jumped` event reopened this step (R-31) there (Q8 A); else `reworked`. <br>When either time is null, the cause is `reworked`: a cause is never claimed without its event |
| R-31 | (superseded in part by R-31a, see "Revision 2 review fixes" below) **`loopExit(step, laps, events, state)`.** <br>A backward jump to stage T **reopens** every step at or after T in timeline order, Construction steps included. <br>An **Oskari approval for a step** is a `byOskari` event of type `gate-approved` whose `stages` include the step's stage and whose Unit matches, or `plan-approved` for the step's Unit when the stage is `code-generation` (Q7 A). <br>The exit is the first that holds, in this order: <br>1. `waiting`: the step is the state file's current stage (and Unit) and is not done; <br>2. `not-checked-again`: the last lap is `NOT-READY`; <br>3. `approved`: there is an Oskari approval for the step later than the last reopening jump for it. `approvedAt` is its time; <br>4. `reopened`: there was an Oskari approval for the step, but only before its last reopening jump; <br>5. `no-gate`: none of the above, so the step was done with no approval of Oskari's in the record (for example a Unit stage under "Continue automatically", whose checkpoint was approved automatically) |
| R-32 | (superseded in part by R-32a, see "Revision 2 review fixes" below) **`fixSource(step, lap)`** for a `NOT-READY` lap: <br>• the next review file of the step, if any: `{ kind: 'review', href }`; <br>• else the step's diary (`memory.md` in the step folder): the first line under `## Deviations` that names the lap's review (`review-NN` or "review iteration <n>") and contains "fix" (case ignored): `{ kind: 'diary', href }`; <br>• else null, shown as "fix not recorded". <br>A passed lap's fix source is null |
| R-37 | (superseded in part by R-37a, see "Revision 2 review fixes" below) **`loopTotals(loops, laps)`** gives the six numbers: <br>• `loops`: count of StepLoop; <br>• `checks`: count of LoopLap; <br>• `checksFailed`: laps with `NOT-READY`; <br>• `fixedCheckedAgain`: findings of failed laps that have a later lap; <br>• `fixedNotCheckedAgain`: findings of failed laps whose fix source is a diary entry; <br>• `approvedByOskari`: StepLoops with exit `approved` |

### Agent graph (FR2.8)

| ID | Rule |
|---|---|
| R-33 | **AgentRuns of a step.** <br>• **Lead:** one `stage-lead` run per step, agent `orchestrator`, linked to `R/aidlc-state.md`. The orchestrating session writes that file as its log of every step (FR2.8). No per-stage lead agent is claimed, because the record does not name one. <br>• **Reviewer:** one `review-pass` run per review file, agent from R-29, linked to the review file. <br>• **Developer:** for a `code-generation` step, one `code-build` run when the step's `code-summary.md` has a `**Developer:**` line. The agent is the first word after it, linked to that file. With no such line, no developer run is drawn. <br>A test asserts that each run's agent name appears in its linked file (FR2.8 pass), except `orchestrator`, which the test checks only links to the state file |
| R-34 | **SharedContext of a step**, each only when the file exists: <br>• `state file`: `R/aidlc-state.md`; <br>• `step diary`: the step folder's `memory.md`; <br>• `rules`: `aidlc/spaces/default/memory/team.md` and `project.md` (the team and project rules every agent reads); <br>• `step outputs`: each earlier step's folder named in a `Builds on:` line of a Markdown file in this step's folder (a backticked path that resolves under R to an earlier step's folder or a file in it), deduplicated by folder |

### Series, digest and staleness

| ID | Rule |
|---|---|
| R-35 | **Steps that have a loop** are exactly the timeline steps with at least one review file. A step with no review file appears in `totals` and `agents` (lead only), but has no StepLoop, so no ring is drawn for it (FR4.6) |
| R-36 | **`totals`** has one point per timeline step, cumulative over decisions, findings raised, findings settled (after R-08) and reviews. Its last point equals the receipt counts (FR2.7, FR4.4) |
| R-38 | (superseded in part by R-38a, see "Revision 2 review fixes" below) **The digest (amends R-23)** is SHA-256 over: the R-23 files; then the canonical JSON of the export's `events`; then each diary line used by R-32, with its file path. The audit shards and diaries themselves stay out of the digest, so the export goes stale only when a fact it uses changes (Q6 A). The staleness notice and the launch check (U9) work as in R-24 |

## Revision 2 review fixes (iteration 1, NOT-READY: 3 Major, 6 Minor)

These rules replace the parts of R-26, R-30, R-31, R-32 and R-38 they name. Each fix is marked with the finding it answers.

| ID | Rule |
|---|---|
| R-26a | **Event type and kept types (minor 5, Major 1).** <br>• An entry's type is read from its `**Event**:` line, never its heading. <br>• Two more types are kept, so Construction progress is known: `UNIT_STARTED` → `unit-started` and `UNIT_COMPLETED` → `unit-completed`, each with `Stage` and `Unit`. <br>• `GATE_REJECTED` carries no `Unit`: it matches the step with that stage outside Construction. A Construction step is never matched by it. <br>• `plan-changes` has no real instance today; it is kept for a plan that Oskari sends back, and the fixture covers it |
| R-31a | **When a step is done, waiting or reopened (Major 1, minor 4).** <br>• **Outside Construction:** done when its Stage Progress box is `x`. Waiting when it is the state file's `Current Stage` and not done. <br>• **In Construction:** a step (stage + Unit) is done when its latest `unit-completed` is later than its latest `unit-started` and later than the last jump reopening it. It is waiting when its latest `unit-started` has no `unit-completed` at or after it, or when it is the first Construction step in timeline order that is not done and the state file's `Current Stage` is its stage. A `unit-completed` with the same time as the `unit-started` counts as after it. <br>• **Reopened:** a backward jump to stage T reopens every step at or after T in timeline order. A reopened step that hasn't been done again since is `reopened`, whether or not it had an approval (the three pre-jump U3 steps are `reopened`). This replaces the step `done` rule for Construction in `entities.md` (TimelineStep) |
| R-31b | **Approval is its own field (Major 3, minor 3).** StepLoop gains `approval`: `{ kind: 'gate' \| 'plan' \| 'checkpoint', at, href }` or null. It holds the latest Oskari approval for the step that is later than the last jump reopening it: <br>• `gate`: a `byOskari` `gate-approved` with no Unit, for that stage; href the state file; <br>• `checkpoint`: a `byOskari` `gate-approved` with the step's Unit whose `stages` include the step's stage; href the state file; <br>• `plan`: a `byOskari` `plan-approved` for the step's Unit, on the `code-generation` step only; href the questions file. A plan approval comes before its code is built and reviewed, so it isn't compared with the last lap. <br>`approval` is computed whatever the exit is. So a step that ends on a failed review and was then approved by Oskari (`domain-design`, `refined-mockups`) keeps both its dashed exit and his approval. `approvedAt` and `decisionHref` are replaced by `approval` |
| R-31c | **Exit order (Major 3).** The first that holds: `waiting`; `not-checked-again` (last lap failed); `approved` (approval not null); `reopened` (R-31a); `no-gate` (done, with no approval). The exit says how the ring ends; the approval pulse is drawn from `approval`, never from the exit alone (FR4.6) |
| R-30a | **Cause order (minor 1).** For lap n > 1, the first that holds: `oskari-changes` (a `gate-rejected` or `plan-changes` for the step between the two laps' times); `fix` (the previous lap failed); `revisited` (a jump reopening the step between the two laps); `reworked`. With a null time on either lap, `oskari-changes` and `revisited` cannot be shown, so the cause is `fix` when the previous lap failed, else `reworked` |
| R-32a | **Diary fix source (minor 2).** In the step's `memory.md`, under `## Deviations`, a diary line starts with an ISO time. The fix source of a failed lap is the matching line with the earliest time at or after the lap's time (diaries are written newest first, so file order is not used), and which contains "review" and "fix" (case ignored) and names the verdict `NOT-READY`. Example: "Review iteration 1 (architecture reviewer, NOT-READY, 3 Major, 4 Minor), all fixed". With a null lap time, no diary line is taken. A fixture holds two matching lines in newest-first order and asserts that the earlier one is taken. Diary times are written by hand and can drift; that only decides which matching line is linked, never a count |
| R-37a | **`approvedByOskari` (Major 3)** counts StepLoops whose `approval` is not null, whatever their exit |
| R-38a | **Digest (Major 2).** SHA-256 over the R-23 files, then the canonical JSON (sorted keys, LF) of every export part read from outside them: `events`, `agents`, `context` and every lap's `fixSource`. Each part is computed from the record first, so any change in a `**Developer:**` line, a `Builds on:` path, a file's existence, a diary fix line or a kept audit event changes the digest |

### Added by Infrastructure Design review (2026-12-17)

| ID | Rule |
|---|---|
| R-39 | **No `audit/` folder.** The receipts command stops, naming the missing folder, because without events it can't compute approvals, causes or Construction progress honestly. In the build and in `bun run check`, the digest can't be recomputed, so the build prints `receipts: audit log not found; staleness not checked` and carries on, and the real-record test skips its event-based assertions with a printed reason. The U9 launch check fails. A present folder holding a malformed kept event stays fatal (R-26) |

### Correction from the code review (2026-12-18)

R-31a's example "the three pre-jump U3 steps are `reopened`" was written before those steps were redone. The rule itself holds: a step is reopened only while it hasn't been done again since the jump. The three U3 design steps were redone after the jump, so they are done, and the code's reading is right.
