# Units of work

Builds on: `inception/domain-design/components.md` (seven components) and `decisions.md` (ADR-001 to ADR-010), `inception/requirements-analysis/requirements.md`, `inception/refined-mockups/mockups.md` and `interaction-spec.md`. Answers: `units-generation-questions.md` Q1-Q5 (all recommended); plan approved by Oskari.

Revision 2 (2026-12-16) follows the instructional pivot and Domain Design revision 2 (ADR-008 to ADR-010). U1 to U3 keep their numbers. U4 becomes Writing. A new U6 holds the diagrams (Q5 A), so GitHub profile, LinkedIn checklist and the consistency check move to U7, U8 and U9.

Strategy: a walking-skeleton slice first, then one Unit per component, each growing its part of the skeleton to the full requirements. Deployment: one repository, one package. The static site deploys to the host; the receipts, GitHub profile, LinkedIn checklist and consistency commands are scripts in the same package, run locally or in GitHub Actions.

## Units

| Unit ID | Directory | Kind | Components | Deployment | Size |
|---|---|---|---|---|---|
| U1 | u1-skeleton | ui | BrandData, Receipts, Site (thin slice) | Embedded in the one package; site deployed as static output | M |
| U2 | u2-brand-data | library | BrandData | Embedded | S |
| U3 | u3-receipts | library | Receipts | Embedded; the receipts command runs locally | XL |
| U4 | u4-writing | library | Writing | Embedded | S |
| U5 | u5-site-pages | ui | Site (pages) | Static output on the host | L |
| U6 | u6-diagrams | ui | Site (diagrams and the one script) | Static output on the host; one self-hosted script on Home and Work | L |
| U7 | u7-github-profile | library | GitHubProfile | Code run by hand as a manual GitHub Actions run; no standalone runtime | M |
| U8 | u8-linkedin-checklist | library | LinkedInChecklist | Embedded; runs in every build | S |
| U9 | u9-consistency-check | library | ConsistencyCheck | Command run locally before launch | M |

## U1 u1-skeleton: walking skeleton

**Delivers:** the smallest working slice end to end (team practice, Walking Skeleton).
- Project setup: Astro, TypeScript in strict mode, Prettier and ESLint with Astro plugins, Vitest with coverage, one check command (type check, lint, tests, build) that also runs in GitHub Actions on every push.
- A minimal brand data file and loader: name, identity line, one claim (Ownership) with its receipt key.
- The receipts command counting one real record of this site (stages in its build record) into a committed export with its records digest.
- A homepage showing the identity line as the h1 and the Ownership receipt, whose count links to its record file on GitHub.

**Requirements (thin first version):** FR1.1, FR2.1, FR2.2, FR3.1, NFR5, NFR10.

**Boundaries:** no other pages, no design tokens beyond defaults, no notes, no profiles. Every piece is the real code later Units grow, not a throwaway.

**Done when:** the Construction Verification Command Oskari picks shows the build reading the brand file, the export holding the real count, and the page showing it with a working link, in a local build and preview.

**Constraints:** no secrets (project rule); the records are read only.

## U2 u2-brand-data: brand data

**Delivers:** the full BrandData component (ADR-001, ADR-006).
- Every Profile field, experience and education entries, project mentions, the four claims with receipt keys and order.
- Validation on load with errors that name the field.
- The parenthesis email form, and no location field.

**Requirements:** FR1.1, FR1.2 (data side), FR3.1 rev 2 (identity line data), FR3.2 (claims), FR4.2, FR6.1-FR6.4 (data side).

**Constraints:** C-03, C-04, C-05 apply to the content Oskari writes into it. The photo's metadata is stripped before commit (FR6.4).

## U3 u3-receipts: receipts

**Delivers:** the full Receipts component (ADR-002, ADR-003).
- The written counting rule and its fixture tests (FR2.6).
- The export with records digest, and the staleness test.
- Receipt states (counted, summary-only, missing) with record links.
- Timeline steps keyed by stage, Unit and attempt, and the review findings list with outcomes.
- The proof rules as pure functions that take claims, export and shown numbers.

- (rev 2) The loop data: StepLoop and LoopLap, with `loopExit`, `lapCause`, `fixSource` and `loopTotals` as pure functions with fixture tests (ADR-008).
- (rev 2) The agent-graph data: AgentRun and SharedContext, each named only when the record names it.
- (rev 2) Reads one audit event type (Request Changes): its type, stage and time, never its text.

**Requirements:** FR2.1-FR2.8, FR3.4, FR4.1, FR4.3, FR4.4 and FR4.6 (data side), NFR11.

**Rev 2 note:** U3's design steps were finished before the pivot. Its Functional Design, NFR and Infrastructure Design are reopened for the loop and agent data before its code is built. The code plan written earlier is replaced.

