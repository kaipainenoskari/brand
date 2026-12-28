# Code generation plan: u5-site-pages (site pages)

## Summary

- **Builds:** two repairs to the finished site pages, found by Build and Test (loop-back 1, Steps 24 to 27). Everything below them is already built and stays.
  - Work no longer scrolls sideways on phones or at 200% zoom.
  - Every header and footer link is at least 44 by 44 px, and the built-page check covers both.
- **Already built:** the Site component's pages.
  - Home, Guides, one page per guide and note under `/guides/<slug>/`, Work, About and Page not found.
  - The header, skip link and footer; the design tokens in light and dark mode; the self-hosted font.
  - The guide build check, the step-lines file and its loader.
  - The ShownNumber collector and its Astro integration, which writes `.astro/shown-numbers.json`.
  - U3's proof rules extended to every shown number.
  - `verify:built` grown to every page: accessibility items, budgets, off-site loads, record links and the numbers list.
  - Seven named, empty diagram slots for U6, each with its text version or fallback. No client-side script anywhere.
- **Touches:**
  - New code: `src/lib/site/`, `src/lib/receipts/shown.ts` (new), `src/lib/receipts/proof.ts` (additive), `src/integrations/`, `scripts/verify/`.
  - Changed code: `scripts/verify-built.ts` (keeps every export).
  - Styles and assets: `src/styles/`, `src/assets/fonts/`.
  - Markup: `src/components/`, `src/layouts/`, `src/pages/`.
  - Data: `src/data/step-lines.yaml`.
  - Config: `astro.config.ts`, `vercel.json`, `package.json` with `bun.lock`, `vitest.config.ts`, `eslint.config.ts`, `tsconfig.json`.
  - Tests: `tests/`.
- **Tests:** about 280 new Vitest tests in about 40 files, over a new site fixture folder, a `dist/` fixture folder and a two-page fixture build. Every existing test runs unchanged.

Builds on:
- `construction/u5-site-pages/functional-design/`:
  - `functional-spec.md`: W1 to W5, "Change to U3's proof code", "Derived views", its review fixes and the "Note from NFR Design";
  - `frontend-components.md`: the hierarchy, "Diagram slots" and the changes table;
  - `rules.md`: BR1.1 to BR6.1;
- `construction/u5-site-pages/nfr-requirements/`: NFR1.1 to NFR1.6, NFR2.3 to NFR2.5, NFR3.1, NFR4.1, NFR4.2, NFR6.7 to NFR6.10, NFR7.5, NFR8.6, NFR10.13 to NFR10.16, NFR11.5, NFR12.1, NFR13.3; TS-14 to TS-19 and their review fixes;
- `construction/u5-site-pages/nfr-design/`:
  - `performance-design.md`;
  - `security-design.md`;
  - `logical-components.md`, with its review fixes: the kept `verify-built.ts` interface, the import-direction lint, the font in `src/assets/fonts/`, `assetsInlineLimit: 0`, per-file coverage and exact pins;
- `construction/u5-site-pages/infrastructure-design/`:
  - `infrastructure-specification.md` and its review fixes: the Sätteri plugin hook, `asset-hash`, the font package as a devDependency, the fixture build;
  - `monitoring-design.md` and `cicd-pipeline.md`;
- `inception/refined-mockups/`: `mockups.md` (revision 2 pages and their review fixes, plus the U5 note), `interaction-spec.md`, `design-system-mapping.md` and `accessibility-checklist.md`;
- `inception/units-generation/unit-of-work.md` (U5, revision 2);
- the existing code: brand data (U2), the receipts code and export (U3), the writing code and content (U4), and U1's layout, card, page and built-page check.

Methodology (Testing Contract): **test-after**. Each layer is implemented, then its tests are written and run before the next layer. The runner from U1 is already in place. No user stories exist; steps trace to FR, NFR, BR and TS IDs.

The CSS and markup apply the frontend-design skill's guidance only inside the approved mockups and the live CSP:
- a deliberate type scale, spacing rhythm and one accent, from `design-system-mapping.md`;
- no inline style, no `<style>` element in the output, no script, no motion, no gradients and no `backdrop-filter`.

The skill never adds a component, colour or effect the mockups don't show.

## Existing files

**Changed in place:**
- `src/pages/index.astro`: rewritten as the Home page over `getSiteData()` and the views. It no longer calls the loaders or `proofWarnings` itself (BR1.1, BR2.3).
- `src/layouts/BaseLayout.astro`:
  - gains the props `current` and `noindex`;
  - adds the skip link, header, `main#main tabindex="-1"` and footer;
  - imports the one site stylesheet and preloads the one font.
- `src/components/ReceiptCard.astro`: grows to the `CardView`: an `article` with an h3 label, statement, summary, a ShownCount row and the claim link (decision 8).
- `src/lib/receipts/proof.ts`: additive only (Step 8).
- `scripts/verify-built.ts`: keeps every export with its name and signature (`VerifyContext`, `isTracked`, `normaliseForEmail`, `verifyPage`, `verifyHtml`, `trackedFiles`, `verifyBuilt`), adds `verifyBuiltProblems`, and its `main()` runs the new checks.
- `astro.config.ts`:
  - `integrations: [shownNumbers()]`;
  - `markdown.syntaxHighlight: false` and the code-region hook chosen in Step 2;
  - `vite.build.assetsInlineLimit: 0`.
- `vercel.json`: one new header block for `/_astro/(.*)`. The CSP and the other headers stay character for character.
- `package.json` and `bun.lock`: two devDependencies, pinned exactly. No script changes.
- `vitest.config.ts`: per-folder and per-file line thresholds.
- `eslint.config.ts`:
  - a rule that stops `src/lib/receipts/**` from importing site code, in the same `no-restricted-imports` options as the network ban;
  - ignores `tests/fixtures/site-build/`.
- `tsconfig.json`: `exclude` gains `tests/fixtures/site-build`.
- `tests/lint-no-network.test.ts`: two more cases.

**Must pass unchanged:** `tests/lib/proof.test.ts`, `tests/lib/state.test.ts`, `tests/verify-built.test.ts`, and every U1 to U4 test.

**Limits:**
- Dependencies: only the two new packages, `@fontsource-variable/source-sans-3` and `ultrahtml`, both exact devDependencies. No UI framework, CSS framework, `client:` directive or script.
- Data, the export and U4's content:
  - The CSP string is not changed.
  - `src/data/receipts.json` is not rewritten; format version 2 stays.
  - `src/data/brand.yaml` and U4's content are not changed.
  - Astro's Fonts API and Picture's responsive `layout` are not used.
- Out of scope:
  - U6's diagrams: every slot ships empty.
  - `robots.txt`, the sitemap and the favicon.
- Coverage and untouched files:
  - The 80% line floor stays, with new per-folder and per-file floors.
  - `.gitignore`, `.prettierignore`, `.github/`, `docs/` and `aidlc/` are not touched.

## Steps

### Setup

- [ ] **Step 1: Packages and the font copy** (TS-14, TS-15; NFR1.4, NFR5.5; infrastructure review fixes "font package", logical-components review fix "Pinning").
  1. Confirm that the font version exists before pinning: `bun info @fontsource-variable/source-sans-3 versions` (or `npm view @fontsource-variable/source-sans-3 versions --json`). Use 5.3.2 if it is listed. Otherwise use the newest 5.x and record the choice in `code-summary.md`.
  2. Install both packages exactly, as devDependencies: `bun add --dev --exact @fontsource-variable/source-sans-3@<version> ultrahtml@1.7.0`. Check that `package.json` shows no `^` or `~` for either, and that `bun.lock` changed. Both files go in the same commit.
  3. Find the Latin variable file in `node_modules/@fontsource-variable/source-sans-3/files/` (expected: `source-sans-3-latin-wght-normal.woff2`) and check it is at most 60 KB.
  4. Copy it to `src/assets/fonts/source-sans-3-latin-wght-normal.woff2`. Copy the package's `LICENSE` (OFL-1.1), unchanged, to `src/assets/fonts/source-sans-3-LICENSE.txt`. Both are committed.

  Write `tests/site/font-copy.test.ts`:
  - the committed WOFF2's bytes equal the package's file;
  - the file is at most 60 KB;
  - the licence file equals the package's `LICENSE` and names the SIL Open Font License;
  - `package.json` pins both packages exactly, in `devDependencies`.
