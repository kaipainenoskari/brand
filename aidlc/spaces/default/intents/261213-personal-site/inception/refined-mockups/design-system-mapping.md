# Design system mapping

Builds on: `mockups.md`, `interaction-spec.md`, answers Q1-Q3 and Q6. There is no existing design system or component library. The site gets a small set of its own design tokens as CSS custom properties, and the Astro components listed in `interaction-spec.md`. No UI framework or component library is added, which keeps the pages light (NFR1).

## Colour roles (Q2 B, Q6 A)

Values are starting points. Build and Test checks every text and control pair against WCAG 2.1 AA in both modes; any pair that fails is adjusted, never the target.

| Token | Light | Dark | Use | Contrast target |
|---|---|---|---|---|
| `--bg` | #FAFAF7 | #141414 | Page background | — |
| `--text` | #1A1A1A | #EDEDEA | Body text and headings | 4.5:1 on `--bg` |
| `--muted` | #5C5C58 | #A3A39E | Dates, labels, gists | 4.5:1 on `--bg` |
| `--rule` | #DCDCD6 | #2E2E2C | Card borders and dividers | decorative, none |
| `--accent` | #1F4FD1 | #8CA8FF | Links and focus ring | 4.5:1 on `--bg` |
| `--surface` | #FFFFFF | #1C1C1C | Receipt cards | text still 4.5:1 |
| `--line` (rev 2) | #6E6E69 | #8F8F8A | Diagram lines, node borders | 3:1 on `--bg` |
| `--series-1` (rev 2) | #1A1A1A | #EDEDEA | Chart: decisions, solid line | 3:1 on `--bg` and on `--band` |
| `--series-2` (rev 2) | #1F4FD1 | #8CA8FF | Chart: findings raised, long dash | 3:1 on `--bg` and on `--band` |
| `--series-3` (rev 2) | #5C5C58 | #A3A39E | Chart: findings settled, dotted | 3:1 on `--bg` and on `--band` |
| `--band` (rev 2) | #F0F0EA | #1E1E1C | Phase bands, alternating with `--bg` | decorative; band labels use `--muted` at 4.5:1 |

- Mode follows `prefers-color-scheme`, with no toggle and no stored setting.
- There is one accent only. The chart's second series reuses the accent as a line colour, never for text; the dash pattern carries the meaning. Outcome words ("settled", "raised") use `--muted` plus the word itself, never colour alone.

## Type (Q1 D, Q3 B)

| Token | Value | Use |
|---|---|---|
| `--font-text` | One self-hosted variable sans-serif, open licence, Latin subset only, WOFF2, `font-display: swap`; candidates Inter or Source Sans 3, chosen in Construction | Reading text, headings |
| `--font-mono` | `ui-monospace, SFMono-Regular, Menlo, Consolas, monospace` (system, no download) | Counts, dates, receipt labels, stage names |
| `--step-0` | 1.0625 rem (17 px), line height 1.6 | Body |
| `--step-1` | 1.25 rem | h3 |
| `--step-2` | 1.5 rem | h2 |
| `--step-3` | clamp(1.75 rem, 4vw, 2.5 rem) | h1 identity line |
| `--mono-size` | 0.875 rem, uppercase for labels with 0.04 em letter spacing | Receipt labels |

Weights: 400 for text, 650 for headings, both from the one variable font file.

## Space and layout

| Token | Value |
|---|---|
| `--space-1` to `--space-6` | 4, 8, 16, 24, 40, 64 px |
| `--measure` | 68 ch, the reading column |
| `--page-max` | 1040 px, the receipt grid |
| `--radius` | 4 px on cards; none elsewhere |

## Components to build

| Component | From | Requirements |
|---|---|---|
| BaseLayout | Header, `main#main`, footer, skip link, colour-mode tokens | FR10.1, NFR2 |
| SiteHeader | interaction-spec | FR10.1, FR10.2 |
| SkipLink | interaction-spec | NFR2 |
| ReceiptCard | interaction-spec | FR2.2, FR2.5, FR3.2 |
| TimelineStep | interaction-spec | FR4.1 |
| NoteListItem | interaction-spec | FR3.3, FR5.3 |
| ContactLine | interaction-spec | FR6.3 |
| NoteLayout | Single note with sources section | FR5.2 |
| CodeBlock | interaction-spec | NFR4 |
| AgentGraph (rev 2) | interaction-spec | FR2.8, FR3.5, FR4.3, FR4.5 |
| LoopDiagram (rev 2) | interaction-spec | FR2.7, FR3.5, FR5.4 |
| LoopChart (rev 2) | interaction-spec | FR4.4, FR4.5 |
| GuideCard (rev 2) | interaction-spec | FR5.3 |
| GuideLayout (rev 2) | Guide page: general part, "In this build", sources | FR5.2, FR5.4, FR5.5 |

## Performance budget (NFR1)

- One variable font file (Latin subset, WOFF2) of at most 60 KB. No other font downloads.
- (rev 4) One script on Home and Work only: `/scripts/loops.js`, at most 8 KB minified, loaded with `defer`. Other pages ship no script. The homepage keeps a performance score of at least 90 (NFR1), because the graph is drawn in HTML and the script only adds interaction.
- (rev 2, superseded by rev 4 on Home and Work only) No client-side JavaScript; every other page still ships none. Diagrams are inline SVG; the Work page's diagrams and chart together add at most 30 KB of HTML (rev 2).
- The About photo is served at 1x and 2x of 160 px in a modern format, with width and height set so the layout does not jump.
- Together these are meant to keep every page at or above 90 in Lighthouse's mobile test. Build and Test measures it.

## Revision 3: control-room tokens (homepage hero and the Work graph)

| Token | Value | Use | Contrast target |
|---|---|---|---|
| `--cr-bg` | #0B0D10 | Hero background | — |
| `--cr-text` | #E8EAED | Hero text | 4.5:1 on `--cr-bg` |
| `--cr-muted` | #8A9099 | Counter, labels | 4.5:1 on `--cr-bg` |
| `--cr-line` | #5A6573 | Resting lines and rings (rev 4: raised to about 3:1) | 3:1 on `--cr-bg` |
| `--cr-signal` | #5CF2C4 | Pulses, lit nodes, focus inside the hero | 3:1 on `--cr-bg` |
| `--cr-glow` | #5CF2C4 at 35% | Soft glow on active nodes only (filter drop-shadow) | decorative |

- The control-room tokens apply inside the hero section and the Work graph only. The rest of the site keeps the revision 1 tokens.
- Mode: the hero is dark in both system modes. That is a deliberate stage, and the rest of the page follows the system setting.
- There is still no gradient fill and no glass effect (NFR12). The glow is the only soft effect, and only on lit nodes.

## Revision 4 additions

| Token | Value | Use | Contrast target |
|---|---|---|---|
| `--cr-review` | #FF7A7A | Review station and findings count | 3:1 on `--cr-bg` |
| `--cr-human` | #FFD166 | Oskari node, gold decision pulse | 3:1 on `--cr-bg` |

- **Performance (review fix M3).** Only `transform` and `opacity` animate. Glow is a static layer whose opacity changes. The script stops off screen. Build and Test gates the homepage on a Lighthouse mobile run of at least 90, measured with the live graph in place.
- **Single accent (review fix L2).** Inside the control-room hero there are three signal colours (signal, review red and human gold), each tied to one meaning and named in the legend. The rest of the site keeps the one-accent rule.
