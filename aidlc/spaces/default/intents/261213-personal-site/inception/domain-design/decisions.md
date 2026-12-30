# Architecture decisions

Builds on: `components.md`, `domain-design-questions.md` Q1-Q5, `inception/requirements-analysis/requirements.md`. All are Accepted on 2026-12-15, pending approval of this stage.

| ADR | Title | Status |
|---|---|---|
| ADR-001 | Claims live in the brand data | Accepted |
| ADR-002 | Receipts reach the site through a committed export | Accepted |
| ADR-003 | Proof rules live in Receipts and the check runs them itself | Accepted |
| ADR-004 | Notes are their own building block (the block is renamed Writing by ADR-009) | Accepted |
| ADR-005 | Separate GitHub and LinkedIn generators | Accepted |
| ADR-006 | Pages carry no data of their own | Accepted |
| ADR-007 | The consistency check owns the run order | Accepted |
| ADR-008 | (rev 2) Receipts computes the loop and the agent graph | Accepted |
| ADR-009 | (rev 2) Guides join notes in one Writing block | Accepted |
| ADR-010 | (rev 2) Diagrams are drawn at build time; one script only adds interaction | Accepted |

---

## ADR-001: Claims live in the brand data

**Context.** The four homepage claims appear on the site and in the GitHub README (FR3.2, FR7.1). The consistency check fails when they differ (FR9.1). Q1 asked where their wording lives.

**Decision.** Each claim's label, wording, summary, link and receipt key live in the brand data file, owned by BrandData.

**Consequences.**
- Positive: one edit changes both outputs (FR1.2); the check compares against one expected value.
- Negative: the brand data file grows a section that is about the site's layout (order, link text).
- Neutral: the receipt key couples Claim to Receipts by name; a renamed key gives a missing-receipt warning, not a silent gap.

**Alternatives Rejected.**
- Claims next to the counts in Receipts: mixes hand-written wording with generated data, and an export rerun could overwrite it.
- Claims in the homepage page: the GitHub generator would have to read page source, and the two could drift.

**Security and privacy.** No new exposure; the file is public, like every repo file (NFR8).

---

## ADR-002: Receipts reach the site through a committed export

**Context.** Counts must trace to committed records (FR2.1, C-06). The team practice says committed receipts exports stay readable. The Chess Coach case study, after launch, can only use reviewed exports because its records are private (NFR8). Q2 asked how receipts reach the site.

**Decision.** A receipts command reads the records and writes a committed export. The export stores a records digest, a hash over the path and content of every record file it read, plus the commit for reference. The site build and the GitHub generator read only the export. The export is stale when the digest of the record files now on disk differs from the stored one, and the consistency check fails on a stale export. Because the records change at every stage, the export is expected to go stale often during the build; rerunning the receipts command is the routine fix.

**Consequences.**
- Positive: the pages never depend on the AI-DLC record format; a format change breaks one command, not the build. Private records can join later the same way. The export is reviewable in a diff before it goes live.
- Negative: one extra step. Forgetting to rerun it leaves stale counts until the check catches it.
- Neutral: the export format is now a data format the team keeps readable (NFR11).

**Alternatives Rejected.**
- Build reads records directly: simplest and always fresh, but ties every build to the record format and gives private records no path in.
- Both counting and exporting in the build: two sources of truth for the same numbers.

**Security and privacy.** Only fields chosen for the export are published. Building the export from private repos later needs a review step before commit (NFR8).

---

## ADR-003: Proof rules live in Receipts and the check runs them itself

**Context.** The build warns about untraceable numbers and too few receipts without failing (FR2.3, FR3.4). Launch waits until no such warning is outstanding (FR9.1 item 5). The requirements left open where the check finds those warnings (open point R-08). Q3 asked.

**Decision.** The proof rules are one set of pure functions in Receipts that read nothing themselves. The caller passes in the claims (from BrandData), the receipts export, and the list of numbers the pages show, each with its page and record link (ShownNumber, collected by Site while rendering). The site build calls them and prints warnings; the consistency check calls the same functions on a fresh build's shown numbers and fails on any warning, along with the staleness test. Receipts therefore needs no dependency on BrandData or Site.

**Consequences.**
- Positive: no saved build log to go missing or stale; the build and the check cannot disagree, because they run the same code.
- Negative: the check does the work twice in a run where the build just ran; the cost is a few milliseconds.
- Neutral: closes open point R-08.

**Alternatives Rejected.**
- The build writes a warnings file that the check reads: the file can be stale or absent.
- Failing only in GitHub Actions: does not help a local run before launch.

