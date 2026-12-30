Builds on: `functional-spec.md` and `rules.md` (this folder), `functional-design-questions.md` (Q1-Q8, all A), `inception/refined-mockups/mockups.md`, `interaction-spec.md`, `design-system-mapping.md` and `accessibility-checklist.md`, `inception/units-generation/unit-of-work.md` (U5, and U6's diagram list), `construction/u1-skeleton/functional-design/frontend-components.md` (the first versions of BaseLayout and ReceiptCard), and the built `src/layouts/BaseLayout.astro`, `src/components/ReceiptCard.astro`, `src/pages/index.astro`.

# Frontend components: u5-site-pages

Every component is drawn at build time with no client-side script. Components take plain data from the derived views (`functional-spec.md`, "Derived views") and load nothing themselves. The interaction spec stays the source for states, props and accessibility; this file records where U5 differs from it, and why, plus the parts it does not cover.

## Hierarchy

```
BaseLayout                      html lang="en", head (title, description, font, stylesheet, robots for drafts)
├── SkipLink                    first focusable, to #main
├── SiteHeader                  name -> Home; nav "Main": Guides, Work, About
├── main#main (tabindex -1)
│   ├── HomePage  /
│   │   ├── h1 identity line
│   │   ├── DiagramSlot home-hero (fallback: sentence + link to /work#loop)
│   │   ├── h2 The method
│   │   │   └── MethodCard x2   h3, DiagramSlot method-overview, gist, two links
│   │   ├── h2 The proof
│   │   │   ├── ReceiptCard x(1..4)
│   │   │   └── CountedOn
│   │   └── h2 Latest guides and notes
│   │       └── NoteListItem (compact) x(0..3)
│   ├── GuidesPage  /guides
│   │   ├── h1 Guides
│   │   ├── GuideCard xN        DiagramSlot guide-card-thumbnail, h2 title link, gist
│   │   └── h2#notes Notes
│   │       └── NoteListItem xN
│   ├── PiecePage  /guides/<slug>  (guide or note)
│   │   └── GuideLayout | NoteLayout
│   │       ├── BackLink "All guides"
│   │       ├── h1 title, date
│   │       ├── DiagramSlot guide-general       (guide only)
│   │       ├── rendered body (CodeBlock for each code fence)
│   │       ├── InThisBuildBlock                (guide only, end of "In this build")
│   │       │   └── DiagramSlot guide-in-this-build-chart   (#loop guide only)
│   │       ├── SourcesList  h2 Sources and credits
│   │       └── BackLink "All guides"
│   ├── WorkPage  /work
│   │   ├── h1 Work
│   │   ├── h2 How this site was built: story, CountedOn
│   │   ├── h2#agent-graph Agent graph: DiagramSlot work-agent-graph, AgentTable, GuideBackLink
│   │   ├── h2#loop Loop: DiagramSlot work-loop, LoopTable, approvals line, GuideBackLink
│   │   ├── h2#timeline Timeline
│   │   │   └── h3 phase (+ counts)
│   │   │       ├── (Construction) h4 piece (+ counts)
│   │   │       └── TimelineStep xN
│   │   ├── h2#findings Review findings: totals, OutcomeNote, FindingRow xN
│   │   └── h2 Also: project mentions
│   ├── AboutPage  /about
│   │   ├── h1 About, photo, short bio
│   │   ├── h2#at-smartly At Smartly
│   │   ├── h2 Experience, h2 Education
│   │   └── h2#contact Contact: ContactLine
│   └── NotFoundPage  /404.html: h1, sentence, two links
└── footer: ContactLine
```

## Shared building blocks

### BaseLayout

| Input | Type | Notes |
|---|---|---|
| `title` | string | `<title>`: "<page> · <name>"; Home uses the name alone |
| `description` | string | Home: identity line; a piece: its gist; other pages: a fixed line |
| `current` | `'home' \| 'guides' \| 'work' \| 'about' \| 'none'` | Passed to SiteHeader (BR1.7) |
| `noindex` | boolean, default false | True on draft pieces (BR1.4) |

- Renders SkipLink, SiteHeader, `main#main` with `tabindex="-1"`, the footer with ContactLine, and the one site stylesheet. The design tokens, light and dark by `prefers-color-scheme`, and the font face are in that stylesheet. There are no inline styles, because `verify:built` and the CSP (`style-src 'self'`) refuse them.
- **Font (Q8 A):** Source Sans 3 variable, Latin subset, WOFF2, from its version-pinned open-licence package, copied into the build and served from the site (`font-src 'self'`). There is one file of at most 60 KB, for weights 400 and 650, with `font-display: swap`. The mono font is the system stack. There are no other font downloads.

### SiteHeader

As in the interaction spec, with these changes:
- `current` is `'home' | 'guides' | 'work' | 'about' | 'none'` (decision 2). `home` puts `aria-current="page"` and the underline on the name link.
- The links are always visible, with touch targets at least 44 px tall on phones. There is no menu button. This is what FR10.2 is traced to (decision 1).

### SkipLink

As in the interaction spec: "Skip to content", target `#main`.

### ContactLine

As in the interaction spec, except that the email is drawn exactly as stored, already in the parenthesis form (BR1.6); there is no `@` to replace at build time. A draft GitHub or LinkedIn value is plain text (BR1.5).

### ShownCount

The one way a number is drawn. It is not in the interaction spec; U5 adds it so that BR2.1 and BR2.5 have one place to hold.

| Prop | Type | Notes |
|---|---|---|
| `number` | ShownNumber (`page`, `key`, `value`, `href`, `source`, `label`) | Made by `shown()` in the page's view, already recorded |
| `text` | string, optional | Visible text; default "<value> <label>" |

- Renders `<a href data-shown="<key>" aria-label="<value> <label>, source record">`, in mono.
- `data-shown` is what `verify:built` matches against `out/shown-numbers.json` (BR2.5).
- When a number has no record path, it is not drawn at all (W4 step 2), so there is never a count without a link.

### OutcomeNote

The fixed outcome sentence (BR3.5), drawn once per page after the first "settled" or "raised".

### CountedOn

"Counted from the record on <time datetime=YYYY-MM-DD>" with a link to the export's commit (BR4.6), in `--muted`.

### CodeBlock

As in the interaction spec, with how it gets there: Markdown code fences are rendered plain, without colour highlighting. Highlighting writes inline `style=` attributes, which the CSP and `verify:built` refuse. Each `pre` is wrapped as a region with `tabindex="0"` and `aria-label="Code example"`, plus the language when the fence names one. The mechanism (a Markdown plugin in the site's own code) is chosen in Code Generation.

## Diagram slots (the U6 contract)

A slot is a named place on a page where U6's diagram goes. U5 renders `DiagramSlot` with a `name`, a `variant` where it has one, and the data that slot's diagram needs, taken from the same view as the text version beside it. That way the diagram and its text version always hold the same values (FR4.5).

A slot looks its name up in one slot registry (a module mapping slot name to component). U5 ships every entry empty. U6 fills the entries and changes no page.

- **An empty slot** renders its fallback, which is nothing for every slot except `home-hero`.
- **A filled slot** renders U6's component, which draws a `figure` with an `aria-hidden` SVG and a `figcaption`, then the fallback is not drawn.
- **The text version** for every slot except `home-hero` and the live graph on `work-loop` is U5's content right after the slot, present in both cases. The always-visible text satisfies A22 and keeps every link outside the SVG (A23).

| Slot name | Page and place | Variant | Data U5 passes | U5's text version or fallback | U6 fills it with |
|---|---|---|---|---|---|
| `home-hero` | Home, under the h1 | — | `LoopRow[]`, `loopTotals` numbers | Fallback: "This site was built in loops: an agent drafts, a reviewer agent checks, Oskari decides." and "See every loop on the Work page" (`/work#loop`). No numbers | LiveLoopGraph (hero), LoopLegend, the six numbers, the "Every loop" list (U6's) |
| `method-overview` | Home, each method card | `agent-graph`, `loop` | none (compact) | The card's gist and two links (mockups M4) | AgentGraph compact / LoopDiagram compact, `aria-hidden` |
| `work-agent-graph` | Work `#agent-graph` | — | `AgentSummary[]`, `ContextSummary[]`, `AgentLine[]`, orchestrator link | AgentTable (agents, context rows, lines list) | AgentGraph full |
| `work-loop` | Work `#loop` | — | `LoopRow[]`, `TotalsPoint`-based running totals, phase list | LoopTable and the approvals line | LoopChart, and LiveLoopGraph full with its own "Every loop" list |
| `guide-card-thumbnail` | Guides page, each GuideCard (also the "Guides page compact graph") | `agent-graph`, `loop` | none | None: decorative; the title says the same | compact diagram, `aria-hidden` |
| `guide-general` | Each guide page, under the date | `agent-graph`, `loop` (from `workAnchor`) | none (general: role names only) | None: the guide's general prose carries the idea | the general variant |
| `guide-in-this-build-chart` | `#loop` guide, in the generated block | — | the worked step's `LoopRow`, and the running totals | The block's counts line (the block is the text version) | LoopChart or LoopDiagram with the worked step highlighted |

Until U6 lands, every page is complete: all numbers and links are in the text versions.

## Pages and their components

### HomePage

- **ReceiptCard** (grows U1's): `label`, `claim` (brand `statement`), `summary`, `counts: ShownNumber[]` (one per receipt key, BR5.1), `href` and `linkText` from the claim link, and `state` (`counted` or `summary-only`; a missing claim is never passed in).
  - The element is `article`, with the label as an **h3** in mono caps (decision 8).
  - Counts are ShownCounts joined by " · ". A summary-only card has no counts row and no empty space.
  - The grid is two columns from 768 px; a missing card is not in the list, so the grid closes up.
- **MethodCard** (new; the interaction spec showed it only in the mockup): `title` ("Agent graph" or "Loop", h3), `slot` variant, `gist`, `guideHref`, `workHref`. Stacked on phones, agent graph first.
- **NoteListItem**, compact: as in the interaction spec, with `href` `/guides/<slug>` (the spec's `/notes/` example is revision 1).

### GuidesPage

- **GuideCard**: as in the interaction spec. `summary` is the guide's gist. The diagram is the `guide-card-thumbnail` slot, `aria-hidden`.
- **NoteListItem**, full: date, title link, gist, in an `ol`, newest first.

### GuideLayout (amended)

| Prop | Type | Notes |
|---|---|---|
| `title`, `date` | string | Front matter |
| `workAnchor` | `'#agent-graph' \| '#loop'` | Picks the `guide-general` variant and the block |
| `sources` | Source[] | Label, optional https href, optional note |
| `block` | `WorkedStepView` or `{ agents: AgentSummary[]; context: ContextSummary[] }` | The generated block (BR3.3) |
| `draft` | boolean | noindex (BR1.4) |

- **One state, `full`.** The interaction spec's "no build data" state is removed (decision 4, Q2 A); such a guide fails the build.
- **Accessibility, amended (decision 3):** `article`; h1 title; the body's own h2s; "In this build" (from the body) and "Sources and credits" as h2s. There is no added "The idea" heading. The general part uses no AI-DLC words (U4 BR2.3 warns, U9 fails); the block glosses each AI-DLC word on first use ("review pass (one reviewer agent reading the step)").
- **InThisBuildBlock** is a sub-part with no heading of its own, so it reads as the end of Oskari's "In this build" section:
  - `#loop`: the step name (link), counts line, approval, outcome note, honest line, the `guide-in-this-build-chart` slot, and "See it on the Work page".
  - `#agent-graph`: agent list, context list, and "See it on the Work page".
- **SourcesList**: a `ul`; a source with no href is plain text.

### NoteLayout

The same as GuideLayout without `workAnchor`, the slot and the block (mockups "SINGLE NOTE").

### WorkPage

- **AgentTable**: a `table` with a caption ("The agents that built this site, from the record"). It has one row per AgentSummary (role, name, times worked as a ShownCount, record link), then one row per ContextSummary (label, files as a ShownCount, link). After the table comes a `ul` of AgentLines ("orchestrator directs architecture-reviewer, source: <link>").
- **LoopTable**: a `table` with a caption, header cells step, decisions, reviews, findings, settled and approval, and one row per step in timeline order. Counts are ShownCounts. The approval cell is the BR4.5 wording. The column says "findings", not "raised" (decision 9).
- **GuideBackLink**: "How this works in general: <title> guide" (BR3.4).
- **TimelineStep** (amended props):

| Prop | Type | Notes |
|---|---|---|
| `stepName` | string | Stage name, plus "(attempt n)" when n > 1 |
| `line` | string \| null | From `step-lines.yaml`; null shows `fallbackCounts` |
| `fallbackCounts` | ShownNumber[] | "<n> decisions · <n> findings" (BR4.2) |
| `loop` | `{ decisions, reviews, findings, settled: ShownNumber; reviewed: boolean; approval: { kind: 'gate' \| 'plan' \| 'checkpoint'; href } \| 'waiting' \| 'not-in-record' }` | BR4.5 |
| `agents` | `{ role; name; passes: number }[]` | "Agents: lead orchestrator · reviewer product-lead (2 passes)" |
| `findings` | FindingRow[] | Open state; "No review findings" when empty |
| `recordHref` | string | The step's record folder |

  States as in the interaction spec (closed, open, empty findings, focus). Native `details` and `summary`, closed by default. On phones the line wraps under the name.
- **Phase and piece headings**: h3 phase name in mono caps with its counts as ShownCounts. On phones the counts move under the name. Under Construction, h4 piece name (from `step-lines.yaml` units, else derived from the slug) with its counts.
- **FindingRow**: `findingId` (mono), step name, outcome word ("settled" or "raised", never colour alone), "[severity]" when present, the first sentence (BR4.4), and a link to the review file. It wraps and is never cut further.

### AboutPage

- **Photo**: 160 px square, served at 1x and 2x in a modern format, with width and height set, and alt from brand data (`photo.alt`, which is more specific than the mockup's "Oskari Kaipainen"). It stacks above the text on phones. Metadata is already stripped (U2).
- Experience and education rows: dates in mono `time` elements ("2024-01 – now"), organisation, role and summary.

### NotFoundPage

h1 "Page not found", "There is nothing at this address.", "Go to Home" (`/`) and "Read the guides" (`/guides`); header `current` is `none`.

## Interaction flows

There are no forms, no client state and no script in U5. The only interactions are:
- links;
- the native timeline disclosure (Enter, Space or click; focus stays on the summary);
- the skip link (first Tab shows it; Enter moves focus to `main`);
- keyboard scrolling of a focused CodeBlock.

Motion: none (NFR3). U6 adds the only motion, with its own pause and reduced-motion rules.

## Form validation

None: the site has no forms (`form-action 'none'` in the CSP).

## API integration points

None at run time; the site is static. At build time the pages read:
- brand data through U2's `loadBrandData`;
- the export through U3's `loadReceiptsExport`, `receiptStates`, `receiptHref`, `buildRecordUrl` and `buildRecordTreeUrl`, plus the extended `proof.ts` and `shown.ts`;
- the writing through U4's `getWriting`, `guidesPage`, `latest` and Astro's rendered collection entries;
- `src/data/step-lines.yaml`, through the Site's own loader.

They write `out/shown-numbers.json`.

## Changes to the approved interaction spec, in one place

| Spec item | Change | Why |
|---|---|---|
| SiteHeader `current` | `home`, `guides`, `work`, `about`, `none` | Revision 2 pages (decision 2) |
| ReceiptCard label | h3, not h2 | "The proof" is the h2 (mockups L2) |
| ReceiptCard counts | One per receipt key; Ownership has three | `brand.yaml` (decision 6) |
| NoteListItem href | `/guides/<slug>` | Guides and notes share the path |
| TimelineStep props | `stepName`, `line`, `fallbackCounts`, approval kinds, attempt | Q4 A, BR4.2, BR4.5 |
| TimelineStep findings `statusWord` | Severity in brackets | The export has no status word (decision 10) |
| GuideLayout | No "no build data" state; no "The idea" heading; `block` prop | Q2 A, decision 3, Q1 A |
| Loop table column | "findings", not "raised" | One set of outcome words (decision 9) |
| ContactLine | Email drawn as stored | U2 stores only the parenthesis form |
| New: ShownCount, MethodCard, CountedOn, OutcomeNote, DiagramSlot, AgentTable, LoopTable, InThisBuildBlock | — | One place each for BR2.1, BR5.2, BR4.6, BR3.5, the U6 contract and the text versions |
