# Refined mockups

Builds on: `ideation/rough-mockups/wireframes.md`, `ideation/rough-mockups/user-flow.md`, `inception/requirements-analysis/requirements.md` (FR and NFR IDs below), `inception/practices-discovery/team-practices.md`. Answers: `refined-mockups-questions.md` Q1-Q6, and Q7-Q11 for revision 2. This plan has no user stories, so each screen is traced to requirement IDs.

Mid fidelity: layout, type, spacing and colour roles are fixed here. Exact colour values and the font are chosen in `design-system-mapping.md`. Text in quotes is placeholder wording; numbers are placeholders, not real counts.

## Revision 2 (2026-12-16)

The site is now instructional (requirements revision 2): it teaches agent graphs and loops and uses this build as the worked example. The changes are:
- the header links;
- the method overview on Home;
- the agent graph, loop and loop chart on Work;
- the Guides page, which replaces Notes;
- the diagram components and their states.

Everything else stands. Sections changed here say "(rev 2)".

## Revision 5 (2026-12-16): loops of loops (replaces the revision 4 loop shape)

Oskari shaped this through prototypes v4 to v7, then said "Yes, move on" (message 243fd47b). The reference is `prototype/high-trust-loops.html` (v7), with the two changes below. Revision 5 overrides revision 4's four-station ring, its red sparks and its findings counts beside the rings. Kept from revision 4: the control-room look, the orchestrator and Oskari nodes, the chain in build order, the counter, the pause button and scrubber, the list of every loop, the timing rules and the reduced-motion rules.

**One loop (one ring).** Three dots sit on the ring, each with a word label:

```
            verify ●  ──────────▶  (passes: out along the chain to the next ring)
           ╱        ╲
      fix ●          ● problem found
           ╲________╱
```

- **Verify:** a reviewer agent checks the work. If the check passes, the pulse leaves the ring.
- **Problem found:** the dot turns red, and the counter names the reviewer and how many findings it raised.
- **Fix:** an agent fixes the findings. The red goes out and the pulse returns to "verify".
- A lap count (×2, ×3) sits inside the ring.
- Red is used only on "problem found", at the moment a check fails. There is no red glow and there are no sparks.

**Oskari's approval travels to the loop.** At a step Oskari approved, a gold pulse leaves the "OSKARI · REVIEWS" node, reaches the passed ring and carries it on to the next ring. Where Oskari asked for changes, a gold dashed lap goes round again, starting from "fix", labelled "Oskari's changes".

**Honest exits.** If the last review failed and the record shows the fix but no further review, the ring leaves on a dashed chain marked "not checked again". The current step, which is waiting, shows its open lap.

**The legend: one loop, zoomed in.** Under the graph, at about 520 px wide, sits one large ring with the three labelled dots. Beside it are the words "agent writes" for the first draft, "reviewer agent" on "verify", and "Oskari reviews → next loop" on the exit. It plays a generic loop, not real data:
1. The agent writes.
2. Verify fails with 3 problems.
3. The agent fixes them.
4. Verify passes.
5. Oskari's approval arrives, and the work goes on to the next loop.

A caption line narrates each beat. Next to the zoomed loop, four short notes cover reading the main graph: one ring is one step, what fail and pass look like, Oskari's review, and the ×N lap count with the dashed exit. Under reduced motion it is a still, fully labelled diagram with the whole sequence in one caption.

**Timing.**
- Each beat (verify, problem found, fix, exit) takes 0.5 to 0.8 s.
- The whole replay fits in 60 s at most. If the record grows, the beats shorten evenly, but never below 0.4 s.

**Numbers under the graph.** See "Revision 5 review fixes" below for the record field behind each one.

### Revision 5 review fixes (iteration 1, NOT-READY: 3 Major, 3 Minor)

