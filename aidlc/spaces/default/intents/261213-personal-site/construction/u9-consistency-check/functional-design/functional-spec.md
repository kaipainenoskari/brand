# Functional specification: u9-consistency-check

Builds on: `functional-design-questions.md` (Q1 to Q7, all answered "A", message f2bda09e), `entities.md` and `rules.md` in this folder (their YAML blocks are the source of truth for data and rules), `inception/units-generation/unit-of-work.md` (U9) and `unit-of-work-story-map.md` (FR9.1, FR9.2, FR5.4, FR5.5, NFR13), `inception/requirements-analysis/requirements.md`, `inception/domain-design/components.md` (ConsistencyCheck) and `decisions.md` (ADR-003, ADR-006, ADR-007), and the hand-offs U2 to U8 left for U9. There is no user story file for this project, so this Unit implements requirements, not stories.

## Scope

U9 builds the ConsistencyCheck component: one command, `bun run launch`, that Oskari runs on his computer before launch (Q1 A). It answers one question: do the site, the GitHub profile and the LinkedIn checklist tell one story, and is anything left unfinished?

- It runs `bun run check` first, so it always looks at a fresh build and current README and checklist files (Q2 A, ADR-007).
- It then checks eight automatic items (FR9.1's five, the guide checks, and Q5 A's two) and prints PASS or FAIL for each.
- It prints the LinkedIn parts of items 1 to 4, and every other job only Oskari can do, as a by-hand list (FR9.2, Q7 A).
- It exits 1 while any automatic item fails. It writes no file, changes nothing in git and uses no network (Q4 A, Q6 A).

