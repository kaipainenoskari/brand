# Components

Builds on: `inception/requirements-analysis/requirements.md` (FR and NFR IDs), `inception/refined-mockups/mockups.md` and `interaction-spec.md`, `inception/practices-discovery/team-practices.md`. Answers: `domain-design-questions.md` Q1-Q5 (all recommended). Decisions: `decisions.md` ADR-001 to ADR-010.

Revision 2 (2026-12-16) follows the instructional pivot: requirements revision 2 to 5 and refined mockups revisions 2 to 5. Receipts gains the loop and agent-graph data (ADR-008). Notes becomes Writing, which holds guides and notes (ADR-009). Site gains the diagrams and the one interaction script (ADR-010).

Seven building blocks, all code in this repo. Files, the AI-DLC records, GitHub's API and the host are dependencies, not components. How these blocks are grouped into deployable units is decided in Units Generation; the tech stack is decided later.

## Catalogue

```yaml
components:
  - name: BrandData
    summary: Loads and checks the one brand data file; the single source of every fact and claim
    behaviour: >
      Reads the brand data file and validates it on load: required fields present, email well formed,
      every claim names a receipt key, experience and education entries have ids. Invalid data stops
      the run with a message naming the field (fatal). Exposes the email both as stored and in the
      parenthesis form; the plain form is never handed to page rendering (FR6.3). Holds no location
      field at all (C-05, NFR6).
    responsibilities:
      - Profile facts: name, identity line, current role, bios, email, photo reference, links (FR1.1)
      - Experience and education entries (FR6.2)
      - The four homepage claims and which receipt backs each (FR3.2, ADR-001)
      - Project mentions (FR4.2)
    depends_on: []
    dependents:
      - component: Site
        interaction: Facts, claims and contact for every page
      - component: GitHubProfile
        interaction: Facts and claims for the README and profile fields
      - component: LinkedInChecklist
        interaction: Facts for each LinkedIn field
      - component: ConsistencyCheck
        interaction: The expected values every output must match
    external_dependencies:
      - name: Brand data file in the repo
        kind: other
        purpose: The one hand-edited source of facts
    entities:
      - name: Profile
        identifier: handle
        attributes: [name, identityLine, currentRole, shortBio, longBio, email, photo, githubUrl, linkedinUrl, siteUrl, nowLine]
      - name: ExperienceEntry
        identifier: id
        attributes: [organisation, role, start, end, summary]
      - name: EducationEntry
        identifier: id
        attributes: [degree, institution, start, end]
      - name: ProjectMention
        identifier: id
        attributes: [name, oneLine, url]
      - name: Claim
        identifier: key
        attributes: [label, claim, summary, linkText, href, order]
        references:
          - entity: Receipt
            owned_by: Receipts
            relationship: each Claim is backed by at most one Receipt, matched by key

  - name: Receipts
    summary: Turns AI-DLC records into a committed export of counts, timeline steps, review findings, loop laps and agent runs, and owns the proof rules
    behaviour: >
      A receipts command reads the committed AI-DLC records, applies the written counting rule (FR2.6)
      and writes a committed export (ADR-002). The export stores a records digest: a hash over the
      paths and contents of every record file it read. The export is stale when the digest of the
      record files now on disk differs from the stored one; the commit is kept for reference only.
      Every count and timeline step carries the GitHub link to its record file (FR2.2). A receipt is
      counted, summary-only or missing (FR2.5). The proof rules live here as pure functions with no
      reads of their own (ADR-003). The caller passes in everything they need: the claims (from
      BrandData), the receipts export, and the list of numbers a page shows, each with its page and
      record link. They return warnings: an untraceable number or a missing record gives a named
      warning (FR2.3, FR2.4); fewer than three claims with a receipt gives a warning (FR3.4).
      Records are read only, never changed. A malformed record stops the receipts command with the
      file named (fatal); a missing one becomes a missing receipt.
    responsibilities:
      - Counting rule and its fixture tests (FR2.1, FR2.6)
      - The committed receipts export and its staleness test (ADR-002, NFR11)
      - Receipt states and record links (FR2.2, FR2.5)
      - Work timeline steps and the review findings list (FR4.1)
      - Proof rules returning warnings (FR2.3, FR2.4, FR3.4)
      - (rev 2) The loop per step: laps from review files, each with its verdict, findings, reviewer, cause and fix source; the step's exit; running totals (FR2.7, FR4.4, FR4.6, ADR-008)
      - (rev 2) The agent graph per step: the lead role, each reviewer pass, the developer run where code was generated, and the shared context files, each named only when the record names it (FR2.8, FR4.3, ADR-008)
    depends_on: []
    dependents:
      - component: Site
        interaction: Reads the export; runs the proof rules during the build and prints warnings
      - component: GitHubProfile
        interaction: Reads the export so the README shows only counts the site shows
      - component: ConsistencyCheck
        interaction: Runs the proof rules and the staleness test
    external_dependencies:
      - name: AI-DLC record files in this repo
        kind: other
        purpose: The source of stages, decisions and review findings
      - name: Public GitHub repository URL
        kind: other
        purpose: Base of every record link
    entities:
      - name: ReceiptsExport
        identifier: recordsDigest
        attributes: [recordsDigest, sourceCommit, generatedAt, countingRuleVersion]
      - name: Receipt
        identifier: key
        attributes: [state, counts, recordHref]
      - name: TimelineStep
        identifier: stepKey
        attributes: [stepKey, stageSlug, unit, attempt, phase, stageName, decided, recordHref, order]
      - name: ReviewFinding
        identifier: findingRef
        attributes: [stepKey, findingId, text, outcome, recordHref]
        references:
          - entity: TimelineStep
            owned_by: Receipts
            relationship: each finding belongs to one timeline step
      - name: ProofWarning
        identifier: code
        attributes: [message, page, subject]
      - name: StepLoop
        identifier: stepKey
        attributes: [stepKey, exit, decisionHref, totalsAtEnd]
        references:
          - entity: TimelineStep
            owned_by: Receipts
            relationship: one loop per timeline step that has at least one review file
      - name: LoopLap
        identifier: lapRef
        attributes: [stepKey, lapNumber, verdict, findings, reviewer, cause, fixSource, reviewHref]
        references:
          - entity: StepLoop
            owned_by: Receipts
            relationship: each lap belongs to one step loop, in review-file order
      - name: AgentRun
        identifier: runRef
        attributes: [stepKey, role, agent, kind, recordHref]
        references:
          - entity: TimelineStep
            owned_by: Receipts
            relationship: each run is named by a record file of one step
      - name: SharedContext
        identifier: contextKey
        attributes: [contextKey, stepKey, label, recordHref]

  - name: Writing
    summary: (rev 2, was Notes) Guides and notes as checked content, read by the site and the profile outputs
    behaviour: >
      Each note is a content file with title, date, one-line gist, body and a sources-and-credits list.
      Missing title or date stops the build (fatal); missing sources gives a warning naming the note
      (FR5.2). Lists notes newest first (FR5.3). Content rules C-01 to C-04 are checked by Oskari's
      own review, not by code (NFR7).
    responsibilities:
      - Note content and its required fields (FR5.1, FR5.2)
      - (rev 2) The two guides, "Agent graphs" and "Loops", with their general part and their "In this build" part, which names the Work anchor it links to (FR5.1, FR5.4, FR5.5, ADR-009)
      - Newest-first ordering and the latest-three list (FR3.3, FR5.3)
    depends_on: []
    dependents:
      - component: Site
        interaction: Guides list, guide and note pages, homepage latest guides and notes
      - component: GitHubProfile
        interaction: Latest notes in the README
      - component: LinkedInChecklist
        interaction: Guides and notes chosen for Featured
    external_dependencies:
      - name: Note content files in the repo
        kind: other
        purpose: Note text
    entities:
      - name: Note
        identifier: slug
        attributes: [title, date, gist, body, sources, featured]
      - name: Guide
        identifier: slug
        attributes: [title, date, gist, body, sources, workAnchor, featured]

  - name: Site
    summary: Builds the static pages (Home, Guides, Work, About, guide and note pages, page not found) from brand data, receipts and writing
    behaviour: >
      Renders every page at build time with no client-side JavaScript (NFR1). Uses the components in
      interaction-spec.md. Leaves out missing receipts and summary-only counts rows (FR2.4, FR2.5).
      While rendering, collects every number it shows with its page and record link, then passes
      that list, the claims and the export to the proof rules, and prints each warning without
      failing the build (FR2.3, FR3.4). Writes the same list to the build output so the consistency
      check can run the rules on exactly what the pages show. Writes
      the email only in the parenthesis form (FR6.3). Sets no cookies and loads no analytics (NFR6).
    responsibilities:
      - Pages, header, footer and the not-found page (FR3, FR4, FR5, FR6, FR10)
      - Design tokens, light and dark mode, accessibility baseline (NFR2-NFR4, NFR12)
      - (rev 2) The method overview, the agent graph, the loop chart and the live loop graph, drawn at build time as SVG with a text version beside each; the one interaction script on Home and Work, with everything working without it (FR3.5, FR4.3 to FR4.6, ADR-010)
      - (rev 2) Every diagram number and node passes through the proof rules like any other shown number (FR2.3)
    depends_on:
      - component: BrandData
        interaction: Facts, claims, contact
        style: sync
      - component: Receipts
        interaction: Export data and proof rules
        style: sync
      - component: Writing
        interaction: Guide and note content and order
        style: sync
    dependents:
      - component: ConsistencyCheck
        interaction: Reads the built pages to compare identity, role, entries and links
    external_dependencies:
      - name: Static host
        kind: other
        purpose: Serves the built pages on Oskari's own domain
    entities:
      - name: ShownNumber
        identifier: numberRef
        attributes: [page, value, label, recordHref]
        references:
          - entity: Receipt
            owned_by: Receipts
            relationship: each shown number should trace to one Receipt count or timeline step

  - name: GitHubProfile
    summary: Writes the GitHub profile README and sets profile fields, only when Oskari triggers it
    behaviour: >
      Renders the README from brand data, the receipts export and notes, mirroring the homepage (FR7.1).
      Has a render-only mode with no network use, used by the consistency check. The publish mode runs
      only on Oskari's trigger (FR7.3), reads the token from a secret (NFR5), never sets location
      (FR7.2), stops before any change when the token is missing or lacks scope, reports which of the
      README and fields succeeded on a partial failure, and changes nothing when nothing differs (FR7.4).
    responsibilities:
      - README rendering (FR7.1)
      - Publishing README and fields (FR7.2-FR7.4)
    depends_on:
      - component: BrandData
        interaction: Facts and claims
        style: sync
      - component: Receipts
        interaction: Counts the site shows
        style: sync
      - component: Writing
        interaction: Latest notes
        style: sync
    dependents:
      - component: ConsistencyCheck
        interaction: Renders the README without publishing, to compare it
    external_dependencies:
      - name: GitHub API
        kind: third-party-api
        purpose: Update the profile repository README and the profile fields
      - name: Repository secret holding the token
        kind: other
        purpose: Authorisation, scoped to the profile repository and fields
    entities:
      - name: ProfileReadme
        identifier: repository
        attributes: [content, renderedFromCommit]
      - name: ProfileFields
        identifier: login
        attributes: [name, bio, website]

  - name: LinkedInChecklist
    summary: Writes the LinkedIn paste checklist on every build, with lengths, flags and changes since the last publish
    behaviour: >
      Renders out/linkedin.md in the format in mockups.md (FR8.1). Measures each field against
      LinkedIn's limit and flags, never cuts, an over-long field (FR8.2). Compares with the committed
      publish snapshot to list changes; with no snapshot, every field is new (FR8.3, FR8.4). Lists
      the by-hand items (photo, banner, GitHub pinned repositories) from a fixed list it owns (FR8.3).
      Marking the checklist published updates the snapshot.
    responsibilities:
      - Checklist rendering and length limits (FR8.1, FR8.2)
      - The publish snapshot and the changes list (FR8.3, FR8.4)
    depends_on:
      - component: BrandData
        interaction: Facts for each field
        style: sync
      - component: Writing
        interaction: Guides and notes marked for Featured
        style: sync
    dependents:
      - component: ConsistencyCheck
        interaction: Renders the checklist to compare it and to list the by-hand items
    external_dependencies:
      - name: LinkedIn field limits
        kind: other
        purpose: Length limits recorded in the repo and checked by hand when LinkedIn changes them
    entities:
      - name: ChecklistField
        identifier: fieldKey
        attributes: [text, length, limit, overLimit, changed]
      - name: PublishSnapshot
        identifier: markedAt
        attributes: [fields, commit]
      - name: ManualItem
        identifier: key
        attributes: [label, note]

  - name: ConsistencyCheck
    summary: The pre-launch command that checks the site, GitHub profile and LinkedIn checklist tell one story
    behaviour: >
      Owns the run order (ADR-007). It first runs the staleness test on the receipts export, then
      triggers a fresh site build and renders the README and checklist, so it never compares an old
      build. Then it checks the five FR9.1 items. Items 1-3 and 5 are checked automatically for the
      site and the rendered README; item 4 for the site's own links (FR9.2). Item 5 runs the proof
      rules itself on the fresh build's shown numbers rather than reading a build log (ADR-003). LinkedIn parts are printed as
      "confirm by hand" lines. Exits with failure while any automatic item fails.
    responsibilities:
      - The five-item check and its report (FR9.1, FR9.2)
      - (rev 2) Item 6, the guide checks: two-way guide and Work links, the general-part word list, In this build links resolve (FR5.4, FR5.5, NFR13)
    depends_on:
      - component: BrandData
        interaction: Expected values
        style: sync
      - component: Receipts
        interaction: Proof rules and staleness test
        style: sync
      - component: Writing
        interaction: Guides, their anchors and bodies for item 6
        style: sync
      - component: Site
        interaction: Triggers a fresh build, then reads its pages and shown numbers
        style: sync
      - component: GitHubProfile
        interaction: Rendered README to compare
        style: sync
      - component: LinkedInChecklist
        interaction: Rendered checklist for the by-hand list
        style: sync
    dependents: []
    external_dependencies: []
    entities:
      - name: CheckResult
        identifier: item
        attributes: [status, automatic, detail]
```

