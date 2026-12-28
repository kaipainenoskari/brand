## Review

**Reviewer:** aidlc-architecture-reviewer-agent
**Verdict:** READY
**Iteration:** 2
**Date:** 2026-12-20
**Verdict Dictated:** no

### Prior findings

| ID | Now | Severity | Note |
| --- | --- | --- | --- |
| R-01 | Fixed | Major | BR1.5 now carries Oskari's option A as a binding line: currentRole is a bare job title ("Software Engineer"), used as the ongoing entry's title, and a mismatch is a problem that makes mark published refuse. The fixtures use "Software Engineer" and "Developer". The spec's assumption is now "Settled". Hand-offs cover U7 (its fixture is only a fixture) and U9 (content review). The worked example is consistent: "TODO: current role" is 18 characters, "Software Engineer" is 17, and the 19 warnings add up (18 drafts plus 1 mismatch). |
| R-02 | Fixed | Major | The six steps work against the real eslint.config.ts and vitest.config.ts. (1) text/markdown.ts needs only DRAFT_PREFIX from ../brand/schema.ts. (2) Adding `text` to the first regex's allow-list in the src/lib/github block lets the re-export pass. The second pattern only restricts brand and writing, so nothing else changes for text. (3) to (5) The new lint blocks reuse githubLibraryGlobals, networkModules and the regex pattern style. Their files globs do not overlap with any existing block, so no existing rule is overridden. (6) The thresholds use the same glob-key form as the existing U7 entries. Everything linkedin imports (featured, pieceHref, findDrafts, DRAFT_PREFIX, and types from load.ts) is in an allowed file. The existing tests/github/lint.test.ts does not test the import fence against `../text`, so the widened fence breaks no existing test. |
| R-03 | Fixed | Minor | The current-year and hex-run clauses are gone from BR1.7. The test is now the fixed three header lines with only markedAt filled in, plus two-clock byte identity. One stale reference remains in BR7.2 (see New findings). |
| R-04 | Fixed | Minor | BR4.3 and BR7.4 now send the removed-line company text, and every organisation in headings and changes lines, through oneLine then escapeText from the shared helpers. BR7.4 has a violation test with "Acme [x]*" containing a line break. |
| R-05 | Fixed | Minor | The Assumptions section now states the four keys per entry as a refinement of Q4 A, with the reason (Q6 A needs the changed part named). |
| R-06 | Fixed | Minor | A new edge-case row says removed entries leave the snapshot only at mark published, after being listed as removed on every render before it, and ties this to NFR11 and BR3.5. |

### New findings

| Severity | Location | Finding | Required action |
| --- | --- | --- | --- |
| Minor | aidlc/spaces/default/intents/261213-personal-site/construction/u8-linkedin-checklist/functional-design/rules.md > BR7.2 violation ("BR1.7's hex test applies") | The R-03 fix removed the hex-run test from BR1.7, but BR7.2's violation text still points to it. A developer would look for a test that no longer exists, or add the hex check back. | Replace the clause with the new rule: the golden test fails on any difference in the three header lines, and only markedAt varies. |
| Minor | aidlc/spaces/default/intents/261213-personal-site/construction/u8-linkedin-checklist/functional-design/functional-spec.md > Module layout step 1 | "Their existing tests move to tests/text/markdown.test.ts" does not say which tests. tests/github/markdown.test.ts also covers escapeLineStart and encodeTarget, which stay in github/markdown.ts. | Say that only the siteBase, oneLine and escapeText cases move, and the other cases stay in tests/github/markdown.test.ts. |

### Validation Tool Results

| Tool | Result | Interpretation |
| --- | --- | --- |
| none listed for this stage | n/a | Checked by hand against eslint.config.ts (the src/lib/github block and flat-config file globs), vitest.config.ts (threshold keys), src/lib/github/markdown.ts, src/lib/writing/order.ts and paths.ts, src/lib/brand/drafts.ts, tests/github/lint.test.ts and package.json. traceability.json IDs (FR1.2, FR8.1 to FR8.4) still resolve. |

### Summary