Out of scope: running the receipts command, publishing the GitHub profile, updating LinkedIn, creating the launch tag, choosing the domain (Operation phase), and judging whether the writing is true (Oskari's content review). `bun run check`, `check.yml` and the Vercel build are not changed.

**When it can pass.** Today the brand data holds about 30 drafts, and `links.site` stays a draft until the domain is chosen in the Operation phase. So `bun run launch` fails today on items 1, 3, 4 and 7, and it can pass only after the drafts are replaced and the domain is set. That is intended: launch waits for all items (FR9.1). U9's Build and Test proves the command reports correctly, not that it passes.

## Workflows

### W1. `bun run launch`

1. Refuse any argument with one line and exit 1 (BR1.6). Otherwise note the start time (`startedAt`).
2. **Staleness first (ADR-007, BR1.3).** Compute the record's current digest with U3's `currentDigest()` and compare it with the committed export's `recordsDigest`. Keep the result (`current`, `stale`, `audit-missing`, or `error` with its message when the record or the export can't be read) for item 8. Never stop here.
3. **Run `bun run check` (BR1.4).** It runs as a child process and its output goes straight to the terminal: writing check, profile check, LinkedIn check, type check, lint, tests, `astro build`, built-page check. If it fails, print the stop line and exit 1. On Ctrl+C, stop the child, print the interrupted line and exit 130.
4. **Load the inputs once** (read only): brand data (U2 loader), the writing (U4 loader), the receipts export, `.astro/shown-numbers.json`, the built pages in `dist/` (U5's page loader), `out/github/README.md`, `out/github/fields.json`, and the LinkedIn snapshot when it exists. `scripts/launch/pages.ts` turns the built pages into plain facts for the items. An input that doesn't load is kept as an error, and only the items that need it fail. U7's and U8's `render()` run in memory.
5. **Run items 1 to 8 in order (BR1.5).** Each is a pure function from the loaded inputs to a CheckItem. An unexpected error inside one item makes that item FAIL with a "could not check" line, and the next item still runs. An item with nothing to compare fails too (BR1.8).
6. **Print the report (BR10):** the eight item lines with their problems, notes and BY HAND lines, then the by-hand list, then the summary line.
7. **Exit (BR1.6):** 0 when every item passes, else 1. By-hand items never change it.

### W2. The eight items

| # | Item | Automatic for | Reads | By hand (LinkedIn) |
|---|---|---|---|---|
| 1 | Identity line and current role match | Home h1, About's ongoing entry, README first paragraph and Now block, `fields.json` name and bio (BR2.2 to BR2.4) | brand data, `dist/`, `out/github/` | headline and current title (BR2.5) |
| 2 | Experience and education entries match | About, every row in order (BR3.1); README: note "not in the README, by design" (BR3.2) | brand data, `dist/about/` | experience sections and education (BR3.3) |
| 3 | Every claim links to its proof | Home claim links and their targets; README claim links (BR4.1, BR4.2) | brand data, `dist/`, README | About and Featured (BR4.3) |
| 4 | Site, GitHub profile and LinkedIn link to each other | every page's GitHub and LinkedIn links; `fields.json` website; README Contact links (BR5.1, BR5.2) | brand data, `dist/`, `out/github/` | contact info lists site and GitHub (BR5.4) |
| 5 | No untraceable number, enough receipts | U3's `proofWarnings` on this run's shown numbers, plus every number the build could not draw (BR6.1, BR6.2) | `.astro/shown-numbers.json`, export, claims | none |
| 6 | Guides and Work link both ways; guides stand alone | two-way links, term list on general parts, every "In this build" link (BR7.1 to BR7.3) | writing, `dist/guides/`, `dist/work/`, export | none |
| 7 | Nothing left in draft | brand drafts and photo, piece drafts and sources, 2 guides and 3 notes, U7 and U8 render problems (BR8.1 to BR8.4) | brand data, writing, both renders | none |
| 8 | Receipts are current | the staleness taken in step 2 (BR9.1) | export, record | none |

Item 5 never reads the build log: it runs the same proof functions the build ran, on the lists the build wrote, the drawn numbers and the undrawn ones (ADR-003). Item 7 reads drafts and sources from the loaded data, not from warning text.

### W3. The launch routine

This is the order Oskari follows once the content is written. The receipts export goes stale with every later AI-DLC event, because the audit log it is counted from grows with each gate. So the receipts step comes after the final gate.

1. Replace every draft: brand data (including `links.site` once the domain is chosen in Operation, and `links.linkedin`), the guides and notes, and `src/data/step-lines.yaml`.
2. Approve the final AI-DLC gate.
3. Run `bun run receipts`, then commit the export together with the record and its audit shard.
4. Run `bun run profile` and `bun run linkedin`, and commit `out/github/` and `out/linkedin.md` when they changed. (`bun run check` fails if they are out of date.)
5. Run `bun run launch`. Fix every FAIL and run it again until it exits 0. If an AI-DLC gate is approved in between, go back to step 3.
6. Push. `check.yml` goes green, Vercel publishes, and the smoke check of `team.md` Deployment passes (the homepage loads on the own domain, every menu page opens, each claim shows its receipt with a working link).
7. Do the "Before announcing" group of the by-hand list: publish the GitHub profile, do GitHub publish runs 2 to 6, paste into LinkedIn, run `bun run linkedin:published`, commit and push the snapshot, and confirm the LinkedIn limits.
8. Tick the LinkedIn group and the content review group.
9. Tag the launch commit by hand, for example `git tag launch`, and push the tag.

## The report

### Layout

The statuses and the by-hand count (21) are only an example.

```
<output of bun run check>

Launch check
PASS   1. Identity line and current role match
  BY HAND  Confirm on LinkedIn: the headline is the identity line, and the current position's title is '<currentRole>'
FAIL   2. Experience and education entries match
        about/index.html: experience bonwal-oy: dates are '2019-01 – 2020-06', expected '2019-01 – 2020-08'
        note: README: not in the README, by design (it mirrors Home)
  BY HAND  Confirm on LinkedIn: each experience section matches out/linkedin.md, and education matches the About page
...
PASS   8. Receipts are current

By hand (these never fail the check)
LinkedIn
  [ ] ...
Before announcing
  [ ] ...
Content review
  [ ] ...
Housekeeping
  [ ] ...

Launch check: 7 of 8 automatic items pass; 21 by-hand items to confirm
```

### Example from today's data (shortened)

Run on today's brand data, after `bun run check` passes:

```
FAIL   1. Identity line and current role match
        src/data/brand.yaml: experience smartly role is 'TODO: role title', expected 'TODO: current role'
        about/index.html: experience smartly title is 'TODO: role title', expected 'TODO: current role'
  BY HAND  Confirm on LinkedIn: the headline is the identity line, and the current position's title is 'TODO: current role'
FAIL   3. Every claim links to its proof
        out/github/README.md: README claim ownership has no link
        out/github/README.md: README claim trust has no link
        out/github/README.md: README claim applied-ai has no link
        out/github/README.md: README claim scaling-to-team has no link
FAIL   4. Site, GitHub profile and LinkedIn link to each other
        on every page: LinkedIn link is a draft (profile.links.linkedin)
        out/github/fields.json: website is a draft (profile.links.site)
        out/github/README.md: no LinkedIn link in Contact
        out/github/README.md: no site link in Contact
FAIL   7. Nothing left in draft
        src/data/brand.yaml: draft at profile.identityLine
        src/data/brand.yaml: draft at profile.currentRole
        ... (one line per draft path)
```

Item 1 fails today because the draft `currentRole` differs from the ongoing entry's draft role. The identity line itself matches, because Home and the README both show the same draft. Item 8 depends on whether an AI-DLC event happened since the last `bun run receipts`: Build and Test records whichever result it shows and checks that it agrees with the staleness line the build printed.

## The by-hand list

One fixed list in `src/lib/launch/copy.ts` (BR11.1). Text in angle brackets is filled from brand data or U8's `render()`.

**LinkedIn**
- One line per section of `out/linkedin.md`, in U8's order: "Headline matches out/linkedin.md", "About matches out/linkedin.md", "Experience: <organisation> matches out/linkedin.md" for each entry, "Featured matches out/linkedin.md".
- U8's four items: photo, banner, GitHub pinned repositories, contact info (email in LinkedIn's own field, never in About).
- "LinkedIn links to the site and to GitHub."

