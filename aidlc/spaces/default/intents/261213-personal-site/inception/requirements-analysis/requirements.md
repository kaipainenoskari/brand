# Requirements: Personal site and brand

Sources:
- Design brief (`docs/superpowers/specs/2026-12-13-personal-site-design.md`, the initial request)
- `ideation/intent-capture/intent-statement.md`
- `ideation/scope-definition/scope-document.md`
- `ideation/feasibility/constraint-register.md`
- `ideation/rough-mockups/wireframes.md`
- `inception/practices-discovery/team-practices.md`
- Answers in `requirements-analysis-questions.md` (Q1-Q8, and Q9-Q12 from the change of direction on 2026-12-16)
- `construction/u3-receipts/functional-design/functional-spec.md` (origin of FR2.7)

## Revision 2 (2026-12-16): an instructional site

During Construction, Oskari changed the site's purpose (Q9-Q12, messages 7a99a79b and f7819942). It is still his brand site. Its main job is now to teach how he builds software with AI:
- **Agent graphs:** an orchestrator agent directs specialist subagents, and they work from shared, saved context.
- **Loops:** at every step, AI drafts the work and an AI reviewer checks it. Oskari decides at the gates he keeps. Where he chose to let work continue automatically, the site says so instead of claiming an approval.

This site's own build is the worked example on every page, with real numbers and links into the record.

The requirements are revised in place. Requirements that are new or changed say "(rev 2)". Everything else is unchanged from revision 1. The skeleton and brand data code already built stay valid.

## Intent analysis

- **Goal (rev 2):** one public identity for Oskari, an applied-AI engineer who takes ownership and builds trust. The site shows it by teaching his current way of building, agent graphs and loops, and proving each idea with receipts from this site's own committed build record rather than with claims.
- **Primary reader (rev 2):** someone hiring for applied-AI roles. They should come away thinking "he knows current agent practice, he does it carefully, and here is the proof". A second reader is an engineer who wants to learn the method; the guides must make sense to them without the CV parts.
- **Owner's goal:** one edit in one place keeps the site, the GitHub profile and LinkedIn telling the same story.
- **Request type:** new build, greenfield, several components (site, receipts step, two profile generators). Standard complexity.

## Functional requirements

Each requirement states its pass condition.

### FR1 Brand data: one source of truth
- **FR1.1** One brand data file holds name, tagline (identity line), current role, experience, education, projects, links, short and long bios, contact email and photo reference. *Pass:* every page and both profile outputs read these facts from that file and nowhere else.
- **FR1.2** A change to the brand data file appears in every output on the next build or profile run. *Pass:* changing the current role once updates the site, the generated GitHub README and the LinkedIn checklist.

### FR2 Receipts
- **FR2.1** At build time, receipts are made from the AI-DLC records committed in this repo: stages, decisions and review findings. *Pass:* the counts on the site equal counts taken from the committed records at that commit.
- **FR2.2** Every number on the site links to the record file it came from in the public GitHub repo (Q1). An aggregate count over the whole record may link to the record folder instead. *Pass:* each number's link opens an existing file or folder in the repo.
- **FR2.3** When a number cannot be traced to a record, the build warns and names the number and page. The build does not fail (Q2). *Pass:* removing a record behind a shown number produces a named warning, and the build still succeeds.
- **FR2.4** A receipt whose record is missing is left off the page rather than shown without proof (C-06). *Pass:* with its record removed, that receipt does not appear.
- **FR2.5** Every claim's receipt is in one of three states:
  - **counted**: the record exists and has numbers, so the receipt shows a summary, counts and a link;
  - **summary-only**: the record or page exists but has nothing to count, so the receipt shows a summary and a link, with no counts;
  - **missing**: the record is absent, so the receipt is left off (FR2.4).

  A claim "has a receipt" when it is counted or summary-only. At launch, Ownership and Trust are counted, and Applied AI and Scaling to team are summary-only.

  *Pass:* the Applied AI and Scaling to team receipts show a summary and a link with no numbers at launch.