- [ ] **Step 2: Investigate the Sätteri Markdown plugin hook** (NFR10.16, A20; infrastructure review fix "the Markdown plugin hook"; CodeBlock). Read before writing any code:
  - `node_modules/satteri/dist/plugin.d.ts`, `index.d.ts`, `compile-options.d.ts`, `types.d.ts`;
  - `node_modules/astro/dist/core/config/schemas/base.d.ts`.

  Record in `code-summary.md`:
  - the option that passes a HAST plugin to `markdown.processor: satteri({ ... })`;
  - the plugin signature;
  - whether a plugin can set `role`, `tabindex` and `aria-label` on, or around, a `<pre>` without adding `style`.

  **If it can:** Step 6 writes the plugin and Step 18 registers it.

  **If it can't (plugin-free fallback):**
  - No plugin is added. `site.css` styles the bare `pre`.
  - The accessible name and `tabindex` come from Sätteri's own code-block option when it has one. Otherwise the guide and note templates add them.
  - If neither can reach the `<pre>` without script or inline style, stop and raise the A20 gap with Oskari before going on. The `a11y` check's A20 item would otherwise fail on every page with code.

  `markdown.rehypePlugins` is not used: under Sätteri it throws at config load or is ignored. `syntaxHighlight: false` stays either way.

### Business logic: site library, part 1 (no numbers yet)

- [ ] **Step 3: Shared types and text helpers** (BR4.3, BR4.4; logical-components "Text helpers", "Page id").
  - `src/lib/site/types.ts`: `SiteData`, `SiteProblem`, `SiteError` (one error listing every fatal problem with file and field), `HeaderCurrent = 'home' | 'guides' | 'work' | 'about' | 'none'`, and the view types from "Derived views".
  - `src/lib/site/page-id.ts`: `pageId()`. `/work/`, `/work` and `work/index.html` give `/work`; `index.html` gives `/`; `404.html` gives `/404`.
  - `src/lib/site/names.ts`:
    - `displayAgentName()` drops `aidlc-` and `-agent`;
    - `unitName(slug, units)` uses the `step-lines.yaml` name, else drops `u<n>-`, turns hyphens into spaces and capitalises the first letter;
    - `stepName(step)` adds "(attempt n)" when n > 1.
  - `src/lib/site/first-sentence.ts`: BR4.4.
    - Ends at `.`, `!` or `?` followed by whitespace and then a capital, a digit or a quote, or at the end of the text.
    - Text inside quotes or brackets never ends it.
    - Whitespace runs collapse.
    - With no end, the whole text is returned.

  Write these tests:
  - `tests/site/page-id.test.ts`;
  - `tests/site/names.test.ts`: prefixes and suffixes, a unit name from the file and from the slug, attempt 1 and attempt 2;
  - `tests/site/first-sentence.test.ts`:
    - the spec's quoted case ("The section says "None", but ...");
    - brackets;
    - no sentence end;
    - whitespace runs;
    - `?` and `!`;
    - an abbreviation followed by a lower-case letter.
- [ ] **Step 4: Fixed sentences** (BR3.5, BR4.5, BR4.6, BR1.8; NFR7.5; security-design "One file for fixed sentences"). Write `src/lib/site/copy.ts`. It holds named constants and small template functions; every fixed sentence on the site lives here. Wording is taken from the mockups and the functional design:
  - `OUTCOME_NOTE`: "Raised means the review flagged it and the record does not mark it resolved. Most were fixed in the next draft, but only a review's own status counts here."
  - `HOME_HERO_FALLBACK`: "This site was built in loops: an agent drafts, a reviewer agent checks, Oskari decides." `HOME_HERO_LINK`: "See every loop on the Work page".
  - `honestLineAfterCount`: "steps moved on by themselves under Oskari's Construction setting, so they show 'approval not in record' on the Work page." The count before it is a ShownCount.
  - `APPROVALS_LINE`: "Approvals are shown on each step where the record has them." (mockups L1).
  - `NOT_REVIEWED` "not reviewed", `REVIEWED` "reviewed", `WAITING` "waiting for Oskari's review", `NOT_IN_RECORD` "approval not in record", `approvedBy(kind)` "approved by Oskari (<kind>)", `NOT_CHECKED_AGAIN` "fixed, not checked again", `NO_FINDINGS` "No review findings".
  - `COUNTED_ON_PREFIX` "Counted from the record on".
  - `NO_NOTES` "No notes yet."
  - `NOT_FOUND_TITLE` "Page not found", `NOT_FOUND_TEXT` "There is nothing at this address.", `GO_HOME` "Go to Home", `READ_GUIDES` "Read the guides".
  - `GLOSS`: stage "(one step of the build)", review pass "(one reviewer agent reading the step)", Unit "(one buildable piece)".
  - `SEE_WORK` "See it on the Work page", `guideBackLink(title)` "How this works in general: <title> guide", `READ_GUIDE` "Read the guide", `SEE_IN_BUILD` "See it in this build", `ALL_GUIDES` "All guides", `SKIP` "Skip to content".
  - `AGENT_TABLE_CAPTION`: "The agents that built this site, from the record".
  - `RUNNING_TOTALS_CAPTION`: "Running totals across the build".
  - `LOOP_TABLE_CAPTION`: "Each step's loop, from the record" (new wording; on the content review list).
  - The fixed page descriptions for Guides, Work, About and Page not found (new wording; on the content review list).

  Write `tests/site/copy.test.ts`:
  - `OUTCOME_NOTE` equals BR3.5 word for word;
  - no general-facing string (hero fallback, Page not found, `NO_NOTES`, descriptions) contains a term from `src/data/aidlc-terms.yaml`, loaded with U4's `loadTerms`;
  - `approvedBy('plan')` and `guideBackLink('Loops')` give the exact strings;
  - no string holds a digit (counts are never typed, BR2.1).