**Security and privacy.** None.

---

## ADR-004: Notes are their own building block (renamed Writing by ADR-009)

**Context.** Notes are shown on the site, listed in the GitHub README and chosen for LinkedIn's Featured section (FR3.3, FR5, FR7.1, FR8.1). Each needs sources (FR5.2). Q4 asked.

**Decision.** Notes is a component owning Note content and its rules. The site and both generators read it.

**Consequences.**
- Positive: the generators never read built pages; the sources rule is checked in one place.
- Negative: one more component boundary for a small amount of content.
- Neutral: content review against C-01 to C-04 stays a human step (NFR7).

**Alternatives Rejected.**
- Notes inside the site: the GitHub generator would depend on built HTML, so a layout change could break the README.

**Security and privacy.** Note text is public; the human review covers C-01 to C-04.

---

## ADR-005: Separate GitHub and LinkedIn generators

**Context.** The GitHub profile changes only when Oskari triggers it, uses a token and can fail partway (FR7.3, FR7.4, NFR5). The LinkedIn checklist is written on every build, uses no network and keeps a publish snapshot (FR8). Q5 asked.

**Decision.** Two components: GitHubProfile and LinkedInChecklist.

**Consequences.**
- Positive: the token is only ever loaded by the GitHub publish mode; a GitHub outage cannot affect the build.
- Negative: some shared text formatting is duplicated or needs a small shared helper.
- Neutral: GitHubProfile has a render-only mode for the consistency check.

**Alternatives Rejected.**
- One "profile outputs" component: mixes a networked, secret-holding, by-hand step with an offline, every-build step.

**Security and privacy.** The token is scoped to the profile repository and fields and stored as a repository secret (project rule).

---

## ADR-006: Pages carry no data of their own

**Context.** FR1.1 requires every fact to come from the brand data file. A page that hard-codes a fact would pass review and then drift.

**Decision.** Site owns no hand-entered data. Every fact, claim, count and note it shows comes from BrandData, Receipts or Notes. Its one entity, ShownNumber, is derived during rendering (ADR-003) and never edited by hand. The only text in pages is fixed interface wording ("Page not found", headings).

**Consequences.**
- Positive: the consistency check can trust that the pages and the generators read the same data.
- Negative: small wording changes on About ("At Smartly" text) live in brand data or a note file, not in the page.
- Neutral: the "At Smartly" text is long-form; it lives in BrandData as longBio sections. Functional Design settles the exact shape.

**Alternatives Rejected.**
- Long-form page text inside the page files: simpler to edit, but the GitHub "now" line and LinkedIn About would copy it by hand.

**Security and privacy.** None.

---

## ADR-007: The consistency check owns the run order

**Context.** The receipts export, the site build, the LinkedIn checklist and the check can run separately. If the check compares an old build, it can pass on pages that are no longer what ships (FR9.1).

**Decision.** The consistency check owns the order. It runs the staleness test, triggers a fresh site build, renders the README and the checklist, and only then checks the five items. The receipts command stays a separate step that Oskari runs after record changes, because its output is committed and reviewed (ADR-002).

**Consequences.**
- Positive: the check never compares an old build; one command gives one answer.
- Negative: the check takes as long as a full build.
- Neutral: the single check command of the team practice runs the build anyway, so the extra time only applies to running the check alone.

**Alternatives Rejected.**
- Comparing whatever build output is on disk: fast, but can be stale.
- Running the receipts command inside the check: would change committed files during a check.

**Security and privacy.** None.

---

## ADR-008: Receipts computes the loop and the agent graph (rev 2)

**Context.** The homepage's live loop graph, the Work page's agent graph and the loop chart all show claims about how the site was built (FR2.7, FR2.8, FR4.3 to FR4.6). Each part must be backed by a record file: verdicts, fix sources, Oskari's decisions and which agents ran (mockups revision 5).

**Decision.** Receipts reads the review files, step diaries, state file and one audit event type (Request Changes). It writes StepLoop, LoopLap, AgentRun and SharedContext into the committed export, every one with its record link. Site and the script only draw what the export holds.

**Consequences.**
- **Positive:** the honesty rules (no approval without a record, "fix not recorded", "not checked again") are pure functions with fixture tests, in the same place as the counting rule.
- **Positive:** the export's staleness test covers the new data for free.
- **Negative:** Receipts now also reads audit shards, whose format belongs to AI-DLC, so a format change there needs a Receipts change.
- **Security:** the audit shards can hold personal text such as the user's own words. Only event type, stage and time are exported, never the text (NFR6).

