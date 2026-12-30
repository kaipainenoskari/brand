# Wireframes (low fidelity)

Builds on: `ideation/intent-capture/intent-statement.md` (identity line; anti-goals: no hype, no template look, only traceable numbers), `ideation/scope-definition/scope-document.md` (launch pages) and `ideation/scope-definition/intent-backlog.md` (items 3-9). Answers: `rough-mockups-questions.md` Q1-Q6.

Boxes show structure only; no colours, fonts or visual style yet. Text in quotes is placeholder wording.

## Proposed structure (Q3: design proposes)

Four pages and a page per note. Few pages keeps the 30-second path short for recruiters, and the homepage carries the proof itself.

```
Home ──┬── Work ── "How this site was built" (receipt detail)
       ├── Notes ── one page per note
       └── About ── Smartly, experience and education, contact
```

| Page | Holds | Backlog items |
|---|---|---|
| Home | Identity line; 3-4 claims, each with its receipt | 3 |
| Work | "How this site was built"; brief mentions of Chess Prep and lichess-move-db; Chess Coach after launch | 4, 7, 11 |
| Notes | 2-3 notes at launch | 6 |
| About | Smartly section; experience and education (Software Project 3 as a short entry); contact | 5, 7 |
| GitHub profile (off-site) | Identity line, claims, links back to the site | 8 |
| LinkedIn paste checklist (off-site, for Oskari only) | Each profile field, ready to paste | 9 |

## Receipt pattern (Q4: design proposes)

A receipt is a **claim, a plain-language summary, a few counts, and a link to the record**. Readable first; the numbers support the sentence, never replace it. Every count links to where it came from (C-06).

```
+-----------------------------------------------------------+
| OWNERSHIP  "I ship whole things, not tickets"             |
| "This site went from idea to launch through 22 reviewed   |
|  steps; every decision is written down."                  |
| [ 22 stages ] [ 40 decisions ] [ 3 review findings fixed ]|
| See the record ->                                         |
+-----------------------------------------------------------+
```
(The numbers above are placeholders, not real counts.)

## What backs each homepage claim at launch

At launch the only build record is this site's own (Chess Coach follows after launch, scope Q7). Each claim therefore points at what exists on launch day. A claim with no countable record shows its summary and link but **no counts**, so nothing untraceable appears (C-06).

| Claim | Evidence at launch | Counts shown | "See the record" opens |
|---|---|---|---|
| Ownership | This site's build record, from idea to launch | Yes: stages, decisions, review findings, from the record | Work > "How this site was built" (timeline top) |
| Trust | Review findings raised on this site's build and how each was settled; Smartly practice (C-04) | Yes for review findings; none for Smartly | Work > the timeline's review-findings view |
| Applied AI | Notes on applied AI (thesis public parts, C-01; agent workflows); this site built with agents | No | Notes list |
| Scaling to team | Software Project 3 as Scrum Master (C-03); spreading AI practice at Smartly (C-04) | No: there is no public record to count | About > "At Smartly" |

When Chess Coach lands, Ownership and Applied AI gain a second record and may then show its counts.

## Home (desktop)

```
+-----------------------------------------------------------+
| Oskari Kaipainen          Work   Notes   About            |  header + nav
+-----------------------------------------------------------+
|                                                           |
|  "Applied-AI engineer who takes ownership and builds      |  h1: identity line
|   trust, on his way to scaling that to team level."       |
|                                                           |
|  +---------------------+  +---------------------+         |
|  | Applied AI          |  | Ownership           |         |  3-4 receipts
|  | summary + counts    |  | summary + counts    |         |  (pattern above)
|  | See the record ->   |  | See the record ->   |         |
|  +---------------------+  +---------------------+         |
|  +---------------------+  +---------------------+         |
|  | Trust               |  | Scaling to team     |         |
|  +---------------------+  +---------------------+         |
|                                                           |
|  Latest notes: title · title · title                      |
+-----------------------------------------------------------+
| email · GitHub · LinkedIn                                 |  footer
+-----------------------------------------------------------+
```
Accessibility: h1 identity line, h2 per receipt; header / nav / main / footer; keyboard starts at a "skip to content" link, then nav.

## Home (phone)

```
+-------------------------+
| Oskari K.        Menu   |
+-------------------------+
| "Applied-AI engineer    |
|  who takes ownership    |
|  and builds trust..."   |
+-------------------------+
| Applied AI              |
| summary + counts        |
| See the record ->       |
+-------------------------+
| Ownership  ...          |
| Trust  ...              |
| Scaling to team  ...    |
+-------------------------+
| Latest notes            |
+-------------------------+
| email · GitHub · LinkedIn|
+-------------------------+
```
Same order as desktop; receipts stack in one column (Q5: phone and desktop equally).

