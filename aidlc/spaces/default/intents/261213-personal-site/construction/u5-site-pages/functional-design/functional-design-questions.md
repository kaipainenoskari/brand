# Functional design questions: u5-site-pages (site pages)

Builds on: `inception/units-generation/unit-of-work.md` (U5, revision 2, and its hand-offs to U6 and U9), `inception/requirements-analysis/requirements.md` (FR1.2, FR2.3 to FR2.5, FR3.1 to FR3.4, FR4.1, FR4.2, FR5.2 to FR5.5, FR6.1 to FR6.4, FR10.1 to FR10.3, NFR1 to NFR4, NFR6, NFR12), `inception/domain-design/components.md` (Site, ShownNumber, "Who owns the guide checks"), `inception/refined-mockups/` (`mockups.md`, `interaction-spec.md`, `design-system-mapping.md`, `accessibility-checklist.md`), and what U1 to U4 built: the brand data loader, the receipts export with its receipt states and proof rules, the writing loader with its list orders, `index.astro`, `BaseLayout`, `ReceiptCard`, `scripts/verify-built.ts`, the content security policy in `vercel.json` and `astro.config.ts`.

Settled upstream, not asked again: the pages are Home, Guides, one page per guide and note (both under `/guides/<slug>`), Work, About and Page not found, all built at build time with no script in this Unit; the header is the name linking Home plus Guides, Work and About, always visible with no menu button, and the footer holds the email in the `(at)` form, GitHub and LinkedIn; the layout, type scale, colour tokens, light and dark mode by system setting, breakpoints and every component's states, props and accessibility come from the approved mockups; receipts are counted, summary-only or missing, and a missing one is left out with a warning; Ownership links to `/work#timeline` and Trust to the always-visible `/work#findings`; timeline steps are native disclosures, closed by default, with the per-step loop and agents lines; "settled" and "raised" are the only outcome words, with the short note on first use; the Guides page lists guides first, then notes newest first, and Home lists the latest three; drafts are built and listed with one build warning each, and the launch check fails on them; every number is drawn from the export, never typed, and a number that does not trace gives a named warning without failing the build; a stale export only prints a build line, and only the U9 check fails on it; a guide whose worked step is not approved fails the build; each diagram place gets a named, empty slot with its text version until U6 fills it; the page not found is Astro's `404` page, which the host serves for any unknown address; the About photo has alt text and no metadata; the email is never a `mailto:` link.

## Q1. What the page adds to a guide's "In this build" section

Your guide text says "In this build" in words, with no numbers typed in (U4, Q1 A). The page has to add the numbers, the chart slot and the link to the Work page somewhere.

A. The page shows your prose first, then one generated block at the end of the section. For Loops: the worked step's name, its loop numbers (decisions, reviews, findings raised and settled, approval) with record links, the chart slot, and "See it on the Work page". For Agent graphs: the agents that worked on the build with how many times each, the shared context files, and the same Work link. (recommended)
B. The same block, but placed straight under the "In this build" heading, before your prose.
C. A marker line in your Markdown (for example `{{ loop numbers }}`) that the page replaces with the block, so you choose where it sits. This needs a small Markdown add-on.
X. Other (please specify)

[Answer]: A (recommended)

## Q2. What counts as "approved" for the Loops guide's worked step

The build fails when the worked step is not approved (FR5.4). The export records two things: whether the step's loop ended at your gate approval, and any approval of any kind (gate, plan or checkpoint). Today 10 steps end at your gate approval and 12 have some approval.

A. Only a step whose loop ended at your gate approval counts, matching "steps approved by Oskari" on Home and Work. A step key not in the export fails the build too. The failure names the guide file, the step key and what the record shows instead. (recommended)
B. Any recorded approval counts, including plan and checkpoint approvals.
C. Approval as in A, but a step key missing from the export only warns and shows "The record for this is not published yet" (the GuideLayout "no build data" state).
X. Other (please specify)

[Answer]: A (recommended)

## Q3. Which shown numbers the proof rules check, and where the list goes for the launch check

Today the proof rules only check the homepage receipt counts. The Work timeline, the loop table, the agents and a guide's "In this build" also show numbers from the export. The site must also leave the list of shown numbers for the U9 launch check.

A. Every number on every page is checked: each one names the export field it came from, and the receipts proof rules gain one check that its value and link match that field. Same warning lines, never failing the build. The list is written to `out/shown-numbers.json`, which is not published. This changes U3's proof code, with its own tests. (recommended)
B. The same checks, but in a separate check inside the site code, leaving U3's proof code as it is.
C. Only the homepage receipt counts are checked, as now; the other numbers are trusted because they are drawn straight from the export. The list goes to `out/` as in A.
X. Other (please specify)

[Answer]: A (recommended)

## Q4. Where the one-line "what was decided" for each timeline step comes from

The approved Work mockup shows a short line on each closed step ("Settled who the site is for."). The export has no such line: it holds each decision's question and chosen answer, not a summary.

A. A small hand-written file, one line per step, that you edit (`src/data/step-lines.yaml`). A step without a line shows its counts instead ("10 decisions · 3 findings"), and the build warns once per missing line. (recommended)
B. No written line: every closed step shows its counts only, so nothing on the Work page is hand-written.
C. The line is made automatically from the step's first decision ("What your brief already settles: All correct").
X. Other (please specify)

[Answer]: A (recommended)

## Q5. How the Construction part of the timeline is grouped

Construction runs five steps per piece of the site, so with nine pieces it will hold about 45 steps, against 6 for Ideation and 6 for Inception.

A. Under Construction, one small heading per piece ("Skeleton", "Brand data", "Receipts" and so on) with its counts, and its five steps under it, all closed by default. (recommended)
B. One flat list in build order, each step named with its piece ("Brand data · Functional Design").
C. One disclosure per piece that opens to its five steps, so Construction starts as nine lines.
X. Other (please specify)

[Answer]: A (recommended)

## Q6. How much of each review finding the Work page shows

The always-visible "Review findings" section lists every finding. The export has 234 so far, each with the reviewer's full text, often a whole paragraph. The mockup shows a short title per row.

A. Each row shows the finding ID, the step, its outcome word and the first sentence of the text, cut at the sentence end. The full text is one click away in the linked review file. (recommended)
B. Each row shows the full text.
C. The section shows totals per step, each linking to that step's review files, with no per-finding rows.
X. Other (please specify)

[Answer]: A (recommended)

## Q7. What the reader sees about how current the numbers are

The export is rebuilt by hand, so the record usually moves ahead of it between runs. Today that only prints a build line.

A. Work and Home show one quiet line under the numbers, "Counted from the record on <date>", from the export's own date, with a link to the commit it was counted at. Nothing on the page changes when the export is stale. (recommended)
B. No line on the page; the build line and the launch check are enough.
C. As A, plus a visible "the record has moved on since this count" note when the build finds the export stale.
X. Other (please specify)

[Answer]: A (recommended)

## Q8. The reading font

The design picked one self-hosted variable sans-serif, Latin only, at most 60 KB, with Inter or Source Sans 3 as candidates, to be chosen now.

A. Source Sans 3, from its version-pinned open-licence package, so the build copies the font file into the site and no request leaves your domain. It is less common on template sites than Inter (NFR12). (recommended)
B. Inter, the same way.
C. Either font, but as a WOFF2 file you add to the repo by hand, with no font package.
X. Other (please specify)

[Answer]: A (recommended)