- [ ] **Step 5: Step lines** (BR4.1, BR4.2; decision 11; logical-components "Step lines").
  - Write `src/lib/site/step-lines.ts`:
    - `stepLinesSchema`, strict Zod: `story: string[]`, `units: Record<slug, string>`, `lines: Record<stepKey, string>`. Each `units` and `lines` value is one line of at most 100 characters; story paragraphs are single-line but have no 100 cap (see the contradictions note).
    - `loadStepLines(path)` parses with `yaml` in its default safe mode. A missing file reads as empty. A parse or schema failure throws `SiteError` naming the file and the field path.
    - `stepLineWarnings(lines, timeline)` gives:
      - `site: no step line for <stepKey> in src/data/step-lines.yaml`;
      - `site: step line for unknown step <key>`;
      - one draft warning for each `TODO:` line, which is then drawn as missing.
  - Write `src/data/step-lines.yaml`. It is Prettier-formatted, with a header comment saying every line is a placeholder for Oskari to rewrite (on the U9 content review list, NFR7.5). It holds no counts and no AI-DLC terms:
    - `story`, three placeholder paragraphs:
      1. "This site was planned and built in small steps. At each step an agent wrote a draft, a reviewer agent read it and listed problems, and Oskari decided whether it was ready."
      2. "Every question, answer and review was written down as it happened. The counts on this page are taken from that record, and each one links to the file it came from."
      3. "Read the agent graph and loop sections for how the work was shared and checked, or open any step in the timeline to see what was decided."
    - `units`: `u1-skeleton: Skeleton`, `u2-brand-data: Brand data`, `u3-receipts: Receipts`.
    - `lines`, one per step key in today's `src/data/receipts.json`:
      - `ideation/intent-capture#1`: "Settled who the site is for and what it must prove."
      - `ideation/market-research#1`: "Looked at how other engineers show their work, and what they leave out."
      - `ideation/feasibility#1`: "Checked that a static site and a written record could carry the idea."
      - `ideation/scope-definition#1`: "Cut the site down to a few pages, the profiles and one final check."
      - `ideation/rough-mockups#1`: "Sketched the pages; every claim carries a link to its proof."
      - `ideation/approval-handoff#1`: "Signed off the idea and handed it on to detailed planning."
      - `inception/practices-discovery#1`: "Agreed how the work is tested, reviewed and shipped."
      - `inception/requirements-analysis#1`: "Wrote the requirements; the site became one that teaches its method."
      - `inception/refined-mockups#1`: "Fixed the layout, type and colours, and the live loop graph."
      - `inception/domain-design#1`: "Split the site into parts, each with one owner."
      - `inception/units-generation#1`: "Cut the build into pieces that can each be built and checked alone."
      - `inception/delivery-planning#1`: "Put the pieces in order, starting with a thin working slice."
      - `construction/u1-skeleton/functional-design#1`: "Designed the thinnest page that shows one real count."
      - `construction/u1-skeleton/nfr-requirements#1`: "Set the rules for speed, privacy and the one check command."
      - `construction/u1-skeleton/nfr-design#1`: "Chose how each rule is checked before anything ships."
      - `construction/u1-skeleton/infrastructure-design#1`: "Set up hosting, security headers and the check on every push."
      - `construction/u1-skeleton/code-generation#1`: "Built the first page, its count and its link."
      - `construction/u2-brand-data/functional-design#1`: "Designed the one file that holds every public fact."
      - `construction/u2-brand-data/nfr-requirements#1`: "Set the privacy rules for the email and the photo."
      - `construction/u2-brand-data/nfr-design#1`: "Chose how the file is checked each time the site builds."
      - `construction/u2-brand-data/infrastructure-design#1`: "Confirmed the file needs no new hosting or secrets."
      - `construction/u2-brand-data/code-generation#1`: "Built the loader and its warnings for unfinished text."
      - `construction/u3-receipts/functional-design#1`: "Wrote the counting rule for stages, decisions and findings."
      - `construction/u3-receipts/nfr-requirements#1`: "Set rules so every count can be traced to its file."
      - `construction/u3-receipts/nfr-design#1`: "Chose how the export is checked and kept readable."
      - `construction/u3-receipts/infrastructure-design#1`: "Placed the counting command beside the site, run by hand."
      - `construction/u3-receipts/code-generation#1`: "Built the counting command and the export the site reads."

  Write `tests/site/step-lines.test.ts`:
  - a valid file;
  - a missing file reads as empty;
  - bad YAML;
  - an unknown top-level key;
  - a two-line value;
  - a 101-character line;
  - warnings for a missing line, an unknown step key and a `TODO:` line;
  - the real file loads, gives no warning against today's export, and no line contains a digit.
- [ ] **Step 6: Code region plugin** (A20, NFR10.16; logical-components "Code region plugin"). Only if Step 2 found a usable hook:
  - Write `src/lib/site/rehype-code-region.ts`. A pure transform over the HAST tree wraps each `pre` that holds a `code` as a region: `role="region"`, `tabindex="0"`, and `aria-label="Code example"` plus the fence language when there is one. It never adds `style`, and a `pre` without `code` is left alone.
  - Export a thin adapter in Sätteri's plugin signature.

  Write `tests/site/rehype-code-region.test.ts`:
  - with a language, without a language, a `pre` without `code`, and a tree with no `pre`;
  - one fenced Markdown file run through Sätteri's own compile function with the plugin. The output has the region wrapper, no `style=`, no `<span` colour tokens, and the code text unchanged.

  With the fallback, the Markdown fixture test moves to the fixture build (Step 19) and checks the fallback markup instead.
- [ ] **Step 7: Guide check, slug check and site assembly** (W3; BR1.1 to BR1.3, BR2.3, BR3.1, BR3.2, BR4.2; NFR13.3; logical-components "Site data (pure)", "Guide check").
  - Write `tests/fixtures/site/receipts.json`, a small export that passes `loadReceiptsExport`'s schema and consistency checks. It holds:
    - steps in two phases plus a Construction unit with two steps;
    - one step at attempt 2;
    - loops ending `approved`, `no-gate`, `waiting`, `not-checked-again` and `reopened`;
    - one unreviewed step and one reviewed step with 0 findings;
    - findings with quoted text and with no sentence end;
    - lead, reviewer and developer runs, and the four context labels.
  - Write `tests/fixtures/site/step-lines.yaml` and `tests/fixtures/site/writing/`:
    - an `#agent-graph` guide;
    - a `#loop` guide whose `workedStep` is the fixture's approved step;
    - two notes, one of them a draft;
    - broken variants: a worked step that is not in the export, not reviewed, `no-gate`, or `not-checked-again`; an `index.md`; a lead-only export for the agent-graph guide.
  - Write `src/lib/site/guide-check.ts`: `guideProblems(guides, notes, exported)` returns `SiteProblem[]` and never throws. Each problem names the file and the step key, with the exit and the approval kind or "no approval".
  - Write `src/lib/site/assemble.ts`: `assembleSiteData({ brand, writing, exported, stepLines, currentDigest, commit })` returns `{ data, warnings }`. It:
    - runs the guide and slug checks and throws one `SiteError` with every problem;
    - adds the staleness line, the claim-level proof warnings (`proofWarnings` with `shown: []`, formatted with `formatProofWarning`), `brandWarnings` and the step-line warnings;
    - builds the indexes: step by key, loop by step key, findings by step key, agents by step key, laps by step key.

  Write these tests:
  - `tests/site/guide-check.test.ts`: an approved step passes; each broken case fails with its exact message; problems from several guides are collected; a draft guide is checked the same way.
  - `tests/site/assemble.test.ts`:
    - happy path with the expected warnings (missing receipt, `TODO:` line, missing line);
    - one fatal of each kind;
    - several fatals in one message;
    - the indexes;
    - a stale export gives one line and changes nothing else.

### U3 proof extension (receipts)

- [ ] **Step 8: Shown sources and sourced proof checks** (W4; "Change to U3's proof code"; BR2.2; NFR11.5, NFR13.3; logical-components "U3 proof extension").
  - Write `src/lib/receipts/shown.ts`:
    - the `ShownSource` union from the W4 table: `receipt`, `loopTotals`, `step`, `group`, `findings`, `loopExits`, `agent` and `context`. Two additive kinds are added, flagged for approval:
      - `running` (`{ kind: 'running'; stepKey; measure: 'decisions' | 'findings' | 'settled' | 'reviews' }`): that step's `totals` point, linked to the record folder, for the running-totals table (functional-spec review fix minor 2);
      - an optional `stepKey` on `agent`: runs of that role and agent in that step, for the TimelineStep agents line;
    - `sourceKey(source)`: canonical keys such as `receipts.decisions`, `step:inception/requirements-analysis#1.decisions` and `loopTotals.checks`. A receipt source's key is the receipt key itself;
    - `recordFolder(exported)`: the folder of the `stages-done` state file, else the longest common folder of the steps' `recordPath`;
    - `resolveShownSource(exported, source)`: returns `{ value, path, folder } | undefined`, is pure and never throws.
  - Extend `src/lib/receipts/proof.ts`, additive only:
    - `ShownNumber` gains `source?: ShownSource` and `label?: string`;
    - `ProofInput` gains `exported?`;
    - new `shownNumberWarnings({ shown, receipts, commit, exported? })`:
      - with no `source`, it runs today's three checks with word-for-word the same messages;
      - with a `source`, it warns `untraceable-number` when the source does not resolve, when the value differs, or when the link differs;
      - a sourced number with no export warns "page <p>: <key> has a source but no export was given";
    - `proofWarnings` delegates its number loop to `shownNumberWarnings`, keeping the claim checks and their order;
    - `ProofWarningCode`, `formatProofWarning`, `stalenessLine` and the schema don't change.
  - `src/lib/receipts/` never imports `src/lib/site/` (lint in Step 18).

  Write these tests:
  - `tests/lib/shown-source.test.ts`: for each source kind, a match and an unresolvable key; the record-folder fallback with no `stages-done`; `unsettled` = findings − settled; a group's folder is the longest common folder;
  - `tests/lib/proof-sourced.test.ts`: for each source kind, a match, a wrong value, a wrong link and an unresolvable source; the no-export case; a receipt-only number gives today's messages.

  Run `tests/lib/proof.test.ts` and `tests/lib/state.test.ts` unchanged; both pass.

