# Functional design questions: u9-consistency-check (the launch check)

Builds on: `inception/units-generation/unit-of-work.md` (U9: the run order, the five FR9.1 items, item 6 the guide checks, the "confirm by hand" LinkedIn lines, failure while any automatic item fails) and `unit-of-work-story-map.md` (FR9.1, FR9.2, FR5.4, FR5.5, NFR13), `inception/requirements-analysis/requirements.md` (FR9.1, FR9.2, FR5.4, FR5.5, NFR13, FR1.2), `inception/domain-design/components.md` (ConsistencyCheck with CheckResult) and `decisions.md` (ADR-003: the check runs the proof rules itself and never reads a build log; ADR-007: the check owns the run order). It also builds on what U1 to U8 built and handed on: the brand loader and its `TODO:` draft finder (`src/lib/brand/`), the proof rules and staleness test (`src/lib/receipts/proof.ts`), the writing loader with drafts, the term list and the guide splitter (`src/lib/writing/`), the guide check and the shown-numbers list `.astro/shown-numbers.json` (`src/lib/site/`, `scripts/verify/`), U7's `render()` and the committed `out/github/README.md` and `fields.json`, U8's `render()` and `out/linkedin.md`, and `bun run check` (writing check, profile check, LinkedIn check, type check, lint, tests, build, built-page check), which runs on every push in `.github/workflows/check.yml`.

Settled upstream, not asked again: the check is a command Oskari runs before launch; items 1-3 and 5 are automatic for the site and the generated GitHub README, item 4 is automatic for the site's own links to GitHub and LinkedIn, and the LinkedIn parts of items 1-4 are printed as "confirm by hand" lines (FR9.2); a by-hand line never makes the command fail, and any failed automatic item does; the check runs the staleness test, a fresh build and the README and checklist renders before it checks anything, so it never compares an old build (ADR-007); it never runs the receipts command, because that would change committed files during a check (ADR-007); item 5 runs U3's proof rules itself on the fresh build's shown numbers (ADR-003); item 6 checks both directions of the guide and Work links, the general-part word list and that every "In this build" link resolves (FR5.4, FR5.5, NFR13); the check calls U7's and U8's `render()` and never their scripts; drafts, AI-DLC terms in a general part and a stale or missing-audit export are warnings in the build and failures here (U2, U3, U4, U5 hand-offs); `profile.currentRole` is a bare job title, Oskari's is "Software Engineer"; the email is only ever written as `oskari.kaipainen(at)hotmail.com`; no location anywhere.

## Q1. What the command is called, and where it runs

The check must fail while any draft remains, and today the brand data has about 30 `TODO:` drafts. `bun run check` runs on every push in GitHub Actions, so anything inside it fails every push until launch.

A. A separate command, `bun run launch`, run by Oskari on his computer. It is not part of `bun run check`, not in `check.yml` and not in the Vercel build, so the drafts never block a push or a preview. (recommended: it matches FR9.2, "a command Oskari runs before launch", and keeps the daily check green while content is still being written)
B. The same command, plus a manual GitHub Actions workflow (started by hand, like the profile publish) that runs it on a clean machine and keeps the result in the Actions log as launch evidence.
C. Inside `bun run check`, but reporting only warnings until a `LAUNCH=1` setting turns them into failures.
X. Other (please specify)

[Answer]: A

## Q2. What the command runs first, and whether it stops early

ADR-007 asks for the staleness test, a fresh build and the two renders before the items. `bun run check` already does the build, the two render checks and the built-page check, plus type check, lint and tests.

A. `bun run launch` first runs the whole `bun run check`. If that fails, it stops there and says so, because the items would compare a broken build. If it passes, it runs every launch item, even after one fails, and reports them all at the end, so one run lists every problem. (recommended: one command gives one answer, and the team rule already needs `check` to pass before work lands)
B. Only the steps ADR-007 names: the staleness test, `astro build`, and the two renders in memory. It skips type check, lint and tests, so it is faster.
C. As A, but it stops at the first failed launch item.
X. Other (please specify)

[Answer]: A

## Q3. How items 1 to 3 compare the site and the README with the brand data

Item 1 is the identity line and current role, item 2 the experience and education entries, item 3 every claim's link to its proof. The README mirrors Home, so it has no experience or education list.

