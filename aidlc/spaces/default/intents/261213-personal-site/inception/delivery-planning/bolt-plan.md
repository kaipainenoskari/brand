# Bolt plan

Builds on: `inception/requirements-analysis/requirements.md` (each Bolt's definition of done traces its Unit's FR and NFR IDs), `inception/domain-design/components.md` (one component per Unit after the skeleton), `inception/units-generation/unit-of-work.md` and `unit-of-work-dependency.md`, `inception/practices-discovery/team-practices.md`, answers in `delivery-planning-questions.md` (Q1-Q5 recommended, Q6 A).

A **Bolt** is one build pass over one Unit of Work: its design steps, code and tests, ending in something that runs and passes the check command. Each Bolt is built on a short-lived branch and lands on `main` as one squashed commit named after it (team practice). Bolts run one at a time (Q4 A).

The **walking skeleton** is the thinnest version of the whole site that runs end to end. It is Bolt 1 and needs Oskari's approval at its checkpoint before any other Bolt starts.

## Revision 2 (2026-12-16)

This plan follows the instructional pivot and Units revision 2. Nine Units now, and the order below records what really happened. U2 brand data was built before U3 receipts, because U3's design was still being reviewed when U2's was ready. Bolts 1 and 2 are done. Bolt 3 reopens U3's design steps for the loop and agent data.

**Every loop ends on a passing review (Q7 A, Oskari, message 6f665ec3).** From now on, any design or code review that comes back NOT-READY gets a second review after the fixes. It is requested in Oskari's name under that standing answer, and the step moves on only after a review passes. Each Bolt's definition of done includes this.

## Order

| # | Bolt | Unit | Depends on (done earlier) | Status |
|---|---|---|---|---|
| 1 | Walking skeleton | U1 u1-skeleton | — | Done, checkpoint approved |
| 2 | Brand data | U2 u2-brand-data | 1 | Done |
| 3 | Receipts, with loop and agent data | U3 u3-receipts | 1 | Design steps reopen for revision 2 |
| 4 | Writing (guides and notes) | U4 u4-writing | 1 | — |
| 5 | Site pages | U5 u5-site-pages | 2, 3, 4 | — |
| 6 | Diagrams and the live loop graph | U6 u6-diagrams | 3, 5 | — |
| 7 | GitHub profile | U7 u7-github-profile | 2, 3, 4 | — |
| 8 | LinkedIn checklist | U8 u8-linkedin-checklist | 2, 4 | — |
| 9 | Consistency check | U9 u9-consistency-check | 2 to 8 | — |

This is a valid order of the Unit dependency graph: nothing comes before what it depends on.

## Bolt 1: Walking skeleton (U1) — walking-skeleton Bolt

- **Proves:** the pieces connect: the brand file → the receipts command on one real record → the committed export → a homepage showing that receipt.
- **Definition of done:**
  - The project runs with strict TypeScript, Prettier, ESLint and Vitest.
  - `bun run check` (type check, lint, tests with coverage, build) passes locally and in GitHub Actions on push.
  - The export holds the real stage count of this site's build record, with its records digest.
  - The built homepage shows the identity line as its only h1 and the Ownership receipt. The count links to its record file on GitHub and the link opens.
- **Confidence hypothesis:** the record format can be read and counted reliably, and Astro can render from a committed export with no client JavaScript.
- **Demo:** run the check command, then preview the built site locally, open the homepage, and follow the count's link to the record on GitHub.
- **Checkpoint:** Oskari approves the skeleton after the verification command shows that result.

## Bolt 3: Receipts, with loop and agent data (U3)

