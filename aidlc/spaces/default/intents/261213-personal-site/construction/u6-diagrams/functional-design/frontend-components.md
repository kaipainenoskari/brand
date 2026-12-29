Builds on: `functional-spec.md` and `rules.md` in this folder, `functional-design-questions.md` (Q1-Q8, all A), `inception/refined-mockups/interaction-spec.md` (AgentGraph, LoopDiagram, LoopChart, LiveLoopGraph rev 4 and rev 5, LoopLegend, the review fixes for the revision 2 components), `design-system-mapping.md` (control-room tokens), U5's slot contract (`construction/u5-site-pages/functional-design/frontend-components.md`, "Diagram slots (the U6 contract)") and views (`src/lib/site/types.ts`).

# Frontend components: u6-diagrams

## Hierarchy

U6 fills the slot registry; U5's `DiagramSlot` renders the registered component. No page changes.

```
SLOT_REGISTRY (src/components/slots/registry.ts)
├── home-hero ─────────────── LiveLoopGraph size="hero"
│                              ├── LiveControls (Pause, Replay)
│                              ├── two SVGs (wide, phone) + counter lines
│                              ├── LoopNumbers (six numbers)
│                              ├── LoopLegend
│                              └── EveryLoopList (disclosure)
├── method-overview ───────── GeneralDiagram size="card"  (variant agent-graph | loop)
├── work-agent-graph ──────── AgentGraph (full)
├── work-loop ─────────────── WorkLoop
│                              ├── LoopChart size="full"
│                              └── LiveLoopGraph size="full" (EveryLoopList open)
├── guide-card-thumbnail ──── GeneralDiagram size="thumbnail"
├── guide-general ─────────── GeneralDiagram size="guide"
└── guide-in-this-build-chart  LoopChart size="compact" (worked step marked)

src/pages/styles/loops-replay.css.ts  (static endpoint, W5)
src/lib/diagrams/                      (pure TypeScript: models, layout, replayTimeline, general constants)
```

Every component draws a `figure` with `aria-hidden` SVGs (wide and phone) and a `figcaption`, except LoopLegend (`role="img"`). No SVG holds a link; no element carries `style=`.

## Diagram view functions (`src/lib/site/views/diagrams.ts`, review fix R-06)

The only U6 code that reads U5's build-scoped `getSiteData()` (BR1.1). Every number they return is a ShownNumber made with `shown(page, source, unit)`.

| Function | Returns | Used by |
|---|---|---|
| `loopGraphView(data, page)` | rings (with `lap` and `loopLaps` ShownNumbers, BR3.5), the six numbers (BR3.1), the figcaption parts | LiveLoopGraph, EveryLoopList |
| `phaseBands(data)` | phase name, first and last step index | LoopChart |

## Pure modules (`src/lib/diagrams/`)

| Module | Exports | Tested for |
|---|---|---|
| `general.ts` | `GENERAL_AGENT_GRAPH`, `GENERAL_LOOP` constants (Q3 A) | no digit in any label (BR4.1); every line verb is `directs`, `writes` or `reads` |
| `loop-model.ts` | `ringsFrom(loops, laps, rows, page)` → `Ring[]` | timeline order (BR2.1); lit, dim and gold parts (BR1.3, BR1.4); exit looks (BR1.5) |
| `replay.ts` | `replayTimeline(rings)` → `{ beat, beats: Beat[], startLit: number[], total }` | beat 0.4-0.8 s, total at most 60 s, recent window, order (BR2.2) |
| `replay-css.ts` | `replayCss(timelines)` → string | twin keyframes, no infinite count, every animation inside the no-preference block (BR2.3-BR2.5) |
| `layout-*.ts` | `layoutAgentGraph`, `layoutLoopChart`, `layoutRings`, `layoutGeneral`, each per viewBox (`wide`, `phone`) | positions inside the viewBox; rings in rows (5 per row on phone); no overlap of labels |
| `labels.ts` | `fitLabel(text, 22)` → `{ text, cut }` | cut at a word with `…`; warning raised when cut (BR1.6) |

### The general constants (Q3 A)

- `GENERAL_AGENT_GRAPH`: nodes `orchestrator`, `lead agent`, `reviewer agent`, `developer agent`, `shared record`; lines orchestrator `directs` each agent, orchestrator `writes` shared record, each agent `reads` shared record.
- `GENERAL_LOOP`: one ring with `verify`, `problem found`, `fix`, the entry "agent writes" and the exit "Oskari reviews → next loop".

### Types (interface level)

```ts
type Size = 'hero' | 'full';
type PartState = 'lit' | 'dim' | 'gold' | 'grey';
interface Ring { index: number; stepKey: string; name: string; group: string;
  laps: { lap: number; verdict: 'READY' | 'NOT-READY'; findings: ShownNumber;
          reviewer: string; cause: LapCause; reviewHref: string;
          fix: { href: string } | 'not-recorded' | null }[];
  exit: LoopExit; decisionHref: string; }
interface Beat { ring: number; lap: number;
  kind: 'verify' | 'problem' | 'fix' | 'exit'; start: number; duration: number; }
```

## Components

### LiveLoopGraph (hero and full)

| Prop | Type | Required | Description |
|---|---|---|---|
| name | `SlotName` | yes | From the slot |
| size | `'hero' \| 'full'` | yes | Set by the registry wrapper for the slot |
| data | `{ rows: LoopRow[] }` | yes | U5's slot data, unchanged. The rings, the six numbers and the lap counts come from U6's view function `loopGraphView(data, page)` (BR1.1, review fix R-06) |

