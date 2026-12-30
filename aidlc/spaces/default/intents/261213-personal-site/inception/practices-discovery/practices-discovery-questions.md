# Practices Discovery: Questions

These questions check how the team works: way of working, a thin first slice, testing, deployment and code style. The starting point is what `aidlc/spaces/default/memory/team.md` already says. Much of that text was written for chess-coach, a local app that stores games, so `evidence.md` lists 17 lines that may not fit a static site with a host and its own domain. This file groups them into 11 questions. "Suggested" means the draft's replacement for this site, and the evidence item numbers are given in brackets.

Put the option letter after `[Answer]:`. Where a question says several are allowed, give more than one letter.

## Q1. [Delivery] Way of working: releases and previews (evidence 1, 2)

A. Suggested: Vercel publishes `main`; a git tag marks only milestones such as the launch; a Bolt branch may be pushed to get a preview link, with no pull request
B. Keep the current text: tags "when hosting arrives", nothing about previews
C. Tags for milestones only; no preview pushes
X. Other (please specify)

[Answer]: A

## Q2. [Delivery] Build a thin end-to-end slice first? A walking skeleton is a minimal version that runs the whole way through, built first to prove the pieces connect before the real features go in. (evidence 3)

A. Yes: read the brand data, run the receipts step on one real record, build one page showing one traced receipt; checked with a local build and preview
B. Yes, and the slice must also be live on the host
C. No: build feature by feature
X. Other (please specify)

[Answer]: A

## Q3. [Quality] Testing method and tool (evidence 4, 7)

A. Tests written after each part is built, then run straight away; Vitest with its built-in coverage
B. Same method, tool decided later
C. Tests written first (test-driven)
X. Other (please specify)

[Answer]: A

## Q4. [Quality] What does the 80% coverage floor apply to? (evidence 5)

A. New TypeScript code only (data loading, receipts, the GitHub and LinkedIn generators); content and page markup are checked by the build and smoke check
B. All new code, markup included
C. A lower floor
X. Other (please specify)

[Answer]: A

## Q5. [Quality] Where do checks run? (evidence 6)

A. One command (type check, lint, tests, site build) on my computer before `main`, and the same command in GitHub Actions on every push
B. On my computer only
C. In GitHub Actions only
X. Other (please specify)

[Answer]: A

## Q6. [Delivery] Hosting and environments (evidence 8, 9, 14)

A. Suggested: static site on Vercel's free tier, own domain; the live site is production; preview links act as staging; domain and registrar chosen in Operation
B. Same, but no preview step
C. Keep the current text ("nothing deployed yet")
X. Other (please specify)

[Answer]: A

## Q7. [Delivery] Does every push to `main` that passes the check go live automatically? (evidence 10)

A. Yes, automatically; I can pause publishing in Vercel
B. No: I approve each production release by hand
X. Other (please specify)

[Answer]: A

## Q8. [Delivery] Release, smoke check, undo and data (evidence 11, 12, 13)

A. Suggested: released = check passes + Vercel publish succeeds + smoke check (homepage loads, every menu page opens, each claim's receipt link works); undo = roll back in Vercel, then revert the commit; brand data and receipts exports stay readable after format changes
B. Keep the current wording
C. Suggested release and smoke check, but undo by reverting the commit only
X. Other (please specify)

[Answer]: A

## Q9. [Quality] Should the build fail when a number on the site cannot be traced to its record? (evidence 15)

A. Yes, as a team practice from the start
B. Leave it to Requirements Analysis
X. Other (please specify)

[Answer]: B

## Q10. [Developer] Code style for Astro (evidence 16)

A. TypeScript strict; `.astro`, `.mdx` and `.yaml` files allowed; no plain JavaScript source; Prettier and ESLint with their Astro plugins
B. Keep the current text
X. Other (please specify)

[Answer]: A

## Q11. [Compliance] Which content limits should become permanent rules for all future work in this repo? (evidence 17; several allowed)

A. NEVER publish private repo contents except reviewed aggregates and excerpts
B. NEVER commit the GitHub token or any other secret
C. ALWAYS trace every number shown on the site to a real record
D. None: keep them as requirements only
X. Other (please specify)

[Answer]: B