- **Proves:** the counts are right and traceable (Oskari's main worry, Q6 A).
- **Definition of done:**
  - The written counting rule names what counts as a stage, a decision and a review finding.
  - Fixture records with hand-counted expected results pass.
  - The digest covers only the record files the counts come from.
  - The proof rules return named warnings for untraceable numbers, missing records and fewer than three receipts.
  - Timeline steps are keyed by stage, Unit and attempt.
  - (rev 2) StepLoop, LoopLap, AgentRun and SharedContext are in the export. `loopExit`, `lapCause`, `fixSource` and `loopTotals` each have fixture tests: the happy path and at least two edge cases. The tests cover a failed lap with no fix recorded, Oskari's Request Changes between two reviews, and an approval with no gate.
  - (rev 2) No audit event text is in the export: a test checks this.
  - 80% line coverage on the new code.
- **Confidence hypothesis:** every number the site can show traces to one record file, and a wrong or missing record is caught rather than shown.
- **Demo:** run the receipts command on the real records and compare its counts with a hand count of one phase. Remove a record in a fixture and see the named warning. Then compare the laps of three real steps (Requirements Analysis, Refined Mockups and U3 Functional Design) with their review files by hand.

## Bolt 2: Brand data (U2) — done

- **Proves:** one file holds every fact, and bad data is caught on load.
- **Definition of done:**
  - The full schema: profile, experience, education, projects, four claims with receipt keys.
  - Validation errors name the field.
  - The `(at)` email form, and no location field.
  - Tests cover valid and invalid files.
- **Confidence hypothesis:** the brand data shape is enough for all three outputs without page-level facts.
- **Demo:** break a required field and see the named error. Then change the role and see it in the loaded data.

## Bolt 4: Writing (U4)

- **Proves:** guides and notes are checked content with sources.
- **Definition of done:**
  - The note and guide schemas. A guide without `workAnchor` or an "In this build" section stops the build.
  - A missing title or date stops the build; missing sources warns.
  - Newest-first order and the latest-three list.
  - Tests pass.
- **Confidence hypothesis:** the structure carries the two guides and three notes, with their credits.
- **Demo:** add a draft note without sources and see the warning.

## Bolt 5: Site pages (U5)

- **Proves:** the site matches the approved mockups and meets the quality bar.
- **Definition of done:**
  - Every page and component from `mockups.md` and `interaction-spec.md` except the diagrams, in light and dark mode, with no client JavaScript.
  - (rev 2) Guides list and guide pages, and the Work `#agent-graph` and `#loop` sections with their back-links. Each diagram slot is named and shows its text version.
  - (rev 2) A guide whose worked loop step isn't approved in the record fails the build.
  - Proof rules run during the build.
  - The automatic accessibility checks pass.
  - Lighthouse mobile performance is at least 90 on every page, checked on a Vercel preview link.
- **Confidence hypothesis:** a reader can go from the homepage to proof in two clicks on a phone, and the site does not look like a template.
- **Demo:** a Vercel preview link walked at 375 px and 1280 px, then keyboard only.

## Bolt 6: Diagrams and the live loop graph (U6)

- **Proves:** the method is visible and honest: a visitor sees the loops of this build and understands one loop from the legend.
- **Definition of done:**
  - The method overview, the agent graph, the loop chart, LiveLoopGraph and LoopLegend, built to mockups revision 5 and its review fixes, filling U5's slots.
  - `/scripts/loops.js` is at most 8 KB. The content security policy and `verifyBuilt` allow exactly that script.
  - `replayTimeline` drives both the CSS and the script, with a parity test.
  - The replay is at most 60 s. Reduced motion shows a still final state, and everything works with scripts off.
  - Every diagram number passes the proof rules.
  - Lighthouse mobile performance is at least 90 on Home and Work, with the graph in place.
  - Oskari tunes the look in local previews and approves it.
- **Confidence hypothesis:** the live graph impresses a recruiter in the first five seconds without claiming anything the record doesn't show.
- **Demo:** the Home page in a Vercel preview at 375 px and 1280 px. Scrub to Refined Mockups and to U3 Functional Design and compare each with its review files. Then turn on reduced motion, then turn scripts off.

## Bolt 7: GitHub profile (U7)

- **Proves:** the profile can be updated safely by hand.
- **Definition of done:**
  - The render-only command.
  - The manual GitHub Actions run with the token from a repository secret.
  - It never sets location.
  - Missing-token, partial-failure and nothing-changed cases are tested.
- **Confidence hypothesis:** the token never leaves the repository secret, and a failed run never leaves the profile half-changed without saying so.
- **Demo:** preview the README locally, then run the manual action once and view the profile.

## Bolt 8: LinkedIn checklist (U8)

- **Proves:** pasting to LinkedIn is quick and nothing is cut.
- **Definition of done:**
  - `out/linkedin.md` in the approved format, with lengths against limits and over-limit flags.
  - The publish snapshot and the changes list, including the first-run case.
  - The by-hand items list.
  - Tests pass.
- **Confidence hypothesis:** every LinkedIn field fits or is flagged before Oskari pastes it.
- **Demo:** change the role, rebuild, and see the change listed.

## Bolt 9: Consistency check (U9)

- **Proves:** the three places tell one story before launch.
- **Definition of done:**
  - The command runs in order: staleness, fresh build, renders, then the five items and item 6, the guide checks.
  - It marks the LinkedIn items as by hand and exits with failure while any automatic item fails.
- **Confidence hypothesis:** a mismatch between the site, the README and the checklist is caught before launch.
- **Demo:** run it clean (pass), then change one claim in the README render and see the named failure.

## After the Bolts

Launch also needs the text of the two guides and three notes, the "At Smartly" text, the real experience dates, and the photo file. Those are Oskari's content, not Bolts (`external-dependency-map.md`). Domain and hosting are set up in the Operation phase.
