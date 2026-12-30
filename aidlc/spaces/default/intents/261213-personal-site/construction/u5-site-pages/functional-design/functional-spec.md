Builds on: `rules.md` and `frontend-components.md` (this folder; the YAML in `rules.md` is the source of truth for the rules), `functional-design-questions.md` (Q1-Q8, all A, message 3ab4a498), `inception/units-generation/unit-of-work.md` (U5 revision 2, hand-offs to U6 and U9), `inception/units-generation/unit-of-work-story-map.md`, `inception/requirements-analysis/requirements.md` (FR1.2, FR2.2 to FR2.5, FR3.1 to FR3.4, FR4.1, FR4.2, FR5.1 to FR5.5, FR6.1 to FR6.4, FR10.1 to FR10.3, NFR1 to NFR4, NFR6, NFR12), `inception/domain-design/components.md` (Site, ShownNumber, "Who owns the guide checks"), `inception/refined-mockups/` (`mockups.md`, `interaction-spec.md`, `design-system-mapping.md`, `accessibility-checklist.md`), and the code U1 to U4 built: `src/lib/brand/`, `src/lib/receipts/` (`schema.ts`, `proof.ts`, `state.ts`, `link.ts`, `load.ts`), `src/lib/writing/` (`build.ts`, `order.ts`), `src/pages/index.astro`, `src/layouts/BaseLayout.astro`, `src/components/ReceiptCard.astro`, `scripts/verify-built.ts`, `vercel.json`, `astro.config.ts`.

# Functional spec: u5-site-pages (site pages)

No user stories exist for this work (there is no `stories.md`); the requirements above stand in for them. U5 is a `ui` Unit, so there is no `entities.md`. The shapes below are views derived from the export, brand data and writing, which U2, U3 and U4 own.

## Scope

U5 builds every page and control in the approved mockups except the diagrams: Home, Guides, one page per guide and note under `/guides/<slug>`, Work, About and Page not found, with the header, skip link and footer, the design tokens in both colour modes, and the self-hosted font. It ships no client-side script. Where a diagram goes, U5 leaves a named, empty slot (`frontend-components.md`, "Diagram slots"); U6 fills them. Every page works and carries every number and link without U6, because each slot's text version is U5's own content.

U5 also owns:
- the guide build check (worked step approved, data present);
- the ShownNumber list, the extension of U3's proof rules to every shown number, and the list file for U9;
- the automatic accessibility checks in `verify:built`.

## Decisions taken here

These settle contradictions found while writing the questions. None needed a question to Oskari; each follows an approved answer or an approved artifact.

1. **Header wording, FR10.1 and FR10.2.** The approved mockups win (mockups "Header and footer" and review fix M3): the name links Home, the nav holds Guides, Work and About, and all links are always visible with no menu button and no script. This Unit traces FR10.1 and FR10.2 to that design. **Note for requirements, at their next touch:** FR10.1 should read "the name links Home"; FR10.2 should read "on phones, the four links are visible and usable by keyboard at 375 px, with touch targets at least 44 px tall". The mockups already recorded this deviation; this note carries it.
2. **SiteHeader `current`.** The values are `home`, `guides`, `work`, `about` and `none`, matching the revision 2 pages. The interaction spec's `"notes"` and `null` are revision 1 values. Guide and note pages use `guides`; Page not found uses `none`; Home marks the name link (BR1.7).
3. **No "The idea" heading on a guide page.** GuideLayout does not add an h2 "The idea" before the guide's general part. The general part follows the h1, the date and the general diagram slot directly, like any article's opening. Reasons:
   - U4 renders the guide body as one piece (U4 review fix "Rendering"), so a heading the page adds is not in the Markdown Oskari edits. The outline readers and screen readers get would then differ from the file he writes.
   - If Oskari opens his general part with his own `##` heading, an added "The idea" would sit over an empty section.
   - The outline still holds what the accessibility spec asked for: one h1 (the title), then the general part's own h2s if any, then "In this build" and "Sources and credits" as h2s. Heading levels never skip, because U4's BR1.10 refuses an h1 in the body.

   The GuideLayout accessibility row in `interaction-spec.md` ("h2 sections in the order The idea, In this build, Sources and credits") is amended to "In this build" and "Sources and credits"; `frontend-components.md` carries the amended spec.
