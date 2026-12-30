## Review

**Verdict:** READY
**Reviewer:** aidlc-product-lead-agent
**Date:** 2026-12-15T19:54:10Z
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261213-personal-site/inception/refined-mockups/mockups.md > Work (FR4.1, FR3.2) and interaction-spec.md > TimelineStep Props `open` | The Trust card's link is meant to land on the timeline with the first step that has findings opened (`#findings`). Steps are closed by default and the site has no JavaScript. A plain anchor cannot open a `details` element, and a build-time `open` attribute would show that step open to every visitor. FR3.2 ("each See the record opens its stated target") cannot be tested as written. | Pick one behaviour and state it. Either the target step is always rendered open, or a CSS `:target` rule opens it, or the link lands on the timeline top like Ownership. Then add a pass check. | Resolved (reviewer) |
| R-02 | Major | aidlc/spaces/default/intents/261213-personal-site/inception/refined-mockups/mockups.md > Notes list and single note; accessibility-checklist.md > A15 | NFR4 and A15 require no sideways scroll at 375 px and 320 px. The single-note mockup only says "Code and quotes set apart". It does not say what a long code line or a wide quote does, and the notes are code-heavy (lint rules, agent workflows). | State the code block rule: wrap, or scroll inside the block with a keyboard-focusable block, and no page-level overflow. Add it to the checklist. | Resolved (reviewer) |
| R-03 | Minor | aidlc/spaces/default/intents/261213-personal-site/inception/refined-mockups/mockups.md > Header and footer vs interaction-spec.md > SiteHeader Responsive Behaviour | The two documents disagree on the phone header. The mockup says the name and links share one row and wrap below 340 px. The spec says that under 640 px the name is on one line and the links on the line below. | Choose one layout and make both documents match. | Resolved (reviewer) |
| R-04 | Minor | aidlc/spaces/default/intents/261213-personal-site/inception/refined-mockups/mockups.md > Home (Trust card counts) and Work (findings summary) | The Trust card says "12 settled", while the Work page splits outcomes into fixed, accepted and rejected. "Settled" is not defined, and FR2.6 says counting rules must be written down. | Define "settled" in terms of the outcome values, or reuse the Work wording on the card. | Resolved (reviewer) |
| R-05 | Minor | aidlc/spaces/default/intents/261213-personal-site/inception/refined-mockups/interaction-spec.md > ReceiptCard Accessibility | The count link's accessible name is described as "visible text plus `aria-describedby`", which is ambiguous. A13 checks that the name includes the count and "source record". `role=article` is also given as the role. | Specify the exact accessible name, for example `aria-label="22 stages, source record"`. Drop the vague wording. | Resolved (reviewer) |
| R-06 | Minor | aidlc/spaces/default/intents/261213-personal-site/inception/refined-mockups/design-system-mapping.md > Type and Performance budget | The font is a "variable" file, yet the budget says "one font file per weight" and "at most two weights". The weights 400 and 650 imply a variable font, so the budget wording is unclear. | Restate the budget as total font bytes, or as one variable file. | Resolved (reviewer) |
| R-07 | Minor | aidlc/spaces/default/intents/261213-personal-site/inception/refined-mockups/mockups.md > Notes (single note: "7 min read"), Off-site outputs | "Reading time" is not in FR5.2 (title, date, body, sources). The LinkedIn checklist's layout is not refined and is left to the wireframes. NFR12 says "checked in Refined Mockups", but no explicit check result is recorded. | Either add reading time to FR5.2 or drop it. State the checklist's output format. Add one line recording the NFR12 check against the mockups. | Resolved (reviewer) |
| R-08 | Minor | aidlc/spaces/default/intents/261213-personal-site/inception/refined-mockups/mockups.md > Work, Link targets | FR3.2 says each "See the record" opens "its stated target" in wireframes.md. The Trust target is now `#findings` rather than a timeline step. Unlike the FR10.2 change, this is not listed as a requirement deviation. | Add a one-line deviation note, as was done for FR10.2, so the requirements are updated when next touched. | New |
| R-09 | Minor | aidlc/spaces/default/intents/261213-personal-site/inception/refined-mockups/mockups.md > Off-site outputs | The LinkedIn checklist shows "Last marked published" but not how Oskari marks it published (FR8.4). Build and Test cannot test the "after marking, no changes" pass without this. | State the marking mechanism, for example a build command, or defer it explicitly to Construction. | New |

> R-01 Reviewer note: Trust now links to the always-visible `#findings` section. mockups.md > Work gives a pass check, interaction-spec.md > TimelineStep says the same, and A21 covers it.

> R-02 Reviewer note: mockups.md > Notes states that long lines scroll inside the block. CodeBlock in interaction-spec.md specifies this, and A20 gives a 120-character pass check at 320 px.

> R-03 Reviewer note: Both mockups.md > Header and interaction-spec.md > SiteHeader now put the name on line one and the links on line two on phones.

> R-04 Reviewer note: The Trust card now defines the three outcomes (fixed, accepted, rejected) with the same wording as Work.

> R-05 Reviewer note: The count link's accessible name is specified exactly as `<value> <label>, source record`, with check A13.

> R-06 Reviewer note: The budget is now one variable font file of at most 60 KB, with no other font downloads.

> R-07 Reviewer note: Reading time was dropped. The LinkedIn checklist format is shown, and the NFR12 check is recorded in its own section.

### Summary

All seven prior findings are fixed, including the two Major ones: the Trust link has a testable target, and code blocks are covered by the no-sideways-scroll rule. Only two minor traceability gaps remain, so engineering can start from these mockups without coming back with questions.