### Shown-numbers collector and integration

- [ ] **Step 9: Collector** (BR2.1; TS-17 and its review fix; logical-components "Shown numbers"). Write `src/lib/site/shown.ts`:
  - the collector lives on `globalThis[Symbol.for('brand.shownNumbers')]`, created on first use, holding `{ numbers, unresolved, context }`;
  - `setProofContext({ exported, commit, claims })`;
  - `shown(page, source, label)`:
    - resolves with `resolveShownSource`;
    - builds the link with `buildRecordUrl` for a file or `buildRecordTreeUrl` for a folder;
    - records and returns the `ShownNumber`;
    - an unresolved source goes on `unresolved` and returns `undefined`, so it is never drawn;
  - `beginPage(page)`, `collected()`, `resetCollector()`.

  Write `tests/site/shown.test.ts`:
  - each source kind gives the right value, href and key;
  - an unresolved source is not in `numbers`, and is in `unresolved`;
  - no context gives `undefined` plus one unresolved entry;
  - two dynamic imports with a cache-busting query share one collector;
  - `beginPage` clears only that page.
- [ ] **Step 10: Shown-numbers integration** (BR2.4; W4 and the "Note from NFR Design"; TS-17; infrastructure "astro.config.ts"). Write `src/integrations/shown-numbers.ts`:
  - `shownNumbers()` is an Astro integration:
    - `astro:config:done` keeps `config.root`;
    - `astro:build:start` calls `resetCollector()`;
    - `astro:build:done` calls `checkCollected()`, prints each warning, then writes `<root>/.astro/shown-numbers.json`;
  - exported pure parts:
    - `checkCollected(collector)` runs `shownNumberWarnings` over the full list grouped by page, and adds one `untraceable-number` per unresolved entry;
    - `writeShownNumbers(path, payload, fs)` writes `{ builtAt, commit, numbers }` sorted by page then key, through `<file>.tmp` and a rename. A write or rename error throws naming the path (BR2.4).

  Write `tests/site/shown-numbers-integration.test.ts`, with fake hook arguments and a temporary directory under `tests/.tmp/`:
  - written and sorted;
  - a failed write throws with the path;
  - a failed rename leaves no half file;
  - warnings for a wrong value and an unresolved entry;
  - `build:start` resets;
  - the root comes from the config, not `process.cwd()`.

### Business logic: site library, part 2 (the views)

The views are pure library code. They sit here, after the resolver and the collector, because every number they return is a ShownNumber from `shown()`.

- [ ] **Step 11: Site-data glue and the Home and Guides views** (W1, W2 Home and Guides; BR2.6, BR5.1 to BR5.3, BR4.6, BR1.4; FR3.1 to FR3.5, FR5.3).
  - Write `src/lib/site/data.ts`, glue of at most about 40 lines with no branching. `getSiteData()` is memoised. It calls `loadBrandData`, `getWriting`, `loadReceiptsExport`, `currentDigest`, `resolveBuildCommit(process.env)` and `loadStepLines('src/data/step-lines.yaml')`, then `assembleSiteData`, prints each warning once and calls `setProofContext`.
  - Write the views:
    - `src/lib/site/views/home.ts`:
      - `cardViews`: claims in brand order through `receiptStates`, `counted` or `summary-only`, one `receipts.<key>` number per key;
      - `methodCards`: agent graph first, from the guide gists; a missing guide leaves its card out and warns;
      - `latestItems` from U4's `latest(3)`;
    - `src/lib/site/views/guides.ts`: `guideListView` from `guidesPage()`, split into guides and notes, with `noindex` for drafts;
    - `src/lib/site/views/counted-on.ts`: the UTC date of `generatedAt` and `REPO_URL/commit/<export commit>`, checked against `COMMIT_PATTERN`.

  Write these tests:
  - `tests/site/views/home.test.ts`: counted, summary-only and missing cards; Ownership's three counts; latest with five, two and zero pieces; a method card without a guide;
  - `tests/site/views/guides.test.ts`: order, no notes, no guides;
  - `tests/site/views/counted-on.test.ts`: the date in UTC near midnight; a bad commit throws.
- [ ] **Step 12: Guide-page and agent views** (W2 one guide; BR3.3, BR3.5; FR5.4, FR5.5, FR2.8).
  - `src/lib/site/views/worked-step.ts`: `workedStepView`. It gives the step name and record link; `step:` decisions, reviews, findings and settled; the approval wording and its href; the outcome-note flag; the honest-line count `loopExits.no-gate`; and the worked step's `LoopRow` plus running totals for the chart slot.
  - `src/lib/site/views/agents.ts`:
    - `agentSummaries`: grouped by role and agent, `agent:` numbers, display names, first-run link in timeline order;
    - `contextSummaries`: by label, `context:` numbers;
    - `agentLines`: `directs`, `writes` and `reads`, each with a source link;
    - `hasAgentData`: some run other than the lead runs (BR3.2, BR4.7).

  Write these tests:
  - `tests/site/views/worked-step.test.ts`: approved gate, approved plan, honest-line count, every count's source;
  - `tests/site/views/agents.test.ts`: grouping, first-run link, display names, context files counted by distinct href, lead-only export, the three verbs.
- [ ] **Step 13: Work and About views** (W2 Work and About; BR3.4, BR4.2 to BR4.5, BR4.7, BR1.5, BR1.6; FR4.1, FR4.2, FR6.1 to FR6.4).
  - `src/lib/site/views/loop.ts`:
    - `loopRows`: timeline order; `step:` counts; approval per BR4.5 with `not-checked-again` showing "fixed, not checked again" and no approval;
    - `runningTotals`: `running:` sources;
    - `approvalsView`;
    - `guideBackLink(anchor)`: a warning when no guide has the anchor.
  - `src/lib/site/views/timeline.ts`:
    - `timelineGroups`: phases in export order, empty phases left out; Construction pieces in first-appearance order; `group:` counts;
    - `timelineStepView`: name with attempt; the line, or the fallback counts plus the BR4.2 warning; the loop line (not reviewed, reviewed with 0 findings, waiting, approval kinds, approval not in record); the agents line with per-step `agent` numbers; findings; the record folder.
  - `src/lib/site/views/findings.ts`: `findingRows` in timeline then finding order, with the first sentence, outcome word, `[severity]` when not empty, and review link; `findingTotals` from `findings.total`, `findings.settled` and `findings.unsettled`.
  - `src/lib/site/views/profile.ts`:
    - `contactView`: the email as stored, never an href; draft GitHub or LinkedIn values as text;
    - `projectMentions`: draft URLs as text;
    - `experienceRows` and `educationRows`: dates as "YYYY-MM – YYYY-MM" or "YYYY-MM – now", in `time` data;
    - `photoView`: the photo, or `null` when there is none.

  Write these tests:
  - `tests/site/views/loop.test.ts`;
  - `tests/site/views/timeline.test.ts`: reopened attempt, unit order, unit name from the file and from the slug, empty phase, missing line, `TODO:` line, waiting step, 0 findings;
  - `tests/site/views/findings.test.ts`: order, severity, no sentence end, totals;
  - `tests/site/views/profile.test.ts`: draft links, the email, "now", no photo;
  - `tests/site/real-site.test.ts`: `assembleSiteData` and every view on the real `src/data/` and `src/content/` (writing through `loadWriting(process.cwd())`). It shows:
    - no fatal problem;
    - the Loops guide's worked step `inception/units-generation#1` ends `approved`;
    - no step-line warning;
    - every view resolves every number.

### Built-page checks (`scripts/verify/`)