- **FR2.6** The rule for what counts as a stage, a decision and a review finding is written down. It is tested against a fixture record before any count is shown on the site. *Pass:* the counting tests use a fixture record whose expected counts are written in the test, and they pass.
- **FR2.7 (rev 2, the loop)** The receipts carry, for each step of the build, its decisions, findings raised, findings settled and review passes. They also carry the running totals over the timeline, and where Oskari's approval of the step is shown in the record. No approval is claimed that the record does not show. *Origin:* Oskari, 2026-12-16 ("highlight karpathy style high trust loops and graphs"), first recorded in the receipts functional spec. *Pass:* the totals' last values equal the receipt counts, and no step without a recorded approval is marked approved.
- **FR2.8 (rev 2, the agent graph)** The receipts carry, for each step, which agents worked on it, taken only from the committed record: the lead role, each reviewer pass with its reviewer, and the developer agent where code was generated. They also carry the shared context the agents worked from: the state file, each stage's diary, the team and project rules, and the earlier steps' outputs the step read. **What the record names (review fix):**
  - Every review file names its reviewer on its first line.
  - Every code summary names the developer agent on a `**Developer:**` line. This line was added to the U1 and U2 summaries as a factual correction, and later summaries carry it from the start.
  - The orchestrator is the session that runs the workflow. It is shown as the writer of the state file, which is its own log of every step, and it links there.

  *Pass:* for each agent shown, a test finds its name in the record file it links to. The orchestrator links to the state file. An agent with no such file is not shown.

### FR3 Homepage
- **FR3.1 (rev 2)** The homepage leads with the identity line as its only main heading. The identity line says how Oskari builds (agent graphs and loops), in his words from the brand data. The brand data tagline is rewritten for this. *Pass:* exactly one h1, holding the identity line from the brand data; that line names both agent graphs and loops in words Oskari approves at content review.
- **FR3.5 (rev 2)** Under the heading, a short method overview shows the agent graph and the loop as two small static diagrams, each with one sentence. Each diagram links to its guide (FR5) and to its part of this build on the Work page (FR4). *Pass:* both diagrams appear, each with working links to its guide and to the Work page.
- **FR3.2** Below the method overview, four claims (Ownership, Trust, Applied AI, Scaling to team) each show their receipt and link to the target in `wireframes.md` ("What backs each homepage claim at launch"). They now act as supporting evidence for the method. *Pass:* each "See the record" opens its stated target.
- **FR3.3 (rev 2)** The homepage lists the latest guides and notes (up to three). *Pass:* the newest appear, newest first.
- **FR3.4** If fewer than three claims have a receipt (counted or summary-only, per FR2.5), the build warns (covers wireframe R-03). *Pass:* the launch build has no such warning, because all four claims have a receipt; with two claims' records removed, the build warns.

### FR4 Work page: the worked example
- **FR4.1** "How this site was built" tells the build as a timeline of phases and steps, each with what was decided and what review found, taken from the record. *Pass:* every timeline step links to its record.
- **FR4.3 (rev 2)** The Work page shows the agent graph of this build: the orchestrator, the subagents it directed (with how many times each worked, per FR2.8), and the shared context they used. Each node links to the record. *Pass:* every node's count equals the receipts and every node links to an existing record file.
- **FR4.4 (rev 2)** The Work page charts the loop over the build (FR2.7): running totals of decisions, findings raised and findings settled across the timeline. *Pass:* the chart's final values equal the receipt counts shown on the same page.
- **FR4.5 (rev 2, corrected 2026-12-16)** Every diagram and chart is drawn at build time as SVG from the receipts, and has a text version beside it (a list or table with the same data). Motion is done in CSS. One small self-hosted script adds interaction, and everything still works without it (FR4.6). *Origin of the correction:* Oskari at the mockups approval (messages ed5fbb9a and 1ac1f157, mockups Q12-Q15). *Pass:* with scripts turned off, every diagram, its replay and every link still work; each diagram has a text version with equal values.
- **FR4.6 (rev 5, loops of loops; replaces the rev 4 wording below)** The homepage hero and the Work page show the build as a chain of loops, one ring per step that has a review in the record. Each ring has three labelled dots in order: "verify", "problem found" and "fix". A replay goes round the ring once per recorded review. When a review fails (verdict NOT-READY), the pulse goes on to "problem found" and "fix" and comes back to "verify". When a review passes, the pulse leaves the ring along the chain to the next step. At a step Oskari approved, the approval travels from the Oskari node to the ring and carries the work on to the next ring. Where a step went round again because Oskari asked for changes, the ring shows that lap as his. A fix with no later review in the record leaves the ring on a dashed exit marked "not checked again". The legend holds one zoomed-in, labelled loop that plays a generic fail, fix and pass. *Origin:* Oskari, 2026-12-16, after prototypes v1 to v7 (messages dd0615d4, eb0509b1, c474959e, 5c38f5b6, a282b93c, 7f84f99f, 4462bd5f, 243fd47b). *Pass:*
  - the replay order equals the receipts' timeline order;
  - each ring's laps equal its review files, and each lap's pass or fail equals that review's verdict;
  - no approval pulse where the state file shows no approval;
  - every dashed exit matches a failed last review;
  - the replay is at most 60 s;
  - pause works with and without the script;
  - with reduced motion requested, the final state shows without movement.
