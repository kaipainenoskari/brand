Builds on: `functional-design-questions.md` (Q1-Q8, all A, message 3ab4a498), `inception/units-generation/unit-of-work.md` (U5, revision 2), `inception/requirements-analysis/requirements.md`, `inception/domain-design/components.md` (Site, ShownNumber, "Who owns the guide checks"), `inception/refined-mockups/` (`mockups.md`, `interaction-spec.md`, `design-system-mapping.md`, `accessibility-checklist.md`), U3's receipts code (`src/lib/receipts/schema.ts`, `proof.ts`, `state.ts`, `link.ts`), U4's writing design (`construction/u4-writing/functional-design/rules.md`) and code (`src/lib/writing/build.ts`, `order.ts`), U1's `scripts/verify-built.ts`.

# Rules: u5-site-pages

U5 is a `ui` Unit. These numbered rules exist because several page behaviours are checks with a fixed outcome (fail the build, warn, or draw), and the traceability check needs stable IDs for them. The workflows that apply them are in `functional-spec.md`; the components are in `frontend-components.md`.

"Fatal" means the build stops with one message that lists every fatal problem found, each naming its file and field. "Warn" means one build line starting `site:` (or `receipts:` for proof warnings), and the build carries on.

```yaml
rules:
  # BR1: loading and building every page
  - id: BR1.1
    statement: The brand data, the writing and the receipts export are loaded once per build, through their own loaders, and every page reads them from that one load
    category: constraint
    applies_to: [every page]
    trigger: build
    logic: IF a page needs brand data, writing or the export THEN it reads the build-scoped site data; the staleness line, the brand warnings, the writing warnings and the claim-level proof warnings print once per build, not once per page
    violation: a loader's own fatal error stops the build (U2, U3, U4 rules); nothing here adds a new failure
    source: FR1.1, FR1.2
  - id: BR1.2
    statement: A stale export never changes a page; it prints U3's one staleness line
    category: policy
    applies_to: [ReceiptsExport]
    trigger: build
    logic: IF the export's records digest differs from the record's current digest THEN print "receipts: export is stale; run bun run receipts" once; the pages are drawn from the committed export as it is. Only U9's launch check fails on staleness
    violation: warning only
    source: FR2.1
  - id: BR1.3
    statement: Guides and notes share /guides/<slug>; a slug clash across the two is already refused by U4's BR1.3, and the slug 'index' is refused here
    category: validation
    applies_to: [Guide, Note]
    trigger: build
    logic: IF a guide or note has the slug 'index' THEN fatal, because /guides/index would shadow the Guides page. Two pieces with one slug never reach U5, because U4's BR1.3 stops the build first
    violation: build stops, naming the file
    source: FR5.2, FR5.3
  - id: BR1.4
    statement: A draft guide or note is built, listed and linked like any piece, and its page carries a noindex robots meta tag
    category: policy
    applies_to: [Guide, Note]
    trigger: build
    logic: IF draft is true THEN the page is built with <meta name="robots" content="noindex">; U4 already prints one warning per draft and U9 fails launch while any remain
    violation: none here (U4 BR1.7 warns)
    source: FR5.1
  - id: BR1.5
    statement: A brand data link whose value is still a draft ('TODO:') is drawn as plain text, never as a link
    category: policy
    applies_to: [Profile links, ProjectMention]
    trigger: build
    logic: IF links.github, links.linkedin, links.site or a project url starts with 'TODO:' THEN draw the label as text with no href; U2 already warns about the draft
    violation: none here (U2 warns)
    source: FR6.3, FR4.2
  - id: BR1.6
    statement: The email is drawn exactly as stored, in the parenthesis form, and is never a link
    category: constraint
    applies_to: [ContactLine]
    trigger: build
    logic: draw profile.email as plain text; no href, no mailto. The stored value is already name(at)domain (U2 refuses any other form)
    violation: verify:built fails a page holding the plain address or 'mailto:' (U1 rule, kept)
    source: FR6.3, NFR6
  - id: BR1.7
    statement: SiteHeader marks exactly one current link, or none
    category: constraint
    applies_to: [SiteHeader]
    trigger: build
    logic: current is one of home, guides, work, about, none. home marks the name link; guides marks Guides on the Guides page and on every guide and note page; work and about mark their links; none is used on Page not found
    violation: a wrong value is a type error at build
    source: FR10.1
  - id: BR1.8
    statement: Page not found is the 404 page the host serves for every unknown address
    category: constraint
    applies_to: [Page not found]
    trigger: build
    logic: build one page at /404.html with the header (current none), h1 "Page not found", one sentence and links to Home and Guides
    violation: verify:built fails when dist/404.html is missing or lacks either link
    source: FR10.3

  # BR2: shown numbers and the proof rules
  - id: BR2.1
    statement: Every number a page shows is made from the export through one function that records it as a ShownNumber with its page, value, link and source field
    category: constraint
    applies_to: [ShownNumber]
    trigger: build
    logic: a page never writes a count as literal text; each count is produced by the shown-number function, which reads the value and the record path from the source field and records the number in the page's list
    violation: a number rendered without it is caught by verify:built (BR2.5)
    source: FR2.1, FR2.2, FR5.4
  - id: BR2.2
    statement: A shown number with a source is checked against that source field; one without a source keeps U3's receipt check
    category: validation
    applies_to: [ShownNumber]
    trigger: build, once per page
    logic: IF source is absent THEN U3's existing check runs (key is a receipt key; value equals its count; href equals receiptHref). IF source is present THEN resolve it in the export; IF it does not resolve, OR the value differs, OR the href is not the link built from the build commit and the resolved record path THEN warn untraceable-number naming the page, the number's key and the source
    violation: warning only, printed as "receipts: untraceable-number: page <page>: ..."; the build never fails on it (FR2.3)
    source: FR2.2, FR2.3
  - id: BR2.3
    statement: The claim-level proof warnings print once per build, from the claims and the export, not from each page
    category: policy
    applies_to: [Claim, Receipt]
    trigger: build
    logic: missing-receipt for each claim with a key not in the export; too-few-receipts when fewer than three claims are counted or summary-only (U3 R-21, unchanged)
    violation: warning only
    source: FR2.4, FR3.4
  - id: BR2.4
    statement: The full list of shown numbers is written to out/shown-numbers.json, which is never published
    category: constraint
    applies_to: [ShownNumber]
    trigger: build
    logic: the first page rendered in a build empties the list; each page adds its numbers; the file is rewritten whole after each page, sorted by page then key, so it is complete when the build ends. out/ is outside dist/, and the file is git-ignored
    violation: a write error stops the build, naming the path
    source: FR2.3, FR9.1
  - id: BR2.5
    statement: verify:built checks that the built pages and out/shown-numbers.json agree, and that every record link points at an existing repo path
    category: validation
    applies_to: [every built page]
    trigger: check command, after the build
    logic: every element marked as a shown number in dist/ (data-shown) must appear in the file with the same page, key, value and href, and every number in the file must appear on its page. Every link into the repository (REPO_URL/blob or /tree at a 40-hex commit), on every page, must point at an existing path; the U1 tracked-path rule applies (fails in CI, warns locally)
    violation: check command fails, naming the page and the number or link
    source: FR2.2
  - id: BR2.6
    statement: A missing receipt leaves its card out and the grid closes up; a summary-only receipt has no counts row
    category: policy
    applies_to: [ReceiptCard]
    trigger: build
    logic: by U3's receiptState: counted draws every count of the claim's keys, in key order; summary-only (no keys) draws no counts row and no space for one; missing draws nothing
    violation: missing gives U3's missing-receipt warning (BR2.3)
    source: FR2.4, FR2.5, FR3.2

  # BR3: guides and the guide build check (FR5.4, FR5.5)
  - id: BR3.1
    statement: A guide's worked step counts only when its loop ended at Oskari's approval (StepLoop exit 'approved')
    category: validation
    applies_to: [Guide, StepLoop]
    trigger: build
    logic: FOR each guide with a workedStep, IF the step key is not in the export's timeline, OR it has no StepLoop, OR its exit is not 'approved' THEN fatal. The message names the guide file, the step key and what the record shows instead (not in the export; not reviewed; or the exit and the approval kind, or "no approval")
    violation: build stops (Q2 A)
    source: FR5.4, FR2.7
  - id: BR3.2
    statement: A guide's "In this build" block is never drawn without data; a guide whose data is absent fails the build
    category: validation
    applies_to: [Guide]
    trigger: build
    logic: IF the guide's workAnchor is '#agent-graph' AND the export has no agent run other than the orchestrator's lead runs THEN fatal "no agent data in the export for <file>". The '#loop' guide's data is its worked step (BR3.1). There is no warn-only "no build data" state
    violation: build stops
    source: FR5.4, FR2.8
  - id: BR3.3
    statement: The page adds one generated block at the end of the guide's "In this build" section, after Oskari's prose and before "Sources and credits"
    category: policy
    applies_to: [GuideLayout]
    trigger: build
    logic: '#loop' guide: the worked step's name, its decisions, reviews, findings and settled counts and its approval, each linked; the honest line on automatic approvals; the in-this-build chart slot; "See it on the Work page". '#agent-graph' guide: each agent that worked on the build with how many times it worked, the shared context files, and "See it on the Work page". Every number is a ShownNumber (BR2.1)
    violation: n/a
    source: FR5.4, FR5.5
  - id: BR3.4
    statement: The Work page's #agent-graph and #loop sections each end with a link back to the guide whose workAnchor names them
    category: constraint
    applies_to: [Work page, Guide]
    trigger: build
    logic: FOR each of '#agent-graph' and '#loop', IF a guide has that workAnchor THEN the section ends with "How this works in general: <guide title> guide" linking /guides/<slug>; IF none has (only possible with zero guides, U4 BR2.2) THEN the link is left out and the build warns. U9 item 6 checks both directions
    violation: warning when a link has no guide
    source: FR5.5
  - id: BR3.5
    statement: The first use of an outcome word ("settled" or "raised") on a page carries the short outcome note
    category: policy
    applies_to: [Work page, Loops guide block]
    trigger: build
    logic: the first place on a page that shows "settled" or "raised" is followed by the note "Raised means the review flagged it and the record does not mark it resolved. Most were fixed in the next draft, but only a review's own status counts here." Later uses carry no note
    violation: n/a
    source: FR2.5, NFR13

  # BR4: the Work page
  - id: BR4.1
    statement: The Work page's hand-written words live in one Site-owned file, src/data/step-lines.yaml, checked on load
    category: validation
    applies_to: [StepLines]
    trigger: build
    logic: the file must parse and match its schema (story paragraphs, unit names, one line per step key); every object is strict; each line is one line of at most 100 characters. IF it fails THEN fatal, naming the file and field. A missing file is read as empty
    violation: build stops on a bad file
    source: FR4.1
  - id: BR4.2
    statement: A timeline step without a line shows its counts instead, and the build warns once per missing line; a line for a step not in the export warns too
    category: policy
    applies_to: [TimelineStep, StepLines]
    trigger: build
    logic: IF a step key has no line THEN the closed step shows "<n> decisions · <n> findings" (ShownNumbers) and warn "site: no step line for <stepKey> in src/data/step-lines.yaml". IF the file names a step key not in the export THEN warn "site: step line for unknown step <key>". A line starting 'TODO:' is drawn as missing and warned as a draft
    violation: warning only
    source: FR4.1
  - id: BR4.3
    statement: The timeline groups steps by phase, and Construction also by piece, in timeline order
    category: calculation
    applies_to: [TimelineStep]
    trigger: build
    logic: phases in the export's order (an empty phase is left out); under Construction one heading per unit in the order its first step appears, named by step-lines.yaml units, else from the slug (drop the 'u<n>-' prefix, hyphens to spaces, first letter upper case); each heading shows its counts; its steps follow, all closed
    violation: n/a
    source: FR4.1
  - id: BR4.4
    statement: Each review finding row shows its ID, step, outcome word and the first sentence of its text
    category: calculation
    applies_to: [ReviewFinding]
    trigger: build
    logic: the first sentence is the text up to and including the first '.', '!' or '?' that is followed by whitespace and then an upper-case letter, a digit or a quote, or by the end of the text; text inside quotes or brackets does not end it; IF no end is found THEN the whole text. Whitespace runs collapse to one space. The row links to the finding's review file
    violation: n/a
    source: FR4.1, FR3.2
  - id: BR4.5
    statement: A step's loop line tells "not reviewed" apart from "reviewed · 0 findings", and names an approval only where the record has one
    category: policy
    applies_to: [TimelineStep, StepLoop]
    trigger: build
    logic: 0 reviews gives "not reviewed"; reviews with 0 findings gives "reviewed · 0 findings"; the approval reads "approved by Oskari (<gate|plan|checkpoint>)" linked to the approval's record file when StepLoop.approval is set, "waiting for Oskari's review" when the step is waiting, else "approval not in record"
    violation: n/a
    source: FR2.7, FR4.1
  - id: BR4.6
    statement: Work and Home show when the numbers were counted, from the export itself
    category: policy
    applies_to: [ReceiptsExport]
    trigger: build
    logic: one line "Counted from the record on <YYYY-MM-DD>" from the export's generatedAt (UTC date), linking the commit the export was counted at (REPO_URL/commit/<export commit>). Nothing on the page changes when the export is stale (Q7 A)
    violation: n/a
    source: FR2.1
  - id: BR4.7
    statement: A Work section whose export data is absent keeps its heading, anchor and guide link, leaves out its text version and diagram slot, and warns
    category: policy
    applies_to: [Work page]
    trigger: build
    logic: IF the export has no agent runs beyond the lead runs THEN #agent-graph shows no table and no slot and warns "site: no agent data; /work#agent-graph shows no graph". IF it has no laps THEN #loop does the same for the loop table
    violation: warning only
    source: FR4.3, FR4.4

  # BR5: Home
  - id: BR5.1
    statement: Each counted receipt card shows one count per receipt key of its claim, in brand data order
    category: calculation
    applies_to: [ReceiptCard, Claim]
    trigger: build
    logic: counts = the claim's receiptKeys in order, each a ShownNumber with source receipts.<key>. With today's brand data Ownership shows three (stages, decisions, findings) and Trust one (findings)
    violation: n/a
    source: FR3.2, FR2.5
  - id: BR5.2
    statement: The method overview takes each card's sentence from its guide's gist, so Site writes no text of its own
    category: policy
    applies_to: [Home method overview, Guide]
    trigger: build
    logic: the agent-graph card uses the guide with workAnchor '#agent-graph', the loop card the guide with '#loop'; each card shows that guide's gist, "Read the guide" (/guides/<slug>) and "See it in this build" (/work#agent-graph or /work#loop). IF no guide has the anchor THEN that card is left out and the build warns
    violation: warning when a card has no guide
    source: FR3.5, FR5.5
  - id: BR5.3
    statement: Home lists the latest three guides and notes together, newest first, by U4's latest(3)
    category: calculation
    applies_to: [Guide, Note]
    trigger: build
    logic: U4 BR3.3; with none, the section is left out
    violation: n/a
    source: FR3.3

  # BR6: automatic accessibility checks in verify:built
  - id: BR6.1
    statement: Every built page passes the automatic items of the accessibility checklist
    category: validation
    applies_to: [every built page]
    trigger: check command, after the build
    logic: exactly one h1 (A1); no skipped heading level (A2); header, nav labelled "Main", main#main and footer once each (A3); one aria-current="page" at most, in the nav (A7); non-empty alt on every img (A11); html lang="en" (A17); every shown date in a time element with datetime (A18); /work has a visible #findings (A21); every figure is followed by its text version (A22); every svg is aria-hidden="true" and holds no link (A23). Home's h1 equals the identity line (U1 rule, kept)
    violation: check command fails, naming the page and the item
    source: NFR2, FR10.1
```