## Component Diagram

```mermaid
graph LR
  Site -->|facts, claims| BrandData
  Site -->|export, proof rules| Receipts
  Site -->|guides, notes| Writing
  GitHubProfile -->|facts, claims| BrandData
  GitHubProfile -->|counts| Receipts
  GitHubProfile -->|latest writing| Writing
  LinkedInChecklist -->|facts| BrandData
  LinkedInChecklist -->|featured writing| Writing
  ConsistencyCheck -->|expected values| BrandData
  ConsistencyCheck -->|guide rules| Writing
  ConsistencyCheck -->|proof rules, staleness| Receipts
  ConsistencyCheck -->|fresh build, shown numbers| Site
  ConsistencyCheck -->|rendered README| GitHubProfile
  ConsistencyCheck -->|rendered checklist| LinkedInChecklist
```

Text fallback: BrandData, Receipts and Writing depend on nothing. Site, GitHubProfile and LinkedInChecklist read them. ConsistencyCheck reads everything. There are no cycles.

## Component Summary

| Component | Purpose | Depends On | Dependents | Entities Owned |
|---|---|---|---|---|
| BrandData | The one source of facts and claims | — | Site, GitHubProfile, LinkedInChecklist, ConsistencyCheck | Profile, ExperienceEntry, EducationEntry, ProjectMention, Claim |
| Receipts | Records to committed export; proof and honesty rules | — | Site, GitHubProfile, ConsistencyCheck | ReceiptsExport, Receipt, TimelineStep, ReviewFinding, ProofWarning, StepLoop, LoopLap, AgentRun, SharedContext |
| Writing | Checked guide and note content | — | Site, GitHubProfile, LinkedInChecklist, ConsistencyCheck | Note, Guide |
| Site | Static pages and diagrams | BrandData, Receipts, Writing | ConsistencyCheck | ShownNumber (derived, not hand-entered) |
| GitHubProfile | README and profile fields, on trigger | BrandData, Receipts, Writing | ConsistencyCheck | ProfileReadme, ProfileFields |
| LinkedInChecklist | Paste checklist on every build | BrandData, Writing | ConsistencyCheck | ChecklistField, PublishSnapshot, ManualItem |
| ConsistencyCheck | Pre-launch check; owns the run order and the guide checks | BrandData, Receipts, Writing, Site, GitHubProfile, LinkedInChecklist | — | CheckResult |