**Before announcing**
- "Publish the GitHub profile (profile workflow, from main) after the last content change, and check the live profile shows out/github/README.md."
- "Do GitHub publish runs 2 to 6 (NFR10.23): real token; read-only Contents token (must stop at the push check; note a 3xx answer if one comes); token without Profile write (must stop at the probe); a start from another branch (must not reach publish)."
- "Paste out/linkedin.md into LinkedIn, run bun run linkedin:published, commit both files and push with check.yml green."
- "Confirm the four limits and how an emoji is counted in LinkedIn's profile editor, and update the notes in src/lib/linkedin/limits.ts."

**Content review** (each read for C-01 to C-04 and NFR7: no unpublished thesis detail, the talk source credited, no client identity, no Smartly internal names, numbers or customers; and for C-06 and NFR13: every claim about this build backed by the record, no vendor product named as "the" way; the job title is "Software Engineer")
- `src/data/brand.yaml`, including that `profile.currentRole` is a bare title equal to the ongoing entry's role and the README "Now" block.
- The guides and notes under `src/content/`.
- `src/data/step-lines.yaml` (placeholder wording from U5).
- The page headings in `src/pages/`, the headings and labels in `src/components/` and `src/layouts/`, and the fixed text in `src/lib/site/copy.ts`.
- `src/lib/diagrams/general.ts` (the general diagrams' and the legend's words).
- `src/lib/github/copy.ts`.
- `src/lib/linkedin/copy.ts` and `src/lib/linkedin/limits.ts`.

**Housekeeping**
- "Delete leftover temporary files: <paths>" when any `out/.*.tmp` is found, otherwise "No leftover temporary files in out/" with no tick box (BR11.2).
- "Decide on a favicon and robots.txt (open since U5), or leave them to the Operation phase."
- "Tag the launch commit by hand and push the tag."

