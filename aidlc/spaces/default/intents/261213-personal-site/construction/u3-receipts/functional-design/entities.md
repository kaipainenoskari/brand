# Entities: u3-receipts

Builds on:
- `functional-design-questions.md` (Q1 to Q5 all A, plus Oskari's added request for trust loops and graphs);
- `inception/domain-design/components.md` (Receipts: ReceiptsExport, Receipt, TimelineStep, ReviewFinding, ProofWarning);
- `inception/requirements-analysis/requirements.md` (FR2.1 to FR2.6, FR3.4, FR4.1, NFR11);
- the skeleton's export (`src/data/receipts.json`, `formatVersion: 1`);
- the brand data claims (`receiptKeys`, U2).

R = the intent record, `aidlc/spaces/default/intents/261213-personal-site`. Every path in the export is repo-relative, with forward slashes.

## ReceiptsExport (`src/data/receipts.json`, format version 2)

| Field | Type | Rule |
|---|---|---|
| `formatVersion` | `2` | The loader accepts 2 only. The same change regenerates the committed file (NFR11) |
| `countingRuleVersion` | integer | `1` for the rule in `rules.md`; raised whenever the rule changes |
| `generatedAt` | ISO 8601 string | as in v1 |
| `commit` | 40-hex string | as in v1, for reference only. It is the `sourceCommit` of components.md, keeping its v1 name (rev L2) |
| `recordsDigest` | 64-hex string | SHA-256 over the digest set (R-23), as in v1's algorithm |
| `receipts` | Receipt[] | the keys present under R-19. A present count may be 0 |
| `timeline` | TimelineStep[] | in timeline order (R-15) |
| `findings` | ReviewFinding[] | in timeline order, then review file order, then row order |
| `loop` | LoopStep[] | one per timeline step (FR2.7, R-17, R-18) |

## Receipt (v1 shape kept)

| Field | Type | Rule |
|---|---|---|
| `key` | enum | `stages-done`, `decisions`, `review-findings`, `findings-settled`, `reviews` |
| `count` | integer ≥ 0 | |
| `unit` | string | the display word: `stages`, `decisions`, `findings`, `settled`, `reviews` |
| `sourcePath` | string | the file or folder the count comes from: `R/aidlc-state.md` for stages, and the folder `R` for the others. The link is `/blob/` for a file and `/tree/` for a folder (R-22) |

## TimelineStep

| Field | Type | Rule |
|---|---|---|
| `stepKey` | string | `<phase>/<stage>` or `construction/<unit>/<stage>`, plus `#<attempt>`. The attempt is always `1` today |
| `phase` | enum | `initialization`, `ideation`, `inception`, `construction`, `operation` |
| `stage` | string | stage slug |
| `stageName` | string | from the slug, title-cased with known words kept (for example "NFR Requirements") |
| `unit` | string or null | Unit slug in Construction, otherwise null |
| `attempt` | integer | `1` |
| `order` | integer | 0-based position in the timeline |
| `done` | boolean | (rev 2: superseded by R-31a, which reads Construction progress from `UNIT_STARTED` and `UNIT_COMPLETED`) outside Construction, the Stage Progress box is `x`. In Construction, the folder has a review file |
| `decisions` | Decision[] | from the step's questions file |
| `findingRefs` | string[] | the `findingRef`s of its findings |
| `recordPath` | string | the step's folder, repo-relative. The build turns it into a `/tree/` link, which is the `recordHref` of components.md |

## Decision

| Field | Type | Rule |
|---|---|---|
| `question` | string | the question title, without the `Q<n>. [Trade]` prefix |
| `letters` | string[] | the chosen option letters (empty for free text) |
| `choice` | string | the chosen options' texts joined with "; ", or the written answer, with emails in the (at) form (R-04) |
| `recommended` | boolean | the parenthesis after the letters starts with `recommended` |
| `note` | string or null | any further text in that parenthesis, for example that a default was taken for Oskari |
| `questionsPath` | string | the questions file, repo-relative (`/blob/` link) |

## ReviewFinding

| Field | Type | Rule |
|---|---|---|
| `findingRef` | string | `<stepKey>/<id>`, one per finding after the same-ID merge (R-08) |
| `stepKey` | string | its step |
| `findingId` | string | the row's `#` or `ID` value |
| `severity` | string | as written (High, Medium, Low, Major, Minor) |
| `text` | string | the Finding cell, as plain text |
| `outcome` | enum | `settled` or `raised` (R-09) |
| `reviewPath` | string | the winning row's review file, repo-relative (`/blob/` link) |

## LoopStep (FR2.7, Oskari's trust loop; R-17, R-18)

| Field | Type | Rule |
|---|---|---|
| `stepKey` | string | its step |
| `reviewed` | boolean | the step has a review file |
| `stepDecisions` | integer | this step's decisions |
| `stepFindingsRaised` | integer | this step's findings |
| `stepFindingsSettled` | integer | this step's settled findings |
| `approval` | enum | `oskari` or `not-in-record` (R-17) |
| `decisions` | integer | cumulative decisions up to and including this step |
| `findingsRaised` | integer | cumulative findings |
| `findingsSettled` | integer | cumulative settled findings |
| `reviews` | integer | cumulative review passes |

## ReceiptState and ProofWarning (pure, not stored)

| Name | Shape |
|---|---|
| ReceiptState | `{ claimId, state: 'counted' \| 'summary-only' \| 'missing', receipts: Receipt[], missingKeys: string[] }` |
| ShownNumber | `{ page, key, value, href }`: what a page shows, passed in by its caller |
| ProofWarning | `{ code: 'untraceable-number' \| 'missing-receipt' \| 'too-few-receipts' \| 'stale-export', message, page?, subject }` |

## Revision 2 (2026-12-17): loop and agent data

Builds on: `functional-design-questions.md` Q6 to Q8 (all A), `inception/domain-design/components.md` revision 2 (StepLoop, LoopLap, AgentRun, SharedContext; ADR-008), `inception/requirements-analysis/requirements.md` (FR2.7 rev 2, FR2.8, FR4.3, FR4.4, FR4.6 rev 5), `inception/refined-mockups/mockups.md` revision 5, and `inception/units-generation/unit-of-work.md` (U3, revision 2).

**What this revision replaces.** The `LoopStep` entity above and its `loop` field (R-17, R-18) are superseded. The cumulative series moves to `totals`, and approvals move to `StepLoop.approval` (R-31b), which is independent of `StepLoop.exit`. The v2 export was never built, so the format stays `formatVersion: 2`, with the shape below. The committed v1 file is regenerated in the same change (NFR11).

### ReceiptsExport additions (format version 2)

| Field | Type | Rule |
|---|---|---|
| `countingRuleVersion` | integer | `2`: the counting rule in `rules.md` plus R-26 to R-38 |
| `totals` | TotalsPoint[] | one per timeline step, in timeline order (R-36). Replaces `loop` |
| `loops` | StepLoop[] | one per timeline step that has at least one review file, in timeline order |
| `laps` | LoopLap[] | in timeline order, then lap number |
| `agents` | AgentRun[] | in timeline order, then role (lead, reviewer, developer), then n |
| `context` | SharedContext[] | in timeline order, then label order (state file, step diary, rules, step outputs) |
| `loopTotals` | LoopTotals | the six numbers under the graph (R-37) |
| `events` | RecordEvent[] | the audit facts the loop uses, in time order (R-26). They are in the digest (R-38) |

### TotalsPoint

| Field | Type | Rule |
|---|---|---|
| `stepKey` | string | its step |
| `decisions`, `findingsRaised`, `findingsSettled`, `reviews` | integer | cumulative, up to and including this step. The last point equals the receipt counts (FR2.7, FR4.4) |

### RecordEvent (Q6 A: facts only, never text)

| Field | Type | Rule |
|---|---|---|
| `type` | enum | `gate-approved`, `gate-rejected`, `plan-approved`, `plan-changes`, `stage-jumped`, `review-completed`, `unit-started`, `unit-completed` (R-26, R-26a) |
| `at` | ISO 8601 string | the event's `Timestamp` |
| `stage` | string | the stage slug (for a jump, its target) |
| `unit` | string or null | the Unit slug, or null outside Construction |
| `stages` | string[] | for a checkpoint approval, its `Gate Stages`; otherwise `[stage]` |
| `byOskari` | boolean | true when the event carries Oskari's reply (`User Input` or `Details` from him) and is not marked `Autonomous: true` |

### StepLoop

| Field | Type | Rule |
|---|---|---|
| `stepKey` | string | its step |
| `exit` | enum | `approved`, `no-gate`, `reopened`, `waiting`, `not-checked-again` (R-31c) |
| `approval` | object or null | `{ kind: gate \| plan \| checkpoint, at, href }`: Oskari's latest approval for the step, independent of the exit (R-31b) |

### LoopLap

| Field | Type | Rule |
|---|---|---|
| `lapRef` | string | `<stepKey>/lap-<n>` |
| `stepKey` | string | its step |
| `lap` | integer ≥ 1 | review-file order (R-27) |
| `verdict` | enum | `READY` or `NOT-READY`, from the review file (R-28) |
| `findings` | integer | rows read from that review file's table (R-06, R-07), before the same-ID merge |
| `reviewer` | string | from the review file (R-29) |
| `cause` | enum | `first`, `fix`, `oskari-changes`, `revisited`, `reworked` (R-30, order in R-30a) |
| `fixSource` | object or null | `{ kind: 'review' \| 'diary', href }` for a failed lap; null for a passed lap, or when no fix is recorded (R-32) |
| `at` | ISO 8601 string or null | the matching `review-completed` event's time (R-27) |
| `reviewHref` | string | the review file |

### AgentRun

| Field | Type | Rule |
|---|---|---|
| `runRef` | string | `<stepKey>/<role>-<n>` |
| `stepKey` | string | its step |
| `role` | enum | `lead`, `reviewer`, `developer` |
| `agent` | string | the name as the record writes it (R-33) |
| `kind` | enum | `stage-lead`, `review-pass`, `code-build` |
| `recordHref` | string | the record file that names it; a test finds the name there (FR2.8) |

### SharedContext

| Field | Type | Rule |
|---|---|---|
| `contextKey` | string | `<stepKey>/<label>/<n>` |
| `stepKey` | string | its step |
| `label` | enum | `state file`, `step diary`, `rules`, `step outputs` (R-34) |
| `recordHref` | string | the file or folder |

### LoopTotals (R-37)

`{ loops, checks, checksFailed, fixedCheckedAgain, fixedNotCheckedAgain, approvedByOskari }`, all integers ≥ 0.
