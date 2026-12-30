# Refined Mockups: questions

Builds on: `ideation/rough-mockups/wireframes.md`, `ideation/rough-mockups/user-flow.md`, `inception/requirements-analysis/requirements.md`. There are no user stories in this plan, so the screens follow the requirements' FR IDs.

## Q1. [Trade] Visual direction
A. Editorial: serif headings, plenty of white space, reads like a well-set report
B. Engineering log: monospace throughout, receipts look like printed log cards
C. Plain minimal: one sans-serif, almost no decoration
D. Plain sans-serif for reading, monospace only for counts, dates and receipt labels, so the proof looks like data and the prose stays easy to read (recommended)
X. Other (please specify)

[Answer]: D (recommended; Oskari said "let's continue" without picking, taken as the recommendations)

## Q2. [Trade] Light and dark
A. Light only
B. Light and dark, following the reader's system setting, with no toggle (recommended)
C. Light and dark with a toggle on the page
D. Dark only
X. Other (please specify)

[Answer]: B (recommended; Oskari said "let's continue" without picking, taken as the recommendations)

## Q3. [Trade] Fonts
A. System fonts only: fastest, no download, looks slightly different per device
B. One self-hosted font for text plus a system monospace: consistent look, small download (recommended)
C. Two self-hosted fonts (text and monospace)
D. Design proposes after the visual direction is set
X. Other (please specify)

[Answer]: B (recommended; Oskari said "let's continue" without picking, taken as the recommendations)

## Q4. [Trade] Work timeline
A. Every step fully shown in one long list
B. Grouped by phase; each step shows one line (what was decided), and opens to show the review findings and record link; works without JavaScript (recommended)
C. One row per phase with a count only; the record link carries all detail
D. Design proposes
X. Other (please specify)

[Answer]: B (recommended; Oskari said "let's continue" without picking, taken as the recommendations)

## Q5. [Trade] Phone navigation
A. A "Menu" button that opens the four links, as the wireframes and FR10.2 have it
B. The links stay visible in one row, because Work, Notes and About fit at 375 px; no menu button, no JavaScript (recommended; FR10.2's menu becomes unnecessary and is reworded at the next requirements touch)
C. A fixed bar at the bottom of the screen
D. Design proposes
X. Other (please specify)

[Answer]: B (recommended; Oskari said "let's continue" without picking, taken as the recommendations)

## Q6. [Trade] Accessibility level for colours and contrast
A. Basic good practice as agreed, plus WCAG 2.1 AA contrast (4.5:1 text, 3:1 controls) checked in both colour modes (recommended)
B. Basic good practice only, no contrast target
C. Full WCAG 2.1 AA audit of every page
D. WCAG AAA contrast (7:1)
X. Other (please specify)

[Answer]: A (recommended; Oskari said "let's continue" without picking, taken as the recommendations)

## Revision 2 (2026-12-16): the instructional site

These questions cover only what requirements revision 2 adds. Q1-Q6 stand.

## Q7. [Trade] How the agent graph diagram is laid out

A. Three layers top to bottom: orchestrator; subagents in a row with how many times each worked; shared saved context at the bottom, with lines for who reads and writes what. Stacks on a phone
B. Hub and spokes: orchestrator in the middle, subagents around, context as a ring
C. A table only
X. Other (please specify)

[Answer]: A (recommended)

## Q8. [Trade] How the loop is drawn

A. Three labelled steps in a cycle (Draft, Review, Decide, back to Draft), with the real numbers for one step whose approval is recorded beside it
B. A straight line with one arrow looping back
C. Text only
X. Other (please specify)

[Answer]: A (recommended)

## Q9. [Trade] The loop chart on the Work page

A. Line chart of running totals (decisions, findings raised, findings settled) across the build's steps, with light phase bands and a table with the same numbers below
B. One bar group per step
C. One small chart per phase
X. Other (please specify)

[Answer]: A (recommended)

## Q10. [Trade] Homepage order

A. Identity line; the two diagrams side by side (stacked on phones), each with one sentence, "Read the guide" and "See it in this build"; then the four claims; then latest guides and notes
B. Identity line, claims first, then the diagrams
X. Other (please specify)

[Answer]: A (recommended)

## Q11. [Trade] The Guides page

A. The two guides first as larger entries with a small version of their diagram and a one-line summary; then the three notes as a dated list
B. One plain list of all five, newest first
X. Other (please specify)

[Answer]: A (recommended)

## Revision 3 (2026-12-16): a live graph

Oskari asked for changes at the approval (message ed5fbb9a): "I want the graph to look kinda like a neural net, or a chain of command, where the user sees things moving. The UI should be super fucking cool, so a recruiter will be like wow and also see how cool the way I build is"

## Q12. [Trade] The shape of the graph

A. Chain of command laid out like a neural net, top to bottom: orchestrator; one node per real subagent run (every review pass and developer build), grouped by role; shared context at the bottom; thin lines between layers; each node links to its record
B. One node per role only
C. An org-chart tree
X. Other (please specify)

[Answer]: A (recommended)

## Q13. [Trade] How things move

A. Replays the build in its real order over about 20 seconds, then loops; pulses run orchestrator to subagent to shared context; nodes light up during their run; a counter names the current step
B. Steady ambient flow, not tied to real order
C. Plays once on load, then stops
X. Other (please specify)

[Answer]: A (recommended)

## Q14. [Trade] Interaction

A. A small self-hosted script: hover or tap a node to light its path and see what it did; play, pause and a scrubber. Without the script the CSS replay still runs and every link works
B. No script; CSS animation and hover only
X. Other (please specify)

[Answer]: A (recommended)

## Q15. [Trade] The overall look

A. Dark "control room" homepage with the live graph as the full-width hero, one bright signal colour for pulses and active nodes, a soft glow only on active nodes, mono labels; guides and About stay calm and readable
B. Keep the light, quiet look and make only the graph bold
C. Bold and dark everywhere
X. Other (please specify)

[Answer]: A (recommended)
