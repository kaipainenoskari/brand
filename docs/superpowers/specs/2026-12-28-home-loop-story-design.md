# Home loop story: design

Date: 2026-12-28 · Owner: Oskari Kaipainen · Status: approved by Oskari on 2026-12-28

## Why

The site should show strong frontend work and make agent loops easy to understand. The current chart draws 51 identical small rings with unreadable labels. Oskari picked "one loop, then zoom out to all of them", allowed scripts, and approved the prototype's direction.

**It succeeds when** a visitor remembers the picture, can say in one sentence what a loop is, and can open the real record behind it.

**It fails if** it looks like a template, runs badly on a phone, hides the text, or shows anything the record does not support.

## What the visitor gets

### Home

1. **Opening.** The whole build as a ring, then the camera dives into one step. The identity line is readable at once, with a line on where Oskari works and a link to About. One text follows the next without an empty stretch between them.
2. **One loop.** Scrolling follows a real step: written, checked, 12 problems, fixed, checked again, 9 more, passed. Red turns green only when a later check passes.
3. **All loops.** The camera pulls back until the thread closes into a ring around the totals.
4. **Explore.** Pointing, tapping or using the arrow keys selects a curl. Selecting shows which check it was, with a link to its review. Dragging turns the ring.
5. **The rest of Home** (method, proof, latest guides) follows in the same dark look, with ruled rows in place of cards. Home is always dark. Other pages keep following the reader's light or dark setting.

A "Skip the story" link comes first for keyboard and screen reader users.

### Work

- The same ring, without the scroll story, replaces the old loop graph. It can be explored in the same way.
- The list of every loop stays below it as the text version.
- Every finding is listed once. Each step links to its findings in that list.
- The old ring grids, their replay styles and the Pause and Replay checkboxes are removed. The guides keep their small diagrams.

## Honesty rules

- Every curl is one recorded check. Its size comes from the number of findings that were open at that check. Findings that a review repeats only to confirm them as solved are left out (counting rule 3).
- Gold marks only steps that ended with Oskari's recorded approval.
- Checks that found problems and were never run again stay red, and the page says so.
- Numbers in the story come from the record at build time. The build fails if the chosen step no longer has the checks its text describes.

## Approaches

| Approach | For | Against |
|---|---|---|
| **A. Own small WebGL drawing (picked)** | about 7 KB in the prototype, full control of the look, no outside code | more code of our own to test |
| B. The three.js library | less drawing code | many times larger, for features this does not use |
| C. SVG with CSS scroll effects, no script | the strictest security rule stays | no real depth, uneven browser support, no exploring |

## How it is built

- **Shape and story** are plain TypeScript functions: record in, points, colours and camera positions out. They are unit tested.
- **Drawing** is a separate script that takes those values. One script file, served from the site itself, on Home and Work only.
- **Still picture.** The build also draws the finished ring as SVG from the same shape functions. It shows before the script starts, when 3D graphics are missing, and when scripts are off. The story text is then a normal page.
- **Reduced motion:** no opening dive and no turning. Scrolling changes between still views.
- **Moving by itself:** only the final ring turns, with a Pause button. Drawing stops when it is off screen.
- **Text** lives in one content file that Oskari can edit. The prototype's wording goes in as drafts.

## Limits and rules that change

| Rule | Today | New |
|---|---|---|
| Scripts (`vercel.json`) | none allowed | only from the site's own address (`script-src 'self'`) |
| Script size | 0 | at most 20 KB compressed, on Home and Work only |
| Page HTML | 60 KB compressed | 100 KB |
| Drawn chart elements | Home 1,400, Work 2,000 | the still ring is a few long lines, so both limits stay |
| Phone speed score | at least 90 | unchanged |

`verify:built` keeps refusing inline scripts, scripts from elsewhere, and any script on other pages. FR4.5, FR4.6, NFR1.3, NFR1.6 and ADR-010 get dated notes.

## Checks

- Unit tests for the shape, the story steps, the colour rules and the content file, within the 80% coverage floor.
- In Chrome, Firefox and WebKit, at desktop and phone size: the story, exploring by mouse, touch and keyboard, reduced motion, scripts off, and 3D graphics missing.
- Speed, accessibility and contrast measured again with the full record. Oskari tries it on a real phone from the preview.
- The other failures found on 2026-12-28 are fixed in the same work: 33 missing step descriptions, and three checks that trip over the longer record.
- An independent review follows, recorded in AI-DLC as a check on the Diagrams part, with a second one if it finds problems. The redesign then appears on the ring itself.

## Not included

Sound, a light version of the story, and new diagrams for the guides.

## Left to the builder

Exact timing, line thickness and camera path, tuned from the prototype.