## Entity Ownership

| Entity | Owning Component | Identifier | Attributes | References |
|---|---|---|---|---|
| Profile | BrandData | handle | name, identityLine, currentRole, shortBio, longBio, email, photo, githubUrl, linkedinUrl, siteUrl, nowLine | — |
| ExperienceEntry | BrandData | id | organisation, role, start, end, summary | — |
| EducationEntry | BrandData | id | degree, institution, start, end | — |
| ProjectMention | BrandData | id | name, oneLine, url | — |
| Claim | BrandData | key | label, claim, summary, linkText, href, order | Receipt (Receipts) |
| ReceiptsExport | Receipts | recordsDigest | recordsDigest, sourceCommit, generatedAt, countingRuleVersion | — |
| Receipt | Receipts | key | state, counts, recordHref | — |
| TimelineStep | Receipts | stepKey (stage slug + unit + attempt) | stepKey, stageSlug, unit, attempt, phase, stageName, decided, recordHref, order | — |
| ReviewFinding | Receipts | findingRef | stepKey, findingId, text, outcome, recordHref | TimelineStep (Receipts) |
| ProofWarning | Receipts | code | message, page, subject | — |
| Note | Writing | slug | title, date, gist, body, sources, featured | — |
| Guide | Writing | slug | title, date, gist, body, sources, workAnchor, featured | — |
| StepLoop | Receipts | stepKey | exit, decisionHref, totalsAtEnd | TimelineStep |
| LoopLap | Receipts | lapRef | stepKey, lapNumber, verdict, findings, reviewer, cause, fixSource, reviewHref | StepLoop |
| AgentRun | Receipts | runRef | stepKey, role, agent, kind, recordHref | TimelineStep |
| SharedContext | Receipts | contextKey | stepKey, label, recordHref | TimelineStep |
| ShownNumber | Site | numberRef | page, value, label, recordHref, source | Receipt, StepLoop, LoopLap or AgentRun (Receipts) |
| ProfileReadme | GitHubProfile | repository | content, renderedFromCommit | — |
| ProfileFields | GitHubProfile | login | name, bio, website | — |
| ChecklistField | LinkedInChecklist | fieldKey | text, length, limit, overLimit, changed | — |
| PublishSnapshot | LinkedInChecklist | markedAt | fields, commit | — |
| ManualItem | LinkedInChecklist | key | label, note | — |
| CheckResult | ConsistencyCheck | item | status, automatic, detail | — |

