# Work page scene: design

Date: 2026-12-29 · Owner: Oskari Kaipainen · Status: approved by Oskari on 2026-12-29

## Why

Oskari was not happy with the Work page: it is 17 screens of tables, the agent graph is weak, and it does not match Home. The page should also show that they are always researching agentic workflows and harnesses. Their other projects do not add to that, so they leave the page.

**It succeeds when** a visitor can open one loop within seconds, see which agents worked on it, and leave knowing how Oskari thinks about building with agents.

**It fails if** it hides the evidence, runs badly on a phone, or says something about Oskari's work that they did not say.

## What the visitor gets

### Work

1. **The scene.** The build as a ring, filling the screen, with the agents inside it as balls of thread: orchestrator, two reviewers, developer, the shared record and Oskari. It replays the build step by step. There is a Pause button.
2. **One loop.** Picking a loop on the ring or in the row below moves the camera in. The agents that worked on it reach out to it. A panel lists each check, what it found, a link to its review, and how the step ended.
3. **How Oskari thinks about agents**, under the heading "Trust is something you build". Five principles, each with the reasoning and something they built or saw: agents should prove their work (credited to Lauren Tan), if a rule matters make it a check, give context then get out of the way, autonomy comes after trust, and good engineering matters more now. A loose thread runs beside them. Then the questions they are working on, including the thesis, and the work they are learning from: pstack, AI-DLC, Agent Skills and Skills For Real Engineers.
4. **A link to the full record.**

Work becomes always dark, like Home.

### Full record (new page, `/record/`)

Today's Work page content moves here: the agent table, loop table, running totals, timeline and findings, each number still linked to its source. It is not in the main menu. Work links to it, and so do Home and the guides where they pointed at those sections.

## Honesty rules

- Agents, checks, verdicts and approvals come from the record. An agent lights up only for a step it worked on.
- Gold is only for a result Oskari approved. The panel says when they approved only the plan.
- The panel says in one plain sentence what a failed check found, written from its review and linked to it. (Changed 2026-12-30: it used to quote the reviewer, which visitors could not follow.)
- The principles come from Oskari's interview answers of 2026-12-29, edited, and Oskari approves the wording. The page never says "I've tried". Things they have only studied appear as open questions, never as experience. Unannounced plans, colleagues and internal details of their work are left out.
- A study is quoted only for what it found, with a link.

## Approaches

| Approach | For | Against |
|---|---|---|
| **A. One scene to explore (picked)** | shows the agents and the loops together; one step is easy to look up | most new code |
| B. A second scroll story | impressive | close to Home; hard to look up one step |
| C. Tidy the old page | smallest change | the least memorable |

## How it is built

- It reuses Home's ring, camera and drawing code. The agents and the threads between them are new.
- Placement, timing and camera are plain functions with unit tests. The drawing script only draws them.
- The research text lives in one file that Oskari can edit, `src/data/research.yaml`.
- **Without scripts or 3D graphics:** the still ring, a plain list of every loop, and the research section.
- **Reduced motion:** no replay and no camera flight. Picking a loop shows it at once.
- **Keyboard and screen reader:** every loop is a real button, and the panel is ordinary text.

## Limits and rules that change

| Rule | Today | New |
|---|---|---|
| Script size per page | 20 KB compressed | unchanged (the prototype is 13 KB, step data included) |
| Page HTML | 100 KB compressed | unchanged; Work gets much smaller |
| Agent graph, totals chart, timeline and findings | on Work | on the full record page |
| Other projects | listed on Work | not shown on the site; they stay in the brand data |
| `src/data/brand.yaml` | two claims link to `/work#timeline` and `/work#findings` | the same sections on `/record` |

The affected requirements (FR4, FR5.5) get dated notes. Old links to the moved sections of `/work/` go to `/work/` itself, because the site is not public yet.

## Checks

- Unit tests within the 80% floor, the full check, and `verify:built` rules for the new page.
- Chrome, Firefox and WebKit at desktop and phone size: mouse, touch, keyboard, reduced motion, scripts off, and 3D graphics missing.
- Speed and accessibility measured on the Vercel preview, with at least 90 for phone speed.
- An independent review, recorded in AI-DLC, with a second one if it finds problems.
- When everything passes, it is committed and pushed to `first-release`.

## Not included

Changes to the guides, the notes or the About page.

## Calls made while building

- The ring on Home links to `/work/`, not to the full record: every loop can be opened there.
- An outcome can be two sentences, when a result was fixed after its last check and then approved.
- The principles are not dimmed while scrolling, so all text keeps its contrast.
- The words go below the picture on screens up to 900 pixels wide.