- [ ] **Step 14: Page loading, raw rules and report** (TS-15; NFR10.15, NFR10.16, NFR6.9; logical-components review fix "Major").
  - Write `scripts/verify/types.ts` with `Problem { page, check, message }`, `PageDoc { page, file, html, tree }`, `SiteFiles` and the extended context:
    - `VerifyContext` gains the optional `shownNumbersPath`, `exportCommit` and `stylesheets` lookup;
    - it is declared once and re-exported from `verify-built.ts`.
  - Write `scripts/verify/page.ts`, which lists `dist/` with sizes and parses each page once with `ultrahtml`. A page that doesn't parse is a problem, not a throw.
  - Write `scripts/verify/raw.ts`:
    - U1's `verifyPage`, `verifyHtml`, `normaliseForEmail`, `isTracked` and `trackedFiles`, moved verbatim with the same messages;
    - the `script`, `style`, `email` and `mailto` checks as `Problem`s. The email normalising also collapses whitespace runs.
  - Write `scripts/verify/report.ts`: `<page>: <check>: <message>` sorted by page then check, plus one summary line per page (HTML gzip, CSS, total).
  - Change `scripts/verify-built.ts`:
    - it re-exports the moved functions and keeps `verifyBuilt(distDir = 'dist', context?)` with its U1 behaviour, so every case in `tests/verify-built.test.ts` passes unchanged;
    - it adds `verifyBuiltProblems(distDir, context?)`, which runs every check module;
    - `main()` calls `verifyBuiltProblems` with `.astro/shown-numbers.json` and the export's commit, prints every problem and the summary, and exits 1 on any problem;
    - a missing `dist/index.html` or numbers file gives one line: "run `bun run build` first".

  Write these tests:
  - `tests/verify/page.test.ts`: a broken page is reported and the others are still checked;
  - `tests/verify/raw.test.ts`: whitespace inside the address; problems as `Problem`s;
  - `tests/verify/report.test.ts`: a `dist/` fixture with several broken pages lists every problem in order;
  - `tests/verify/verify-built-problems.test.ts`: `main`'s problem path on a temporary `dist/`.

  `tests/verify-built.test.ts` runs unchanged.
- [ ] **Step 15: Accessibility, links, record links and the numbers list** (BR6.1, BR1.8, BR2.5; NFR2.3, NFR4.1, NFR6.7, NFR6.10, NFR8.6, NFR13.3; A1 to A3, A7, A11, A13, A17, A18, A20 static part, A21 to A23).
  - Write `scripts/verify/a11y.ts`:
    - A1, A2, A3 (`header`, `nav[aria-label="Main"]`, `main#main`, `footer` once each);
    - A7 (at most one `aria-current="page"`, inside the header);
    - A11, A13 (every `[data-shown]` accessible name holds its count and "source record");
    - A17, A18 (every date in a `time` with `datetime`);
    - A20 static part (every `pre` is, or is inside, a `region` with `tabindex="0"` and an `aria-label` starting "Code example"; or the Step 2 fallback form);
    - A21 (`/work` has `#findings`, not inside `details`);
    - A22 (every `figure` is followed by a `table` or `ul`/`ol`);
    - A23 (every `svg` has `aria-hidden="true"` and holds no `a`);
    - `viewport`;
    - `home-h1` (equals the identity line).
  - Write `scripts/verify/links.ts`:
    - `offsite`: an absolute `src`, `srcset` entry, `poster`, `object[data]`, or a resource `<link>` href;
    - `data-url`: `data:` in any resource attribute;
    - `target`;
    - `http-link`.
  - Write `scripts/verify/record-links.ts`:
    - `record-link` on every page: an existing path, no `..`, tracked in CI, warning locally, a notice without `.git`;
    - `commit-link`: `/commit/<sha>` must equal the export's commit.
  - Write `scripts/verify/shown.ts`:
    - `shown-list` is skipped when `shownNumbersPath` is absent;
    - it fails on a missing or unreadable file, or a `builtAt` older than `dist/index.html`;
    - every `data-shown` element must match the list by page, key, value and href, and every listed number must appear on its page.
  - Write `scripts/verify/not-found.ts`: `dist/404.html` exists with links to `/` and `/guides/`.

  Write these tests, over HTML fixtures under `tests/fixtures/built-site/` (one passing page, and per item at least two failing fixtures):
  - `tests/verify/a11y.test.ts`;
  - `tests/verify/links.test.ts`: each resource attribute, a protocol-relative URL, an allowed off-site anchor;
  - `tests/verify/record-links.test.ts`: existing, missing, `..`, untracked in CI and locally, no `.git`, wrong commit;
  - `tests/verify/shown.test.ts`: agree, skipped, missing, stale, page-only number, list-only number, value or href differing;
  - `tests/verify/not-found.test.ts`.
- [ ] **Step 16: Budgets, assets and CSS scans** (NFR1.3 to NFR1.6, NFR3.1, NFR4.2 static part, NFR6.7, NFR12.1; infrastructure review fix `asset-hash`; TS-16).
  - Write `scripts/verify/budgets.ts`:
    - `html-size`: 60 KB gzip at level 9;
    - `css-size`: 20 KB summed over the page's stylesheet links;
    - `no-js`;
    - `page-total`: 200 KB, counting the largest file of each `<picture>` once.
  - Write `scripts/verify/assets.ts`:
    - `font`:
      - exactly one `.woff2`, at most 60 KB, and no `.woff`, `.ttf`, `.otf` or `.eot`;
      - exactly one preload per page;
      - the preload href, resolved against the page, equals the `@font-face` `url()` resolved against its stylesheet;
    - `photo`: each AVIF and WebP file at most 40 KB; no `.jpg`, `.jpeg` or `.png` under `dist/_astro/`; About's `img` has `width="160"` and `height="160"`;
    - `asset-hash`: every file in `dist/_astro/` carries a content hash in its name.
  - Write `scripts/verify/css.ts`:
    - `css-motion`;
    - `css-look`;
    - `css-offsite` and `data-url` in CSS;
    - `touch-target`: the header link rule declares `min-height: 44px`, minified or not. Comments are stripped first.
  - Write `scripts/verify/contrast.ts`: `parseTokens(css)` takes six-digit hex only and errors on any other form or a missing token; `contrastRatio(a, b)` uses the WCAG 2.1 relative luminance.

  Write these tests:
  - `tests/verify/budgets.test.ts`: at, under and one byte over each limit; a page with two stylesheets;
  - `tests/verify/assets.test.ts`: two fonts, an oversize font, a missing preload, URLs that differ, an oversize photo, a JPEG, a missing `width`, an unhashed asset;
  - `tests/verify/css.test.ts`: each banned property, a banned word inside a comment, the minified form;
  - `tests/verify/contrast.test.ts`: black on white is 21:1, a non-hex token, a missing token.

### Styles

- [ ] **Step 17: Tokens, site stylesheet and contrast test** (NFR2.4, NFR3.1, NFR4.1, NFR4.2, NFR12.1; TS-14, TS-16, TS-18; design-system-mapping "Colour roles", "Type", "Space and layout"; A5, A8, A9, A25).
  - Write `src/styles/tokens.css`:
    - in `:root`, every colour role from `design-system-mapping.md` as a six-digit hex: `--bg`, `--text`, `--muted`, `--rule`, `--accent`, `--surface`, `--line`, `--series-1` to `--series-3` and `--band`;
    - the same names under `@media (prefers-color-scheme: dark) { :root { ... } }`;
    - `--font-text`, `--font-mono`, `--step-0` to `--step-3`, `--mono-size`, `--space-1` to `--space-6`, `--measure` (68ch), `--page-max` (1040px) and `--radius` (4px).
  - Write `src/styles/site.css`:
    - `@import './tokens.css'`;
    - one `@font-face` for "Source Sans 3": `url('../assets/fonts/source-sans-3-latin-wght-normal.woff2') format('woff2')`, `font-weight: 200 900`, `font-style: normal`, `font-display: swap` and the Latin `unicode-range`;
    - base type: 400 for text and 650 for headings, with mono for counts, dates and labels;
    - the 68ch column and the 2-column receipt grid from 768 px;
    - the header: one row from 640 px, two lines below it, and `.site-header a { min-height: 44px }` covering the name and the three links;
    - the skip link, shown by `:focus`;
    - the focus outline in `--accent`, 2 px, with a 2 px offset;
    - tables and code regions with `overflow-x: auto`;
    - `overflow-wrap: anywhere` on titles, step names and URLs;
    - the current link underlined.

    Hard limits on the CSS:
    - no `@keyframes`, `animation`, `transition` or `scroll-behavior: smooth`;
    - no gradients and no `backdrop-filter`;
    - no `url()` off the site, and no `data:`.

  Write these tests:
  - `tests/site/contrast.test.ts`: a table of pairs from `design-system-mapping.md` and NFR2.4, checked in both modes:
    - `--text`, `--muted` and `--accent` at 4.5:1 or more on `--bg` and on `--surface`;
    - `--accent` and `--line` at 3:1 or more on `--bg`;
    - `--series-1` to `--series-3` at 3:1 or more on `--bg` and on `--band`;
    - `--muted` at 4.5:1 or more on `--band`.

    A failing pair changes its colour, never the target.
  - `tests/site/source-guard.test.ts`, written now and run again after Steps 18 to 20:
    - fails on `client:`, `is:inline`, `define:vars`, `set:html`, `<script` or `style=` in any `src/**/*.astro`;
    - fails on any `@fontsource` CSS import under `src/`.

