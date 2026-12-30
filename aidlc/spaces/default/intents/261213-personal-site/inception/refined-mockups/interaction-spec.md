# Interaction specification

Builds on: `mockups.md`, `inception/requirements-analysis/requirements.md`. Format: `.claude/knowledge/aidlc-design-agent/component-spec-template.md`. There are no forms and no client-side state; all components work without JavaScript.

Breakpoints, used for every component below:

| Name | Width |
|---|---|
| phone | under 640 px |
| wide | 640 px and over (two-column receipt grid from 768 px) |

The template's tablet row is folded into these two: the site has one text column, so only the receipt grid changes.

---

## SiteHeader

| Field | Value |
|---|---|
| Component | SiteHeader |
| Description | Name linking Home, plus Guides, Work and About links (rev 2), on every page (FR10.1, FR10.2) |
| Category | navigation |

### States

| State | Description | Trigger |
|---|---|---|
| default | Name left, three links right | page load |
| current | The link for the current page is underlined and has `aria-current="page"` | being on that page |
| hover | Link underline thickens | mouseover |
| focus | Visible focus ring in the accent colour, 2 px, offset 2 px | Tab |

### Props / Inputs

| Prop | Type | Required | Default | Description |
|---|---|---|---|---|
| current | "home" \| "work" \| "notes" \| "about" \| null | no | null | Which link is marked current |

### Responsive Behaviour

| Breakpoint | Behaviour |
|---|---|
| phone | Name on one line, the links on the line below, left aligned; touch targets at least 44 px tall |
| wide | Name and links on one row |

### Accessibility

| Requirement | Implementation |
|---|---|
| ARIA role | `header` landmark containing `nav` with `aria-label="Main"` |
| Keyboard interaction | Tab moves skip link, name, Guides, Work, About |
| Label / aria-label | Visible link text |
| Contrast ratio | WCAG AA (4.5:1 text, 3:1 focus ring) in both colour modes |
| Screen reader | Announces "Main navigation" and the current page |
| Focus management | No focus changes; ordinary links |

### Usage Example

```
<SiteHeader current="notes" />
```

---

## SkipLink

| Field | Value |
|---|---|
| Component | SkipLink |
| Description | First focusable element; jumps to the main content (NFR2) |
| Category | navigation |

### States

| State | Description | Trigger |
|---|---|---|
| default | Off-screen, not hidden from screen readers | page load |
| focus | Shown at top left over the header | first Tab |

### Props / Inputs

| Prop | Type | Required | Default | Description |
|---|---|---|---|---|
| target | string | no | "#main" | Element id to jump to |

### Responsive Behaviour

| Breakpoint | Behaviour |
|---|---|
| phone | Same |
| wide | Same |

### Accessibility

| Requirement | Implementation |
|---|---|
| ARIA role | link |
| Keyboard interaction | Tab shows it, Enter jumps |
| Label / aria-label | "Skip to content" |
| Contrast ratio | WCAG AA |
| Screen reader | Read as the first link on the page |
| Focus management | Focus moves to `main`, which has `tabindex="-1"` |

### Usage Example

```
<SkipLink target="#main" />
```

---

## ReceiptCard

| Field | Value |
|---|---|
| Component | ReceiptCard |
| Description | One homepage claim with its summary, optional counts and a link to its proof (FR2.2, FR2.5, FR3.2) |
| Category | display |

### States

| State | Description | Trigger |
|---|---|---|
| counted | Label, claim, summary, counts row, link | the receipt has counts |
| summary-only | Label, claim, summary, link; no counts row | the record has nothing to count |
| missing | Not rendered; the build warns | the record is absent (FR2.4) |
| hover | Link underline thickens; the card itself is not clickable | mouseover on a link |
| focus | Focus ring on the link that has focus | Tab |

### Props / Inputs

| Prop | Type | Required | Default | Description |
|---|---|---|---|---|
| label | string | yes | — | "Ownership", shown in mono caps |
| claim | string | yes | — | One sentence |
| summary | string | yes | — | At most two sentences |
| counts | { label: string; value: number; href: string }[] | no | [] | Each count links to its record file (FR2.2) |
| href | string | yes | — | Where "See ..." goes |
| linkText | string | yes | — | Names the destination |