All six iteration-1 findings are fixed and nothing new is Major. The currentRole rule matches Oskari's decision, and the lint and coverage plan fits the existing eslint.config.ts and vitest.config.ts. Two Minor wording leftovers remain, and neither blocks implementation.

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261213-personal-site/construction/u8-linkedin-checklist/functional-design/rules.md > BR1.5; functional-spec.md > Assumptions & Open Questions (currentRole holds a job title only) | BR1.5 makes profile.currentRole the title of the first ongoing experience entry and raises a role-mismatch problem when it differs from that entry's role. The mechanics are sound: FR1.2 and FR8.3 pass and Q1 A holds. But U7 already treats currentRole as free text under "Now" (src/lib/github/readme.ts line 73; U7 fixtures use "Engineer at Example Oy"). BR1.5 forces a bare job title, so a sentence-style value puts the company inside the LinkedIn title, and the mismatch blocks mark published (BR5.2). Changing currentRole "once" (FR1.2) also leaves a mismatch until role is edited too, and the site pages do not use currentRole at all. This needs Oskari's decision. | Put it to Oskari at the gate. Options: (a) keep BR1.5 and declare currentRole a bare title equal to the current entry's role (recommended once he confirms), updating U7's expectation; (b) keep the title mapping but make the mismatch a warning only; (c) make role the single source and have the README "Now" block read the first ongoing entry's role (a U7 and FR1.2 change). Record the answer as a binding line in rules.md and the spec. | New |
| R-02 | Major | aidlc/spaces/default/intents/261213-personal-site/construction/u8-linkedin-checklist/functional-design/functional-spec.md > Shared helpers and Module layout (moving siteBase and escapeText to src/lib/text/markdown.ts) | The plan says U7 stays unchanged, but eslint.config.ts (the src/lib/github block, lines 136-155) lets src/lib/github import only its own files, ../brand and ../writing, so a re-export from ../text/markdown.ts fails bun run check. siteBase is also used by readme.ts, problems.ts and report.ts. There is no lint block for src/lib/linkedin or scripts/linkedin (purity globals ban for Date, process, fetch, Bun, import.meta and dynamic import; network and scripts/github/api.ts import ban), so BR1.7 purity is tested only. vitest.config.ts has per-folder 80% thresholds for the github folders but none for src/lib/linkedin, scripts/linkedin or src/lib/text. | Add a Module layout and Hand-offs step that: allows the text folder in the github import rule and the new linkedin rule; adds a linkedin lint block with the purity globals and network import bans; adds the three coverage thresholds; and keeps the U7 tests green through the re-export or by moving them with the helpers. | New |
| R-03 | Minor | aidlc/spaces/default/intents/261213-personal-site/construction/u8-linkedin-checklist/functional-design/rules.md > BR1.7 violation | The "current year taken from the clock" clause contradicts legitimate content: markedAt and the experience dates contain years. The 7-to-40-character hex-run test can also match plain digit runs or words such as "defaced". | Drop the current-year clause. Restrict the hex test to the header lines and markedAt, or require a word-boundary lower-case hex run containing both a letter and a digit. Keep the two-clock byte-identity test. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261213-personal-site/construction/u8-linkedin-checklist/functional-design/rules.md > BR4.3 and BR7.4 | The removed line uses company text read from the snapshot (untrusted file content). The rule does not say it is made one line and escaped. Brand organisation is only non-empty, so it could hold a line break, which would also break headings and the changes list. | State that the removed-line company text, and every organisation in headings and the changes list, goes through oneLine and escapeText. Add a test with a company containing [, * or a line break. | New |
| R-05 | Minor | aidlc/spaces/default/intents/261213-personal-site/construction/u8-linkedin-checklist/functional-design/functional-spec.md > Assumptions & Open Questions (versus functional-design-questions.md Q4) | Q4 A names the snapshot key experience/<entry id>, but the design stores four keys per entry (title, company, dates, description). The reason (Q6 A needs the changed parts named) is recorded only in memory.md. | State this refinement of Q4 explicitly in the spec's assumptions so Oskari sees the key shape at the gate. | New |
| R-06 | Minor | aidlc/spaces/default/intents/261213-personal-site/construction/u8-linkedin-checklist/functional-design/functional-spec.md > Edge cases (NFR11 wording; rules.md BR3.5 and BR5.1) | Mark published rebuilds the snapshot from the current render, so keys for removed entries leave the committed file. This is intended and BR4.3 lists the removal first, but it is the one place a field leaves a committed file and is not tied to the "never silently drops a field" rule. | Add an edge-case row: removed entries leave the snapshot only at mark published, after being listed as removed. | New |

> R-01 Not re-checked this round

> R-02 Not re-checked this round

> R-03 Not re-checked this round

> R-04 Not re-checked this round

> R-05 Not re-checked this round

> R-06 Not re-checked this round
