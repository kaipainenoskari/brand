# Guides, About and Record restyle: design

Date: 2026-12-29 · Owner: Oskari Kaipainen · Status: approved by Oskari on 2026-12-29

## Why

Home and Work are near-black with green thread drawings. Guides, the notes, About and the full record still have the first look: grey, blue accents, flat diagrams. Moving from Work to About feels like changing site. Oskari asked for them to match on 2026-12-29.

**It succeeds when** every page is plainly the same site, and the reading pages stay quiet and quick to read.

**It fails if** the drawings get in the way of the text, or a number loses its link to the record.

## What the visitor gets

- **Every page:** Home's colours, type, header and spacing.
- **Guides:** each guide gets a wide row with its own thread drawing. Notes are a plain list below.
- **Loops guide:** opens with one thread that pulls through write, problem found, fix, passed and Oskari's approval as the page scrolls. The long running-totals table is closed until someone opens it.
- **Agent graphs guide:** the agents are the balls of thread from Work. Picking one lights the threads it is connected by and says what they mean.
- **Notes:** the same reading column, without a drawing.
- **About:** a larger photo beside the short bio, then a thread that runs down the page with a curl at each role, like the one beside the principles on Work.
- **Full record:** links to each section, the main counts in large type, the agent graph as balls of thread, and the chart in the new colours. Every table, list and link stays.
- **404:** the same colours.

## Approaches

| Approach | For | Against |
|---|---|---|
| **A. Same look, one drawing per page (recommended)** | clearly one site; the text stays in charge | two new drawings to build |
| B. Only change colours and spacing | smallest change | flat diagrams beside the 3D ones still look like another site |
| C. A full 3D scene on every page | most spectacular | competes with the text and with Home and Work; heavier on phones |

## Rules that change

| Rule | Today | New |
|---|---|---|
| Light mode | these pages follow the visitor's system setting | the whole site is always dark; printing stays dark text on white |
| Note title | "Agent workflows I tried" | "Choosing an agent workflow", also in its address and in the GitHub profile draft |

Unchanged: script and page size limits, the security policy, the 80% test floor, and the text Oskari still has to write.

## How it is built

- The drawings are SVG made at build time by tested functions, reusing the thread and ball shapes. A small script adds the scroll and picking.
- **Without scripts:** the finished drawing and the same facts as text. **Reduced motion:** the finished drawing at once.
- **Keyboard and screen reader:** each agent is a real button, and what it is connected to is ordinary text.
- On phones the drawing's labels are large enough to read, at least 14 px.

## Fixed at the same time

- On Work at laptop widths the intro text runs into the ring.
- The label overlaps in the Loops guide go away with the new drawing.

## Checks

The full check, browser tests in Chrome, Firefox and WebKit at desktop and phone size, including a new test that text and drawings do not overlap at 1024, 1280 and 1440 px wide, and an independent review recorded in AI-DLC.

## Not included

Oskari's own texts, and any change to Home.

## Calls made while building

- The bio is About's main heading, in place of the word "About".
- On the full record, the agent graph's lines carry no verbs. The list below it says each one, as before.
- The full record opens with the six loop totals it already had, not four new ones.
- The footer lines up with the header on every page, Home and Work included. Nothing else on Home changed.
- On screens up to 360 px, two agent names take two lines so that none touch.