### Responsive Behaviour

| Breakpoint | Behaviour |
|---|---|
| phone | Full width, stacked |
| wide | Two columns from 768 px |

### Accessibility

| Requirement | Implementation |
|---|---|
| ARIA role | `article` with the label as its h2 |
| Keyboard interaction | Each count link and the "See ..." link is a separate Tab stop |
| Label / aria-label | Each count link has `aria-label="<value> <label>, source record"`, for example `aria-label="22 stages, source record"`; the visible text stays "22 stages" |
| Contrast ratio | WCAG AA |
| Screen reader | Heading, claim, summary, then the links |
| Focus management | None |

### Usage Example

```
<ReceiptCard label="Ownership" claim="..." summary="..."
  counts={[{label:"stages", value:22, href:"https://github.com/.../ideation"}]}
  href="/work#timeline" linkText="See the record" />
```

---

## TimelineStep

| Field | Value |
|---|---|
| Component | TimelineStep |
| Description | One stage of the build story on Work: closed shows what was decided, open shows review findings and the record link (FR4.1, Q4 B) |
| Category | display |

### States

| State | Description | Trigger |
|---|---|---|
| closed | Stage name (mono) and one-line decision | page load |
| open | Adds the findings summary, the findings list and the record link | click, Enter or Space on the summary |
| empty findings | Open state says "No review findings" | stage had no review |
| focus | Focus ring on the summary | Tab |

### Props / Inputs

| Prop | Type | Required | Default | Description |
|---|---|---|---|---|
| stage | string | yes | — | Stage name |
| decided | string | yes | — | One line |
| findings | { id: string; text: string; outcome: "settled" \| "raised"; statusWord?: string }[] | no | [] | From the record (rev 2) |
| loop | { decisions: number; reviews: number; raised: number; settled: number; approval: "oskari" \| "not-in-record" } | yes | — | rev 2, FR2.7; 0 reviews shows "not reviewed" |
| agents | { role: string; name: string; passes: number; href: string }[] | no | [] | rev 2, FR2.8 |
| recordHref | string | yes | — | Record folder on GitHub |

The Trust link does not open a step. It lands on the always-visible "Review findings" section (`#findings`) described in `mockups.md`.

### Responsive Behaviour

| Breakpoint | Behaviour |
|---|---|
| phone | Decision line wraps under the stage name |
| wide | Stage name and decision on one row |

### Accessibility

| Requirement | Implementation |
|---|---|
| ARIA role | Native `details` / `summary` |
| Keyboard interaction | Tab to summary; Enter or Space toggles |
| Label / aria-label | Summary text |
| Contrast ratio | WCAG AA; finding outcomes use a word, never colour alone (NFR2) |
| Screen reader | Announces expanded or collapsed |
| Focus management | Focus stays on the summary when toggled |

### Usage Example

```
<TimelineStep stage="Rough Mockups" decided="Four pages; claims carry receipts."
  findings={[...]} recordHref="https://github.com/.../rough-mockups" />
```

---

## NoteListItem

| Field | Value |
|---|---|
| Component | NoteListItem |
| Description | Date, title link and one-line gist in the Notes list and on Home (FR3.3, FR5.3) |
| Category | display |

### States

| State | Description | Trigger |
|---|---|---|
| default | Date (mono), title link, gist | page load |
| hover / focus | Underline / focus ring on the title | mouseover / Tab |
| compact | Home shows date and title only | `compact` prop |

### Props / Inputs

| Prop | Type | Required | Default | Description |
|---|---|---|---|---|
| title | string | yes | — | Wraps, never truncated |
| date | string (ISO) | yes | — | Shown as YYYY-MM-DD in a `time` element |
| gist | string | no | — | Hidden when compact |
| href | string | yes | — | Note page |
| compact | boolean | no | false | Home variant |

### Responsive Behaviour

| Breakpoint | Behaviour |
|---|---|
| phone | Date above title |
| wide | Date in a left column |

### Accessibility

