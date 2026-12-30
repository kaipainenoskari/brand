# Deployment Execution questions

Builds on: `operation/deployment-pipeline/cd-config.md`, `operation/deployment-pipeline/deployment-strategy.md`, `operation/environment-provisioning/environment-inventory.md`, and `construction/build-and-test/test-results.md`.

## The stage's standard topics, already answered

- **Pre-deployment checks:** the full check passed on 2026-12-28 with 2,200 tests. It runs again just before the push.
- **Database migrations and dependent services:** none. The site is static files.
- **Deployment window:** none is needed. Nothing is live yet, and the site stays behind a login until Oskari opens it.

## What the first push would make public (searched on 2026-12-28)

- 1,438 files, 14 MB. No token, key or password pattern, and no plain email address of Oskari's.
- The site's texts are almost all still `TODO:` placeholders: the identity line, both bios, "At Smartly", four claims, the experience dates and lines, two projects, both guides and three notes.
- The build record holds the answers Oskari typed, word for word. One of them is about their manager.
- Git on this computer signs commits with Oskari's plain email address. The one commit on GitHub uses GitHub's private address instead.

## Q1. [Operations] When the code goes to GitHub
A. Now, with the placeholders: commit everything to a new branch `first-release` and push it, so the first GitHub run and the Vercel preview are tested early. The texts are written afterwards, and the site stays closed until they are done (recommended)
B. After the texts are written: nothing is pushed until every placeholder is replaced
X. Other (please specify)

[Answer]: A

## Q2. [Product] Small corrections before anything becomes public
A. Make all three (recommended):
   - the identity line's placeholder says "Software Engineer" instead of "Applied-AI engineer", and drops "his"
   - the comment in `src/data/brand.yaml` that says the manager reviews the "At Smartly" text says that Oskari reviews it
   - commits in this repository are signed with GitHub's private address, not the plain email
B. Only the commit address
X. Other (please specify)

[Answer]: A

## Q3. [Compliance] The typed answers in the public record, such as "my manager will not review, I'll review"
It stands in the decision log, in a few record files and in `src/data/receipts.json`. No page of the site shows it. Once pushed, it cannot be fully taken back.
A. Leave the record as it was written (recommended: it is neutral, and the site promises an honest record)
B. Reword it first. The assistant changes the files it may edit, and Oskari changes four lines in the decision log
X. Other (please specify)

[Answer]: A

## Found before the push: the site does not fit the full record

The full check failed on 2026-12-28 after `bun run receipts`. The receipts file had last been refreshed partway through Construction, so every earlier check, Build and Test included, ran on a shorter record. The full record has 60 steps, 51 loops and 358 findings.

- `/work` is 69.1 KB compressed; the limit is 60 KB (NFR1.3). Its charts have 2,021 elements; the limit is 2,000 (NFR1.13).
- Home's charts have 1,827 elements; the limit is 1,400. The loop chart draws 51 rings, and their labels are too small to read.
- Smaller failures: 33 steps have no one-line description, a check trips over a date quoted in a finding, another over a token's name quoted in the record, and one test compares today's replay size with an old estimate.

## Q4. [Design] The loop chart on Home
A. Show 15 rings: the six planning steps, and the code step of each of the nine parts, labelled with the part's name. A line says how many loops there are in all and links to the Work page (recommended)
B. Keep all 51 rings and raise Home's limit from 1,400 to 2,200, the number approved for the largest case
X. Other (please specify)

[Answer]: X. Let's rethink how we want to show the page. The most important part is how the UI looks like. We want to show great frontend skills and visualizing these concepts well is easier said than done. We should spend time here.

## Q5. [Design] The Work page
A. List every finding once. Each step links to its findings in that list instead of repeating them, which brings the page to about 49 KB. Raise the chart limit from 2,000 to 3,000, the number approved for the largest case (recommended)
B. Move the findings list to a page of its own, with the same chart limit
X. Other (please specify)

[Answer]: X. Where does the 60kb limit come from? Can it budge? (settled by the design approval below: 100 KB)

## Q4 and Q5, followed up in chat

- **Direction (message f9769909):** "C, and why would we want to avoid scripts? We want to go crazy with the visuals and create a wow moment for anyone viewing it, we'd need scripts for that imo".
- **Prototype (message 78fcbd69):** "Yes, build it".
- **Written design (message 2afc2b26):** "Approve the design". It allows one script from the site's own address, makes Home always dark, raises the page limit to 100 KB and lists every finding once. See `docs/superpowers/specs/2026-12-28-home-loop-story-design.md`.