- **FR4.6 (rev 4, superseded by rev 5 above)** The homepage hero and the Work page show the build as a chain of high-trust loops, one ring per step that has a review in the record. Each ring has four stations: draft, review, fix and decide. The replay goes round a ring once per recorded review pass, shows the findings each pass raised, and then shows the decision. The decision is Oskari's approval where the record shows it, "waiting" for an open gate, "reopened" for a step approved before the change of direction, and "moved on without a human gate" otherwise. Two nodes sit above the chain: the orchestrator, which runs every loop, and Oskari, who decides at the gates. A counter names the step, the pass and its result. The script adds hover or tap details, play, pause and a scrubber. *Origin:* Oskari, 2026-12-16, after seeing two prototypes (messages dd0615d4 and 501dbc89: "I want high trust loops"). *Pass:*
  - the replay order equals the receipts' timeline order;
  - each ring's pass count equals its review files, and each station links to a record file (FR2.8);
  - no gold decision appears where the record shows no approval;
  - pause works with and without the script;
  - with reduced motion requested, the graph shows its final state and does not move.
- **FR4.2** Chess Prep and lichess-move-db appear as one-line mentions with links, with no case study. *Pass:* both are present and have no page of their own.

### FR5 Guides and notes (rev 2)
- **FR5.1 (rev 2)** At launch there are two guides and three notes.
  - **Guides:**
    - "Agent graphs": an orchestrator directs specialist subagents that share saved context.
    - "Loops": draft and review at every step, with Oskari deciding at the gates he keeps.
  - **Notes:** thesis findings on code review with AI (public parts only, C-01); static lint rules for agent output (links its source talk and names Lauren Tan where natural, C-02); agent workflows tried and what failed.

  The earlier note on how this site was built becomes the Work page (FR4).

  *Pass:* two guides and three notes are published at launch on these topics.
- **FR5.4 (rev 2)** Each guide explains its idea in general terms first, so an engineer can use it without this site. It then ends with "In this build", which shows the real instances from this site's record with links. For agent graphs, that is which subagents did what and what context they shared. For loops, that is the loop numbers for one real step whose approval the record shows, the chart, and an honest line on where approvals were automatic (FR2.7). AI-DLC terms used in "In this build" are explained in plain words where they first appear. *Pass:*
  - each guide has an "In this build" section whose every number and link traces to the record (FR2.2);
  - its worked loop step has a recorded approval;
  - the general part uses no AI-DLC term, which a word-list check over the general part confirms.
- **FR5.5 (rev 2)** The guides and the Work page link to each other. The Work page has two sections for this, "Agent graph" (`#agent-graph`) and "Loop" (`#loop`). Each guide's "In this build" section links to its section, and each section links back to its guide. *Pass:* both directions are present for both guides.
- **FR5.2** Each guide and note shows title, date and body, and lists its sources and credits. *Pass:* every one has all of these.
- **FR5.3 (rev 2)** The Guides page lists the two guides first, then the notes newest first. *Pass:* list order matches.