## External Dependencies

| Component | Dependency | Kind | Purpose |
|---|---|---|---|
| BrandData | Brand data file | other | Hand-edited facts |
| Receipts | AI-DLC record files | other | Source of counts |
| Receipts | Public GitHub repository URL | other | Record links |
| Writing | Guide and note content files | other | Guide and note text |
| Site | Static host | other | Serves the pages |
| GitHubProfile | GitHub API | third-party-api | Profile README and fields |
| GitHubProfile | Repository secret | other | Token, never committed (NFR5) |
| LinkedInChecklist | LinkedIn field limits | other | Length checks |

## Run order (ADR-007)

```
receipts command (by hand, after record changes) -> commits the export
site build: BrandData + Receipts export + Writing -> pages, diagrams, shown numbers, warnings
            LinkedInChecklist renders out/linkedin.md in the same build
consistency check: staleness test -> fresh site build -> render README and checklist
                   -> five items -> pass or fail
GitHub publish (by hand, after the check passes)
```

## Rationale

| Component | Why it is its own building block |
|---|---|
| BrandData | Distinct data ownership: every output reads it, and one edit must reach all of them (FR1.2). Claims live here so site and README cannot drift (ADR-001) |
| Receipts | Distinct concern and change rate: it follows the AI-DLC record format, which changes on its own schedule. The export keeps that format away from the pages (ADR-002) |
| Writing | Distinct content lifecycle (written over time) with its own rules, read by three outputs (ADR-004, ADR-009) |
| Site | Distinct concern: presentation and accessibility; owns no hand-entered data, only the derived list of numbers it shows |
| GitHubProfile | Distinct trigger (by hand), secret and failure modes (ADR-005) |
| LinkedInChecklist | Distinct trigger (every build), no network, owns the publish snapshot (ADR-005) |
| ConsistencyCheck | Distinct lifecycle: run before launch across all outputs; depends on everything and nothing depends on it |