| Requirement | Implementation |
|---|---|
| ARIA role | List item in an `ol` (newest first) |
| Keyboard interaction | One Tab stop, the title |
| Label / aria-label | Title text |
| Contrast ratio | WCAG AA |
| Screen reader | Date then title |
| Focus management | None |

### Usage Example

```
<NoteListItem title="..." date="2026-12-20" gist="..." href="/notes/static-lint-rules" />
```

---

## ContactLine

| Field | Value |
|---|---|
| Component | ContactLine |
| Description | Email in parenthesis form plus GitHub and LinkedIn links, in footer and About (FR6.3, NFR6) |
| Category | display |

### States

| State | Description | Trigger |
|---|---|---|
| default | `oskari.kaipainen(at)hotmail.com · GitHub · LinkedIn` | page load |
| focus | Focus ring on the links | Tab |

### Props / Inputs

| Prop | Type | Required | Default | Description |
|---|---|---|---|---|
| email | string | yes | — | Read from brand data; rendered with `@` replaced by `(at)` at build time |
| github | string | yes | — | URL |
| linkedin | string | yes | — | URL |

### Responsive Behaviour

| Breakpoint | Behaviour |
|---|---|
| phone | Items wrap onto separate lines |
| wide | One line |

### Accessibility

| Requirement | Implementation |
|---|---|
| ARIA role | Plain text plus links |
| Keyboard interaction | The email is not a link and not a Tab stop; GitHub and LinkedIn are |
| Label / aria-label | Visible link text |
| Contrast ratio | WCAG AA |
| Screen reader | Reads "oskari.kaipainen at hotmail.com" |
| Focus management | None |

### Usage Example

```
<ContactLine email={brand.email} github={brand.github} linkedin={brand.linkedin} />
```

---

## CodeBlock

| Field | Value |
|---|---|
| Component | CodeBlock |
| Description | Code inside a note; long lines scroll inside the block, never the page (NFR4) |
| Category | display |

### States

| State | Description | Trigger |
|---|---|---|
| default | Monospace on `--surface`, `overflow-x: auto` | page load |
| overflowing | A scrollbar shows inside the block | a line wider than the column |
| focus | Focus ring on the block | Tab |

### Props / Inputs

| Prop | Type | Required | Default | Description |
|---|---|---|---|---|
| code | string | yes | — | From the note's Markdown |
| lang | string | no | — | Language name, used for the label |

### Responsive Behaviour

| Breakpoint | Behaviour |
|---|---|
| phone | Full column width; scrolls inside |
| wide | Same, column max 68 ch |

### Accessibility

| Requirement | Implementation |
|---|---|
| ARIA role | `region` |
| Keyboard interaction | `tabindex="0"` so arrow keys scroll it |
| Label / aria-label | `aria-label="Code example"`, plus the language when known |
| Contrast ratio | WCAG AA |
| Screen reader | Announces "Code example region" |
| Focus management | None |

### Usage Example

```
<CodeBlock lang="ts" code={source} />
```

---

## Motion

There is no animation besides the browser's default disclosure toggle. Link underline changes are instant. When the reader asks for reduced motion, nothing changes, because nothing moves (NFR3).

---

# Revision 2 components (2026-12-16)

These come from requirements revision 2 and `refined-mockups-questions.md` Q7-Q11. Every diagram is static SVG drawn at build time, with no script (FR4.5).

## AgentGraph

| Field | Value |
|---|---|
| Component | AgentGraph |
| Description | The three-layer agent graph: orchestrator, subagents, shared context (FR2.8, FR3.5, FR4.3, Q7 A) |
| Category | display (diagram) |

### States

| State | Description | Trigger |
|---|---|---|
| full | Three layers. Each node shows its role, how many times it worked, and a record link | Work page, with agent data |
| compact | The same layers without counts or links; the whole diagram is one link to `/work#agent-graph` | Home method overview, small version on the Guides page |
| general | Role names only ("orchestrator", "reviewer", "developer", "shared context"), with no counts | Inside the Agent graphs guide |
| no data | Not rendered; the build warns | the receipts lack agent data |
| focus | Focus ring around the node link | Tab |

### Props / Inputs