**Alternatives rejected.**
- **Compute the loop in the page at build time:** that splits the proof rules across two blocks, and the consistency check could no longer run them alone (ADR-003).
- **Compute it in the browser script:** the page would not work without the script (FR4.5), and nothing could check the result.

## ADR-009: Guides join notes in one Writing block (rev 2)

**Context.** Revision 2 adds two guides beside the notes (FR5.1, FR5.4, FR5.5). Guides need a link to their Work section; otherwise they are written, dated, sourced and listed like notes.

**Decision.** Rename Notes to Writing, holding both Note and Guide. A guide's required fields include `workAnchor`, and its body must contain an "In this build" section. Missing either is fatal at load, naming the file. The two-way links and the general-part word check are ConsistencyCheck item 6 (components.md, "Revision 2 review fixes").

**Consequences.**
- **Positive:** one content pipeline, one newest-first list (FR3.3), and one place for the source rules (FR5.2).
- **Negative:** Writing has two shapes, so the field checks branch on the kind.
- **Security:** none new; the content is static and written by Oskari.

**Alternatives rejected.**
- **A separate Guides block:** it duplicates loading, ordering and source checks for two files.
- **Guides as pages written by hand in Site:** that breaks ADR-006 (pages carry no data of their own), and the profile outputs could not list guides.

## ADR-010: Diagrams are drawn at build time; one script only adds interaction (rev 2)

**Context.** The live loop graph moves and responds to hover, but the pages must work without JavaScript and keep a strict CSP (FR4.5, FR4.6, NFR1; the strict content security policy is set in Infrastructure Design).

**Decision.**
- Site renders every diagram as SVG at build time, with a text version beside it.
- A generated stylesheet plays the replay with CSS.
- One self-hosted script of at most 8 KB, loaded only on Home and Work, adds the scrubber, the hover card and stopping off screen.
- The script reads a JSON block in the page that Site writes from the export.

**Consequences.**
- **Positive:** everything works with scripts off, and the CSP stays strict: one allowed script and no inline scripts.
- **Negative:** the motion exists twice, once as CSS keyframes and once in the script's clock. Both come from the same export data, and a test compares them.
- **Security:** the script makes no network calls and uses no storage. Its data is generated at build time, never fetched.

**Alternatives rejected.**
- **A framework island, such as React, for the graph:** too heavy for the 8 KB budget, and the graph would need the script.
- **Script-only animation:** fails FR4.5 without JavaScript.
- **A pre-rendered video:** it can't link each part to its record, and it isn't accessible.

### Note on ADR-010 from Construction, U6 functional design (2026-12-20)

Oskari chose to ship U6 with no script (U6 functional design Q1 A, message 16998b25), knowing the approved plan had one. From U6 on:
- The diagrams are still drawn at build time as SVG with a text version beside each, and a generated stylesheet still plays the replay with CSS.
- There is no `/scripts/loops.js` and no JSON data block. The scrubber, the hover or tap card and the off-screen stop are dropped; the "Every loop" list carries their content, and hovering or focusing a list item raises its ring with CSS only.
- The Content-Security-Policy stays `script-src 'none'`, and `verify:built` keeps refusing every script.
- The ADR's negative consequence (the motion existing twice) no longer applies, so the CSS-against-script parity test is not built.
- The script can come back later as its own small change, with its own decision.

The decision text above is kept as history.

### Note on ADR-010 from Deployment Execution, Home redesign (2026-12-28)

Oskari approved one script again, as its own decision (messages f9769909 and 2afc2b26, design in `docs/superpowers/specs/2026-12-28-home-loop-story-design.md`):
- Every diagram still has a still SVG drawn at build time and a text version, so the page is complete without the script.
- One script of at most 20 KB compressed, on Home and Work only, draws the thread of loops with WebGL 2. It reads its data from an attribute that the site writes from the export, makes no network call and stores nothing.
- The still picture and the 3D thread come from the same shape functions, and `verify:built` compares the drawn totals with the listed ones.
- The generated replay stylesheet is gone. No stylesheet moves anything.
- **Security:** `script-src` goes from `'none'` to `'self'`. Inline scripts, `eval` and other sites stay blocked. The new risk is a harmful script inside the site's own build; `verify:built` therefore allows exactly one script, on these two pages, and refuses an email address, another site's address or code made from text in it.
- **Undo:** remove the script element in `ThreadSection.astro` and set the rule back to `'none'`. The still pictures and the text remain.

The decision text above is kept as history.
