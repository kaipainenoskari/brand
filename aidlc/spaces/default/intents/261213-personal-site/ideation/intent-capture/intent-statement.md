# Intent Statement: Personal site and brand

This work builds the personal site and brand repo described in Oskari's approved design brief, `docs/superpowers/specs/2026-12-13-personal-site-design.md`, using that brief as the request. [desc]

## Problem Statement

- The old portfolio is a generic full-stack resume built around Sudoku and Wordle solvers. It does not show what kind of engineer and person Oskari is. [Q1]
- His GitHub and LinkedIn profiles are not fed from one source, so the three public places that describe him are maintained separately. [Q1]
- What is missing is one public identity, stated in one line as "an applied-AI engineer who takes ownership and builds trust, on his way to scaling that to team level", and shown through evidence from real build records ("receipts") rather than through claims that read as hype. [Q1]

## Core Idea

- The site is itself built with AI-DLC and publishes its own build record as receipts; the Chess Coach work is the bigger proof; short notes show the thinking. [Q1]

## Anti-Goals (fails even if it works)

- Reads as hype or as looking down on other engineers. [Q1]
- Overclaims seniority. [Q1]
- Leaks Smartly-internal detail or thesis detail that is not cleared for publication. [Q1]
- Looks like a template portfolio. [Q1]
- Shows numbers a reader cannot trace to a real record. [Q1]

## Target Customer

| Reader | Who they are | What they need from the site | Source |
|---|---|---|---|
| Primary: the hiring reader | Someone hiring for applied-AI roles, for example an Applied AI Architect or Forward Deployed Engineer at Anthropic | To come away thinking "close, and worth a conversation" | [Q1] |
| Smartly colleagues | People Oskari works with at Smartly, including his manager | The Smartly section has to read right to them | [Q5] |
| Fast-skimming recruiters | Recruiters and generalist screeners | A 30-second path to the proof | [Q5] |
| Oskari, as the one who keeps it current | The only person who builds and maintains it | One source of truth: the brand repo feeds the website, the GitHub profile and a LinkedIn paste checklist | [Q1] [memory:M1] |

## Success Metrics

- **Consistency check, before launch (pass or fail):** the site, the GitHub profile and LinkedIn tell the same story, and every claim on them links to proof, checked against a short list. [Q10]
- **Traceable numbers (pass or fail):** no number on the site that a reader cannot trace to a real record. [Q1]
- Beyond these two checks, no further success measures are defined for this work. [Q2] [Q10]

## Initiative Trigger

- **Positioning:** Oskari is not job searching yet, but wants his public story to match his current work before the next opportunity comes. [Q3]
- **Timing:** there is no fixed launch date; quality comes before speed. [Q4]

## Initial Scope Signal

- **Workflow-selected scope:** `classic` (workflow-selected). [scope]
- **User-confirmed product boundary, in:** the website, the GitHub profile and the LinkedIn paste checklist, all fed from the brand repo. [Q1] [Q8]
- **User-confirmed product boundary, out of the first version:** a blog content-management system, analytics dashboards, comments, a version of Chess Coach that runs in the browser, and "Ask my agent" (planned for version 1.1). Nothing else is left out. [Q8]

## Assumptions & Open Questions

- Open: Oskari reviews all content himself (Q9), but whether anyone else must clear specific items is not settled: thesis findings (supervisor, or Smartly if the data is Smartly's), naming Lauren Tan as the source of the static-lint-rules approach, and naming the Software Project 3 client. Handed to Feasibility and Scope Definition to resolve. [assumption]