Alternatives rejected for each boundary are in `decisions.md`.

## Revision 2 notes (2026-12-16)

**Diagram (rev 2).** The diagram, summary and entity tables above are updated for revision 2. There are still no cycles.

**Entity ownership (rev 2 additions).**

| Entity | Owning Component | Identifier | Attributes | References |
|---|---|---|---|---|
| StepLoop | Receipts | stepKey | exit (approved, no-gate, reopened, waiting, not-checked-again), decisionHref, totalsAtEnd | TimelineStep |
| LoopLap | Receipts | lapRef (stepKey + lap number) | verdict (READY, NOT-READY), findings, reviewer, cause (first, fix, oskari-changes, reworked), fixSource (null when not recorded), reviewHref | StepLoop |
| AgentRun | Receipts | runRef (stepKey + role + n) | role (lead, reviewer, developer), agent, kind, recordHref | TimelineStep |
| SharedContext | Receipts | contextKey (stepKey + label) | stepKey, label (state file, step diary, rules, step outputs), recordHref | TimelineStep |
| Guide | Writing | slug | title, date, gist, body, sources, workAnchor (#agent-graph or #loop), featured | — |

**Where each loop part comes from (matches mockups revision 5).**
- **Laps:** the step's review files, in order.
- **Verdict:** the review file's Verdict line.
- **Fix source:** the next review file, or the step diary entry recording the fixes.
- **Cause oskari-changes:** an audit entry with Oskari's Request Changes for that step between two reviews.
- **Exit approved:** the step is marked done in the state file and its stage has a gate.
- **Exit not-checked-again:** the last lap failed and has a fix source but no later review.

Receipts computes all of this, so the page and the script only draw it (ADR-008).

**External dependencies (rev 2 additions).**

| Component | Dependency | Kind | Purpose |
|---|---|---|---|
| Receipts | AI-DLC audit shards | other | Request Changes events, for the oskari-changes cause |
| Writing | Guide content files | other | Guide text |

**Rationale (rev 2).**
- **Writing:** guides and notes share one lifecycle, written over time and checked by Oskari, and the same readers. Guides add only a Work anchor and a fixed two-part shape (ADR-009).
- **Receipts:** keeps every rule about what the record proves in one tested place, now including the loop and the agent graph (ADR-008).

## Revision 2 review fixes (iteration 1, NOT-READY: 3 Major, 4 Minor)

**Every exit and cause has a record source (M3).** Receipts computes each one with a named pure function. Each function has fixture tests: the happy path plus at least two edge cases.

| Field value | Record source | Function |
|---|---|---|
| exit approved | stage box marked done in the state file, stage has a gate, last lap passed | `loopExit` |
| exit no-gate | step marked done; its stage ran under Oskari's "Continue automatically" Construction choice, recorded in the state file | `loopExit` |
| exit reopened | step was marked done earlier (audit: stage approved) and is now not done after a recorded jump back | `loopExit` |
| exit waiting | step is the current stage and not done | `loopExit` |
| exit not-checked-again | last lap failed, has a fix source, no later review | `loopExit` |
| cause first | lap 1 | `lapCause` |
| cause fix | previous lap failed | `lapCause` |
| cause oskari-changes | previous lap passed, and an audit event of type stage-rejected (Request Changes) for this step falls between the two reviews | `lapCause` |
| cause reworked | previous lap passed with no Request Changes between: drawn grey | `lapCause` |
| fixSource | next review file, else the step diary entry naming that review's fixes, else null ("fix not recorded") | `fixSource` |

ADR-008 reads exactly one audit event type, Request Changes (stage rejected). It reads that event's type, stage and time, never its text.

**The six numbers under the graph map to export fields (M3).** They are computed in Receipts by `loopTotals`. Each enters the page as a ShownNumber whose source is the export field.

| Number | Export field |
|---|---|
| loops | count of StepLoop |
| checks by reviewer agents | count of LoopLap |
| checks that failed | LoopLap with verdict NOT-READY |
| findings fixed and checked again | findings of failed laps with a later lap |
| findings fixed, not checked again | findings of failed laps whose fixSource is a diary entry |
| steps approved by Oskari | StepLoop with exit approved |

**Who owns the guide checks (M2).**

- **Writing, at load:**
  - A guide without `workAnchor`, or without an "In this build" section, stops the build (fatal), naming the file.
  - A `workAnchor` other than `#agent-graph` or `#loop` is fatal too.
  - Missing sources gives a warning, as for notes.
- **Site, at build:**
  - Every number in a guide's "In this build" section is rendered from the export through a content component, never typed by hand. It enters ShownNumber and the proof rules (FR2.3).
  - A guide's worked loop step must have exit approved (FR5.4), or the build fails.
- **ConsistencyCheck (new item 6, the guide checks):**
  - both directions of the guide-to-Work links (FR5.5);
  - the general part contains none of a short word list of AI-DLC terms (FR5.4);
  - every "In this build" link resolves to a record file.
- **NFR13:** Oskari's content review before launch, which stays manual, plus ConsistencyCheck item 6 for the trace part.

**Smaller points (minor findings).**
- AgentRun `kind`: one of `review-pass`, `code-build`, `stage-lead`. When the record doesn't name the agent, `agent` is "not named in the record", and the run is still drawn, unlabelled.
- **The CSS-versus-script test** (ADR-010) is owned by Site's tests. Both timelines are built from the same export by one function, `replayTimeline`, and a test compares the CSS keyframe percentages with the script's clock.
- FR3.3 is traced to Writing.

## Refined in Construction (2026-12-17)

U3's Functional Design revision 2 (`construction/u3-receipts/functional-design/`, Oskari's answers Q6 to Q8, all A) refines the Receipts entities above. Where they differ, the U3 design governs:
- **Cause `revisited`** is added for a lap after a recorded jump back (Q8 A).
- **The audit event** is `GATE_REJECTED`, not "stage-rejected". Q7 A widens ADR-008 to a short fixed list of event types: `GATE_APPROVED`, `GATE_REJECTED`, `PLAN_APPROVAL_RECORDED`, `STAGE_JUMPED`, `REVIEW_COMPLETED`, `UNIT_STARTED` and `UNIT_COMPLETED`. Only type, time, stage and Unit are kept, never text.
- **`totalsAtEnd` becomes the export's `totals` series**, and StepLoop gains `approval`, which is independent of `exit`.

## Refined in Construction: GitHubProfile (2026-12-18)

U7's Functional Design (`construction/u7-github-profile/functional-design/`, Oskari's answers Q1 to Q8, all A, and review iteration 1, finding 10) refines GitHubProfile above. Where they differ, the U7 design governs:
- **No receipts counts.** Q3 A puts no numbers in the README, so GitHubProfile does not read the receipts export. Its only use of Receipts code is `resolveBuildCommit` (`src/lib/receipts/commit.ts`), for the publish commit message. The "Counts the site shows" dependency above and the `GitHubProfile -->|counts| Receipts` edge in the diagram now mean only that one function; the import lint for `src/lib/github` allows exactly that module.
- **The current role** is shown in the README's "Now" block (review finding 1, option A), so FR1.2 holds for the README.
- **The token** is a secret of the GitHub Environment `profile`, limited to `main`, not a plain repository secret.