## Messages

| Case | Text |
|---|---|
| check failed | `Launch check stopped: bun run check failed. Fix it and run bun run launch again.` |
| interrupted | `Launch check interrupted` |
| argument given | `Launch check takes no options: '<argument>'` |
| error outside the items | `Launch check failed: <error message>` |
| item error | `could not check: <error message>` |
| page missing or unreadable | `<page>: page not built or not readable` |
| nothing to compare | `nothing to compare: no <what>` |
| LinkedIn sections not loaded | `LinkedIn sections could not be listed: <error message>` |
| identity not found | `identity line not found` |
| no current position | `no current position: every experience entry has an end date` |
| mismatch | `<what> is '<found>', expected '<expected>'` |
| missing row | `<kind> <id> is missing` / `<kind> <id> is not in brand data` / `<kind> <id> is out of order` |
| README claim | `README claim <id> has no link` |
| draft link | `<what> is a draft (<brand data path>)` |
| shown numbers | `shown numbers not from this run's build` |
| term | `line <n>: AI-DLC term '<term>' in the general part` |
| draft piece | `draft: true` / `no sources` |
| counts | `<n> guides published; launch needs 2` / `<n> notes published; launch needs 3` |
| stale | `receipts: export is stale; run bun run receipts, then commit` |
| audit missing | `receipts: audit log not found; the export can't be checked` |
| summary | `Launch check: <p> of 8 automatic items pass; <m> by-hand items to confirm` |

## Module layout (proposal for Code Generation)

| Module | Holds | Pure |
|---|---|---|
| `src/lib/launch/types.ts` | `LaunchInputs`, `CheckItem`, `ItemProblem`, `ByHandItem` | yes |
| `src/lib/launch/text.ts` | `normalise(text)` (BR2.1), the README reader that removes Markdown escapes, `sameTarget(href, expected)`, the masking step and the masked, cut quote (BR10.4) | yes |
| `src/lib/launch/items/identity.ts` ... `receipts.ts` | one function per item, `(inputs) => CheckItem` | yes |
| `src/lib/launch/by-hand.ts` | builds the four groups from `copy.ts` and U8's render result | yes |
| `src/lib/launch/report.ts` | the report lines and the exit code (BR10, BR1.6) | yes |
| `src/lib/launch/copy.ts` | every fixed word: item names, messages, the by-hand list | yes |
| `scripts/launch/sources.ts` | loads every input once, through U2 to U5's loaders or a read-only file port, and keeps its value or its error | no (files) |
| `scripts/launch/pages.ts` | turns the parsed pages into plain facts, and runs U5's record-link rule on the guide pages | no (files) |
| `scripts/launch/check-process.ts` | starts `bun run check` and returns passed, failed or interrupted | no (process) |
| `scripts/launch/run.ts` | W1, with injectable clock, process, file and output ports | no (process, files) |