| Prop | Type | Required | Default | Description |
|---|---|---|---|---|
| variant | 'full' \| 'compact' \| 'general' | yes | — | As in States |
| agents | { role: string; name: string; worked: number; href: string }[] | for full | [] | From the receipts (FR2.8) |
| context | { label: string; href: string }[] | for full | [] | State file, step diaries, rules, earlier outputs |
| orchestratorHref | string | for full | — | The state file |

### Responsive Behaviour

| Breakpoint | Behaviour |
|---|---|
| phone | Layer 2 becomes a column, and each arrow becomes a short down-arrow with its label. The SVG viewBox switches by CSS: two SVGs are rendered, one shown per breakpoint, so no script is needed |
| wide | Layer 2 is one row, from 640 px |

### Accessibility

| Requirement | Implementation |
|---|---|
| ARIA role | `figure` with a `figcaption`. The SVG has `role="img"` and an `aria-label` summarising it, for example "Orchestrator directs 3 subagents; all read and write shared context" |
| Keyboard interaction | Each node link (full) is a Tab stop, in reading order: orchestrator, subagents, context |
| Label / aria-label | Node links read "<role>, worked <n> times, source record" |
| Contrast ratio | Lines and node borders 3:1 or more on `--bg`; text 4.5:1 |
| Screen reader | The text version (a table) follows the figure and is always visible |
| Focus management | None |

### Usage Example

```
<AgentGraph variant="full" agents={receipts.agents} context={receipts.context}
  orchestratorHref={stateFileUrl} />
```

## LoopDiagram

| Field | Value |
|---|---|
| Component | LoopDiagram |
| Description | Draft, Review and Decide in a cycle, with the real numbers for one step whose approval is recorded beside it (FR2.7, FR3.5, FR5.4, Q8 A) |
| Category | display (diagram) |

### States

| State | Description | Trigger |
|---|---|---|
| with example | The cycle, plus a mono line such as "Requirements: 12 decisions · 7 findings · approved by Oskari", linked to that step's record | Home, Loops guide, Work |
| general | The cycle only | Loops guide opening |
| no approved step | The example line is left out and the build warns | no step has a recorded approval |

### Props / Inputs

| Prop | Type | Required | Default | Description |
|---|---|---|---|---|
| example | { stepName: string; decisions: number; findings: number; href: string } | no | — | Chosen from steps with `approval: oskari` |
| href | string | no | — | Wraps the diagram in a link (compact use) |

### Responsive Behaviour

| Breakpoint | Behaviour |
|---|---|
| phone | Cycle at 240 px wide, with the example line below |
| wide | Example line to the right |

### Accessibility

| Requirement | Implementation |
|---|---|
| ARIA role | `figure` with an SVG `role="img"`, `aria-label="Loop: draft, review, decide, then draft again"` |
| Keyboard interaction | The example link is one Tab stop |
| Contrast ratio | As AgentGraph |
| Screen reader | The caption repeats the three steps in words |
| Focus management | None |

### Usage Example

```
<LoopDiagram example={{ stepName: "Requirements", decisions: 12, findings: 7, href }} />
```

## LoopChart

| Field | Value |
|---|---|
| Component | LoopChart |
| Description | Running totals of decisions, findings raised and findings settled across the build's steps, with phase bands, plus a table with the same numbers (FR4.4, Q9 A) |
| Category | display (chart) |

### States

| State | Description | Trigger |
|---|---|---|
| full | Three lines with end labels, phase bands, 3 to 4 y ticks, and the table below | Work `#loop` |
| one point | Draws points instead of lines | only one step in the data |
| no data | Not rendered; the build warns | the receipts lack the loop |

### Props / Inputs

| Prop | Type | Required | Default | Description |
|---|---|---|---|---|
| points | { stepKey: string; phase: string; decisions: number; raised: number; settled: number }[] | yes | — | Cumulative values from the receipts |

### Responsive Behaviour

| Breakpoint | Behaviour |
|---|---|
| phone | 343 px wide. Phase names are abbreviated in the bands (IDEA, INCEP, CONSTR) with full names in the table. Labels stay at 14 px or more |
| wide | Up to the text column width |

### Accessibility