**Constraints:**
- The digest covers only the record files the counts are taken from. Audit shards, engine state and the export itself are excluded. Functional Design names the exact set, which closes open point R-06 from Domain Design.
- The staleness test is a function this Unit provides, but it is not part of the single check command that runs on every push. The records change at almost every Construction step, so a stale export there would fail every push. The site build prints a one-line notice when the export is stale and carries on. Failing on a stale export happens only in the pre-launch consistency check (U9).

## U4 u4-writing: guides and notes

**Delivers:** the Writing component (ADR-004, ADR-009).
- (rev 2) Guide content files: title, date, gist, body, sources, `workAnchor` (`#agent-graph` or `#loop`) and featured. A missing `workAnchor` or "In this build" section stops the build, naming the file.
- The two launch guides and three notes are written by Oskari as content. This Unit builds the structure and checks them, not the prose.
- Note content files with title, date, gist, body, sources and a featured flag.
- Validation: a missing title or date stops the build; missing sources gives a warning.
- Newest-first order and the latest-three list.

**Requirements:** FR3.3 (data side), FR5.1-FR5.4 (data side), NFR13 (structure).

## U5 u5-site-pages: site pages

**Delivers:** every screen and control in `mockups.md` and `interaction-spec.md`.
- **Pages:** Home (identity line, receipts, latest writing), Guides list with guide and note pages, Work (timeline, Review findings, and the `#agent-graph` and `#loop` sections that U6 fills), About, and Page not found (FR10.1 rev 2).
- (rev 2) GuideLayout with its "In this build" section, whose numbers come from the export through a content component and enter ShownNumber (FR5.4).
- (rev 2) U5 owns the guide build check: a guide whose worked loop step is not approved in the record fails the build (FR5.4).
- (rev 2) U5 owns every page section, its anchors and its links, including the Work `#agent-graph` and `#loop` sections and their back-links to the guides (FR5.5). Where a diagram goes, U5 leaves a named, empty slot with a text fallback: Home hero, method overview, Work `#agent-graph`, Work `#loop`, GuideCard thumbnail, Guides page compact graph, and the chart in a guide's "In this build" section. U6 supplies the diagram components and fills those slots. Until U6 lands, each slot shows its text version, so U5 ships working pages.
- **Components:** BaseLayout, SiteHeader, SkipLink, ReceiptCard, TimelineStep, NoteListItem, ContactLine, NoteLayout and CodeBlock.
- **Design:** the design tokens, light and dark mode, the self-hosted font, and no client-side JavaScript in this Unit (U6 adds the one script).
- **Proof:** collects ShownNumber while rendering and runs the proof rules, printing warnings.
- **Checks:** the automatic accessibility checks from `accessibility-checklist.md`.

**Requirements:** FR1.2 (site side), FR2.3-FR2.5 (display), FR3.1-FR3.4, FR4.1, FR4.2, FR5.2-FR5.5 (display), FR6.1-FR6.4 (display), FR10.1-FR10.3, NFR1-NFR4, NFR6, NFR12.

## U6 u6-diagrams: diagrams and the live loop graph (rev 2, Q5 A)

**Delivers:** every diagram in the mockups (ADR-010).
- **Static diagrams:** the method overview (FR3.5), the Work agent graph (FR4.3) and the loop chart (FR4.4). Each is drawn at build time as SVG, with a text version beside it.
- **LiveLoopGraph and LoopLegend:** built to mockups revision 5 and its review fixes. The CSS replay is generated from the export.
- **The script:** `/scripts/loops.js`, at most 8 KB, on Home and Work only. It adds the scrubber, the hover card and stopping off screen, and it reads the JSON block in the page.
- **`replayTimeline`:** builds both the CSS keyframes and the script's clock, with a parity test.
- **Proof:** every diagram number enters ShownNumber and the proof rules.
- **Visual tuning:** this is where Oskari tunes the graph's look in local previews, as agreed at the mockups gate.

**Requirements:** FR2.3 (diagram numbers), FR2.7 and FR2.8 (display), FR3.5, FR4.3-FR4.6, NFR1 (Lighthouse mobile at least 90 with the graph), NFR3 (motion and pause).

**Also changes:** U1's content security policy and the built-page check `scripts/verify-built.ts` (built in U1), so that both allow exactly `/scripts/loops.js` and nothing else.

**Constraints:** no network and no storage in the script; a strict content security policy allowing only that one script.