- Renders, in order: the stylesheet link, the control-room panel (`.live`), `LiveControls`, one `.graph` wrapper holding the two SVGs, the counter and `LoopLegend`, then `LoopNumbers` and `EveryLoopList` (review fix R-05).
- **States:** resting dim, playing, paused, replaying, final lit, reduced-motion still (W3, `functional-spec.md` "Screen and page states").
- **No loops:** returns U5's fallback sentence and link (hero) or "No loops in the record yet" (full).
- **Look:** control room (Q7 A) inside the panel only: `--cr-bg`, `--cr-text`, `--cr-muted`, `--cr-line`, `--cr-signal`, `--cr-review`, `--cr-human`, the same in light and dark mode. Focus inside the panel uses `--cr-signal`.

### LiveControls

- Two native checkboxes with visible labels, "Pause" and "Replay", placed before the SVG so the sibling selectors reach it (W5). Ids `pause-live`, `replay-live`.
- Touch targets at least 44 px. Hidden under reduced motion.
- Keyboard: Tab reaches Pause, then Replay, then the list; Space toggles.

### LoopNumbers

- The six numbers of BR3.1 as ShownCounts (U5's component), mono font, one row on wide screens and two on phones. "findings fixed, not checked again" appears only when above 0.

### LoopLegend

- One ring at about 520 px wide (full width on phones), its labels, a caption line per beat, four reading notes and the two added lines (W6).
- `role="img"`, `aria-label` with the whole sequence; caption `aria-hidden`.

### EveryLoopList

- One `li` per ring, id `loop-<index>`; keyboard users reach each item through its links.
- Each item: the step name (full, never cut), each pass as "pass N · reviewer · <ShownCount>N findings</ShownCount> · ready or not ready" with its review link, where only "N findings" is inside the ShownCount (review fix R-09); the item's lap count is a ShownCount "N passes"; its fix link or "fix not recorded", and its decision line with its link ("approved by Oskari", "moved on by itself", "approved earlier · reopened", "waiting for Oskari's review", "fixed, not checked again").
- Home: inside a `details` with the summary "Every loop, as a list". Work: open.
- Hover or focus within an item raises its ring (CSS `:has()`, W5).

### AgentGraph (full)

| Prop | Type | Description |
|---|---|---|
| data | `AgentsView` | U5's view: agents, context, lines |

- Orchestrator node on top, agents in a row (a column of up to 10 on phones), context nodes below; each line labelled with its verb and drawn with an arrowhead. Counts are the view's ShownNumbers. Follows light and dark mode.
- U5's AgentTable after the slot is the text version.

### LoopChart (full and compact)

| Prop | Type | Description |
|---|---|---|
| size | `'full' \| 'compact'` | `full` on Work, `compact` in the guide |
| data | `{ running: RunningTotalRow[]; row?: LoopRow }` | U5's slot data, unchanged. Phase bands come from U6's view function `phaseBands(data)`, which groups the timeline steps by phase (review fix R-06) |

- Three series with colour, dash pattern and end label; phase bands with names (abbreviated on phones, full in the table); `compact` marks the worked step with a labelled vertical line.
- U5's running-totals table is the text version.

### WorkLoop

- Wraps LoopChart full and LiveLoopGraph full for the `work-loop` slot, in that order.

### GeneralDiagram

| Prop | Type | Description |
|---|---|---|
| variant | `'agent-graph' \| 'loop'` | From the slot |
| size | `'guide' \| 'card' \| 'thumbnail'` | Set by the registry wrapper |

- Draws `GENERAL_AGENT_GRAPH` or `GENERAL_LOOP`; no numbers; does not animate. Follows light and dark mode. `aria-hidden` on card and thumbnail; on the guide page it has a `figcaption` naming the roles.

## Interaction flows

1. **Reader opens Home.** The panel shows dim rings; after 0.8 s the replay runs once and rests lit. The reader can pause, replay, or open "Every loop" and hover or tab through items to raise each ring.
2. **Reader with reduced motion.** Sees the final state and the still legend; no controls.
3. **Reader on Work.** The chart, then the full live graph with its open list; the text tables from U5 carry the same values.

## Form validation

None. The only inputs are the two checkboxes, which have no invalid state.

## API integration points

None at run time. At build time: U5's build-scoped site data (the export, the views), the shown-numbers helper `shown()`, and the static endpoint `/styles/loops-replay.css`. The page makes no request beyond its own stylesheet and font files.

## Changes to the approved interaction spec, in one place

- No script: the scrubber (native range input), the hover or tap card, the off-screen stop and the JSON data block are dropped (Q1 A; dated note appended to `interaction-spec.md`).
- The replay plays once and rests lit, with a Replay checkbox, instead of holding 3 s and looping (Q5 A).
- "Steps approved by Oskari" reads U3's `loopExits` source with exit `approved` (Q6 A, review fix R-07).
- The control-room look stays inside the live graph panels (Q7 A).

### Note from Deployment Execution, restyle of the reading pages (2026-12-29)

Replaces what this document and `rules.md` BR4 say about the general diagrams (design: `docs/superpowers/specs/2026-12-29-reading-pages-design.md`):

- `GeneralDiagram` has one size and draws only Home's two method cards, as shapes without words.
- `GuideDrawing.astro` fills `guide-general` (size `guide`) and `guide-card-thumbnail` (size `row`). Its geometry is in `guide-drawing.ts`, its words in `general.ts` (`GRAPH_SENTENCES`, `LOOP_MOMENTS`). `GENERAL_LOOP` is gone. It carries no number, as BR4.1 asks.
- `layoutAgentGraph` draws balls and spools. On phones the agents stand on the left and the context on the right.
