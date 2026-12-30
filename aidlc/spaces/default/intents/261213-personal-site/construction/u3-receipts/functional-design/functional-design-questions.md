# Functional Design questions: u3-receipts

Builds on: `inception/units-generation/unit-of-work.md` (U3), `inception/requirements-analysis/requirements.md` (FR2.1-FR2.6, FR3.4, FR4.1, NFR11), `inception/domain-design/components.md` (Receipts: ReceiptsExport, Receipt, TimelineStep, ReviewFinding, ProofWarning) and `decisions.md` (ADR-002 committed export with records digest, ADR-003 proof rules as pure functions), `ideation/rough-mockups/wireframes.md` ("What backs each homepage claim at launch").

## What the record holds today

- `aidlc-state.md`, "Stage Progress": one line per stage. The skeleton already counts its `[x]` lines (15 today). Construction stages stay unticked until every Unit is done.
- `<phase>/<stage>/<stage>-questions.md`: questions, each with an `[Answer]:` line. There are 18 files and about 100 answers today.
- `<phase>/<stage>/reviews/review-NN.md`, and `construction/<unit>/<stage>/reviews/review-NN.md`: one file per review pass. There are 21 files today, each with a findings table. Two table layouts exist: the older one has a `Status` column (for example "Resolved (reviewer)"); the newer one has no status column.
- `audit/` shards and the `.aidlc-*` folders are engine bookkeeping. They change on every step.

## Q1. [Trade] What counts as a decision
A. Each answered question: an `[Answer]:` line with an answer, in any `*-questions.md` file of the record. Every one is a choice Oskari made, with its options on record (recommended)
B. Each ADR (`## ADR-…` heading) in the record's decision files
C. Both, counted separately
X. Other (please specify)

[Answer]: A (recommended)

## Q2. [Trade] What counts as a review finding
A. Each row of the findings table in a stored review file (`reviews/review-NN.md`), whatever its severity, read from either table layout (recommended)
B. Only High/Major and Medium findings
C. One per review file (count reviews, not findings)
X. Other (please specify)

[Answer]: A (recommended)

## Q3. [Trade] How a finding's outcome is known ("12 findings · 5 fixed" in the wireframe)
A. A finding counts as settled only where the review file itself says so: a `Status` of Resolved or Fixed, or a "Reviewer note" for it. Every other finding is shown as "raised" on the timeline, with a link to its review file. The Trust card shows the findings count, and shows a "settled" count only when at least one settled finding exists (recommended: no number without a record behind it, C-06)
B. Treat every finding as settled once its stage is approved
C. Leave outcomes out entirely; count findings only
X. Other (please specify)

[Answer]: A (recommended)

## Q4. [Trade] Which files the records digest covers (closes Domain Design's open point R-06)
A. Exactly the files the counts and timeline are read from: `aidlc-state.md`, every `*-questions.md` and every `reviews/review-NN.md` in the record. Audit shards, `.aidlc-*` folders, diaries (`memory.md`), other artifacts and the export itself are left out (recommended)
B. Every file in the record except audit shards and the `.aidlc-*` folders
X. Other (please specify)

[Answer]: A (recommended)

## Q5. [Trade] What one timeline step is, and what it shows
A. One step per stage that ran, and per Unit in Construction (key: phase, stage, Unit). The record keeps one folder per stage and Unit, so the attempt is always 1 for now. It is kept in the key for later. Steps follow the Stage Progress order, with Units in Bolt order. Each step shows the stage name, the decisions taken there (question title plus the chosen answer), the findings with their outcomes, and a link to its folder on GitHub (recommended)
B. One step per phase, summarising its stages
X. Other (please specify)

[Answer]: A (recommended)

## Added by Oskari with the answers (2026-12-16)

"I like to highlight karpathy style high trust loops and graphs"

Taken as a new requirement for this Unit's data side. The site should show the build as a tight loop: AI drafts, an AI reviewer checks, and Oskari decides and approves at every step. It should also show plain graphs of that loop drawn from the record. `functional-spec.md` records it as FR2.7, with its origin. Drawing the graphs on the pages belongs to the site pages Unit (U5).

## Revision 2 questions (2026-12-17): loop and agent data

Builds on: Domain Design revision 2 (StepLoop, LoopLap, AgentRun, SharedContext; `loopExit`, `lapCause`, `fixSource`, `loopTotals`; ADR-008), Units revision 2 (U3), Refined Mockups revision 5, and the committed audit log (one shard, `audit/*.md`, with events such as `GATE_APPROVED`, `GATE_REJECTED`, `STAGE_JUMPED`, `PLAN_APPROVAL_RECORDED`).

## Q6. [Trade] How the audit log enters the export and the digest
The loop needs a few audit events, but the audit shard changes on every step, so putting the shard in the digest would make the export stale after every step.
A. The receipts command extracts only the events it uses (type, stage, Unit, time; never text) into the export, and the digest covers that extracted list instead of the shard file. The export goes stale only when a used event is added (recommended)
B. Put the audit shard in the digest, and accept an export that is always stale
C. Read no audit events; drop the "Oskari asked for changes" cause and draw those laps grey
X. Other (please specify)

[Answer]: A (recommended)

## Q7. [Trade] Which Construction steps count as "approved by Oskari"
Under "Continue automatically" Construction stages have no gate, but the record still holds Oskari's own approvals: each code plan approval and the skeleton checkpoint.
A. Count a step as approved wherever the record holds Oskari's approval for it: a gate approval, a code plan approval, or a checkpoint approval. This widens ADR-008 from one audit event type to a short fixed list, still reading only type, stage, Unit and time (recommended)
B. Keep ADR-008 strict: only gates count, and every Construction step shows "continued automatically"
X. Other (please specify)

[Answer]: A (recommended)

## Q8. [Trade] Laps added by a jump back (like today's re-checks)
After the pivot, Oskari jumped back and every U1 and U2 step got a second review that passed. As designed, a passed lap after a passed lap with no Request Changes is "reworked" and drawn grey.
A. Add a cause "revisited": a recorded jump back (`STAGE_JUMPED`) falls between the two reviews. It is drawn in Oskari's gold, like his change requests, because it was his decision (recommended)
B. Keep them as "reworked", drawn grey
X. Other (please specify)

[Answer]: A (recommended)