### Components and layouts

- [ ] **Step 18: Components** (frontend-components; BR1.5 to BR1.7, BR2.1, BR3.3 to BR3.5, BR4.2 to BR4.6, BR5.1, BR5.2; FR10.1, FR10.2; A3, A4, A7, A13, A18). Markup only: props come from the views, using only `map`, `&&` and ternaries on view fields; no component accepts a bare number for a count.
  - `src/layouts/BaseLayout.astro`, changed:
    - props `title`, `description`, `current: HeaderCurrent` and `noindex`;
    - `import fontUrl from '../assets/fonts/source-sans-3-latin-wght-normal.woff2?url'` with `<link rel="preload" href={fontUrl} as="font" type="font/woff2" crossorigin>` before the stylesheet;
    - `import '../styles/site.css'`;
    - `<meta name="robots" content="noindex">` when `noindex`;
    - SkipLink, SiteHeader, `main#main tabindex="-1"`, SiteFooter.
  - Header and footer parts:
    - `src/components/SkipLink.astro`;
    - `src/components/SiteHeader.astro`: `header.site-header`, the name link to `/`, and `nav aria-label="Main"` with Guides, Work and About. `aria-current="page"` goes on exactly one link or none;
    - `src/components/SiteFooter.astro`;
    - `src/components/ContactLine.astro`.
  - `src/components/ShownCount.astro`: `<a href data-shown={key} aria-label="<value> <label>, source record">` in mono. Its prop is `number: ShownNumber`, plus optional `text`.
  - `src/components/ReceiptCard.astro`, changed: `article`, an h3 label in mono caps, statement, summary, ShownCounts joined by " · " when counted (none when summary-only), and the claim link.
  - Home and Guides parts:
    - `src/components/MethodCard.astro`: an h3, its `method-overview` slot, the gist, "Read the guide" and "See it in this build";
    - `src/components/NoteListItem.astro`: `compact` and full; date in a `time` element; title link `/guides/<slug>/`;
    - `src/components/GuideCard.astro`: an `article` with its `guide-card-thumbnail` slot, an h2 title link and the gist;
    - `src/components/CountedOn.astro`;
    - `src/components/OutcomeNote.astro`.
  - `src/components/DiagramSlot.astro` and `src/components/slots/registry.ts`:
    - the registry holds the seven names `home-hero`, `method-overview`, `work-agent-graph`, `work-loop`, `guide-card-thumbnail`, `guide-general` and `guide-in-this-build-chart`, each mapped to `null` (U6 fills them; no page changes);
    - an empty slot renders its fallback, which is nothing except for `home-hero` (the `HOME_HERO_FALLBACK` sentence and the `/work#loop` link);
    - a filled slot would render the registered component with `name`, `variant` and the slot data.
  - Guide-page parts:
    - `src/components/InThisBuildBlock.astro`: the `#loop` and `#agent-graph` variants, with no heading of its own. The `#loop` variant holds the `guide-in-this-build-chart` slot, followed by the running-totals table as its text version;
    - `src/components/SourcesList.astro`;
    - `src/components/BackLink.astro`;
    - `src/components/GuideBackLink.astro`.
  - Work-page parts:
    - `src/components/AgentTable.astro`;
    - `src/components/LoopTable.astro` (column "findings", never "raised");
    - `src/components/RunningTotalsTable.astro`;
    - `src/components/PhaseHeading.astro` (h3 phase or h4 piece with ShownCounts);
    - `src/components/TimelineStep.astro` (`details` and `summary`, closed);
    - `src/components/FindingRow.astro`.
  - Layouts for pieces:
    - `src/layouts/GuideLayout.astro`: an `article`; "All guides"; the h1 and date; the `guide-general` slot (variant from `workAnchor`); the rendered body; the InThisBuildBlock; SourcesList; "All guides". There is no added "The idea" heading;
    - `src/layouts/NoteLayout.astro`: the same, without the slot and the block.
  - `src/components/` holds no fixed sentence: the text comes from `copy.ts` or the views.

  Write `tests/site/slots.test.ts`: all seven names are present and `null`; the registry's key type rejects an unknown name (`// @ts-expect-error` case, checked by `tsc`); `variant` values per slot.

  The source guard (Step 17) passes over `src/components/` and `src/layouts/`.

### Pages

- [ ] **Step 19: Pages** (W2; FR1.2, FR2.3 to FR2.5, FR3.1 to FR3.5, FR4.1, FR4.2, FR5.2 to FR5.5, FR6.1 to FR6.4, FR10.1 to FR10.3; BR1.3, BR1.4, BR1.8, BR3.4, BR4.7, BR5.3). Each page's front matter calls `getSiteData()`, `beginPage(page)` and the views, and passes the results as props.
  - `src/pages/index.astro`, rewritten:
    - h1 = identity line;
    - the `home-hero` slot;
    - h2 "The method" with the method cards (left out when there are none);
    - h2 "The proof" with the ReceiptCards and CountedOn;
    - h2 "Latest guides and notes" (left out when there are none).

    `current: 'home'`.
  - `src/pages/guides/index.astro`: h1 "Guides", the GuideCards, then `h2#notes` "Notes" with an `ol` of NoteListItems, or `NO_NOTES`. `current: 'guides'`.
  - `src/pages/guides/[slug].astro`:
    - `getStaticPaths` from `getWriting()` (guides and notes);
    - each page gets its rendered entry through `getEntry` and `render` from `astro:content`, then GuideLayout or NoteLayout;
    - `noindex` for drafts; `current: 'guides'`.
  - `src/pages/work.astro`:
    - h1 "Work";
    - h2 "How this site was built": the story paragraphs, then CountedOn;
    - `h2#agent-graph`: the `work-agent-graph` slot, AgentTable and the lines list, the glosses on first use, GuideBackLink. With no agent data, only the heading, anchor and guide link, plus a warning;
    - `h2#loop`: the `work-loop` slot, LoopTable, RunningTotalsTable, the approvals line with the honest count, OutcomeNote on first use, GuideBackLink;
    - `h2#timeline`: phase and piece headings with TimelineSteps;
    - `h2#findings`: the totals, then the FindingRows in an `ol`;
    - h2 "Also": the project mentions.

    `current: 'work'`.
  - `src/pages/about.astro`:
    - h1 "About";
    - `<Picture src={photo} formats={['avif','webp']} fallbackFormat="webp" widths={[160, 320]} sizes="160px" width={160} height={160} alt={photo.alt} loading="eager" decoding="async" />` with `src/assets/photo.jpg` imported. There is no `layout` prop. No photo means no image;
    - the short bio;
    - `h2#at-smartly`;
    - h2 "Experience" and h2 "Education" with `time` dates;
    - `h2#contact` with ContactLine.

    `current: 'about'`.
  - `src/pages/404.astro`: h1 "Page not found", the sentence, "Go to Home" (`/`) and "Read the guides" (`/guides/`). `current: 'none'`.

  The source guard runs again and passes over `src/pages/`.

### Config

