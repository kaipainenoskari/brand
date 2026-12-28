## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-12-15T20:11:07Z
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261213-personal-site/inception/domain-design/components.md > Receipts behaviour and depends_on | Receipts is said to own the proof rules, including "fewer than three claims with a receipt" (FR3.4) and the untraceable-number warning that names the page (FR2.3). Both rules need inputs Receipts does not have. The Claim to Receipt mapping lives in BrandData, and the numbers and pages shown live in Site. Receipts has `depends_on: []`. The catalogue does not say who passes this data in, so the rules cannot be implemented as written, and ADR-003's claim that the build and the check run the same functions is not yet checkable. | State in Receipts behaviour that the proof rules take the claims (key and state) and the shown-number list as inputs from the caller, Site or ConsistencyCheck. The alternative is to add a declared dependency. Keep the graph acyclic either way. | Resolved (reviewer) |
| R-02 | Minor | aidlc/spaces/default/intents/261213-personal-site/inception/domain-design/components.md > Receipts staleness test, ReceiptsExport.sourceCommit | The export records the commit it was made from, and it is then committed in a later commit. The AI-DLC records are rewritten by every stage run, and this site's receipts count those same records. The export will therefore go stale after each stage, and the check will fail until the receipts command is rerun. How "older than the records" is compared (commit range, file hashes, or uncommitted changes) is not stated. | Name the staleness comparison, for example the last commit that touched the records against `sourceCommit`. Note that a rerun is expected after every stage change. | Resolved (reviewer) |
| R-03 | Minor | aidlc/spaces/default/intents/261213-personal-site/inception/domain-design/components.md > Receipts entity TimelineStep, identifier `stageSlug` | A stage slug repeats once per Unit in Construction, and a re-run repeats it too. The identifier is therefore not unique across the timeline. | Make the identifier include the record path or the Unit, or confirm in Functional Design that each slug appears once. | Resolved (reviewer) |
| R-04 | Minor | aidlc/spaces/default/intents/261213-personal-site/inception/domain-design/components.md > ConsistencyCheck depends_on Site; LinkedInChecklist behaviour | The check reads "built pages", and LinkedInChecklist writes on every build. Nothing in the catalogue owns the build sequence of run receipts, build site, write checklist, then run the check. Nothing ensures the check reads a fresh build rather than an old output folder. | Add one line saying where the build sequence lives, such as the single check command (NFR10), and that the check rebuilds or verifies build freshness. | Resolved (reviewer) |
| R-05 | Minor | aidlc/spaces/default/intents/261213-personal-site/inception/domain-design/traceability.json > FR8.3 | FR8.3's manual items (photo, banner, pinned repositories) map to PublishSnapshot only. No entity or behaviour line in LinkedInChecklist holds them. | Add the manual-items list to the LinkedInChecklist behaviour or responsibilities, or map FR8.3 to a named entity that holds it. | Resolved (reviewer) |
| R-06 | Minor | aidlc/spaces/default/intents/261213-personal-site/inception/domain-design/components.md > Receipts behaviour (records digest) | The digest covers "every record file it read", but the set of files is not defined. If it takes in audit shards or other files that change on every AI-DLC run, or the committed export itself, the export would count as stale after almost any workflow activity. The pre-launch check could then fail for reasons unrelated to the numbers shown. | In Units Generation or Functional Design, name the exact record files the digest covers. Leave out the export file and files that carry no receipt data. | New |

> R-01 Reviewer note: Receipts now says the caller passes in the claims, the export and the shown numbers with page and record link. The proof rules are pure functions, and Site and ConsistencyCheck both supply the data.

> R-02 Reviewer note: The export stores a records digest. It is stale when the digest of the record files on disk differs from the stored one. ReceiptsExport is now identified by recordsDigest.

> R-03 Reviewer note: TimelineStep is identified by stepKey (stage slug + unit + attempt). ReviewFinding references stepKey.

> R-04 Reviewer note: ConsistencyCheck owns the run order (ADR-007). It runs the staleness test, then a fresh site build, then renders the README and checklist, then the five items. The Run order section matches.

> R-05 Reviewer note: LinkedInChecklist owns ManualItem and the fixed by-hand list. traceability.json maps FR8.3 to LinkedInChecklist.

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| none defined | n/a | I checked by hand. Dependencies are acyclic, every component appears in the catalogue, the summary and the entity table, and all FR IDs in upstream_ids have a coverage entry. |

### Summary

All five prior findings are fixed. The design is implementable: dependencies are acyclic, data flow into the proof rules is explicit, and the run order has an owner. One Minor point remains, namely that the digest scope needs defining.