| Requirement | Implementation |
|---|---|
| ARIA role | `figure`. The SVG has `role="img"` with `aria-label` giving the final totals |
| Keyboard interaction | None in the chart; the table is plain |
| Contrast ratio | Lines 3:1 or more. The three lines differ by dash pattern (solid, long dash, dot) as well as shade, never by colour alone |
| Screen reader | The table follows: a caption, one row per step, header cells |
| Focus management | None |

### Usage Example

```
<LoopChart points={receipts.loop} />
```

## GuideCard

| Field | Value |
|---|---|
| Component | GuideCard |
| Description | A larger list entry for a guide: small diagram, title, one-line summary (FR5.3, Q11 A) |
| Category | navigation |

### States

| State | Description | Trigger |
|---|---|---|
| default | Diagram (compact, not itself a link), h2 title link, summary | Guides page |
| hover / focus | Title underline thickens / focus ring on the title link | mouseover / Tab |

### Props / Inputs

| Prop | Type | Required | Default | Description |
|---|---|---|---|---|
| title | string | yes | — | Guide title |
| summary | string | yes | — | One line |
| href | string | yes | — | The guide page |
| diagram | 'agent-graph' \| 'loop' | yes | — | Which compact diagram to show |

### Responsive Behaviour

| Breakpoint | Behaviour |
|---|---|
| phone | Diagram above the title |
| wide | Diagram left, 160 px |

### Accessibility

| Requirement | Implementation |
|---|---|
| ARIA role | `article` |
| Keyboard interaction | One Tab stop (the title link). The diagram is `aria-hidden`, because the title says the same |
| Contrast ratio | WCAG AA |
| Screen reader | Title, then summary |
| Focus management | None |

### Usage Example

```
<GuideCard title="Agent graphs" summary="..." href="/guides/agent-graphs" diagram="agent-graph" />
```

## Motion (rev 2)

None of the diagrams animate (NFR3).

## Review fixes for the revision 2 components

- **AgentGraph, LoopDiagram, LoopChart.** The SVG is `aria-hidden="true"` and holds no links. The `figure` has a `figcaption`, and the always-visible text version that follows holds every value and every link. Ignore the `role="img"` and in-SVG Tab stops written above; this replaces them.
- **AgentGraph lines.** There are three verbs, each backed by a record file: `directs` from the orchestrator to each subagent, `writes` from the orchestrator to the shared context, and `reads` from a subagent to what it was given. The text version lists every line with its source link.
- **Responsive SVG.** There are two fixed-viewBox SVGs, phone and wide. A CSS media query shows one and gives the other `display: none`. Ids carry a `-phone` or `-wide` suffix.
- **Labels.** Each label has a budget of 22 mono characters. A longer label is cut at a word with `…`, and the build warns.

## GuideLayout (rev 2)

| Field | Value |
|---|---|
| Component | GuideLayout |
| Description | A guide page: the idea in general terms, the general diagram, "In this build", and sources (FR5.2, FR5.4, FR5.5) |
| Category | layout |

### States

| State | Description | Trigger |
|---|---|---|
| full | All four parts present | a guide |
| no build data | "In this build" shows one line, "The record for this is not published yet", and the build warns | the receipts lack the data |

### Props / Inputs

| Prop | Type | Required | Default | Description |
|---|---|---|---|---|
| title, date | string | yes | — | Frontmatter |
| diagram | 'agent-graph' \| 'loop' | yes | — | The general variant at the top |
| workAnchor | '#agent-graph' \| '#loop' | yes | — | Target of "See it on the Work page" |
| sources | { title: string; href: string }[] | yes | — | FR5.2 |

### Responsive Behaviour

| Breakpoint | Behaviour |
|---|---|
| all | One 68-character column, with the diagram at full column width |

### Accessibility

| Requirement | Implementation |
|---|---|
| ARIA role | `article`, with h2 sections in the order "The idea", "In this build", "Sources and credits" |
| Keyboard interaction | Normal links |
| Label / aria-label | "See it on the Work page" names its destination |
| Contrast ratio | WCAG AA |
| Screen reader | The general part uses no AI-DLC words. The "In this build" part glosses each one on first use |
| Focus management | None |

### Usage Example