### FR6 About page
- **FR6.1** "At Smartly" describes Oskari's own practice and lessons only, with no internal names, numbers or customers (C-04). *Pass:* Oskari's own content review against C-04 finds none.
- **FR6.2** Experience lists Smartly, Bonwal Oy, Aalto course assistant and Software Project 3 (Scrum Master, client neither named nor described, C-03). Education lists MSc and BSc. *Pass:* all entries present, and no client detail.
- **FR6.3** Contact shows the email address written with the at sign in parentheses, as `oskari.kaipainen(at)hotmail.com`, plus GitHub and LinkedIn links. No location is shown (C-05, Q6). *Pass:* the page source contains no plain `@` form of the address, and no location appears.
- **FR6.4** About shows the same photo as LinkedIn, with alternative text (Q8). Image metadata, including any location, is stripped before the photo is committed. *Pass:* the photo appears with alt text, and the committed file has no location or camera metadata.

### FR7 GitHub profile
- **FR7.1 (rev 2)** A generator writes the profile README from brand data, mirroring the homepage: identity line, one line each on agent graphs and loops linking to the guides, the four claims linking to the site, a "now" line, the latest guides and notes, contact. *Pass:* README text matches brand data and site claims.
- **FR7.2** The same run sets profile fields (name, bio, website), and never location. *Pass:* after a run the fields match brand data, and location is unchanged.
- **FR7.3** The generator runs only when Oskari triggers it by hand (Q4). Design chooses whether that is a manual run in GitHub Actions or a local command. *Pass:* a push to `main` alone does not change the profile.
- **FR7.4** Failures are clear and safe:
  - A missing or under-scoped token stops the run with an error naming the token problem, and nothing is changed.
  - If the README update succeeds but the field update fails (or the other way round), the run reports which part succeeded.
  - Running it again is safe: an unchanged profile stays unchanged.

  *Pass:* a run without the token changes nothing and names the problem; a second run with no brand data changes reports nothing changed.

### FR8 LinkedIn paste checklist
- **FR8.1** The build writes a checklist with headline, About, each experience entry and Featured links, each ready to paste and with its length against LinkedIn's limit. *Pass:* every field is present with a length/limit figure.
- **FR8.2** A field over its limit is flagged, never cut silently. *Pass:* an over-long headline shows a flag and its full text.
- **FR8.3** The checklist lists what changed since the last publish, and the manual items: photo, banner, GitHub pinned repositories. *Pass:* after a change to the role, the checklist names that change.
- **FR8.4** "Last publish" is a committed snapshot of the fields as last pasted. Oskari updates it by marking the checklist as published. On the first run there is no snapshot, so every field is listed as new. *Pass:* with no snapshot, every field shows as new; after marking published, an unchanged build lists no changes.

  *Note (2026-12-20, U8 Functional Design Q3 A):* in FR8.1, "the build writes" is refined to mean the check command. `bun run linkedin` writes the committed `out/linkedin.md`, and `bun run linkedin:check`, inside `bun run check` (locally and in GitHub Actions on every push), fails when that file is out of date. The site build on the host does not write it. The FR8.1 to FR8.4 pass criteria are unchanged. See `construction/u8-linkedin-checklist/functional-design/rules.md` BR7.3.

### FR9 Consistency check (before launch)
- **FR9.1** A check confirms all of these across the site, the GitHub profile and the LinkedIn checklist (Q3, Q2):
  1. the identity line and current role match;
  2. experience and education entries match;
  3. every claim links to its proof;
  4. the three link to each other;
  5. the latest build has no outstanding warning about an untraceable number (FR2.3) or about too few receipts (FR3.4).

  *Pass:* the check reports pass or fail for each of the five items, and launch waits for all five to pass.
- **FR9.2** The check is a command Oskari runs before launch:
  - **Automatic:** items 1-3 and 5, for the site and the generated GitHub README; item 4 for the site's own links to GitHub and LinkedIn.
  - **Manual:** the LinkedIn parts of items 1-4, which cannot be read by machine. Each is shown as a "confirm by hand" line for Oskari to tick against the pasted LinkedIn profile.

  *Pass:* the command prints a result for each item, with manual items marked as such, and it exits with a failure while any automatic item fails.