- [ ] **Step 20: Config, lint scope, cache header and coverage** (NFR10.16, NFR6.7, NFR10.14, NFR11.5; TS-17; infrastructure "Changes by file" and review fixes; security-design "CSP enforcement"; logical-components review fixes "Import direction lint", "Coverage").
  - `astro.config.ts` adds:
    - `integrations: [shownNumbers()]`;
    - `markdown: { syntaxHighlight: false, processor: satteri({ <the hook from Step 2>: [codeRegion] }) }`, or only `syntaxHighlight: false` with the fallback;
    - `vite: { build: { assetsInlineLimit: 0 } }`.

    It keeps `output: 'static'` and `inlineStylesheets: 'never'`, with no `fonts`, no `image.layout` and no `site`.
  - `vercel.json`: after the existing block, add:
    ```json
    { "source": "/_astro/(.*)", "headers": [{ "key": "Cache-Control", "value": "public, max-age=31536000, immutable" }] }
    ```
  - `eslint.config.ts`:
    - a new object for `src/lib/receipts/**/*.ts` (ignoring `commit.ts`) with `no-restricted-imports` holding the same network and `child_process` `paths` plus `patterns: ['**/site/**', '**/lib/site', '**/lib/site/**']`;
    - the `commit.ts` object gains the same `patterns`;
    - `ignores` gains `tests/fixtures/site-build/`.
  - `tsconfig.json`: `exclude` gains `tests/fixtures/site-build`.
  - `vitest.config.ts`: `thresholds` keeps `lines: 80` and adds:
    - `'src/lib/site/**': { lines: 80 }`;
    - `'scripts/verify/**': { lines: 80 }`;
    - `'src/integrations/**': { lines: 80 }`;
    - `'src/lib/receipts/shown.ts': { lines: 80 }`;
    - `'src/lib/receipts/proof.ts': { lines: 80 }`.

  Write and extend these tests:
  - `tests/site/headers.test.ts`: the `"/(.*)"` CSP equals the security requirements' string character for character; `nosniff`, `Referrer-Policy`, `X-Frame-Options` and `Permissions-Policy` are present; the `/_astro/(.*)` block equals the value above;
  - `tests/lint-no-network.test.ts`, two cases:
    - a file at `src/lib/receipts/x.ts` importing `../site/shown.ts` (and `../../lib/site`) is rejected;
    - `fetch` there is still rejected.

### Integration

- [ ] **Step 21: Fixture build** (TS-17 and its review fix; BR2.4; infrastructure review fix "the fixture build test"; Step 2 fallback).
  - Write `tests/fixtures/site-build/`:
    - `astro.config.ts`: static output, `outDir` `../../.tmp/site-build/dist`, `integrations: [shownNumbers()]`, the same `markdown` setting as the site, `inlineStylesheets: 'never'`;
    - `src/pages/index.astro` and `src/pages/two.astro`: each calls `setProofContext` with `tests/fixtures/site/receipts.json` and renders a component;
    - `src/components/Counted.astro`: calls `shown()` while rendering;
    - with the Step 2 fallback, a Markdown page with one fenced block.
  - Write `tests/site/fixture-build.test.ts`, with `{ timeout: 60_000 }`:
    - it runs `astro build --root tests/fixtures/site-build` as a child process;
    - `tests/fixtures/site-build/.astro/shown-numbers.json` holds both pages' numbers, including the component's (this proves one collector per process);
    - `builtAt` is newer than the built `index.html`;
    - with the fallback: the code markup and no `style=`;
    - `afterAll` deletes the fixture's `.astro/` and `tests/.tmp/site-build/`.

### Finish

- [ ] **Step 22: Full check.** Run `bun run check`. Everything passes, with line coverage of at least 80% globally and in each new folder and file threshold.
  - `writing:check` prints the five draft lines, as before.
  - The build prints:
    - the brand, writing and staleness lines once;
    - the `site:` and `receipts:` warnings once, in the `astro:build:done` block;
    - no fatal problem;
    - `.astro/shown-numbers.json` written.
  - `verify:built` passes on every page:
    - one summary line per page;
    - `/work` HTML under 60 KB gzip; if it is over, follow `logical-components.md` "Work page size fallback" step 1, and ask Oskari before step 2;
    - one `.woff2`;
    - four photo files;
    - no `.js`.
  - `astro build` time is recorded.
- [ ] **Step 23: Records.** The conductor writes `code-summary.md`, `source-manifest.json` and `traceability.json`. `code-summary.md` has a `**Developer:**` line, and records:
  - the font version pinned;
  - the Sätteri hook, or the fallback used;
  - the two additive `ShownSource` kinds;
  - that `bun.lock` must be committed with `package.json`.

### Repair after Build and Test (loop-back 1)

Fixes F-1 and F-2 in `construction/build-and-test/test-results.md` (NFR2.5, NFR2.10, NFR4.1, NFR4.3). Only `src/styles/site.css`, `scripts/verify/css.ts` and their tests and fixtures change. No page, text, colour or dependency changes.

- [x] **Step 24: Sideways scroll on Work** (F-1, NFR4.1, NFR4.3).
  - In `src/styles/site.css`, `.phase` takes `--space-3` instead of `--space-4` for its side padding and its negative side margin, so both equal the page's own side padding. The text keeps its place; the shaded band ends 8 px earlier on each side.
  - Then write a test in `tests/site/styles.test.ts` that reads `site.css`: the side margin of `.phase` uses the same spacing token as the page frame's `padding-inline`, and its side padding uses that token too.
- [x] **Step 25: Link size** (F-2, NFR2.5, NFR2.10).
  - In `src/styles/site.css`, `.site-header a` and `.site-footer a` both get `min-height: 44px`, `min-width: 44px`, `display: inline-flex` and `align-items: center`.
  - The footer's contact list centres its items, so the email stays level with the taller link.
- [x] **Step 26: The built-page check** (NFR4.2).
  - In `scripts/verify/css.ts`, `touchTargetProblems` requires both `min-height: 44px` and `min-width: 44px` for the header links and for the footer links, and reports each missing group once. It is stricter than before in every case.
  - Then update `tests/verify/css.test.ts` and `tests/fixtures/built-site/`: pass with both groups; fail with the footer rule missing, with the width missing, with a smaller value, and with the rule only in a comment.
- [x] **Step 27: Check and records.** Run `bun run check`. Measure Work at 320 and 375 px and the header and footer links in Chrome. Build and Test repeats this in all three browser engines. Update `code-summary.md`, `source-manifest.json` and `traceability.json`.

## Contradictions in the designs

1. **Where the shown-numbers list lives, and when it's written and reset.**
   - `rules.md` BR2.4, `frontend-components.md` (ShownCount and "API integration points") and W1 steps 3–4 / W4 steps 3–4 say `out/shown-numbers.json`, emptied by the first page and rewritten after each page.
   - The functional-spec review fix, the "Note from NFR Design" and TS-17 say `.astro/shown-numbers.json`, written once at `astro:build:done`.
   - The reset point also differs: "emptied when the module loads" (functional review fix), `astro:build:start` (TS-17 and `logical-components.md`), and a per-page clear (`beginPage`, `logical-components.md`). The plan follows the later documents.
2. **The per-number proof check.**
   - BR2.2's trigger is "build, once per page", and W1 step 3 has each page run it.
   - The NFR Design note and `logical-components.md` run it once, at `astro:build:done`.
3. **The homepage receipt check could print twice.**
   - BR2.3 and "Change to U3's proof code" have the site call the claim part once per build with `shown: []`.
   - The NFR note and the `logical-components.md` review fix say Home's `proofWarnings` still runs while the page renders. If Home passes its numbers, every untraceable receipt number warns twice: once there and once at build end.
   - The plan calls it once in the site data with `shown: []`, and Home doesn't call it.
4. **The Markdown hook.**
   - `security-design.md`, `logical-components.md` ("Data and config") and the infrastructure `astro.config.ts` table use `markdown.rehypePlugins`.
   - The infrastructure review fix says that hook throws or is ignored under Sätteri.
5. **U1's built-page check.**
   - The `logical-components.md` review fix says the old `verifyBuilt`/`verifyHtml` become thin wrappers over the new checks *and* every case in `tests/verify-built.test.ts` passes unchanged. Both can't be true:
     - "passes clean pages" uses an About page with no `lang`, no landmarks and no h1, which the new accessibility checks would fail;
     - the `data-testid="receipt-link"` cases ("does not start with …/blob/", "The page has no receipt link") have no counterpart in an every-link `record-link` check.
   - W5 step 3 says the homepage-only check "becomes" the every-page check.
   - The plan keeps U1's behaviour and adds `verifyBuiltProblems`.