```
<GuideLayout title="Agent graphs" date="2026-12-20" diagram="agent-graph" workAnchor="#agent-graph" sources={[...]} />
```

---

# Revision 3: LiveAgentGraph (replaces AgentGraph's full and compact variants)

| Field | Value |
|---|---|
| Component | LiveAgentGraph |
| Description | Neural-net style chain of command that replays the recorded build: orchestrator, one node per subagent run, shared context (FR2.8, FR4.3, FR4.6, Q12-Q15) |
| Category | display (animated diagram) with progressive enhancement |

### States

| State | Description | Trigger |
|---|---|---|
| idle | Drawn and quiet for 1 s | page load |
| playing | Pulses and node lights follow record order; the counter updates | after idle; Play |
| paused | Animation frozen where it is | Pause checkbox (CSS) or button (script) |
| hold | All nodes lit, 3 s, then loop | replay end |
| reduced | Final state, no motion, Pause hidden | `prefers-reduced-motion: reduce` |
| node focus | Path lit; detail card open | hover, tap, or keyboard focus on a node's list item (script) |
| no script | CSS replay and Pause checkbox only | script blocked or failed |
| no data | Not rendered; the build warns | receipts lack agent runs |

### Props / Inputs

| Prop | Type | Required | Default | Description |
|---|---|---|---|---|
| runs | { id: string; order: number; role: 'reviewer' \| 'developer'; agent: string; stepKey: string; stepName: string; result: string; href: string }[] | yes | — | From the receipts (FR2.8), in timeline order then review number |
| context | { label: string; href: string }[] | yes | — | Layer 3 |
| orchestratorHref | string | yes | — | The state file |
| size | 'hero' \| 'full' | yes | — | Home or Work |
| variant | 'live' \| 'general' | no | 'live' | 'general' has role names only, for the guide |

### How it is built

- **Build time.**
  - An Astro component draws the SVG from `runs`. Each run gets a node and a "directs" path, and each path's animation delay is set from its order: `delay = order × step`, with `step = max(0.25 s, 20 s / runs.length)`.
  - Delays are emitted as CSS classes in one generated stylesheet, not inline styles, so the CSP stays strict.
  - Pulses are small circles that move along their path with CSS `offset-path`. Node lights are a CSS `@keyframes` on fill and filter.
- **Script (`/scripts/graph.js`, at most 8 KB minified, self-hosted, `defer`).**
  - It reads a `<script type="application/json">` data block holding the same `runs`.
  - It adds the play and pause button, the scrubber (by setting `currentTime` on the Web Animations of each element), and the hover, tap and focus detail card.
  - No network, no storage, no third-party code.
- **CSP.** `script-src 'self'`; no inline script except the JSON data block, which is not executed (`type="application/json"`). `verify:built` allows exactly that script and that data block, and nothing else.

### Responsive Behaviour

| Breakpoint | Behaviour |
|---|---|
| phone | Layer 2 wraps into rows of 10 nodes; lines fan out from one point under the orchestrator; the detail card is a bottom sheet |
| wide | Layer 2 is one or two rows across the full width; the detail card floats next to the node |

### Accessibility

| Requirement | Implementation |
|---|---|
| ARIA role | The SVG is `aria-hidden`. The figure has a `figcaption` ("The agent graph that built this site: N runs by M roles"). The text version is a list of runs, each a link |
| Keyboard interaction | Tab reaches Pause, the scrubber (a native range input) and the run list. Focusing a run in the list lights its node (script) |
| Label / aria-label | Pause: "Pause the replay". Scrubber: "Step through the build", with `aria-valuetext` naming the current step |
| Contrast ratio | Signal colour 3:1 or more for nodes and lines on the dark background; text 4.5:1 |
| Screen reader | The counter is not live (no `aria-live`), so it never chatters; the list carries the content |
| Focus management | Esc closes the detail card and returns focus to the run that opened it |
| Motion | Pause is available within 5 s; reduced motion gives a still final state |

### Usage Example

```
<LiveAgentGraph size="hero" runs={receipts.runs} context={receipts.context} orchestratorHref={stateUrl} />
```

---

# Revision 4: LiveLoopGraph (replaces LiveAgentGraph)