4. **No warn-only "no build data" state.** Q2 A wins over the interaction spec's GuideLayout "no build data" state. A guide whose worked step is not in the export, or not approved, or the Agent graphs guide with no agent data, fails the build (BR3.1, BR3.2). GuideLayout has one state.
5. **ShownNumber's `source`, and U3's `proof.ts` (Q3 A).** The change to U3's code is stated exactly in "Change to U3's proof code" below. Every existing call and every existing U3 test keeps working unchanged.
6. **Ownership shows three counts.** `brand.yaml` gives Ownership the keys `stages-done`, `decisions` and `review-findings`, so its card shows three counts ("15 stages · 121 decisions · 234 findings" with today's export). The mockup's two counts were placeholders; brand data is the source of the claims (ADR-001, ADR-006) (BR5.1). Trust shows its one key, `review-findings`. The settled count appears on the Work page, never on the card (mockups, "Finding counts").
7. **Guides and notes share `/guides/<slug>`.** U4's BR1.3 already refuses one slug used by two pieces, whether guide or note, so U5 never sees a clash. U5 adds one refusal, the slug `index` (BR1.3).
8. **ReceiptCard label is an h3.** Mockups review fix L2 made "The proof" an h2 on Home, so the card labels under it are h3, not the h2 in the interaction spec. The method overview gets an h2, "The method", because L2's h3 cards cannot follow the h1 directly without skipping a level (A2).
9. **"Raised" in the loop table and chart.** In the export, `totals.findingsRaised` counts every finding a review raised, settled or not, while the outcome word "raised" means "not marked settled" (mockups M2). So U5's loop table heads that column "findings", next to "settled", and never uses "raised" for it. U6 is asked to label that chart line "findings" for the same reason (hand-off below).
10. **The status word in brackets.** The mockups keep "the reviewer's own status word in brackets where one exists" on the findings list. The export holds `severity` and `outcome`, with no status word, so the row shows the severity in brackets instead ("[Major]") when it is not empty.
11. **The Work story and unit names.** The mockup's three-paragraph Work story and the Construction piece names are hand-written. They go in the same Site-owned file as the step lines (Q4 A), `src/data/step-lines.yaml`, so the Work page's hand-written words live in one file (BR4.1). That makes Site the owner of one small hand-written file, alongside the derived ShownNumber list in `components.md`.
12. **The guide's general diagram has a slot too.** The unit-of-work list names seven slots. The guide page's general diagram at the top (mockups "ONE GUIDE"; interaction spec GuideLayout `diagram`) was not in it, so it is added as `guide-general`. "Guides page compact graph" in that list is the same place as the agent-graph GuideCard thumbnail, so they are one slot, `guide-card-thumbnail` (`frontend-components.md`).

## Workflows

### W1. Build (every build: `astro build` inside the check command)

1. **Load once (BR1.1).** The first page to render calls the build-scoped site data loader, which:
   1. loads brand data (U2) and prints its warnings;
   2. loads the writing (U4 `getWriting`), which prints the writing warnings and stops on a fatal issue;
   3. loads the export (U3 `loadReceiptsExport`), which stops on a missing, unreadable, wrong-version or inconsistent export, naming the file and "Run bun run receipts.";
   4. prints the staleness line (BR1.2);
   5. resolves the build commit (U3 `resolveBuildCommit`);
   6. loads `src/data/step-lines.yaml` (BR4.1);
   7. runs the guide build check (W3) and the slug check (BR1.3); a fatal problem stops the build;
   8. prints the claim-level proof warnings once (BR2.3) and the step-line warnings (BR4.2).

   Later pages get the same result without loading again.
2. **Each page** builds its view in its front matter from the site data, through the pure view functions in "Derived views". Every number goes through the shown-number function (BR2.1), so the page ends with its own ShownNumber list.
3. **Each page** runs the number checks on its list (BR2.2), prints each warning, and adds its list to `out/shown-numbers.json` (BR2.4).
4. The page renders. Components only draw the view; they load nothing.
5. **After the build**, the check command runs `verify:built` (W5).

Text flow: load once, then per page build view, check numbers, record numbers, render; then verify the built pages.

```mermaid
flowchart TD
  A[First page asks for site data] --> B[Load brand data, writing, export, step lines]
  B --> C{Guide check and slug check pass?}
  C -- no --> X[Build stops, listing every problem]
  C -- yes --> D[Print claim and step-line warnings once]
  D --> E[Each page: build view, shown numbers]
  E --> F[Check numbers, print warnings]
  F --> G[Add to out/shown-numbers.json]
  G --> H[Render page]
  H --> I[verify:built: pages, list, links, accessibility]
```

### W2. Building each page

**Home (`/`, FR3.1 to FR3.5, FR2.5).**
1. h1: the identity line from brand data (FR3.1).
2. The `home-hero` slot (U6's live loop graph). Until U6, its fallback: one sentence and a link to `/work#loop`.
3. h2 "The method", with two cards (BR5.2): agent graph first, then loop. Each card has an h3, its `method-overview` slot, its guide's gist, "Read the guide" and "See it in this build".
4. h2 "The proof", with one ReceiptCard per claim in brand data order (Ownership, Trust, Applied AI, Scaling to team). Each card is in its receipt state (BR2.6) with its counts (BR5.1) and its link from brand data (`/work#timeline`, `/work#findings`, `/guides#notes`, `/about#at-smartly`). Under the grid: "Counted from the record on <date>" (BR4.6).
5. h2 "Latest guides and notes": compact list, latest three (BR5.3).

**Guides (`/guides`, FR5.3).**
1. h1 "Guides".
2. One GuideCard per guide, in U4's `guidesPage()` order: thumbnail slot, h2 title link, gist.
3. h2 "Notes" (`id="notes"`, the Applied AI claim's target), then the notes newest first as list items with date, title and gist. With no notes, the heading stays and one line reads "No notes yet."

**One guide (`/guides/<slug>`, FR5.2, FR5.4, FR5.5).**
1. "All guides" link, h1 title, date.
2. The `guide-general` slot (the general diagram).
3. The rendered body: the general part, then the guide's own `## In this build` heading and prose.
4. The generated block (BR3.3, Q1 A), right after the prose and still inside "In this build":
   - **`#loop` guide:** the worked step's name and record link; one line, "12 decisions · 2 reviews · 7 findings (7 settled)", each count a ShownNumber; the approval, "approved by Oskari (gate)", linked to its record file; the outcome note on first use (BR3.5). Then the honest line, "<n> steps moved on by themselves under Oskari's Construction setting, so they show 'approval not in record' on the Work page.", with n from the loop exits. Then the `guide-in-this-build-chart` slot and "See it on the Work page" (`/work#loop`).
   - **`#agent-graph` guide:** a list of the agents that worked on the build: role, name, "worked <n> times", linked to the first record file that names it. Then the shared context files: each label, how many files, and a link. Then "See it on the Work page" (`/work#agent-graph`).
5. h2 "Sources and credits": each source as a link (or plain text when it has no href), with its note.
6. "All guides" again at the end.

**One note (`/guides/<slug>`, FR5.2).** The same as a guide, without the general diagram slot and without the generated block.

**Work (`/work`, FR4.1 to FR4.4, FR5.5, FR3.2 targets).**
1. h1 "Work".
2. h2 "How this site was built": the story paragraphs from `step-lines.yaml`, then "Counted from the record on <date>" (BR4.6). With no story, only the date line shows, and the build warns.
3. h2 "Agent graph" (`#agent-graph`): the `work-agent-graph` slot, then U5's text version. The text version is a table with one row per agent (role, name, times worked, record link), one row per shared-context label, and the list of lines ("orchestrator directs <agent>, source: <link>"). Then the back link (BR3.4). The first AI-DLC words are glossed in brackets: "stage (one step of the build)", "review pass (one reviewer agent reading the step)", "Unit (one buildable piece)".
4. h2 "Loop" (`#loop`): the `work-loop` slot, then the loop table: step, decisions, reviews, findings, settled, approval, one row per step in timeline order, every count a ShownNumber. Then the approvals line with its count of steps that moved on by themselves, and the back link.
5. h2 "Timeline" (`#timeline`): h3 per phase with its counts ("6 stages · 18 decisions"), then each step as a TimelineStep. Under Construction there is an h4 per piece with its counts, then its steps (BR4.3). All steps start closed.
6. h2 "Review findings" (`#findings`), always visible: "234 findings · 39 settled · 195 raised" with the outcome note, then one row per finding in timeline order, then finding order (BR4.4).
7. h2 "Also": each project mention from brand data (FR4.2): name, one line, link (BR1.5). No page of their own.

**About (`/about`, FR6.1 to FR6.4).**
1. h1 "About"; the photo (160 px square, alt text from brand data) and the short bio. No photo in brand data means no image, and the text takes the full width.
2. h2 "At Smartly" (`id="at-smartly"`): `profile.atSmartly`.
3. h2 "Experience": each entry with dates (start to end, or "now"), organisation, role and summary, in brand data order.
4. h2 "Education": each entry.
5. h2 "Contact" (`id="contact"`): ContactLine.

**Page not found (`/404.html`, FR10.3, BR1.8).** The header (current none), h1 "Page not found", "There is nothing at this address.", "Go to Home" and "Read the guides". The host serves it for any unknown address; Vercel does this for a static Astro build's `404.html`.

### W3. The guide build check (FR5.4, Q2 A)

Runs once, in W1 step 1.7, over every guide:
1. If the guide names a `workedStep` (U4 BR2.4 has checked its shape, and BR2.5 makes the `#loop` guide name one):
   - find the step in `timeline`; if it is not there, the problem is "not in the export";
   - find its StepLoop; if there is none, the problem is "not reviewed";
   - if its `exit` is not `approved`, the problem is "the record shows exit <exit>, approval <kind or none>".
2. If its `workAnchor` is `#agent-graph` and the export has no agent run except the orchestrator's lead runs, the problem is "no agent data in the export".
3. Collect every problem from every guide. If there is any, stop the build with one message, one line per problem, each naming the guide file and the step key.

"Approved" means the loop ended at Oskari's approval: StepLoop `exit` is `approved`. With today's export that holds for 10 steps; `inception/units-generation#1` (the starter Loops guide's step) is one of them. A step whose approval is recorded but whose last review failed (`not-checked-again`) does not count.

Draft guides are checked the same way: a draft still builds, so its numbers must still trace.

### W4. Shown numbers and the proof rules (FR2.2, FR2.3, Q3 A)

1. A page's view functions ask for each number with `shown(source, label)`. The function:
   1. resolves the source in the export to a value and a record path (file or folder);
   2. builds the link from the build commit (U3 `buildRecordUrl` for a file, `buildRecordTreeUrl` for a folder);
   3. returns `{ page, key, value, href, source, label }` and adds it to the page's list.

   `key` is the canonical text of the source, for example `receipts.decisions`, `step:inception/requirements-analysis#1.decisions` or `loopTotals.checks`. For a receipt source, `key` is the receipt key itself, so the list keeps U1's form.
2. If a source cannot be resolved while the view is built (for example a step key no longer in the export), the number is not drawn. The proof check reports it as untraceable, and the build carries on (FR2.3).
3. The page runs `shownNumberWarnings` on its list (BR2.2) and prints each warning.
4. The page writes its list into `out/shown-numbers.json` (BR2.4).

Shown-number sources (`ShownSource`). Every source is a field or a fixed count over the export, never a typed number:

| Source | Value | Record path (link) |
|---|---|---|
| `receipts.<key>` | that receipt's `count` | U3 `receiptHref` (stages: the state file; the rest: the record folder) |
| `loopTotals.<name>` | that `loopTotals` field | the record folder |
| `step:<stepKey>.<measure>` for `decisions`, `reviews`, `findings`, `settled`, `unsettled` | that step's own count: the step's `totals` point minus the previous point (`unsettled` = findings − settled) | the step's `recordPath` (folder) |
| `group:<phase>[/<unit>].<measure>` for `steps`, `decisions`, `findings`, `settled`, `reviews` | the sum over the group's steps (`steps` counts them) | the group's folder: the longest common folder of its steps' `recordPath` |
| `findings.<total, settled, unsettled>` | count of `findings` entries, by `outcome` | the record folder |
| `loopExits.<exit>` | count of `loops` entries with that `exit` | the state file |
| `agent:<role>/<agent>.runs` | count of `agents` entries with that role and agent | that agent's first run's `recordHref` (file), in timeline order |
| `context:<label>.files` | count of distinct `recordHref` of `context` entries with that label | the file when there is one; else the record folder |

The record folder is the folder that holds the state file named by the `stages-done` receipt; without that receipt, it is the longest common folder of every step's `recordPath`. The proof check resolves each source with the same function the view uses, so view and check cannot disagree about what a source means.

### W5. After the build: `verify:built`

U5 grows U1's built-page check from the homepage to every page:
1. Every page keeps U1's rules: no script, no style element or attribute, no plain email, no `mailto:`. U6 later allows its one script on Home and Work.
2. Home's h1 equals the identity line, as now.
3. Every record link on every page exists, with U1's tracked-path rule (BR2.5). The homepage-only `data-testid="receipt-link"` check becomes a check of every link into the repository.
4. The built pages and `out/shown-numbers.json` agree both ways (BR2.5).
5. The automatic accessibility items pass on every page (BR6.1).
6. `dist/404.html` exists with its two links (BR1.8).

Each failure names the page and the item.

## Change to U3's proof code (Q3 A)

What changes in `src/lib/receipts/` (U3's folder), and what does not:

- **`ShownNumber` gains one optional field**, `source?: ShownSource`, plus an optional `label?: string`. `page`, `key`, `value` and `href` keep their meaning. When `source` is absent, `key` is a receipt key, exactly as today.
- **A new module, `shown.ts`,** holds the `ShownSource` type (the table in W4) and `resolveShownSource(exported, source)`. That function returns `{ value, path, folder }` or `undefined`, is pure, and never throws.
- **A new exported function, `shownNumberWarnings({ shown, receipts, commit, exported? })`,** runs the per-number checks only:
  - with no `source`, it runs today's three checks, word for word the same messages;
  - with a `source`, it resolves it and warns `untraceable-number` when it does not resolve ("page <p>: <key> is not in the export"), when the value differs ("page <p>: <key> shows <v> but the export has <w>"), or when the link differs ("page <p>: <key> links to <href>, not its record");
  - a sourced number with no `exported` given warns "page <p>: <key> has a source but no export was given".
- **`proofWarnings`** keeps its signature, adds an optional `exported` to `ProofInput`, and calls `shownNumberWarnings` for the numbers. Its claim checks (`missing-receipt`, `too-few-receipts`) and their order are unchanged. Site calls the claim part once per build with `shown: []` (BR2.3), and `shownNumberWarnings` once per page.
- **Unchanged:** `ProofWarning`, `ProofWarningCode` (no new code: a source mismatch is `untraceable-number`), `formatProofWarning`, `isStale`, `stalenessLine`, `receiptState`, `receiptStates`, the export schema and format version 2. The export is not touched, so NFR11 needs no file update.
- **Tests:** every existing test in `tests/lib/proof.test.ts` and `tests/lib/state.test.ts` passes unchanged. New fixture tests cover each source kind: a match, a wrong value, a wrong link, and a source that does not resolve. That is the happy path plus at least two error cases per source kind.

## Derived views

Pure functions in the Site's own library code, each with fixture tests (80% floor). Each takes the build-scoped site data and returns plain data for one page part. Every number in a view is a ShownNumber from W4.

| View | Built from | Used by |
|---|---|---|
| `CardView` (per claim) | claims, U3 `receiptStates`, `receipts.<key>` numbers | Home proof grid |
| `MethodCardView` (per anchor) | guides by `workAnchor`, gist | Home method overview |
| `LatestItem[]` | U4 `latest(3)` | Home |
| `GuideListView` | U4 `guidesPage()`, split into guides and notes | Guides page |
| `WorkedStepView` | the `#loop` guide's `workedStep`, `step:` and `loopExits.no-gate` numbers, StepLoop approval | Loops guide block |
| `AgentSummary[]` | `agents` grouped by role and agent, `agent:` numbers, display names (`aidlc-` and `-agent` dropped) | Agent graphs guide block, Work `#agent-graph` table, the `work-agent-graph` slot |
| `ContextSummary[]` | `context` grouped by label, `context:` numbers | the same three places |
| `AgentLine[]` | `directs` (orchestrator to each subagent), `writes` (orchestrator to the state file and diaries), `reads` (each subagent to what it read), each with its source link (mockups H3) | Work `#agent-graph` text version, the slot |
| `LoopRow[]` | per step: `step:` numbers, StepLoop approval and exit | Work loop table, the `work-loop` slot, the chart slot |
| `TimelineGroup[]` | phases, Construction pieces, `group:` numbers, step lines (BR4.2, BR4.3) | Work timeline |
| `TimelineStepView` | step name (and attempt when above 1), line or counts, loop line (BR4.5), agents line, findings rows, record link | TimelineStep |
| `FindingRow[]` | `findings` in timeline then finding order; first sentence (BR4.4); outcome word; severity; review link | Work findings and each open step |
| `CountedOn` | export `generatedAt` (UTC date) and export `commit` | Home, Work (BR4.6) |

## Screen and page states

| State | Where | What the reader sees | Build |
|---|---|---|---|
| Counted receipt | Home | Label, claim, summary, counts row, link | — |
| Summary-only receipt | Home | Label, claim, summary, link; no counts row | — |
| Missing receipt | Home | The card is left out and the grid closes up | `missing-receipt` warning; `too-few-receipts` below three |
| Untraceable number | any | The number as drawn (it came from the export, so this happens only when a page and its check disagree) | `untraceable-number` warning, never fails |
| Stale export | all | Nothing changes; the "Counted from" date is the export's own | one staleness line |
| Missing or invalid export | — | Nothing is built | stops (U3) |
| Draft guide or note | its page, lists | Built and listed like any piece; noindex | one warning per draft (U4) |
| Worked step not approved or not in export | — | Nothing is built | stops (BR3.1) |
| Agent graphs guide with no agent data | — | Nothing is built | stops (BR3.2) |
| Work section with no data | Work | Heading, anchor and guide link only | warning (BR4.7) |
| Step without a line | Work timeline | Its counts instead of the line | one warning per step (BR4.2) |
| Step not reviewed / reviewed with 0 findings | Work timeline | "not reviewed" / "reviewed · 0 findings" | — |
| Waiting step | Work timeline | "waiting for Oskari's review" | — |
| Closed / open step | Work timeline | One line / adds loop line, agents line, findings, record link | — |
| Fewer than three latest pieces | Home | Those that exist; none: section left out | — |
| No notes | Guides | "Notes" heading and "No notes yet." | — |
| Draft brand link | footer, About, Work "Also" | The label as plain text | U2 warns |
| No photo | About | No image; text full width | — |
| Empty diagram slot | Home, Guides, guide, Work | The slot's fallback (Home hero) or nothing; the text version is always there | — |
| Unknown address | any | Page not found | — |
| Dark mode | all | Same layout, dark colour roles; the hero and Work graph stay in control-room colours (U6) | — |

Timeline step states (the only interactive state in U5, done by the browser):

```mermaid
stateDiagram-v2
  [*] --> Closed: page load
  Closed --> Open: click, Enter or Space on the summary
  Open --> Closed: click, Enter or Space on the summary
```

Text version: every step starts closed. The native disclosure opens and closes it, with no script. Find-in-page still reaches closed text.

## Rules summary (derived from `rules.md`)

- **Stops the build:** the slug `index` (BR1.3); a guide's worked step not in the export, not reviewed or not `approved` (BR3.1); the Agent graphs guide with no agent data (BR3.2); a bad `step-lines.yaml` (BR4.1); a failed write of the numbers list (BR2.4).
- **Fails the check command (`verify:built`):** a page and the numbers list disagree, or a record link points at no file (BR2.5); an accessibility item fails (BR6.1); 404 missing (BR1.8); a plain email or `mailto:` (BR1.6).
- **Warns:** stale export (BR1.2); untraceable number (BR2.2); missing receipt and too few receipts (BR2.3); missing or unknown step line (BR4.2); Work section or method card or back link with no data or guide (BR4.7, BR5.2, BR3.4).
- **Draws:** receipt states (BR2.6, BR5.1), the guide block (BR3.3), the outcome note (BR3.5), timeline grouping and wording (BR4.3 to BR4.5), the counted-on line (BR4.6), the latest list (BR5.3), draft pages with noindex (BR1.4), draft links as text (BR1.5), the header's current link (BR1.7).

## Edge cases

- **A reopened step** (attempt 2) has its own step key; the timeline shows both attempts, the second named "<stage> (attempt 2)". Its line in `step-lines.yaml` is keyed by its own step key.
- **The worked step is reopened later**, so its exit is no longer `approved`: the build fails (BR3.1) until Oskari points the guide at an approved step or the step is approved again.
- **The same number twice on one page** (for example a step's findings in the loop table and in its open timeline step): both are recorded and checked; the list keeps both, with the same key.
- **A finding text with no sentence end** shows whole (BR4.4). A text starting with a quote, "The section says "None", but ...", ends at the first full stop outside the quotes.
- **A Construction piece whose steps are all reopened** still gets its heading; the counts sum every attempt.
- **Long step names and titles** wrap; they are never cut (mockups "Long title").
- **A guide naming a `workedStep` on the `#agent-graph` guide:** the same approval check applies; the Agent graphs block still shows the whole build's agents.
- **No guides at all:** the Guides page shows only the Notes part; the method cards and back links are left out with warnings; U9 counts the pieces against FR5.1.

## Requirements this Unit traces

FR1.2, FR2.2 to FR2.5, FR3.1 to FR3.4, FR4.1, FR4.2, FR5.1 to FR5.5, FR6.1 to FR6.4, FR10.1 to FR10.3, with NFR1 to NFR4, NFR6 and NFR12 as constraints on the pages (taken up by this Unit's NFR Requirements stage). FR3.5 and FR4.3 to FR4.6 are drawn by U6 into U5's slots. U5 provides their text versions for FR4.3 and FR4.4, the method overview cards' text and links for FR3.5, and every section, anchor and link.

## Hand-offs

- **U6 (diagrams).**
  - Fills the seven slots in `frontend-components.md` through the slot registry, with the data contract named there. It draws figures only: the text versions stay U5's, so they are never duplicated. The exception is the hero and Work live loop graph's "Every loop" list, which U6 owns because the script indexes into it.
  - Every diagram number goes through the same `shown()` function and so into the proof check and `out/shown-numbers.json`.
  - Labels the chart line from `totals.findingsRaised` "findings", not "raised" (decision 9).
  - Allows its one script in the content security policy and in `verify:built`.
- **U9 (consistency check).**
  - Reads `out/shown-numbers.json` and runs U3's proof rules on it (FR9.1 item 5).
  - Checks both directions of the guide and Work links, the general-part word list, and that every "In this build" link resolves (item 6).
  - Fails launch on drafts, stale exports, and warnings left in the build.
- **U3.**
  - Its `proof.ts` gains the optional `source` and `shownNumberWarnings` (above); U5's code generation makes that change, with its tests.
  - **Open, for U3 and U6:** `loopTotals.approvedByOskari` counts every loop with an approval of any kind (12 today). The mockups and `components.md` define "steps approved by Oskari" as loops that ended `approved` (10 today). U5 does not show that number; the guide check follows Q2 A (`exit` `approved`). U6 shows it under the graph, so the definition should be settled in U6's design, or U3's, before it is drawn.
- **Requirements (next touch):** FR10.1 and FR10.2 wording (decision 1).

## Review fixes (iteration 1, READY: 0 Major, 6 Minor)

- **Shown-numbers file (minor 1).** The list now lives in `.astro/shown-numbers.json`, not `out/`. `.astro/` is already git-ignored and is never published, so `.gitignore`, which is Oskari's file, stays untouched. Its handling:
  - The list is emptied when the module loads, not on "the first page".
  - The file is written once, from an Astro integration's `astro:build:done` hook, with this shape: `{ "builtAt": ISO time, "commit": string, "numbers": ShownNumber[] }`.
  - `verify:built` fails when the file is missing, or when its `builtAt` is older than `dist/index.html`. A stale list therefore can't pass.
  - A test fails if the hook doesn't run in the build process that rendered the pages, which guards the single-process assumption.
- **The loop chart's running totals have a text version (minor 2).** The text fallback for the `#loop` and the guide's "In this build" chart slots is a small table: one row per step in order, with the running decisions, findings, settled and reviews totals. U6 keeps that table beside its chart.
- **BR4.5 approval wording (minor 3).** A step's loop line names an approval only when its exit is `approved`. A `not-checked-again` step whose last lap failed shows "fixed, not checked again" with no approval wording, even when the record holds a later gate approval. That matches W3 and the mockups' definition: "steps approved by Oskari" means loops that ended `approved` (10 today).
- **`approvedByOskari` (hand-off).** U5 never shows `loopTotals.approvedByOskari`. U6 draws the "approved by Oskari" number from `loopExits.approved`, the count of loops whose exit is `approved`. U3's export field keeps its meaning, any approval, with this note added to the hand-offs. U9 compares the shown number with `loopExits.approved`.
- **The CountedOn commit link (minor 5).** Under `verify:built`'s link rule, the commit link must point to `/commit/<sha>` on the repo, where `<sha>` equals the export's `commit`. A mismatch fails, naming the page.
- **Requirement and mockup wording (minor 4).** Appended as notes, not rewritten, to `inception/requirements-analysis/requirements.md` (FR10.1, FR10.2) and `inception/refined-mockups/mockups.md` (the guide outline has no "The idea" heading). FR10.2's pass is now "links visible and usable by keyboard at 375 px with 44 px targets", checked by U5's automatic accessibility check (BR6.1).

## Note from NFR Design (2026-12-18)

The per-number proof check (W1 step 3, W4, BR2.2) runs once, at the end of the build, from the shown-numbers integration's `astro:build:done` hook. It goes over the full collected list, so it also covers numbers drawn by components such as U6's diagram slots. Page front matter does not run it.

The warnings, their codes and their never-fail outcome are unchanged.

The homepage receipt check (`proofWarnings`) still runs while the page renders.

The list is written to `.astro/shown-numbers.json` (see Review fixes above), not to `out/`.