**Note from Construction, U6 functional design (2026-12-20; Q1 A, Q6 A, review fixes R-01 to R-03).** Oskari chose no script (message 16998b25). For U6 this means:
- There is no `/scripts/loops.js` and no JSON data block. The Content-Security-Policy in `vercel.json` stays `script-src 'none'`, and `verify:built`'s no-script check stays as it is. The "Also changes" line above (U1's policy and the script allowance) no longer applies, and the U5 line "U6 adds the one script" is read as "U6 adds no script".
- `replayTimeline` builds only the CSS replay. There is no script clock, so there is no CSS-against-script parity test.
- U6 also changes U3's code: two new shown-number source kinds in `src/lib/receipts/shown.ts` (a lap's findings and a loop's lap count). "Steps approved by Oskari" uses U3's existing `loopExits.approved` source, so the receipts export, its format version and its fixtures do not change.
- U6 also changes U5's build checks: the `css-motion` scan in `scripts/verify/css.ts` allows `@keyframes` and `animation` only in `styles/loops-replay.css` and only inside `@media (prefers-reduced-motion: no-preference)`; U6 adds its own checks under `scripts/verify/` and fills the slot registry.
- The text above is kept as history.

## U7 u7-github-profile: GitHub profile

**Delivers:** the GitHubProfile component (ADR-005).
- The README renderer, also offered as a render-only mode.
- The publish run, triggered by hand as a manual GitHub Actions run (FR7.3 trigger chosen here). Because it runs in GitHub Actions, the token stays in the repository secret and is never on Oskari's computer (NFR5). It sets name, bio and website, never sets location, reports partial failure, and is safe to re-run. A local render-only command lets Oskari preview the README without the token.

**Requirements:** FR1.2 (README side), FR7.1-FR7.4, NFR5.

**Constraints:** the token is scoped to the profile repository and fields, and is never committed.

## U8 u8-linkedin-checklist: LinkedIn checklist

**Delivers:** the LinkedInChecklist component.
- `out/linkedin.md` in the format in `mockups.md`, with field lengths against limits and over-limit flags.
- The committed publish snapshot and the "mark published" step.
- The changes list, and the by-hand items list.

**Requirements:** FR1.2 (checklist side), FR8.1-FR8.4, NFR11 (the snapshot format stays readable).

## U9 u9-consistency-check: consistency check

**Delivers:** the ConsistencyCheck component (ADR-003, ADR-007).
- The command that runs, in order: staleness test, fresh site build, README and checklist renders, then the five items. This is the only place a stale receipts export fails anything (see U3).
- It reads expected values from brand data (U2) and calls the proof rules and the staleness test (U3) directly, so it depends on them directly.
- (rev 2) Item 6, the guide checks: two-way guide and Work links, the general-part word list, and "In this build" links resolve (FR5.4, FR5.5, NFR13). It reads the guides from U4.
- It reports each item, marks the LinkedIn items as by hand, and exits with failure while any automatic item fails.

**Requirements:** FR9.1, FR9.2, FR5.5 (check), NFR13 (trace check).

## Screens and controls coverage

| Screen or control (mockups, interaction-spec) | Unit |
|---|---|
| Home, with ReceiptCard and NoteListItem (compact) | U1 (first receipt), U5 (full) |
| Home method overview, live loop graph hero, LoopLegend | U6 |
| Work timeline, TimelineStep, Review findings section | U5 |
| Work `#agent-graph` (AgentGraph), `#loop` (LoopChart, LiveLoopGraph full) | U6 |
| Guides list, guide page, GuideLayout, GuideCard | U5 |
| Note pages, NoteLayout, CodeBlock | U5 |
| About, ContactLine, photo | U5 |
| Page not found | U5 |
| SiteHeader, SkipLink, footer | U5 |
| GitHub profile README and fields | U7 |
| LinkedIn checklist `out/linkedin.md` | U8 |
| Receipts command | U1 (first record), U3 (full, with loop and agent data) |
| Consistency check command | U9 |
| GitHub profile publish command | U7 |
| `/scripts/loops.js` | U6 |

Note (2026-12-20, U6 functional design Q1 A): the `/scripts/loops.js` row is withdrawn; no script is built. U6 instead owns `/styles/loops-replay.css` (the generated replay stylesheet), the two new source kinds in U3's `shown.ts`, and the widened `css-motion` check in U5's `scripts/verify/css.ts`.

## Renumbering crosswalk (rev 2)

Records written before revision 2 use the old numbers. Approved design records of U1 and U2 are left as written, because they are history, and this table is how to read them.

| Old | New |
|---|---|
| U4 u4-notes | U4 u4-writing |
| U6 u6-github-profile | U7 u7-github-profile |
| U7 u7-linkedin-checklist | U8 u8-linkedin-checklist |
| U8 u8-consistency-check | U9 u9-consistency-check |
| "U5 draws the loop graphs" (U3 functional spec) | U6 draws them |
| "U2-U8" (U1 infrastructure spec) | U2-U9 |

Files to correct, and when:
- `inception/delivery-planning/bolt-plan.md` is rewritten in Delivery Planning, the next stage.
- U3's `functional-spec.md`, `rules.md` and its later design files are rewritten when U3's design steps reopen.