| Field | Value |
|---|---|
| Component | LiveLoopGraph |
| Description | The build as a chain of high-trust loops: one ring per reviewed step, with orchestrator and Oskari nodes, replayed from the record (FR2.7, FR2.8, FR4.3, FR4.6) |
| Category | display (animated diagram) with progressive enhancement |

### Props / Inputs

| Prop | Type | Required | Default | Description |
|---|---|---|---|---|
| loops | { stepKey: string; group: string; name: string; href: string; passes: { n: number; findings: number; settled: number; reviewer: string; reviewHref: string; fixHref: string \| null }[]; decision: 'oskari' \| 'waiting' \| 'reopened' \| 'no-gate'; decisionHref: string }[] | yes | — | From the receipts (timeline, findings, loop data) |
| size | 'hero' \| 'full' | yes | — | Home or Work |
| variant | 'live' \| 'general' | no | 'live' | 'general' is one ring with no data, for the Loops guide |

### States

| State | Description | Trigger |
|---|---|---|
| resting | All rings drawn dim | first frame, before the replay starts |
| playing | One ring active: its pulse goes round once per pass; the review station turns red and the count climbs; then the decision | after 0.8 s; Play |
| hold | Everything lit, for 3 s, then the replay loops | replay end |
| paused | Frozen where it is | Pause checkbox (CSS) or button (script) |
| reduced | Final state, no motion, Pause hidden | `prefers-reduced-motion: reduce` |
| ring focus | Card listing each pass (reviewer, findings, settled), the fix source and the decision, each a link | hover, tap, or focus on the list item (script) |
| no data | Not rendered; the build warns | receipts lack the loop data |

### How it is built (review fixes M1, M2, M3)

- **One clock, no drift (M1).**
  - Every animated element uses the same `animation-duration` (the total replay plus the hold) and `animation-iteration-count: infinite`.
  - Each element's own moments are set as keyframe percentages, generated at build time from the record. Everything therefore restarts together on every loop.
  - The keyframes live in one generated stylesheet, with no inline styles, so the CSP stays strict.
- **The counter without script.**
  - One line per moment (each pass and each decision) is stacked in the same spot.
  - Each line has generated opacity keyframes, so exactly one shows at a time.
  - The lines are `aria-hidden`; the list carries the content.
- **Motion with transform and opacity only (M2, M3).**
  - A pulse is a dot inside a group centred on its ring, and the group's `transform: rotate()` takes it round. There is no `offset-path`, which avoids cross-browser gaps.
  - A station's light is a second, pre-drawn glowing copy whose `opacity` animates, so no `filter` animates.
  - The gold pulse to Oskari is a dot moving with `transform: translate()` along a straight line.
- **Pause without :has() (M2).**
  - A visually styled checkbox sits before the graph, and `#pause:checked ~ .graph *` sets `animation-play-state: paused`.
  - The script reads and writes that same checkbox, so there is one source of truth.
- **Script (`/scripts/loops.js`, at most 8 KB minified, `defer`).**
  - It pauses the CSS animations and drives the same states from one clock. A scrubber value maps to a time, and the time maps to the active ring, pass and station.
  - It adds the hover or tap card.
  - It stops the clock when the graph is off screen (IntersectionObserver).
  - No network, no storage.
- **Data.**
  - The script reads a `<script type="application/json">` block holding only what it needs: per pass, the counts and an index into the list's links. The links themselves stay in the HTML list, so the data is not duplicated (M3).
  - `verify:built` allows exactly this script and this data block.

### Accessibility

| Requirement | Implementation |
|---|---|
| ARIA role | The SVG is `aria-hidden`. The figure has a `figcaption`, for example "20 loops: 28 review passes, 205 findings, 3 steps decided by Oskari" |
| Text version | A list, "Every loop", with one item per ring. Each item holds its passes (reviewer, findings, settled, review link), its fix source link and its decision link. It is a disclosure on Home and open on Work (review fix L1: the list carries every link) |
| Keyboard interaction | Tab reaches Pause, the scrubber (a native range input with `aria-valuetext` naming the step and pass) and the list. Focusing a list item lights its ring (script) |
| Contrast ratio | Resting lines and rings use `--cr-line` #5A6573, about 3:1 on `--cr-bg` (review fix M5). The review red #FF7A7A, gold #FFD166 and signal #5CF2C4 are each over 3:1. Station meaning never depends on colour alone: the legend and the list name each one |
| Motion | Pause available from the first frame; reduced motion gives a still final state everywhere |

