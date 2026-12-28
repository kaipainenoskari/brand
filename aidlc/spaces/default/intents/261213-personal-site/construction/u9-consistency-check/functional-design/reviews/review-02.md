## Review

**Reviewer:** aidlc-architecture-reviewer-agent
**Verdict:** READY
**Iteration:** 2
**Date:** 2026-12-21
**Verdict Dictated:** no

### Prior findings

| ID | Now | Severity | Note |
| --- | --- | --- | --- |
| R-01 | resolved | Major | BR6.1 now fails item 5 on every `unresolved` entry in `.astro/shown-numbers.json`, using a shared pure `unresolvedWarnings()`. It does not read the build log. This holds against the code. `checkCollected` (src/integrations/shown-numbers.ts lines 62-73) holds the mapping, so lifting it out is mechanical and keeps the printed text. `verify-built` (`scripts/verify/shown.ts`, `isShownFile`) checks only `builtAt` and `numbers` and ignores extra keys, so the new `unresolved` key does not break it. BR6.2 rejects an older file with no `unresolved` key. BR10.3 names unresolved numbers as always failing. The fixture test and the hand-off are recorded. |
| R-02 | resolved | Minor | BR3.1 defines four sub-element markers (`row-title`, `row-subtitle`, `row-dates`, `row-summary`) and says how an ongoing entry's dates and a null summary are handled. `about.astro` has the strong, the muted span, the mono paragraph and the optional summary paragraph, so each marker has an element to sit on. They are `data-testid` attributes only, so nothing shown changes. BR2.3 reads the current title from `row-title`. |
| R-03 | resolved | Minor | The Q3 A deviation is recorded plainly under "Assumptions & Open Questions". `about.astro` shows `profile.shortBio`, not the identity line, so BR2.2 compares Home's h1 and the README only. The reason given is sound: `fields.json` already carries the short bio (BR2.4). |
| R-04 | resolved | Minor | The fail-today list reads items 1, 3, 4 and 7 in the Scope, the Operation hand-off, the open question and the Build and Test hand-off. The example report shows item 1's lines. The only mention of "items 3, 4 and 7" is the open question, which says "and item 1 fails while `currentRole` is a draft", so it agrees. |

### New findings

| Severity | Location | Finding | Required action |
| --- | --- | --- | --- |
| Minor | aidlc/spaces/default/intents/261213-personal-site/construction/u9-consistency-check/functional-design/functional-spec.md > "Markers to add" and "Hand-offs" (U5 change) | `ShownNumbersPayload` and `writeShownNumbers` rebuild the payload with only `builtAt`, `commit` and `numbers`, and `tests/site/shown-numbers-integration.test.ts` builds payloads without `unresolved`. The spec says "the file also writes `unresolved`" but does not name these two code points. If Code Generation only changes the integration hook, the key is dropped when the file is written (the sort step copies named fields only), and item 5 would then always fail with "not from this run's build". | Add to the U5 hand-off: `ShownNumbersPayload` gains `unresolved`, `writeShownNumbers` copies it sorted by page then key, and the existing payload fixtures in `tests/site/shown-numbers-integration.test.ts` are updated. The fixture build test in `tests/site/fixture-build.test.ts` should assert the key is present, even when empty. |

### Validation Tool Results

| Tool | Result | Interpretation |
| --- | --- | --- |
| Code cross-check (`checkCollected`, `isShownFile`, `Collector.unresolved`, `about.astro` rows) | Matches the claims in the spec | The split of `unresolvedWarnings()` is safe. `verify:built` is unaffected by the extra key. The About markers have elements to attach to. No U5 or U6 behaviour changes. |

### Summary

All four iteration-1 findings are resolved, and I found no Critical or Major problem. Item 5 can now see undrawn numbers without the log, and `verify:built` keeps working because it ignores extra keys. One Minor remains: the U5 hand-off should name `ShownNumbersPayload` and `writeShownNumbers`, so the new key is not dropped on write.

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261213-personal-site/construction/u9-consistency-check/functional-design/rules.md > BR6.1, BR6.2, BR10.3; functional-spec.md > W2 item 5 and "Markers to add" | Item 5 re-runs `proofWarnings` on the `numbers` list in `.astro/shown-numbers.json`. That file holds only `builtAt`, `commit` and `numbers` (see `src/integrations/shown-numbers.ts`, `ShownNumbersPayload`). A number that could not be drawn is kept in the collector's `unresolved` list, which is never written to the file. The build reports it only as an `untraceable-number` line in the log, for example "was not drawn" or "is not in the export". These are the numbers whose absence from the page is the warning, so item 5 cannot see them. BR10.3 then says any build warning not named in BR6 to BR9 stays a note and fails nothing, so launch would pass with an unresolved number. This breaks FR9.1 item 5 ("no outstanding warning about an untraceable number") and the U6 hand-off ("An unresolved diagram number ... U9 fails on untraceable numbers before launch", U6 `cicd-pipeline.md` and `monitoring-design.md`). Reading the log is ruled out by ADR-003. | Make the unresolved numbers available to item 5 without parsing the log. The smallest way is a U5 change: `shown-numbers.json` also writes the collector's `unresolved` entries, or the full `checkCollected` warnings, and `verify:built` keeps reading the file as before. Then change BR6.1 so item 5 fails on any `unresolved` entry as well as on the `proofWarnings` result, add a fixture test for it, add this change to the "Markers to add" and "Hand-offs" sections, and add U6's `monitoring-design.md` to the Sources list. | New |
| R-02 | Minor | aidlc/spaces/default/intents/261213-personal-site/construction/u9-consistency-check/functional-design/functional-spec.md > "Markers to add"; rules.md > BR2.3, BR3.1 | The only new marker is `data-testid="experience-<id>"` or `education-<id>` on each About row (an `li` today). The rules then compare the row's title, subtitle, dates and summary separately, and BR2.3 reads "the title shown in its About row". The row holds a `strong` (title), a `span.muted` (subtitle), a `p.mono` with two `time` elements or the NOW word, and a summary `p`. The spec does not say how each value is cut out of the row, so two developers would parse it two ways. | State the extraction in BR3.1. Either add markers on the title, subtitle, dates and summary elements (still no change to what is shown), or define the row text as "title subtitle dates summary" and say how a null summary is handled. | New |
| R-03 | Minor | aidlc/spaces/default/intents/261213-personal-site/construction/u9-consistency-check/functional-design/rules.md > BR2.2 | Q3 A (and the accepted answer) compares the identity line "on Home, About and in the README". BR2.2 checks Home and the README only. `about.astro` shows `shortBio`, not the identity line, so the About check cannot exist as written. The spec does not record this change from the answer. | Add a line to the spec's Assumptions or Edge cases saying About carries no identity line, so Q3 A's About comparison is dropped, or confirm the intended About value (for example `shortBio`) in the rules. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261213-personal-site/construction/u9-consistency-check/functional-design/functional-spec.md > Scope "When it can pass" and Hand-offs "Build and Test" | The text says launch fails today on items 3, 4 and 7, and Build and Test expects exactly those. The Example section later says item 1 also fails today (drafts for `identityLine` and `currentRole`, and the README shows `TODO:` text). The expectation for the Build and Test run is therefore wrong. | Change both places to say items 1, 3, 4 and 7 fail today. Add item 1's expected lines to the example, and check item 8's result at that run. | New |

> R-01 Not re-checked this round

> R-02 Not re-checked this round

> R-03 Not re-checked this round

> R-04 Not re-checked this round