6. **The font package.**
   - TS-14 and the infrastructure `package.json` table put it in `dependencies`. The infrastructure review fix puts it in `devDependencies`, as you asked.
   - TS-14 imports the file from the package through Vite. `performance-design.md` copies it only if the `exports` map blocks that. The `logical-components.md` review fix and the infrastructure spec copy it to `src/assets/fonts/` by default.
7. **The running-totals table's numbers.** The functional-spec review fix (minor 2) asks for this table, and BR2.1 says every shown number is a ShownNumber. But the W4 source table and the `ShownSource` union have no kind for a `totals` point. The plan adds a `running` kind.
8. **TimelineStep's `agents.passes: number`** (`frontend-components.md`) is a bare count. That breaks BR2.1 and `security-design.md` ("No component accepts a bare number for a count"), and no source kind covers runs per step. The plan adds an optional `stepKey` to `agent`.
9. **Touch targets.** `performance-design.md` puts `min-height: 44px` on `.site-nav a`, but NFR4.2 and A16 cover all four header links, and the name link sits outside the nav. The plan uses `.site-header a`.
10. **The 100-character limit in `step-lines.yaml`.**
    - BR4.1 and `logical-components.md` say every line is at most 100 characters.
    - The same file holds the three-paragraph Work story (decision 11), whose paragraphs are longer.
    - The plan applies the cap to `lines` and `units` only.
11. **The fixture build.** The infrastructure review fix puts output under `tests/.tmp/site-build/` so the fixture folder stays clean. But the integration writes `.astro/shown-numbers.json` relative to `config.root`, which is the fixture folder. The plan deletes it after the test; it is git-ignored anyway.
12. **`shown()`'s signature.** W4 has `shown(source, label)`; `security-design.md` and `logical-components.md` have `shown(page, source, label)`.
13. **`data.ts` coverage.** `logical-components.md` says `data.ts` is covered by the real-content and fixture-build tests. The fixture build runs in a child process, so Vitest's V8 coverage never counts it. `data.ts` is effectively uncovered, though too small to break the folder floor.
14. **A13 and A20.** NFR2.3 adds both as automatic items; BR6.1's list leaves them out.
15. **Sources on a note.** The mockups say "Sources and credits" is always present on a note. The functional spec lists sources only when there are some, and U4 only warns when there are none. Nothing says what an empty section shows. The plan leaves the section out when there are no sources.
16. **Earlier conflicts the functional design already resolved** (listed for completeness):
    - the ReceiptCard label is h2 in the interaction spec, h3 by decision 8;
    - the mockups' Trust card shows "40 findings · 26 settled", yet the same file says the settled count never appears on the card;
    - SiteHeader `current` uses `"notes"`/`null` in the interaction spec;
    - TimelineStep's approval is `'oskari' | 'not-in-record'`;
    - GuideLayout has "The idea" and a "no build data" state;
    - the loop table column is "raised" in the mockups, "findings" by decision 9;
    - the interaction spec's ContactLine replaces `@` at build time, but brand data stores only the parenthesis form;
    - NoteListItem's href is `/notes/…`;
    - the mockups' photo alt text differs from brand data's.
17. **Left for U6, not U5:**
    - `loopTotals.approvedByOskari` (12, any approval) against "steps approved by Oskari" (10, exit `approved`); LoopDiagram's example step uses `approval: oskari`;
    - mockups revision 3 makes the whole homepage a dark "control room", but `design-system-mapping.md` applies control-room tokens only inside the hero and the Work graph;
    - `design-system-mapping.md` names `/scripts/loops.js`, and `interaction-spec.md` revision 3 names `/scripts/graph.js`, against U5's no-script rule.
## Testing Contract

```json
{
  "version": 1,
  "methodology": "test-after",
  "source": "team",
  "ordering": "For each testable layer, we implement it first, then write and run that layer's tests before moving to the next layer.",
  "scope": "classic",
  "test_strategy": "standard",
  "project_type": "greenfield",
  "applicable_notes": [
    {
      "layer": "org",
      "text": "We treat tests as a first-class deliverable in every Bolt. The specific\nmethodology (TDD, BDD, ATDD, or classic test-after) is affirmed at\npractices-discovery and recorded in `team.md` under this heading with explicit\n`Methodology` and `Ordering` fields; Code Generation resolves those fields\nindependently from coverage, tooling, and scope notes.\n\nWhen no posture has been affirmed, our default per scope is:\n- **Methodology**: test-after\n- **Ordering**: implement each applicable testable layer, then write and run\n  that layer's tests.\n- `mvp`, `enterprise`, `feature`, `infra` add an 80% line-coverage\n  floor and CI execution before merge.\n- `bugfix`, `security-patch` add a targeted regression for the specific\n  bug/vulnerability and require the existing suite to remain green.\n- `express` uses the Minimal strategy: requirement-driven unit tests (one per\n  requirement, with a happy-path floor per component); existing tests remain\n  green.\n- `poc`, `refactor`, `workshop`, `classic` add no extra new-test floor and require the\n  existing suite to remain green.\n\nThe active `Test Strategy` still applies in every scope and determines test\nvolume/types. Scope floors are additive; they never reduce or replace the\nselected strategy.\n\nBuild and Test verifies defined coverage floors and affirmed quality targets;\nthey may not be weakened to make a step pass.\n\nAffirm a stricter posture in `team.md` if the team commits to one."
    },
    {
      "layer": "team",
      "text": "We treat tests as part of every Bolt, not a later phase.\n\n- **Methodology**: test-after\n- **Methodology evidence**: Affirmed for this site in this interview (Q3, answer A): tests are written after each part is built and run straight away, which suits a site whose content and design will still change.\n- **Ordering**: For each testable layer, we implement it first, then write and run that layer's tests before moving to the next layer.\n- Coverage: at least 80% line coverage on new TypeScript code (data loading, the receipts step, the GitHub and LinkedIn generators). Content files and page markup are covered by the build and the smoke check instead. Build and Test checks the floor and may not lower it to make a step pass.\n- Test volume and types follow the workflow's `Standard` test strategy.\n- One command runs type check, lint, tests and the site build. It must pass on Oskari's computer before work lands on `main`, and the same command runs in GitHub Actions on every push.\n- Tooling: Vitest with its built-in coverage. How pages are smoke-checked is decided in Build and Test."
    }
  ],
  "obligations": {
    "strategy": "standard",
    "strategy_volume": [
      "Five to eight tests per component.",
      "Unit tests plus integration tests for key boundaries.",
      "Add E2E, performance, or security tests when requirements demand them."
    ],
    "scope_floor": [
      "Keep the existing test suite green.",
      "This scope adds no extra new-test floor beyond the selected test strategy."
    ],
    "combination_rule": "Apply every selected-strategy obligation and every scope-floor obligation; neither replaces the other, and a targeted scope regression may add the narrowest necessary test type beyond the strategy default."
  },
  "plan_profile": {
    "methodology": "test-after",
    "runner_step": "Bootstrap the minimal test runner/configuration and record the exact unit-scoped command.",
    "runner_ready_before_first_test": true,
    "testable_layers": [
      "Data model / database behavior",
      "Repository / data access",
      "Business logic",
      "API / endpoint",
      "Frontend behavior"
    ],
    "steps": [
      "Project structure and production configuration skeleton.",
      "Bootstrap the minimal test runner/configuration and record the exact unit-scoped command.",
      "Data model / database behavior - implement.",
      "Data model / database behavior - write and run its tests after implementation.",
      "Repository / data access - implement.",
      "Repository / data access - write and run its tests after implementation.",
      "Business logic - implement.",
      "Business logic - write and run its tests after implementation.",
      "API / endpoint - implement.",
      "API / endpoint - write and run its tests after implementation.",
      "Frontend behavior - implement.",
      "Frontend behavior - write and run its tests after implementation.",
      "Environment/build configuration.",
      "Documentation and traceability."
    ]
  },
  "input_sha256": "sha256:abdccd74b3176d8bc79cd530d119b6ff3c48918aea15f051249ca181164721ab",
  "contract_sha256": "sha256:993aa604164b87fd146a38ade5d8fdb08c031e86eb96c885d61f9ec04da42511"
}
```