### Usage Example

```
<LiveLoopGraph size="hero" loops={receipts.loops} />
```

---

# Revision 5: LiveLoopGraph changes (overrides the rev 4 props and states where they differ)

| Field | Value |
|---|---|
| Component | LiveLoopGraph (rev 5) |
| Description | Chain of three-dot loops (verify, problem found, fix), with Oskari's approval flowing from his node to the loop, and one zoomed-in legend loop |

### Props / Inputs (changed)

| Prop | Type | Required | Default | Description |
|---|---|---|---|---|
| loops | { stepKey: string; group: string; name: string; laps: { verdict: 'READY' \| 'NOT-READY'; findings: number; reviewer: string; reviewHref: string; cause: 'first' \| 'fix' \| 'oskari-changes' }[]; exit: 'approved' \| 'no-gate' \| 'reopened' \| 'waiting' \| 'not-checked-again'; decisionHref: string }[] | yes | — | From the receipts. The verdict comes from each review file's Verdict line |

### States (changed or new)

| State | Description | Trigger |
|---|---|---|
| verifying | Pulse on "verify", dot white | start of each lap |
| problem found | "Problem found" red; counter shows the reviewer and the findings count | lap verdict NOT-READY |
| fixing | Pulse moves to "fix"; the red goes out | after problem found |
| passing | "Verify" green; pulse leaves along the chain | lap verdict READY on the last lap |
| approval | A gold pulse from the Oskari node to the ring, then on along the chain | exit 'approved' |
| changes | A gold dashed lap from "fix", labelled "Oskari's changes" | next lap's cause 'oskari-changes' |
| not checked again | Dashed exit with the label | exit 'not-checked-again' |

### Legend loop (new sub-component: LoopLegend)

| Field | Value |
|---|---|
| Content | One ring, three labelled dots, an exit to "Oskari reviews → next loop", and a caption line |
| Motion | A generic 8 s sequence: write, verify fails (3), fix, verify passes, approval arrives, next loop. It shares the graph's pause checkbox |
| Reduced motion / no script | A still, fully labelled diagram; the caption gives the whole sequence in one sentence |
| Accessibility | `role="img"` with an `aria-label` that states the sequence; the caption is `aria-hidden` because the label carries the content |

### Accessibility additions

| Requirement | Implementation |
|---|---|
| Colour | "Problem found" red is always paired with its word label and the counter text; pass and fail never depend on colour alone |
| Dashed exits | The list item for that loop says "fixed, not checked again" |

---

# Note from Construction, U6 functional design (2026-12-20)

Oskari chose no script (U6 functional design Q1 A, message 16998b25). For LiveLoopGraph (revisions 4 and 5) and LoopLegend:
- **Dropped:** `/scripts/loops.js`, the scrubber (native range input with `aria-valuetext`), the hover or tap card and its phone bottom sheet, the off-screen stop (IntersectionObserver), the `<script type="application/json">` data block, and "Focusing a list item lights its ring (script)". The CSP line "`script-src 'self'`" no longer applies: the policy stays `script-src 'none'`.
- **Instead:** hovering or focusing an item in "Every loop" raises its ring with CSS `:has()`; without `:has()` only that highlight is missing.
- **Replay (Q5 A):** the graph starts dim, the replay starts after 0.8 s, runs once and rests in the fully lit state. A Replay checkbox beside Pause plays it again by CSS alone. LoopLegend's 8 s sequence plays twice and rests.
- **Keyboard:** Tab reaches Pause, Replay and the list.
- **Figcaption and numbers:** "steps approved by Oskari" reads the receipts' `loopExits.approved` count (Q6 A).
- **Look (Q7 A):** the control-room tokens apply only inside the live graph panels on Home and Work.

The specification above is kept as history; U6's `frontend-components.md` is the current one.