### FR10 Navigation and errors
- **FR10.1 (rev 2)** Every page has the same header with Home, Guides, Work and About, and a footer with email, GitHub and LinkedIn. *Pass:* all pages share them.
- **FR10.2** On phones, the menu opens to the same four links in the same order and is usable by keyboard (covers wireframe R-05). *Pass:* the menu opens, closes and is reachable by keyboard.
- **FR10.3 (rev 2)** An unknown address shows a plain "page not found" with links to Home and Guides. *Pass:* a made-up path shows it.

## Non-functional requirements

| ID | Requirement | Pass condition |
|---|---|---|
| NFR1 | Performance (Q5) | Every page scores at least 90 for performance in Lighthouse's mobile test |
| NFR2 | Accessibility, basic good practice (rough-mockups Q6) | One h1 per page, landmarks, skip link, visible keyboard focus, alt text on images; status never by colour alone; every diagram has a text version (rev 2) |
| NFR3 | Reduced motion | No animation plays when the reader's system asks for reduced motion. Any motion that lasts more than 5 seconds has a visible pause control (rev 3) |
| NFR4 | Phone and desktop equal (rough-mockups Q5) | Every page readable and usable at 375 px and at 1280 px wide with no sideways scroll, diagrams included (rev 2) |
| NFR5 | Secrets (project rule) | No token or secret in the repo; the GitHub token lives in a repository secret and is limited to the profile repository and profile fields |
| NFR6 | Privacy | No tracking, analytics or cookies; no location; email only in the parenthesis form |
| NFR7 | Content safety (C-01 to C-04) | Before launch, Oskari's review finds no unpublished thesis detail, no Smartly internals, no client identity |
| NFR8 | Private repo data | No private repository content is published except reviewed aggregates and excerpts that are committed to this repo |
| NFR9 | Cost | Running cost stays at the domain plus a small monthly amount (feasibility Q5) |
| NFR10 | Checks | One command runs type check, lint, tests and build; it passes locally before `main` and runs in GitHub Actions on every push (team practice) |
| NFR11 | Data readability | A change to the brand data or receipts format updates existing files in the same commit and drops no field or record (team practice) |
| NFR12 | Not a template look | No stock template, gradient hero or glassmorphism; checked in Refined Mockups |
| NFR13 (rev 2) | Honest teaching | The guides describe the method in Oskari's own terms. They name no vendor product as "the" way, and every claim about this build is backed by the record (C-06) | Oskari's content review before launch; FR5.4's trace check |

- **Note on NFR5 from Construction, U7 (2026-12-19):** the GitHub token is now a secret of the `profile` GitHub Environment, whose deployment branches are limited to `main`, not a repository secret. This is a stricter refinement of "repository secret": only the publish job on `main` can receive it (U7 Functional Design, review fix 8; U7 NFR5.12).

## Constraints

- Static site, built from this repo, hosted on Vercel's free tier on Oskari's own domain. The domain is chosen in Operation.
- LinkedIn has no API for personal profiles, so it stays a manual checklist.
- Chess Coach is private and runs locally. Its case study, after launch, uses media and reviewed exports only.
- Content rules C-01 to C-06 (`constraint-register.md`).
- One person builds and reviews. Test-after, with an 80% floor on new TypeScript code.

## Assumptions

- The brand repo is public at launch, so the record files can be linked (Q1). Anything in the repo is therefore public, which is why NFR8 applies to every committed file.
- The obfuscated email form reduces scraping but cannot stop it. This is accepted (Q6).
- The LinkedIn photo is available as a file Oskari can add to the repo.
- (rev 2) Two guides and three notes replace revision 1's four notes. The three notes are revision 1's Q7 topics A to C, and the site-build note (Q7 D) becomes the Work page. Launch waits for all five. This supersedes the scope document's "2-3 notes", as revision 1 already did for four.
- The manager does not review the Smartly section. Oskari reviews all content himself (intent Q9). This supersedes the design brief's line.
- (rev 2) This build already works as an agent graph: an orchestrating session runs each step, hands review passes to reviewer subagents and code to a developer subagent, and all of them read the same saved record. The committed record names the reviewers in the review files and the developer in the code summaries. That is enough for FR2.8; the design confirms which files say what.
- (rev 2) The skeleton and brand data Units stay as built. The receipts design gains FR2.8. The notes and site pages Units change the most.