A. Read what actually ships: the built pages in `dist/` and the committed `out/github/README.md` and `fields.json`. Each value is compared, text for text after collapsing spaces, with brand data: the identity line on Home, About and in the README; `currentRole` in the README "Now" block, and also equal to the role of the ongoing experience entry (the U8 rule); every experience and education entry on About in the same order; and each claim's link on Home and in the README going to the claim's own `href`. Item 2 shows "not in the README, by design" for the README, and passes. (recommended: it checks the files people will see, not a second copy of the logic that made them)
B. Compare the render results in memory (the site data and U7's `render()`), not the built files. Simpler, but it can't catch a page template that drops a value.
C. As A, and also add experience and education to the README so item 2 can be checked there too.
X. Other (please specify)

[Answer]: A

## Q4. How item 4 checks that the three link to each other

The links are the site's footer and About links to GitHub and LinkedIn, the README's links to the site and LinkedIn, and the GitHub "website" field. Today `links.linkedin` and `links.site` are still drafts.

A. No network. The command checks that each link on the built site and in the README is exactly the URL in brand data `links`, that `fields.json`'s website is `links.site`, and that none of them is a draft. Whether the live LinkedIn page links back to the site and to GitHub is a by-hand line. (recommended: offline and repeatable, and a wrong URL is the real risk, not a site being down)
B. As A, plus one request to each URL to check it answers.
C. Only the site's own links, as FR9.2 says; the README's links are left to the by-hand list.
X. Other (please specify)

[Answer]: A

## Q5. What else must be clean before launch

The build prints several kinds of warning without failing: brand drafts and `1900-01` placeholder dates, writing drafts, missing sources on a piece, AI-DLC terms in a guide's general part, a stale export or a missing audit folder, untraceable numbers, a cut diagram label, and a page over its size budget.

A. Beyond items 1 to 6, two more automatic items, each found by calling the same library code the build uses (never by reading the build log, per ADR-003): item 7, "nothing left in draft": no brand `TODO:` or placeholder date, no writing draft, every piece has sources, and two guides and three notes are published (FR5.1); item 8, "receipts are current": the export is not stale and the audit folder is there. A cut label or a size warning is printed as a note and does not fail. (recommended: everything a visitor would see as unfinished blocks launch; layout notes stay notes)
B. The same as A, but every warning the build prints fails launch, the cut label and size warnings included.
C. Only the items FR9.1 names; drafts and staleness are left to Oskari's content review.
X. Other (please specify)

[Answer]: A

## Q6. What the report looks like

A. Printed in the terminal only, one line per item: `PASS`, `FAIL` or `BY HAND`, with the item number and name, and each problem on an indented line below that names the file or page. Then the by-hand list, then one summary line, for example "Launch check: 6 of 8 automatic items pass; 12 by-hand items to confirm". It writes no file, so a run changes nothing in the repo. (recommended: a written report would either go stale when committed or sit as an untracked file, and `.gitignore` is Oskari's to change)
B. The same printout, plus a Markdown file `out/launch.md` with tick boxes for the by-hand items, committed after each run as a record.
C. The same printout, with an option `--json` for a machine-readable result.
X. Other (please specify)

[Answer]: A

## Q7. What goes on the by-hand list

Earlier Units handed U9 several jobs that only Oskari can do.

A. One fixed list in a single copy file, printed in four groups:
1. LinkedIn (FR9.2): each field from U8's `render()` (headline, About, each experience entry, Featured) to confirm against the live profile, plus "LinkedIn links to the site and to GitHub".
2. Before announcing: the first LinkedIn update and `bun run linkedin:published`; confirming the four LinkedIn limits and the emoji count in LinkedIn's editor and updating `src/lib/linkedin/limits.ts`; GitHub profile publish runs 2 to 6 against real GitHub, including the read-only push check.
3. Content review: `src/data/brand.yaml`, the guides and notes, `src/data/step-lines.yaml`, the page headings, and the fixed text in `src/lib/site/copy.ts`, `src/lib/github/copy.ts`, `src/lib/linkedin/copy.ts` and `limits.ts`, each read for C-01 to C-04 and for the job title "Software Engineer".
4. Housekeeping: delete any leftover `out/.*.tmp` file (the command also names any it finds); then tag the launch commit by hand.
(recommended: one place for every launch job, and nothing in it is typed twice)
B. Only group 1, as FR9.1 and FR9.2 name it; groups 2 to 4 live in the U9 Build and Test notes instead.
C. As A, but the command creates the launch git tag itself when every automatic item passes.
X. Other (please specify)

[Answer]: A
