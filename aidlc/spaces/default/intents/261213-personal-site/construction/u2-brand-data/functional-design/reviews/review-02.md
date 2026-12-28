## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-12-17
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261213-personal-site/construction/u2-brand-data/functional-design/functional-spec.md > Revision 2 re-check, "Identity line wording" (and src/data/brand.yaml profile.identityLine) | The re-check says the identity line "stays as a placeholder", but the current value ("Applied-AI engineer who takes ownership and builds trust, on his way to scaling that to team level.") is not marked `TODO:`. So it is not a draft: no draft warning is printed (W2) and the launch check, which fails on any draft left, will not stop it. It also contradicts FR3.1 rev 2, which requires the h1 line to name agent graphs and loops. The only guard is Oskari remembering at content review, and the other claim texts are protected by `TODO:` drafts. | Make the rev 2 identity line a `TODO:` draft in the data step, for example "TODO: identity line naming agent graphs and loops", so the draft warning and the launch check enforce FR3.1. Alternatively, state in the spec which automatic check fails the launch while the old wording is still there. Do not leave a non-draft line described as a placeholder. | New |
| R-02 | Minor | aidlc/spaces/default/intents/261213-personal-site/construction/u2-brand-data/functional-design/functional-spec.md > Revision 2 re-check, Applied AI link and "Claim links" table | The Applied AI claim moves to `/guides` with the text "See the notes". Per the Guides mockup, `/guides` opens at the top with the two guides first, and the notes sit in an h2 "Notes" section lower down. No id for that section is defined in the mockups. The link text therefore names a place the reader does not land on. The link itself is valid under R-09 (internal path). The table in the spec body (line 81) also still shows `/notes`. | Either set the link to `/guides#notes` and ask the pages Unit (U5) to give the Notes section that id, or change the link text to "See the guides and notes". Mark the old row in the body table as superseded so the file does not carry two values. | New |
| R-03 | Minor | aidlc/spaces/default/intents/261213-personal-site/construction/u2-brand-data/functional-design/functional-spec.md > header "Builds on" list, and inception/units-generation/unit-of-work.md > U2 Requirements | The re-check relies on FR3.1 rev 2, but FR3.1 is in neither the spec's "Builds on" list nor U2's Requirements line in unit-of-work.md (which has FR3.2 only). The identity line data requirement therefore has no owning Unit in the traceability. | Add FR3.1 (data side: the identity line) to the "Builds on" list. Raise the missing mapping with the Units step, so the pages Unit does not assume the line is already rewritten. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| none listed for this stage | not run | Manual checks only. Confirmed: the other three claim hrefs match the Work anchors (`#timeline`, `#findings`) and About (`#at-smartly`) in the revised mockups; a `/guides` href passes the schema (an internal path starting with `/`); `Profile.nowLine` and `atSmartly` exist, so FR7.1 and FR6.1 need no new fields; the "U9" crosswalk entry is correct. |

### Summary

The re-check is correct that only the Applied AI link changes and that the other three links stand, and the schema needs no new fields. It is not quite complete. The identity line is called a placeholder but is not marked as a draft, so nothing automatic will force the FR3.1 rewrite, and the new `/guides` link lands above the notes it names.