## Out of scope

- Content-management system, analytics, comments, and Chess Coach running in the browser.
- "Ask my agent" (version 1.1).
- The Chess Coach case study (after launch).
- Changes to the old site.
- Automatic profile updates on every push (Q4).
- (rev 3) A live agent demo: the graph replays the recorded build, and no agent runs on the site. (Animated and interactive diagrams moved into scope with FR4.6.)

## Open questions

- Domain name and registrar: decided in Operation.
- How the receipts step reduces records into counts, and which records count as a "decision" or "review finding": decided in design stages, then written down and tested per FR2.6.
- How the GitHub profile run is triggered (manual Actions run or local command): decided in design (FR7.3).
- Whether the old site should point to the new one: revisit at launch.
- (rev 2) Exactly which record files show each agent and each piece of shared context (FR2.8): decided in the receipts design.

### Note from Construction, U5 functional design (2026-12-18)

The approved refined mockups replaced the "Home" link and the phone menu:
- **FR10.1** now reads "the name links Home".
- **FR10.2** now reads "Guides, Work and About links are always visible and usable by keyboard at 375 px with 44 px touch targets". U5's automatic accessibility check (BR6.1) checks it.

The original wording above is kept as history.

### Note from Construction, U6 functional design (2026-12-20)

Oskari chose no script for the diagrams (U6 functional design Q1 A, message 16998b25):
- **FR4.5** now reads "Every diagram and chart is drawn at build time as SVG from the receipts, and has a text version beside it (a list or table with the same data). Motion is done in CSS. The site ships no script." Its pass is unchanged: with scripts off (and now always), every diagram, its replay and every link work, and each diagram has a text version with equal values.
- **FR4.6** pass item "pause works with and without the script" now reads "pause works with CSS alone". The replay runs once and rests in its final lit state, with a Replay control that plays it again (Q5 A).
- **"Steps approved by Oskari"** under the live graph counts loops whose exit is `approved`, read through the receipts' existing `loopExits.approved` count (Q6 A; U6 review fix R-07: no new export field), so it equals the gold exits on the graph.

The original wording above is kept as history.

### Note from Deployment Execution, Home redesign (2026-12-28)

Oskari asked for a stronger first impression and allowed a script (message f9769909), and approved the design in `docs/superpowers/specs/2026-12-28-home-loop-story-design.md` (message 2afc2b26):
- **FR4.5** now reads "Every diagram and chart is drawn at build time as SVG from the receipts, and has a text version beside it. One script from the site's own address, on Home and Work only, draws the thread of loops in 3D and lets a reader explore it." Its pass is unchanged: with scripts off, every diagram and every link still works.
- **FR4.6** now reads "Home and Work show the build as one thread, with one curl for each recorded check. Home follows one real step from draft to pass as the reader scrolls, then shows the whole build." *Pass:* the curls, checks and approvals drawn equal the totals listed on the page; a check that found problems is red until a later check of the same step passes, and stays red when none did; the thread can be explored by mouse, touch and keyboard; with reduced motion nothing moves by itself; Pause stops the turning.
- The rings, their replay, the legend, and the Pause and Replay controls of rev 5 are gone.
- **"Steps approved by Oskari"** is now "results approved by Oskari" (`loopTotals.resultsApproved`, a new count in the export), and the gold marks show the same steps: those that ended with Oskari's recorded approval at a gate or a checkpoint. Before, it counted `loopExits.approved`, which took in 8 approvals of a plan and left out two results approved after a last check that found problems.

The original wording above is kept as history.

### Note from Deployment Execution, Work page redesign (2026-12-29)