**What backs each part (M1, restoring revision 4's rule for the new shape).** Nothing lights without its file, and the list under the graph links each one.

| Part | Lights when | Backed by and links to |
|---|---|---|
| Verify, lap N | always, for each review file | review file N |
| Problem found, lap N | review N's Verdict line is NOT-READY | review file N |
| Fix, after a failed lap N | review N+1 exists, or the step diary records the fixes for review N | review file N+1, or the diary entry |
| Fix, with neither | never lit: drawn dim with the label "fix not recorded" | review file N |
| Gold "Oskari's changes" lap before lap N+1 | the audit record shows Oskari's Request Changes for this step between review N and N+1 | that audit entry (shown through the receipts) |
| Unexplained extra lap | lap N+1 exists with no failed review N and no recorded Request Changes | drawn grey, labelled "reworked" |

**How each exit looks (M1).**

| Exit | Look | Counter wording |
|---|---|---|
| approved | gold pulse from the Oskari node to the ring, then on along the chain | "passed · Oskari approves · next loop" |
| no-gate | grey pulse along the chain, no gold | "passed · moves on by itself (Oskari's setting for this step)" |
| reopened | grey, with a small "reopened" tag on the ring | "approved earlier · reopened when the direction changed" |
| waiting | the pulse stops on the ring; the Oskari node outline pulses once | "waiting for Oskari's review" |
| not-checked-again | dashed chain, labelled | "fixed · not checked again" |

**Numbers under the graph, each from a record field (M2).**
- **loops:** steps with at least one review file.
- **checks by reviewer agents:** review files.
- **checks that failed:** reviews with Verdict NOT-READY.
- **findings fixed and checked again:** findings of failed reviews that have a later review.
- **findings fixed, not checked again:** findings fixed according to the step diary but with no later review. This number is shown only when it is above 0.
- **steps approved by Oskari:** steps marked done in the state file whose stage has a gate.

The single "findings fixed" total is removed.

**Gold rule (M3).** Gold means a recorded decision by Oskari: an approval, which needs the step marked done, or a Request Changes, which needs an audit entry. A32 is amended to match.

**Timing (m1).** A beat lasts 0.4 to 0.8 s. With today's record the replay is about 50 s at 0.6 s a beat. If the record grows past 60 s at the 0.4 s floor, the replay shows the most recent 60 s of steps, and the earlier rings start already completed and lit. The cap always wins, and the readable floor is never broken.

**Legend (m3).** Two lines are added under the zoomed-in loop: a grey exit means "moves on by itself", and a stopped pulse means "waiting for Oskari". The zoomed loop has no pause of its own: the graph's single pause checkbox stops both.

**Reduced motion, revision 5 (m4).** The still state shows:
- each ring with its lap count;
- the "problem found" dot outlined red on any ring with a failed review;
- each exit in its look from the table above;
- the legend loop fully labelled.

Nothing moves.

## Revision 4 (2026-12-16): high-trust loops (shape superseded by revision 5)

Oskari saw the revision 3 prototype and said: "I'm not seeing loops! I want high trust loops!" He then approved a second prototype, `prototype/high-trust-loops.html`, which is built from the real record ("Yes, design it this way", message 501dbc89). Revision 4 replaces revision 3's run-per-node net with that loop chain. The control-room look (Q15 A), the script (Q14 A) and the replay idea (Q13 A) stay. The details are in "Home hero: the live loop graph (rev 4)" at the end of this file.

## Revision 3 (2026-12-16): the live graph (Q12-Q15 A, shape superseded by revision 4)

Oskari asked for a graph that looks like a neural net or a chain of command, with visible motion, and a UI that makes a recruiter say "wow". Revision 3 overrides earlier sections where they conflict:

1. **Look (Q15 A).** The homepage is a dark "control room": near-black background, one bright signal colour, mono labels, and a soft glow on active nodes only. The guides, notes and About keep the calm reading look and follow the reader's light or dark setting. This replaces Q1 D and Q2 B for the homepage only.
2. **The graph is the hero (Q12 A).** It sits right under the one-line intro, across the full width. The two small method cards from revision 2 move below it.
3. **Motion (Q13 A).** CSS replays the real build. With reduced motion requested, the graph shows its final, fully lit state.
4. **Script (Q14 A).** One small self-hosted script adds interaction. Without it nothing breaks. This replaces "no client-side JavaScript".

## Visual direction (Q1 D, Q2 B, Q3 B)

- **Reading text:** one self-hosted sans-serif. Headings use the same family in a heavier weight, so the page has one voice.
- **Proof as data:** counts, dates, stage names and receipt labels use the system monospace font. A reader can tell at a glance which parts are measured.
- **Colour:** near-black on off-white, or off-white on near-black in dark mode, following the reader's system. One accent colour is used only for links and focus. No gradients, glass effects, stock photos or illustrations (NFR12).
- **Diagrams (rev 2):** line drawings only, built as static SVG at build time. They use the text colour, a muted line colour and the accent for links, never colour alone for meaning: each node has a text label and each line a written direction. Labels use the mono font, like the other measured things. Every diagram has a text version beside it (FR4.5, NFR2).
- **Layout:** one text column, at most about 68 characters wide. Receipts sit in a two-column grid on wide screens and one column on phones.

## Header and footer (FR10.1, FR10.2, Q5 B; rev 2)

```
Wide (640 px and over): one row
+-----------------------------------------------------------+
| Oskari Kaipainen                   Guides   Work   About  |
+-----------------------------------------------------------+

Phone (under 640 px): name on the first line, links on the second
+---------------------------+
| Oskari Kaipainen          |
| Guides   Work   About     |
+---------------------------+
...
+-----------------------------------------------------------+
| oskari.kaipainen(at)hotmail.com · GitHub · LinkedIn       |
+-----------------------------------------------------------+
```

- The name links to Home, so the nav shows only Guides, Work and About (FR10.1 rev 2). All four links stay visible on every screen; there is no menu button and no JavaScript (Q5 B).
- The current page's link is underlined and marked as the current page for screen readers.
- **Requirement note:** FR10.2 described an opening phone menu. With the links always visible it has nothing to test, so it should be reworded to "the four links are visible and usable by keyboard at 375 px". This is recorded as a deviation and goes back to requirements at the next touch.

## Home (FR3.1-FR3.5, FR2.5; rev 2, Q10 A)

```
Desktop (1280 px)
+-----------------------------------------------------------+
| header                                                    |
+-----------------------------------------------------------+
|                                                           |
|  "I build software with agent graphs and review loops,    |  h1, large, sans; wording from brand data,
|   and the record shows how."                              |  approved by Oskari (FR3.1)
|                                                           |
|  +-------------------------+  +-------------------------+ |  method overview (FR3.5)
|  | AGENT GRAPH         mono|  | LOOP                mono| |
|  |   [orchestrator]        |  |   Draft -> Review       | |  small diagrams, SVG
|  |   /    |     \          |  |     ^         |         | |
|  | [rev] [rev] [dev]       |  |     +- Decide <-+       | |
|  |   \    |     /          |  |                         | |
|  |   [shared context]      |  |                         | |
|  | One sentence.           |  | One sentence.           | |
|  | Read the guide ->       |  | Read the guide ->       | |
|  | See it in this build -> |  | See it in this build -> | |
|  +-------------------------+  +-------------------------+ |
|                                                           |
|  h2 The proof                                             |  claims follow as evidence
|  +-------------------------+  +-------------------------+ |
|  | OWNERSHIP           mono|  | TRUST               mono| |  h2 label, mono caps
|  | I ship whole things.    |  | Reviews find problems   | |  claim, sans bold
|  | This site went from     |  | early, and each is      | |  summary, 2 sentences
|  | idea to launch ...      |  | settled on the record.  | |
|  | 22 stages · 40 decisions|  | 40 findings · 26 settled| |  counts, mono, each a link
|  | See the record ->       |  | See the record ->       | |
|  +-------------------------+  +-------------------------+ |
|  +-------------------------+  +-------------------------+ |
|  | APPLIED AI              |  | SCALING TO TEAM         | |  summary-only receipts:
|  | claim + summary         |  | claim + summary         | |  no counts row
|  | See the notes ->        |  | See "At Smartly" ->     | |
|  +-------------------------+  +-------------------------+ |
|                                                           |
|  Latest guides and notes                                  |  h2 (FR3.3 rev 2)
|  2026-12-20  Title of the newest note                     |  date mono, title link
|  2026-12-18  Title                                        |
|  2026-12-15  Title                                        |
+-----------------------------------------------------------+
| footer                                                    |
+-----------------------------------------------------------+
```

```
Phone (375 px)
+---------------------------+
| Oskari Kaipainen          |
| Guides  Work  About       |
+---------------------------+
| I build software with     |
| agent graphs and ...      |
+---------------------------+
| AGENT GRAPH (diagram)     |
| sentence, two links       |
+---------------------------+
| LOOP (diagram)            |
| sentence, two links       |
+---------------------------+
| The proof                 |
| OWNERSHIP                 |
| claim / summary           |
| 22 stages · 40 decisions  |
| See the record ->         |
+---------------------------+
| TRUST ...                 |
| APPLIED AI ...            |
| SCALING TO TEAM ...       |
+---------------------------+
| Latest guides and notes   |
+---------------------------+
| footer                    |
+---------------------------+
```

- **Method overview (rev 2):** the two diagrams are small versions of the Work page diagrams, drawn from the same data. "Read the guide" goes to the guide. "See it in this build" goes to `/work#agent-graph` or `/work#loop` (FR5.5). On phones they stack, the agent graph first.
- **Receipt order:** Ownership, Trust, Applied AI, Scaling to team. The two counted receipts come first, so the first screen shows proof (the recruiter's 30-second path).
- **Receipt states (FR2.5):** counted shows the counts row; summary-only has no counts row and no empty space for one; missing leaves the card out and the grid closes up.
- **Link wording:** the link names where it goes: "See the record", "See the notes", "See 'At Smartly'".
- **Finding counts (Trust, corrected in rev 2):** a review finding is either settled (its review marks it resolved or fixed) or raised (it is not marked so in the record). The receipts design settled this rule against the real record files. The card shows the total. A settled count appears on the Work page, never as "0 settled" on the card. The counting rule is written down and tested per FR2.6.

## Work (FR4.1-FR4.5, Q4 B; rev 2, Q7 A, Q9 A)

```
+-----------------------------------------------------------+
| h1 Work                                                   |
| h2 How this site was built                                |
| Short story: three paragraphs, sans.                      |
|                                                           |
| h2 Agent graph  (#agent-graph)                 (FR4.3)    |
|            [ ORCHESTRATOR · this session ]                |  layer 1; links to state file
|           /             |               \               |  arrows labelled "directs"
| [ REVIEWER · arch ] [ REVIEWER · product ] [ DEVELOPER ]  |  layer 2; each with "worked N"
|      worked 18          worked 5          worked 3        |  mono; each links to a record file
|           \             |               /               |  arrows labelled "reads, writes"
| [ SHARED CONTEXT: state file · step diaries · rules ·   ] |  layer 3; each item a link
| [                 earlier outputs                       ] |
| Text version: a table, one row per agent: role, times   |  always visible
| worked, record link. Then one row per context file.      |
| How this works in general: Agent graphs guide ->          |  back link (FR5.5)
|                                                           |
| h2 Loop  (#loop)                               (FR4.4)    |
| Running totals across the build:                          |
|   decisions  ___/-----/----                               |  line chart, SVG, 3 lines,
|   raised     __/---/------                                |  each line labelled at its end
|   settled    _/--/----                                    |  (no colour-only legend)
|   |IDEATION|INCEPTION| CONSTRUCTION |                     |  light phase bands
| Table: step · decisions · raised · settled (totals)       |  same numbers as the chart
| Approvals: shown on each step where the record has them.  |  honest line (FR2.7)
| After the skeleton, Oskari let Construction continue      |
| automatically, so those steps show "approval not in       |
| record".                                                  |
| How this works in general: Loops guide ->                 |
|                                                           |
| h2 Timeline  (#timeline)                                  |
| h3 IDEATION                    6 stages · 18 decisions    |  phase row, mono counts
|  > Intent Capture   Settled who the site is for.          |  closed step: one line
|  v Rough Mockups    Four pages; claims carry receipts.    |  open step:
|      Review found 7 · 2 settled, 5 raised                 |
|      R-01 Home receipts had no evidence at launch  settled|
|      ...                                                  |
|      Record: ideation/rough-mockups/ ->                   |
| h3 INCEPTION                   ...                        |
| h3 CONSTRUCTION                ...                        |
| h3 OPERATION                   ...                        |
|                                                           |
| h2 Review findings  (#findings)                           |  always visible
| 40 findings · 26 settled · 14 raised           mono       |
| R-01 Rough Mockups  Home receipts had no evidence  settled|
| R-02 ...                                                  |
|   each row links to its stage's record                    |
|                                                           |
| h2 Also                                                   |
| Chess Prep: one line. ->                                  |
| lichess-move-db: one line. ->                             |
+-----------------------------------------------------------+
```

- **Order (rev 2):** agent graph, loop, then the timeline. A reader who came from a guide lands on its section, and the timeline below gives the detail.
- **Agent graph (Q7 A):** three layers so it stacks at 375 px. On phones layer 2 becomes a column, and the arrows become short down-arrows with their labels. Counts come from the receipts (FR2.8). An agent the record does not name is not drawn.
- **Loop chart (Q9 A):** the x axis is the step order, labelled by phase only, so it never crowds. The y axis has 3 to 4 round-number ticks. Each line is labelled at its right end, and the three lines differ in dash pattern as well as shade. The table holds every value, so nothing is only in the chart.
- Each step is a native disclosure (`details`/`summary`): closed by default, opens without JavaScript, and the browser's find-in-page still reaches closed text.
- **Link targets (FR3.2):** Ownership's "See the record" lands at the timeline's top (`#timeline`). Trust's lands on the "Review findings" section (`#findings`), which is always visible, so it needs no step to be opened and no JavaScript. *Pass:* each link's target id exists on the Work page, and the findings section is visible without any interaction.
- On phones, the counts move under the phase name instead of to its right.

## Guides page, guide and note (FR5.1-FR5.5; rev 2, Q11 A)

```
GUIDES PAGE                               ONE GUIDE
+------------------------------------+    +------------------------------------+
| h1 Guides                          |    | <- All guides                      |
| +--------------------------------+ |    | h1 Agent graphs                    |
| | [small graph]  h2 Agent graphs | |    | 2026-12-20                  mono   |
| |   One-line summary. ->         | |    | The idea in plain terms (no AI-DLC |
| +--------------------------------+ |    | words, FR5.4).                     |
| +--------------------------------+ |    | The diagram, general version       |
| | [small loop]   h2 Loops        | |    | h2 In this build                   |
| |   One-line summary. ->         | |    | Real subagents, counts and links;  |
| +--------------------------------+ |    | terms explained where first used.  |
| h2 Notes                           |    | See it on the Work page ->         |
| 2026-12-18  Title                  |    | h2 Sources and credits             |
|             One-line gist.         |    +------------------------------------+
| ...                                |
+------------------------------------+
```

- The guides come first, then the notes newest first (FR5.3). A note page is the same layout as a guide without "In this build".
- The general diagram in a guide uses the same component as the Work page, with labelled roles in place of counts.

The revision 1 note layout below still applies to notes:

```
LIST (now the Notes part of Guides)      SINGLE NOTE
+------------------------------------+    +------------------------------------+
| h2 Notes                           |    | <- All guides                      |
|                                    |    | h1 Note title                      |
| 2026-12-20  Title                  |    | 2026-12-20                  mono   |
|             One-line gist.         |    | Body text, sans, 68 ch column.     |
| 2026-12-18  Title                  |    | h2 sections                        |
|             One-line gist.         |    | Code and quotes set apart.         |
| ...                                |    | h2 Sources and credits             |
+------------------------------------+    | - source talk, linked (C-02)       |
                                          +------------------------------------+
```

- "All guides" sits at the top as well as at the end, so a reader who arrived from the homepage can go back without scrolling.
- Sources and credits are always present on a note. If a note has none, the build warns, because FR5.2 requires them.
- No reading time is shown; FR5.2 asks for title, date, body and sources only.
- **Code blocks and quotes (NFR4):** a code block never makes the page scroll sideways. Long lines scroll inside the block itself. The block can take keyboard focus (`tabindex="0"`) and is labelled "Code example" so a keyboard user can scroll it. Quotes and inline code wrap. *Pass:* at 320 px and 375 px, a note with an 120-character code line has no page-level sideways scroll.

## About (FR6.1-FR6.4)

```
+-----------------------------------------------------------+
| h1 About                                                  |
| +--------+  Two-sentence intro, sans.                     |
| | photo  |                                                |  square photo, 160 px,
| +--------+                                                |  stacks above on phones
| h2 At Smartly          own practice and lessons (C-04)    |
| h2 Experience                                             |
|   2024-now   Smartly          role · one line      mono   |
|   2022-2024  Bonwal Oy        role · one line             |
|   ...        Aalto course assistant                       |
|   ...        Software Project 3, Scrum Master (C-03)      |
| h2 Education                                              |
|   MSc ... · BSc ...                                       |
| h2 Contact                                                |
|   oskari.kaipainen(at)hotmail.com · GitHub · LinkedIn     |
+-----------------------------------------------------------+
```

- The email is plain text in the parenthesis form and is not a `mailto:` link, so the page source holds no `@` form of the address (FR6.3).
- The photo has alt text, "Oskari Kaipainen". Its metadata is stripped before commit (FR6.4).
- The dates in the experience list are placeholders; the real ones come from the brand data file.

## Page not found (FR10.3)

```
+-----------------------------------------------------------+
| header                                                    |
| h1 Page not found                                         |
| "There is nothing at this address."                       |
| Go to Home · Read the guides                              |
| footer                                                    |
+-----------------------------------------------------------+
```

## Off-site outputs

The GitHub profile README keeps the layout in `wireframes.md`; its content follows FR7. It is plain Markdown, so the visual direction does not apply.

The LinkedIn checklist is a Markdown file, `out/linkedin.md`, written by the build (FR8):

```
# LinkedIn update
Built from brand data at <commit>. Last marked published: <date> | never

## What changed since the last publish
- Headline: changed
- Experience / Smartly: changed
  (or "Nothing changed"; on the first run every field is listed as new)

## Fields
### [ ] Headline   87 / 220
<text in a fenced block, ready to copy>

### [ ] About   1,240 / 2,600
<text>

### [ ] Experience: Smartly   410 / 2,000
<text>
... one section per role, same order as About

### [ ] Featured
- site link, chosen notes

## By hand
- [ ] Photo   - [ ] Banner   - [ ] GitHub pinned repositories
```

A field over its limit shows `OVER LIMIT by N` next to the length and keeps its full text (FR8.2).

## Not a template look (NFR12)

Checked against these mockups: there is no stock template, gradient hero, glassmorphism, stock photography, illustration or icon set. There is one accent colour, used only for links and focus. Result: passes at mockup level. It is checked again on the built pages in Build and Test.

## Screen states

| State | Where | What the reader sees |
|---|---|---|
| Counted receipt | Home | Summary, counts row, link |
| Summary-only receipt | Home | Summary and link; no counts row |
| Missing receipt | Home | The card is left out; the grid closes up; the build warns (FR2.3, FR3.4) |
| Diagram with no data | Home, Work, guide | If the receipts lack the agent or loop data, the diagram and its text version are left out and the build warns (C-06) |
| Agent not in the record | Agent graph | Not drawn (FR2.8) |
| Fewer than three guides and notes | Home "Latest guides and notes" | Shows those that exist; with none, the section is left out |
| Long title | Notes, timeline steps | Wraps; never truncated |
| Narrow screen | Diagrams | Agent graph stacks to a column; loop chart keeps its width at 343 px and labels stay readable at 14 px |
| Closed and open step | Work timeline | Closed: one line. Open: findings and record link |
| Unknown address | Any | Page not found (FR10.3) |
| Dark mode | All pages | The same layout with dark colour roles (Q2 B) |

There are no loading states: every page is static.

## Review fixes (rev 2, iteration 1)

The first review of revision 2 was NOT-READY: 3 High, 8 Medium and 4 Low findings. Each fix below is marked with the finding it answers.

**Per-step loop and agent data has a screen (H1).** Every timeline step shows one mono line under its name when it is open:

```
v Requirements Analysis    Twelve answers; site made instructional.
    Loop: 12 decisions · 2 reviews · 7 findings (7 settled) · approved by Oskari
    Agents: lead product · reviewer product-lead (2 passes)
    Record: inception/requirements-analysis/ ->
```

- **Approval:** shown as one of "approved by Oskari", which links to the state file's line, or "approval not in record" (FR2.7).
- **Agents:** only the agents the record names for that step (FR2.8).
- **Loop table:** has the same per-step columns as the timeline line: step, decisions, reviews, findings raised, findings settled, approval. The chart still draws the running totals.

**No links inside images (H2).**
- The SVG drawings are decorative: `aria-hidden="true"`, with no links inside.
- The meaning and every link live in the always-visible text version. In the full AgentGraph that is a list of nodes, each a normal link.
- The visible node boxes are labels only. Clicking a node does nothing, so there are no hidden Tab stops.
- The `figure` has a `figcaption` that summarises the diagram in one sentence.
- Accessibility item A23 changes to match: the SVG is hidden from assistive technology, the figure has a caption, and the text version is present.

**Lines show only what the record shows (H3).** The agent graph draws two kinds of line, both labelled:
- "directs", from the orchestrator to each subagent, backed by the review files and code summaries that name them;
- "writes", from the orchestrator to the shared context, backed by the state file and step diaries, which the orchestrator keeps.

Reviewers and the developer get one labelled line each, "reads": to the step's outputs for reviewers, and to the approved plan for the developer. Each is backed by the review file's "under review" list or the code summary's "Builds on" line. No line says a subagent writes shared context. The text version lists every line as "<from> <verb> <to>, source: <record link>".

**Not reviewed is different from no findings (M1).** A step without a review file reads "not reviewed". A step whose review found nothing reads "reviewed · 0 findings".

**One set of outcome words (M2).**
- Everywhere: "settled" (the review marks it resolved or fixed) and "raised" (the record does not mark it settled).
- The first use on each page has a short note: "Raised means the review flagged it and the record does not mark it resolved. Most were fixed in the next draft, but only a review's own status counts here."
- The Work page findings list keeps the reviewer's own status word in brackets where one exists.

**Header (M3).** The header holds Guides, Work and About, and the name links Home. FR10.1's "Home" link is the name link, which is recorded as a deviation for both FR10.1 and FR10.2 and goes back to the requirements at the next touch. The SiteHeader spec is updated to match.

**Text versions on Home (M4).**
- Each Home diagram's text version is its caption sentence plus its two links, because the compact version shows no data.
- GuideCard's diagram is decorative and `aria-hidden`, so it falls under the A23 rule above.

**Responsive SVG (M5).**
- There is one SVG per diagram, with a fixed `viewBox` drawn for 320 px (the stacked layout) and one for 640 px and wider (the row layout). A CSS media query shows one, with `display: none` on the other, so the hidden copy is out of the accessibility tree.
- Element ids carry a variant suffix, for example `ag-phone-arrow` and `ag-wide-arrow`, so they never clash.
- Between 320 and 639 px the phone drawing scales by width with its aspect ratio kept, and text never drops below 14 px at 320 px.
- The size budget counts both copies: 30 KB for the Work page's diagrams and chart together.

**Label sizing (M6).** Node widths come from a fixed character budget, not from measured text: 22 characters at the mono size, with a 1.2 safety factor. A label that is too long is cut at a word with a visible "…", and its full text is in the text version. The build warns when it cuts.

**Chart and band tokens (M7)** are added in `design-system-mapping.md`.

**The guide layout (M8).**
- The guide's "In this build" section has its own spec in `interaction-spec.md` (GuideLayout).
- On the Work page, the first use of an AI-DLC word has a plain-English gloss in brackets. For example: "stage (one step of the build)", "Unit (one buildable piece)", "review pass (one reviewer agent reading the step)".

**Low findings.**
- (L1) The approvals line no longer implies that the skeleton approval is recorded.
- (L2) Home uses h2 for "The proof" and for "Latest guides and notes", and the method overview cards use h3. Guides and notes both live under `/guides/<slug>`.
- (L3) The code fences in the note layout are fixed.
- (L4) Phase bands cover from each phase's first step to its last. A phase with no steps gets no band. The abbreviations are IDEA, INCEP, CONSTR and OPER, with full names in the table.

## Home hero: the live agent graph (rev 3, superseded by revision 4 below)

```
Desktop (1280 px), dark control room
+--------------------------------------------------------------------------+
| Oskari Kaipainen                                 Guides   Work   About   |
+--------------------------------------------------------------------------+
|  I build software with agent graphs and review loops.        h1          |
|  This is the real graph that built this site.                 muted       |
|                                                                          |
|                         ( ORCHESTRATOR )                 layer 1          |
|                   ______/ /  |  |  \ \______                              |
|                  /      / /   |  |   \ \      \        "directs" lines     |
|   reviewers  o o o o o o o o o o o o o o o o o o o     layer 2: one node   |
|   developer          *       *      *                  per real run,       |
|                  \      \ \   |  |   / /      /        grouped by role     |
|                   ‾‾‾‾‾‾\ \  |  |  / /‾‾‾‾‾‾                               |
|        [ state file ] [ step diaries ] [ rules ] [ outputs ]   layer 3     |
|                                                                          |
|  > INCEPTION · Requirements · review pass 1 · 7 findings     counter, mono |
|  [ Pause ]  |=========o-------------------------|  scrubber (script)      |
|                                                                          |
|  41 runs · 3 roles · 19 steps                       totals, each a link   |
|  How this works: Agent graphs guide ->   See every run: Work ->          |
+--------------------------------------------------------------------------+
|  method cards (agent graph, loop), then The proof (claims), then guides  |
+--------------------------------------------------------------------------+
```

```
Phone (375 px)
+---------------------------+
| I build software with     |
| agent graphs and loops.   |
|      ( ORCHESTRATOR )     |
|   o o o o o o o o o o     |  layer 2 wraps to rows of 10;
|   o o o o o o o o o *     |  lines fan from one point
|   o o o o o o o * *       |
| [state][diaries][rules]   |
| > Requirements · pass 1   |
| [ Pause ]                 |
| 41 runs · 3 roles         |
+---------------------------+
```

**What the reader sees, in order:**

1. **The replay.**
   - The page opens with the graph drawn and quiet for one second. Then the replay starts at the first step.
   - For each real subagent run, in record order:
     - a pulse travels down a "directs" line from the orchestrator to that run's node (0.3 s);
     - the node lights up with a glow, and the counter names the step, the role and its result, for example "7 findings";
     - a pulse travels on to "outputs" in the context layer (0.3 s).
   - Nodes stay lit after their run, so the net fills up as the build goes on.
   - The full replay lasts about 20 seconds, whatever the run count: each run's time is 20 s divided by the number of runs, with a floor of 0.25 s. After a 3-second hold on the fully lit net, it loops.
2. **The pause.** Pause sits under the graph.
   - Without the script, it is a native checkbox styled as a button. CSS `:has(:checked)` sets `animation-play-state: paused`. This meets the 5-second rule (NFR3).
   - The script turns it into a button and adds the scrubber.
3. **Hover or tap (script).**
   - A node lights its full path: orchestrator, node, context.
   - A small card shows what the run did, for example "Reviewed Requirements Analysis · 7 findings · 7 settled", with "Open the record ->". The card is a real link.
   - Esc or a tap elsewhere closes it.
4. **Reduced motion.** The graph shows its final state: all nodes lit, no pulses, no loop. Pause is hidden because nothing moves. The scrubber still works for stepping through the build.
5. **No script.** The CSS replay and the Pause checkbox still work. The text version under the graph lists every run with its link: a disclosure, "Every run, as a list", which is open on the Work page.

**Honesty (C-06, NFR13):**
- Every middle node is one run the record shows: a review file names a reviewer, a code summary names the developer.
- The order is the receipts' timeline order, then the review number.
- Nothing is invented to fill the net. With fewer runs, the net is smaller.

**Work page.** The same component runs at full size at `#agent-graph`, with the list version open beside it, above the loop chart. The loop chart does not animate.

**Guides page and guide.** They use the calm look. The general diagram in the Agent graphs guide is the same component in its `general` variant: role names, no real data, and a slow pulse (still under reduced motion). It links to the live one on Home and Work.

## Home hero: the live loop graph (rev 4, ring shape and counts superseded by revision 5; its record-backing rule and reduced-motion rules still apply as amended in "Revision 5 review fixes")

```
Desktop (1280 px), control room
+--------------------------------------------------------------------------+
|  I build in high-trust loops.                                  h1        |
|  Every step goes round the same loop: an agent drafts, a reviewer agent  |
|  attacks it, the draft is fixed, and it goes round until it holds.       |
|  Then I decide.                                                          |
|                                                                          |
|        ( ORCHESTRATOR · runs every loop )   ( OSKARI · DECIDES )  gold   |
|             |  |  |  |  |  |  |  |  |  |      .  .  .                     |
|   (o)->(o)->(o)->(x3)->(x4)->(x2)->(x2)->(o)->(o)->(o)    row 1: rings   |
|                                                       |  chained in     |
|   (o)<-(o)<-(o)<-(o)<-(o)<-(o)<-(o)<-(o)<-(o)<-(o)<---+  build order    |
|   group labels under rings: IDEATION · INCEPTION · U1 SKELETON · ...     |
|                                                                          |
|  > INCEPTION · Requirements Analysis                     counter, 2 lines |
|    loop 3 of 3 · reviewer product-lead attacks the draft · 7 findings    |
|  [ Pause ]  |=========o-------------------------|                        |
|  20 loops   28 review passes   205 findings   5 sent back   3 decided    |
|  legend: draft · review (red) · fix · Oskari decides (gold) · no gate    |
|  Replayed in record order, not real time.                                |
|  How this works: Loops guide ->     Every loop, as a list: Work ->       |
+--------------------------------------------------------------------------+
```

**A ring (one step).** Four stations sit on the ring: draft at the top, review on the right, fix at the bottom, decide on the left. Inside the ring it shows ×N when the step went round more than once. Beside it is the findings count. Under it is the step name, cut to 16 characters with the full name in the list.

**What each moving part stands for (honesty, review fix H1).** Every station lights only when a record file backs it, and the text version links that file.

| Station or pulse | Backed by | Links to |
|---|---|---|
| Orchestrator to ring ("runs") | the step's folder with its outputs | the step folder |
| Draft | the step's output files | the step folder |
| Review (red) and its findings count | that pass's review file | the review file |
| Fix | the step diary's entry recording the fixes for that pass, or the next review file when the step went round again | the diary or the next review file |
| Decide, gold pulse to Oskari | a stage box marked done in the state file, so an approval is recorded | the state file |
| Decide, grey | no approval recorded: the step moved on without a human gate, is waiting, or was reopened | the state file |

- A fix with no diary entry and no later pass shows its station dim, labelled "fix not recorded". It never lights.
- Nothing lights without its file.
- The line "Replayed in record order, not real time" sits under the graph.
- The shared record still appears: the counter links each step's diary, and the Loops guide explains that the record carries each loop's lessons into the next one.

**Timing (review fix H2).**
- One review pass takes 1.3 s of replay. A decision takes 0.6 s.
- The total follows the record: about 40 s today. If it would pass 60 s, every pass shortens evenly to fit 60 s, but never below 0.8 s, so the counter can always be read.
- The graph starts drawn, with all rings visible and dim, so the first frame already reads as a system. The replay begins after 0.8 s and holds the fully lit chain for 3 s at the end before it loops.

**Phone (375 px).**
- The rings sit in rows of 5 with the chain snaking down the page.
- The orchestrator and Oskari nodes sit side by side above the rings.
- The counter and the controls stick under the graph.

**No script.**
- CSS plays the same replay (see LiveLoopGraph).
- The pause is a checkbox.
- The list of loops under the graph carries every link.

**Reduced motion (review fix H3).**
- The final, fully lit state shows with no movement, everywhere, including in the guide's general diagram.
- The pause control is hidden because nothing moves.
- With the script, the scrubber still sets the shown state step by step, without animating.

**Legend (review fix M4).** One line under the graph, with a coloured dot and a word for each station: draft, review (red), fix, Oskari decides (gold), no human gate (grey). It also says "One trip round a ring is one review pass."

**Guides.**
- The Loops guide opens with one general ring that goes round slowly, with no real data and the station names spelled out.
- The Agent graphs guide shows the same picture from the orchestrator's side: one orchestrator, many reviewer and developer runs, and the shared record.
- Both link to the live graph on Home and Work.

### Note from Construction, U5 functional design (2026-12-18)

The guide page has no added "The idea" heading. A guide's outline is:
1. its h1;
2. the guide's own `##` sections;
3. "In this build";
4. "Sources and credits".

The guide body is rendered as one piece from Oskari's file, so a heading the page added would not be in the file he edits.

### Note from Construction, U6 functional design (2026-12-20)

- **Revision 5 review fixes, M2, "steps approved by Oskari":** the number is the count of loops whose exit is `approved`, read through the receipts' existing `loopExits.approved` count (U6 Q6 A), so it equals the gold exits on the graph. A loop with a recorded approval that ends "not checked again" is not counted; its list item says "fixed, not checked again". The earlier wording "steps marked done in the state file whose stage has a gate" is kept as history.
- **No script (U6 Q1 A):** the scrubber and the hover card are dropped; the pause is the checkbox, and a Replay checkbox plays the replay again. The replay runs once and rests lit instead of looping (Q5 A).
- **Control room (Q7 A):** only inside the live graph panels, not the whole homepage.