## Rules summary

| ID | Rule | Outcome |
|---|---|---|
| BR1.1 | Load brand data, writing and export once per build | loaders' own failures |
| BR1.2 | Stale export only prints U3's line | warns |
| BR1.3 | Slug `index` refused; cross-kind clash already refused by U4 BR1.3 | stops |
| BR1.4 | Draft pages built, with noindex | none here |
| BR1.5 | Draft brand links drawn as text | none here |
| BR1.6 | Email as stored, never a link | verify:built fails |
| BR1.7 | Header `current`: home, guides, work, about, none | type error |
| BR1.8 | 404 page with Home and Guides links | verify:built fails |
| BR2.1 | Every number made through the shown-number function | caught by BR2.5 |
| BR2.2 | Source-field check added to the proof rules | warns |
| BR2.3 | Claim-level proof warnings once per build | warns |
| BR2.4 | `out/shown-numbers.json`, not published | write error stops |
| BR2.5 | Pages and the list agree; every record link exists | check fails |
| BR2.6 | Receipt states drawn per U3 | warns when missing |
| BR3.1 | Worked step must exit `approved` | stops |
| BR3.2 | No "In this build" without data | stops |
| BR3.3 | Generated block at the end of "In this build" | n/a |
| BR3.4 | Work sections link back to their guides | warns when no guide |
| BR3.5 | Outcome note on first use per page | n/a |
| BR4.1 | `step-lines.yaml` schema | stops |
| BR4.2 | Missing or unknown step line | warns |
| BR4.3 | Phase, then piece, grouping | n/a |
| BR4.4 | Finding row: first sentence | n/a |
| BR4.5 | Not reviewed vs 0 findings; approval wording | n/a |
| BR4.6 | "Counted from the record on <date>" | n/a |
| BR4.7 | Work section without data | warns |
| BR5.1 | One count per receipt key | n/a |
| BR5.2 | Method overview sentences from guide gists | warns when no guide |
| BR5.3 | Latest three | n/a |
| BR6.1 | Automatic accessibility items | check fails |