Oskari was not happy with the Work page (message 30e7f65b) and approved the design in `docs/superpowers/specs/2026-12-29-work-scene-design.md` (message 28fd3b27):
- **FR4** is now met by two pages. The **Work page** (`/work/`) shows the build as a ring with its agents inside. It replays the steps in order, and a reader can pick any loop and read each check, its reviewer, one whole finding where it fits, a link to each review, and how the loop ended. Below it, Oskari says how they think about building with agents (`src/data/research.yaml`). The **Full record** (`/record/`) holds everything the Work page had before: the agent graph (FR4.3), the totals chart (FR4.4), the loops, the timeline and every finding. It is not in the main menu; Work, Home and the guides link to it.
- **FR4.5** now reads "One script each on Home and Work, from the site's own address". Its pass is unchanged: with scripts off, Work shows a still ring, the totals and a list of every loop.
- **FR4.6** still holds for both pages: the curls, checks and approvals drawn equal the totals listed on the page. An agent lights up only for a step the record says it worked on, and Oskari's strand appears only for a result they approved.
- **FR5.5** now reads "The guides and the Full record page link to each other", with the same two sections, `#agent-graph` and `#loop`.
- Other projects are no longer listed on the site. They stay in the brand data.

The original wording above is kept as history.

### Note from Deployment Execution, restyle of the reading pages (2026-12-29)

Oskari asked for Guides, the notes, About and the full record to match Home and Work (message fb85d9cb) and approved the design in `docs/superpowers/specs/2026-12-29-reading-pages-design.md` (message 5bf2d3fc):

- **Colours:** the whole site is always dark. It no longer follows the visitor's system setting. Printing stays dark text on white, and both sets are checked for contrast (NFR2.4).
- **Scripts:** the Guides page, each guide and About load one small script each, inside the same limit for all scripts together. Every fact they show is on the page without them.
- **About** still holds the bio, At Smartly, experience, education and contact details. The bio is now the page's main heading and the contact line stands beside the photo.
- **The note** "Agent workflows I tried" is now "Choosing an agent workflow", with its own address.

### Note from Deployment Execution, Oskari's texts for Home and About (2026-12-29)

Oskari approved the texts now in `src/data/brand.yaml` (message 8378e648):

- About ends with one line about life outside work (`profile.outsideWork`, optional).
- The brand data no longer lists other projects, because no page shows them. This replaces "They stay in the brand data" above.
- The thesis is a case study of code review during AI tool adoption (message d4878099).

### Note from Deployment Execution, guides and notes (2026-12-29)

Oskari approved the texts of the guides and notes (message f04a8032):

- **FR5.1:** launch needs two guides and two notes, not three. Oskari holds the thesis note until the paper is out in early 2027 (message 963fa65e). It is then called "Case study of code review during AI tool adoption". The launch check now asks for two notes.
- **Loops guide:** its example is `construction/u3-receipts/functional-design#1`, the step Home tells, because it shows problems being found and fixed.
- **FR5.4:** the worked step must end on a check that passed. It no longer needs a recorded approval, because no step in the record has a failed check, then a passed one, and then a recorded approval of the result. The two steps with a failed check and an approved result had fixes that were not checked again. The guide says in words, and the generated line shows, that Oskari did not approve this one. A step whose last fixes were not checked is still refused.

### Note from Deployment Execution, texts and photo (2026-12-29)

Oskari asked for these changes (messages b9367340 and 29d6a6cd):

- "At Smartly.io" makes one point, about Oskari's own team. The company is written as Smartly.io everywhere.
- The LinkedIn About text no longer mentions the thesis.
- Education names the master's programme, Software Engineering, and the minor, Machine Learning, Data Science and Artificial Intelligence (message dc43e915). The bachelor's programme is Computer Science (message 5e0c3d73), with a minor in Industrial Engineering and Management (message 567da1ed).
- The photo has no background. It is a WebP file, because a JPEG cannot be transparent, and the metadata check now covers WebP too.
- The "Scaling to team" claim links to the experience list on About.

### Note from Deployment Execution, openings, line and wording (2026-12-30)

Oskari asked for these changes (messages 001a9f45 and ebe1633d):

- The line beside the texts on About and Work keeps its end near the middle of a phone screen, and glides after a flick.
- Home opens with one move in from the whole thread. Work opens with the ring already lit, and the agents grow inside it. Both fade from the still picture to the moving one.
- The graphs, their captions and the approval lines say "a human" in place of Oskari's name. Review texts quoted from the record keep the name.