## Work

```
+-----------------------------------------------------------+
| header + nav                                              |
+-----------------------------------------------------------+
| h1 "Work"                                                 |
| h2 "How this site was built"                              |
|    short story, then the receipt timeline:                |
|    Ideation ── Inception ── Construction ── Operation     |
|    each step: what was decided, what review found         |
| h2 "Also"                                                 |
|    Chess Prep: one line + link                            |
|    lichess-move-db: one line + link                       |
+-----------------------------------------------------------+
```
Accessibility: h1 page title, h2 per section, h3 per timeline step; main landmark; keyboard enters at the first h2 link.

## Notes (list and single note)

```
LIST                                  SINGLE NOTE
+------------------------------+      +------------------------------+
| h1 "Notes"                   |      | h1 note title                |
| title · date · one-line gist |      | date · reading time          |
| title · date · one-line gist |      | body text                    |
| title · date · one-line gist |      | sources and credits (C-02)   |
+------------------------------+      | <- All notes                 |
                                      +------------------------------+
```
Accessibility: h1 title, h2 sections in a note; main + article; keyboard enters at the first note link.

## About

```
+-----------------------------------------------------------+
| h1 "About"                                                |
| h2 "At Smartly"   own practice and lessons only (C-04)    |
| h2 "Experience"   Smartly · Bonwal Oy · Aalto course      |
|                   assistant · Software Project 3 (C-03)   |
| h2 "Education"    MSc · BSc                               |
| h2 "Contact"      email · GitHub · LinkedIn (C-05)        |
+-----------------------------------------------------------+
```
Accessibility: h1, h2 per section; main landmark; keyboard enters at the first link in "At Smartly".

## GitHub profile (backlog item 8)

Mirrors the homepage so all three places tell the same story (consistency check). Fed from the same brand data.

```
+-----------------------------------------------------------+
| Profile fields: name · one-line bio (identity line,       |
| shortened) · website link                                 |
+-----------------------------------------------------------+
| README                                                    |
| h1 name                                                   |
| identity line                                             |
| - Ownership: one line -> link to the site's receipt       |
| - Trust: one line -> link                                 |
| - Applied AI: one line -> link to Notes                   |
| - Scaling to team: one line -> link to About              |
| Now: what I work on (Smartly practice, C-04)              |
| Latest notes: title -> link (up to 3)                     |
| Contact: email · LinkedIn · site                          |
+-----------------------------------------------------------+
| Pinned repositories: set by hand (listed in the checklist)|
+-----------------------------------------------------------+
```
The same counts rule applies: a count appears only where the site shows it.

## LinkedIn paste checklist (backlog item 9)

A document only Oskari reads. LinkedIn cannot be updated automatically (T-02), so each field is ready to paste, at or under LinkedIn's length limit.

```
+-----------------------------------------------------------+
| h1 "LinkedIn update"                                      |
| What changed since the last publish: list, or "nothing"   |
|-----------------------------------------------------------|
| [ ] Headline        text  (length / limit)                |
| [ ] About           text  (length / limit)                |
| [ ] Experience      one block per role, same order as     |
|                     About page                            |
| [ ] Featured        links: site, chosen notes             |
| [ ] Photo / banner  set by hand                           |
| [ ] GitHub pinned repositories  set by hand               |
+-----------------------------------------------------------+
```
Each field's wording matches the site and the GitHub profile; any field over its limit is flagged, never cut silently.

## Screen states

| State | Where | Behaviour |
|---|---|---|
| Empty | Notes list before launch content | Not shipped empty: launch needs 2-3 notes (scope) |
| Partial | Work before Chess Coach lands | Work shows only what exists; no "coming soon" placeholder |
| Long content | Receipt summaries, note titles | Summaries kept to two sentences; titles wrap, never truncate |
| Missing record | A receipt whose record is missing | The receipt is left out rather than shown without proof (C-06) |
| Error | Unknown address | A plain "page not found" with links to Home and Notes |

Loading states are not needed: the pages hold no live data.

## Accessibility baseline (Q6: basic good practice)

No formal level is set. Good practice still means: one h1 per page, real landmarks, a skip link, visible keyboard focus, text alternatives for images, and no motion that ignores the reader's reduced-motion setting (the design brief asks for this).
