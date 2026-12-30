# Risk and sequencing rationale

Builds on: `bolt-plan.md`, `inception/units-generation/unit-of-work-dependency.md`, `ideation/scope-definition/scope-document.md` (order: risk first), answers Q1, Q2 and Q6 in `delivery-planning-questions.md`.

A **Bolt** is one build pass over one Unit of Work, ending in something that runs and passes the check command. The **walking skeleton** is the thinnest version of the whole thing that runs end to end.

## Heuristic

Walking skeleton first, then risk first (Cohn's risk-value ordering, high-risk work early), with no formal scoring (Q2 A). WSJF scoring was considered and not used: with one person and nine small Units, the scores would restate the risk order without changing it.

## Why this order

| # | Bolt | Reason it is here |
|---|---|---|
| 1 | Walking skeleton | Team practice: prove the pieces connect first. Done |
| 2 | Brand data | Ready before receipts' design was through review, and low risk. Done |
| 3 | Receipts, with loop and agent data | The riskiest part and Oskari's main worry (Q6 A). The live graph's honesty depends on it, so it comes before any page shows a loop |
| 4 | Writing | Needed by the pages and the profile outputs; low risk |
| 5 | Site pages | Needs brand data, receipts and writing; leaves diagram slots with text versions |
| 6 | Diagrams | Needs the loop data and the page slots. It comes right after the pages because it's the site's centrepiece, and Oskari tunes it while there's time |
| 7 | GitHub profile | The only part with a token and network calls |
| 8 | LinkedIn checklist | Offline and low risk |
| 9 | Consistency check | Needs every output; the last gate before launch |

## Deviations from the dependency graph

None. (Rev 2: Bolts 2 and 3 swapped against the first plan, to match what happened: brand data was ready first. Both depend only on Bolt 1.) Every Bolt comes after all the Units it depends on. Bolts 3 and 4 could swap with 2, and 6 and 7 with each other, without breaking the graph. The order chosen puts the riskier one first in each case.

## Risks this order reduces

| Risk | Reduced by |
|---|---|
| Counts wrong or misleading (Q6 A) | Bolt 2's fixture tests and written counting rule, before any page shows a count; Bolt 8 rechecks before launch |
| Record format changes break the site | Bolt 1 proves reading the format; Bolt 2 isolates it behind the export (ADR-002) |
| Template look (NFR12) | Bolt 5 is reviewed on a preview link against the approved mockups |
| The live graph overclaims (rev 2) | Bolt 3 computes every loop part from the record with tests; Bolt 6 draws only the export, and Bolt 9 runs the proof rules on its numbers |
| The live graph is slow or distracting (rev 2) | Bolt 6 gates on Lighthouse at least 90, the 60 s cap, pause, and reduced motion |
| Loops end without a passing check (rev 2) | Q7 A: every NOT-READY review gets a second review |
| Token leak (project rule) | Bolt 6 runs only in GitHub Actions with a repository secret |
| Launch slips on content, not code | `external-dependency-map.md` lists the content separately, so it can be written while the Bolts run |

## Checkpoints

- After Bolt 1: the skeleton checkpoint. Oskari decides whether the remaining Bolts continue automatically or stop for review at each checkpoint (team practice).
- Every Bolt ends with the check command passing and one squashed commit on `main`.
- If Bolt 3's hand count or lap check disagrees with the command, stop and fix the rule before Bolt 4.
- Every NOT-READY review is followed by a second review before the step moves on (Q7 A).