**Markers to add (U5 code, made in U9's Code Generation).**

- About's rows gain `data-testid="experience-<id>"` and `data-testid="education-<id>"`. Inside each row, the title, subtitle, dates and summary elements gain `data-testid="row-title"`, `"row-subtitle"`, `"row-dates"` and `"row-summary"` (R-02 fix). These are attributes only, so nothing shown changes.
- `.astro/shown-numbers.json` gains a fourth key, `unresolved`: the collector's undrawn numbers (`page`, `key`, `label`, `source`, `reason`), sorted by page then key (R-01 fix). The mapping from an unresolved entry to its `untraceable-number` warning moves out of `checkCollected` into an exported pure `unresolvedWarnings(entries)` in `src/integrations/shown-numbers.ts`, which `checkCollected` and item 5 both call. `ShownNumbersPayload` gains the `unresolved` field, and `writeShownNumbers` (both in `src/integrations/shown-numbers.ts`) copies it into the written file, sorted by page then key. Today it copies only `builtAt`, `commit` and `numbers`, so without this change the key would be dropped. `verify:built` keeps reading `builtAt`, `commit` and `numbers` as before.

The other markers already exist. Home's identity line is its h1, the footer links already have `contact-github` and `contact-linkedin`, and the guide links already have `see-work-link` and `guide-back-link`.

**Reused code.** `findDrafts` and `PLACEHOLDER_DATE` (U2; the email normaliser is not reused, BR10.4); `currentDigest`, `isStale`, `proofWarnings` and `formatProofWarning` (U3); the writing loader, `splitGuide`, `findTerms` and the term list (U4); `experienceRows`, `educationRows`, the page loader, `distPath` and the record-link rule (U5); `render()` from `src/lib/github/` (U7) and `src/lib/linkedin/` (U8). No U3 to U8 behaviour changes. `src/lib/launch/` may import the pure functions of those libraries, but not their loaders and nothing under `scripts/` (TS-U9-7). Nothing imports `src/lib/launch/` except `scripts/launch/` and the tests.

## Entity relationships (derived from `entities.md`)

```mermaid
erDiagram
  LaunchRun ||--o{ CheckItem : "reports items 1 to 8"
  LaunchRun ||--o{ ByHandItem : "prints"
  CheckItem ||--o{ ItemProblem : "fails on"
  CheckItem ||--o{ ComparedValue : "compares (items 1 to 4)"
```

Text version: one LaunchRun reports eight CheckItems and prints the ByHandItems. Each CheckItem has zero or more ItemProblems. Items 1 to 4 compare ComparedValues.

## Rules summary (derived from `rules.md`)

- BR1: its own command, not run on a push or the host; staleness, then `bun run check`, then every item; exit 0 only when everything automatic passes; nothing written, nothing fetched.
- BR2 to BR5: items 1 to 4 compare normalised text from brand data with the built pages and the committed README and fields, each with a LinkedIn line to confirm by hand.
- BR6: item 5 runs the proof rules on this run's shown numbers.
- BR7: item 6, the guide links both ways, the term list, and every "In this build" link.
- BR8: item 7, no draft anywhere, photo set, sources listed, two guides and three notes, clean renders.
- BR9: item 8, export current and audit log present.
- BR10 and BR11: the report and the by-hand list.

## Edge cases

- **`dist/` or a page is missing after a passing check.** Each item that needs it fails with a problem naming the file (BR1.8). Item 4 needs Home, Guides, Work and About. Other items still run.
- **A Markdown escape in the README** (`&` is written `\&`). Removed before comparing (BR2.1).
- **`.astro/shown-numbers.json` from an older build.** Item 5 fails (BR6.2). This guards against a check that skipped the build.
- **Two ongoing experience entries.** The first one in file order is the current position (U8's rule). The second is compared as an ordinary row.
- **No experience entry is ongoing.** Item 1 fails with the no-current-position line.
- **An entity, extra spaces or a line break in the HTML.** Normalising removes the difference (BR2.1). A different dash or letter case is a real difference.
- **A trailing slash.** `/work/#loop` and `/work#loop` are the same target (BR4.1).
- **No LinkedIn snapshot yet.** U8's render treats every field as new. Group 1 still lists every section.
- **A problem repeated on every page** (for example the LinkedIn link while it is a draft) is reported once, "on every page" (BR5.1).
- **Run from another folder.** `bun run` starts scripts at the repo root, and paths are relative to it.
- **Files edited during a run.** Not guarded. Oskari runs it again after editing.
- **Windows and Linux.** Paths are joined with Node's path functions and printed with forward slashes. The child process is started through Bun, the same on both.
- **The audit log is missing.** Item 8 fails (U3's R-39 hand-off). The build still passes, as U3 designed.

## Requirement coverage

| Requirement | Covered by |
|---|---|
| FR9.1 | items 1 to 5: BR2.1 to BR2.4, BR3.1, BR3.2, BR4.1, BR4.2, BR5.1, BR5.2, BR6.1, BR6.2; run order BR1.2, BR1.3; nothing to compare BR1.8; items 7 and 8 BR8.1, BR8.4, BR9.1; report BR10.3, BR10.4 |
| FR9.2 | BR1.1, BR1.4 to BR1.7, BR2.5, BR3.3, BR4.3, BR5.3, BR5.4, BR10.1, BR10.2, BR11.1, BR11.2 |
| FR5.4 (check part) | BR7.2, BR7.3, BR7.4 |
| FR5.5 (check part) | BR7.1 |
| NFR13 (trace check) | BR6.1, BR7.2, BR7.3 |
| FR5.1, FR5.2 (launch counts, sources) | BR8.2, BR8.3 (not on U9's story-map rows; kept because U4 and U5 handed the launch counting to U9) |

## Hand-offs

- **U5 (code, small, made in U9's Code Generation with U5's tests kept green):**
  - About's row markers and the four sub-element markers (see "Markers to add"). Nothing shown changes.
  - `.astro/shown-numbers.json` also writes `unresolved`: `ShownNumbersPayload` gains the field and `writeShownNumbers` copies it (it copies only `builtAt`, `commit` and `numbers` today), and `unresolvedWarnings()` is split out of `checkCollected`. The payload fixtures in `tests/site/shown-numbers-integration.test.ts` gain `unresolved`, and a fixture-build assertion checks the key is present even when the list is empty. A fixture test checks that a build with one undrawn diagram number writes it to the file, and that the build's printed lines are unchanged. The file stays outside `dist/` and git, as before.
- **NFR Design and Infrastructure Design (U9):** `bun run launch` is not added to `check.yml` (BR1.1). Its tests run in `bun run test` like every other test, under the 80% floor.
- **Build and Test (U9):** one run on today's data that shows FAIL for items 1, 3, 4 and 7 with the expected lines and exit code 1 (item 8 recorded as it comes out), and one run on a complete fixture repo that exits 0. The real pass comes at launch (W3).
- **Operation phase:** the domain sets `links.site`. After that, and once the drafts are replaced, items 1, 3, 4 and 7 can pass. The favicon and robots.txt line goes there if not done before.
- **Requirements (next touch):** none. FR9.1's five items are unchanged. Items 6 to 8 add to them, as U9's revision 2 definition and Q5 A say.

## Sources

- `functional-design-questions.md` in this folder: Q1 to Q7, all answered "A" by Oskari (message f2bda09e).
- `inception/units-generation/unit-of-work.md`, U9 section, and `unit-of-work-story-map.md` rows FR9.1, FR9.2, FR5.4, FR5.5 and NFR13.
- `inception/requirements-analysis/requirements.md`: FR1.2, FR5.1, FR5.2, FR5.4, FR5.5, FR9.1, FR9.2, NFR13, and the FR8.1 note.
- `inception/domain-design/components.md`: ConsistencyCheck and CheckResult. `decisions.md`: ADR-003, ADR-006 and ADR-007.
- Hand-offs to U9: U2 `cicd-pipeline.md` and `security-design.md` (drafts fail at launch); U3 `functional-spec.md`, `cicd-pipeline.md` and `security-design.md` (stale export, missing audit log); U4 `rules.md` BR1.7, BR2.3 and `security-design.md` (drafts, terms, counts); U5 `functional-spec.md` "Hand-offs", `security-design.md` (content review list) and `infrastructure-specification.md` (favicon, robots.txt); U6 `functional-spec.md` (the approved count), `infrastructure-design/cicd-pipeline.md` and `infrastructure-design/monitoring-design.md` (an unresolved diagram number fails at U9); U7 `functional-spec.md` "Hand-offs" and `code-summary.md` (runs 2 to 6, push check, README re-check); U8 `functional-spec.md` "Hand-offs", `cicd-pipeline.md` and `code-summary.md` (limits, first publish, tmp file).
- Code: `src/integrations/shown-numbers.ts` (`ShownNumbersPayload`, `checkCollected`), `src/lib/site/shown.ts` (`UnresolvedNumber`), `src/lib/brand/` (`drafts.ts`, `warnings.ts`), `src/lib/receipts/proof.ts` and `facts/index.ts`, `src/lib/writing/` (`load.ts`, `split.ts`, `terms.ts`, `types.ts`), `src/lib/site/views/profile.ts`, `src/pages/index.astro`, `about.astro`, `work.astro`, `src/components/SiteFooter.astro`, `ContactLine.astro`, `ReceiptCard.astro`, `InThisBuildBlock.astro`, `scripts/verify-built.ts` and `scripts/verify/` (`page.ts`, `record-links.ts`), `src/lib/github/render.ts` and `readme.ts`, `src/lib/linkedin/render.ts` and `copy.ts`, `out/github/README.md`, `out/github/fields.json`, `src/data/brand.yaml` (read only), `package.json`, `.github/workflows/check.yml`.
- Memory: `team.md` (Way of Working, Testing Posture, Deployment, Code Style) and `project.md` Forbidden (never commit a secret: U9 reads none).

## Assumptions & Open Questions

- **Assumption: item 1 also covers the GitHub name and short bio.** FR9.1 item 1 names the identity line and the role. The GitHub "fields" carry the name and the short bio, so a mismatch there is the same kind of drift (BR2.4).
- **Assumption: "current role" on the site is the ongoing entry's role on About.** The site shows no separate role line, so item 1 compares `currentRole` with that row's title and the README's Now block (BR2.3).
- **Assumption: the LinkedIn parts of items 3 and 4.** LinkedIn has no claim cards, so item 3's LinkedIn line asks that About makes no unbacked claim and that Featured links to the site. Item 4's asks that contact info lists the site and GitHub (BR4.3, BR5.4).
- **Assumption: "two guides and three notes" means exactly two guides and at least three notes.** Each guide owns one of the two Work anchors, so a third guide has no place. More notes are fine (BR8.3).
- **Assumption: the photo and the U7 and U8 render problems belong in item 7.** They are drafts in effect: a missing photo shows on About, and a LinkedIn field over its limit can't be pasted (BR8.1, BR8.4).
- **Assumption: GitHub publish runs 2 to 6 and the first LinkedIn update are by hand.** They need real accounts and tokens, so they stay by hand (Q7 A). Launch never holds a token.
- **Deviation from Q3 A: About carries no identity line.** Q3 A listed Home, About and the README for the identity line. `about.astro` shows the short bio, not the identity line, so there is nothing to compare on About. BR2.2 compares Home's h1 and the README only. The short bio is already compared where it is a profile field (`fields.json`, BR2.4); comparing About's short bio too would check the page against the value it was rendered from, and add nothing.
- **Open question (Operation phase): the domain.** Until `links.site` is set, items 3, 4 and 7 fail, and item 1 fails while `currentRole` is a draft. That is expected and is not something to work around.

## Assumption Confirmation

The assumptions above fill gaps that Q1 to Q7 left open. Please accept them, or turn them into follow-up questions.

A. Accept assumptions
B. Convert to follow-up questions
X. Other (please specify)

[Answer]: A

## Review fixes (iteration 1, NOT-READY: 1 Major, 3 Minor)

| ID | Severity | Finding | Fix |
|---|---|---|---|
| R-01 | Major | Item 5 could not see numbers the build failed to draw: `.astro/shown-numbers.json` held only `builtAt`, `commit` and `numbers`, and unresolved numbers reached only the build log | A small U5 change: the file also writes `unresolved`, and the entry-to-warning mapping becomes a shared pure `unresolvedWarnings()`. BR6.1 now fails item 5 on every unresolved entry as well as on `proofWarnings`, with a fixture test. BR6.2 treats a file without `unresolved` as not from this run. BR10.3 names unresolved numbers as always failing. Recorded under "Markers to add" and "Hand-offs", and U6's `monitoring-design.md` and `cicd-pipeline.md` are added to Sources. Still no log reading (ADR-003). |
| R-02 | Minor | How title, subtitle, dates and summary are cut out of an About row was not defined | BR3.1 now names four sub-element markers (`row-title`, `row-subtitle`, `row-dates`, `row-summary`), which are attributes only and invisible on the page. It also says how an ongoing entry's dates and a null summary are handled. BR2.3 reads the current title from `row-title`. |
| R-03 | Minor | Q3 A named About for the identity line, but About shows the short bio | Recorded as a plain deviation under "Assumptions & Open Questions": About has no identity line, so BR2.2 compares Home and the README only, with the reason. |
| R-04 | Minor | "Fails today" said items 3, 4 and 7, but item 1 fails too | Scope, Operation hand-off, open question and the Build and Test hand-off now say items 1, 3, 4 and 7. Item 1's expected lines are added to the example, and Build and Test records item 8 as it comes out. |

## Review fixes (iteration 2, READY: 1 Minor)

| ID | Severity | Finding | Fix |
|---|---|---|---|
| R-01 | Minor | The U5 change did not name `ShownNumbersPayload` and `writeShownNumbers`. `writeShownNumbers` copies only `builtAt`, `commit` and `numbers`, so it would drop `unresolved`. The test fixtures were not named either | "Markers to add" and the U5 hand-off now name both, and say `writeShownNumbers` copies `unresolved`, sorted by page then key. They also name the payload fixtures in `tests/site/shown-numbers-integration.test.ts`, plus a fixture-build assertion that `unresolved` is present even when it is empty. |

## Corrections from NFR Requirements (2026-12-22)

NFR Requirements checked this design against the code, and its review (iteration 1, R-06) asked for these corrections. The rule bodies in `rules.md`, the attributes in `entities.md` and the text above are already edited. No answer to Q1 to Q7 and no accepted assumption changes.

| Where | Was | Now | Why |
|---|---|---|---|
| BR10.4, "Reused code", ItemProblem | Printed text goes through U2's email normaliser | U9 has its own masking step; a quoted value is masked, then cut to 80 characters | `normaliseForEmail` turns text into the plain `@` form to find addresses, so it can't hide one |
| BR2.1 to BR2.3, ComparedValue | Entities decoded on both sides; README text compared as written | Entities decoded once, in built pages only; Markdown escapes removed in the README; brand data taken as written | U7 writes `&` as `\&`, so a correct README could have failed |
| BR1.3, BR9.1, `staleness` | Three results | A fourth, `error`, with its message; item 8 fails on it | `currentDigest()` and the export loader can throw |
| BR1.6, Messages | Arguments not mentioned | Any argument is refused with exit 1; an error outside the items exits 1 with a line | Same as U7's and U8's commands; a mistyped option must not look accepted |
| BR1.7 | One read-only file port | Files are read through U2 to U5's loaders and the port; the check's caches under `node_modules/` are named | The loaders read the disk themselves |
| New BR1.8, BR5.1, Messages, "Edge cases" | An empty list or a missing page could pass | An item with nothing to compare fails; item 4 needs the four main pages | PASS must mean the comparison was made (NFR13.9) |
| BR7.3 | Where the record-link rule runs was not said | `scripts/launch/pages.ts` runs it over the whole guide page | The rule needs file access, which an item doesn't have |
| BR11.1, "The by-hand list" | `src/lib/diagrams/general.ts`, `src/components/` and `src/layouts/` not listed; no line for a failed LinkedIn render | Added to the content review group; one line replaces the sections if the render can't run | They hold hand-written public words (U6 NFR7.8). Q7 A's groups and entries all stay |
| "Module layout" | No `pages.ts` or `check-process.ts` | Both added | Items get plain facts, and one file starts the process (TS-U9-1, TS-U9-4) |
