# Code generation plan: u4-writing (guides and notes)

## Summary

- **Builds:** the Writing component.
  - Guides and notes are Astro content collections with strict front-matter schemas.
  - A loader runs every writing rule and lists every problem with its file and line.
  - The guide splitter, the AI-DLC term check and the ordering functions (latest three, Guides page, featured).
  - Five draft starter pieces with the FR5.1 topics.
  - A `writing:check` step at the start of `bun run check`.
- **Touches:** `src/content.config.ts`, `src/lib/writing/`, `src/content/`, `src/data/aidlc-terms.yaml`, `scripts/writing-check.ts`, `src/pages/index.astro` (one call), `package.json` (scripts only), `eslint.config.ts`, `tests/`.
- **Tests:** about 75 new Vitest tests in about 9 files, over a new fixture folder.

Builds on:
- `construction/u4-writing/functional-design/`: `entities.md`, `rules.md` (BR1.1 to BR3.4, BR1.8 to BR1.12, BR2.7 and the BR2.3 change), `functional-spec.md` (W1 to W3 and its review fixes);
- `construction/u4-writing/nfr-requirements/`: NFR2.2, NFR6.6, NFR7.3, NFR7.4, NFR8.5, NFR10.11, NFR10.12, NFR11.4, NFR13.1, NFR13.2; TS-11 to TS-13;
- `construction/u4-writing/nfr-design/`: `security-design.md` (patterns, contracts, review fixes) and `logical-components.md`;
- `construction/u4-writing/infrastructure-design/cicd-pipeline.md` (`writing:check` first, Prettier, root path);
- `inception/units-generation/unit-of-work.md` (U4) and `inception/requirements-analysis/requirements.md` (FR3.3, FR5.1 to FR5.4, NFR13);
- the existing skeleton, brand data and receipts code.

Methodology (Testing Contract): **test-after**. Each layer is implemented, then its tests are written and run before the next layer. The runner from U1 is already in place. No user stories exist; steps trace to FR, NFR and BR IDs.

## Existing files

**Changed in place:**
- `src/pages/index.astro`: one `getWriting()` call; nothing is drawn yet (U5);
- `package.json`: the `writing:check` script, and `check` runs it first. No dependency change;
- `eslint.config.ts`: `src/lib/writing/**/*.ts` and `scripts/writing-check.ts` join the no-network block;
- `tests/lint-no-network.test.ts`: one more case.

**Limits:**
- No new dependency, and no MDX.
- The 80% line threshold stays.
- `.gitignore`, `docs/` and `aidlc/` are not touched.
- No page, layout or style: U5 draws the writing.

## Steps

### Fixtures and shared shape

- [x] **Step 1: Fixture writing folder** (W1; BR1.x, BR2.x). Create `tests/fixtures/writing/` with two folders:
  - `ok/`: two guides (`#agent-graph`, and `#loop` with a `workedStep`) and three notes, all with quoted dates. It includes two pieces on the same date, a guide whose fenced code block shows `## In this build` as an example, a CRLF file, a file with a BOM, a `README.md` and a `.txt` file.
  - `broken/`: one file per fatal rule:
    - an unknown key, a missing title, an unquoted date, an impossible date, a bad file name and a duplicate slug;
    - a non-https source, an empty body and a published `TODO:`;
    - a `#` heading, raw `<script`, a plain email, a `utm_` link;
    - no `## In this build` heading, two of them, a setext form;
    - a bad `workAnchor`, two guides on one anchor, a bad `workedStep`, and a `#loop` guide with no worked step;
    - a note with `workAnchor`.

  Add `tests/fixtures/writing/terms.yaml`, plus a bad terms file with a duplicate.
- [x] **Step 2: Paths and schemas** (TS-11; BR1.1, BR1.2, BR1.5; NFR design review fix 1). Write the shared modules:
  - `src/lib/writing/paths.ts`: `GUIDES_DIR`, `NOTES_DIR`, the glob `['*.md', '!README.md']` and `slugOf`;
  - `src/lib/writing/schema.ts`: `guideFrontMatter` and `noteFrontMatter`, strict, with quoted `YYYY-MM-DD` real dates. A `Date` object is refused with the "write the date in quotes" message;
  - `src/lib/writing/types.ts`: `Guide`, `Note`, `Source`, `WritingIssue`, `WritingError`.

  Write `tests/writing/schema.test.ts`: a valid guide and a valid note; an unknown key; a note with `workAnchor`; an unquoted date as a `Date`; an impossible date; a non-https source; a gist over 200 characters; `slugOf` on good and bad names.

### Business logic (pure checks)

- [x] **Step 3: Line scanner and splitter** (BR2.7, BR2.1). Write `src/lib/writing/scan.ts` (`scanLines`) and `split.ts` (`splitGuide`, which returns the parts plus issues). Write `tests/writing/scan.test.ts` and `split.test.ts`:
  - fences with ``` and ~~~, with up to three leading spaces;
  - inline code spans and HTML comments marked;
  - trailing `#` and spaces in the heading; a setext heading; a level-3 "In this build";
  - zero and two headings; the heading inside a fence not counted;
  - BOM and CRLF.
- [x] **Step 4: Term list and finder** (BR2.3, BR2.6; TS-13). Write `src/lib/writing/terms.ts` (`loadTerms`, `findTerms`) and `src/data/aidlc-terms.yaml` (TS-13's starting list, without `conductor`). Write `tests/writing/terms.test.ts`:
  - matching is case-sensitive ("Inception" matches, "inception" doesn't);
  - boundaries: "AI-DLC's" and "(AI-DLC)" match, "Bolton" doesn't;
  - a phrase broken across a line matches;
  - terms inside fenced code, inline code, a link URL or an HTML comment are ignored, and a term in link text matches;
  - a duplicate or empty list is fatal;
  - the real list file loads.
- [x] **Step 5: Checks** (BR1.3, BR1.6 to BR1.12, BR2.2, BR2.4, BR2.5; NFR2.2, NFR6.6, NFR7.3). Write `src/lib/writing/check.ts` with `checkPiece` and `checkAll`. Neither throws; each issue carries its file and its line or field. Write `tests/writing/check.test.ts`, with one case per broken fixture and the matching ok case:
  - a parenthesis-form email is allowed;
  - a draft warns, and a published `TODO:` is fatal;
  - no sources warns;
  - a `<script` inside a fence is allowed;
  - a `workedStep` shaped like `construction/u3-receipts/code-generation#1` passes, and `inception/domain-design` without `#n` fails.
- [x] **Step 6: Ordering** (BR3.1 to BR3.4; FR3.3, FR5.3). Write `src/lib/writing/order.ts` with `order`, `guidesPage`, `latest` and `featured`. Write `tests/writing/order.test.ts`:
  - same date: guides before notes, then title;
  - the Guides page lists guides then notes;
  - `latest(3)` with five pieces and with two;
  - featured keeps the order;
  - the input array is never changed.

### Data access (loader)

- [x] **Step 7: Loader** (W1; BR1.9; NFR10.12; root path). Write `src/lib/writing/load.ts`:
  - `loadWriting(root)` discovers files (BR1.9), parses front matter with core-schema YAML (warnings as errors), runs the schemas and checks, and throws one `WritingError` that lists every fatal issue;
  - `getWriting()` uses `process.cwd()`, is memoised, prints each warning once as `writing:`, and compares its slugs with `getCollection` ids.

  The memoised `getWriting()` and its `getCollection` call live in `src/lib/writing/build.ts`, so the pure loader has no `astro:content` import. Write `tests/writing/load.test.ts`:
  - the ok folder loads with the expected warnings (two drafts, one AI-DLC term, the skipped `README.md` and `.txt` files);
  - the broken folder throws one error that names every broken file;
  - a missing folder gives zero pieces;
  - an unreadable term file is fatal.

### Build integration and content

- [x] **Step 8: Collections, script and homepage call** (TS-11; cicd-pipeline).
  - Write `src/content.config.ts`: `guides` and `notes`, each a glob loader using `paths.ts` with `generateId` set to `slugOf`, and each with its schema.
  - Write `scripts/writing-check.ts`, a `main()` that returns an exit code.
  - Add `writing:check` to `package.json` and put it first in `check`.
  - Call `getWriting()` once in `src/pages/index.astro`'s front matter.

  Write `tests/writing/script.test.ts`: `main()` returns exit 0 on the ok fixture and exit 1 on the broken one.
- [x] **Step 9: Starter content** (FR5.1; Q3 A, Q6 A). Write five `draft: true` files, Prettier-formatted, with quoted dates, a `TODO:` gist and one placeholder paragraph each:
  - `src/content/guides/agent-graphs.md`, with `workAnchor: '#agent-graph'`;
  - `src/content/guides/loops.md`, with `workAnchor: '#loop'` and `workedStep: inception/units-generation#1`;
  - `src/content/notes/code-review-with-ai.md`;
  - `src/content/notes/lint-rules-for-agent-output.md`, with a source entry for the talk to fill in;
  - `src/content/notes/agent-workflows-tried.md`.

  Each guide has a general part and a `## In this build` section. The general parts use no AI-DLC term. Write `tests/writing/real-content.test.ts`: `loadWriting(repo root)` gives no fatal issue, two guides, three notes and five draft warnings, and its slugs equal the file names.

### Config

- [x] **Step 10: Lint scope** (NFR5.10). Extend the no-network block in `eslint.config.ts`, which keeps its `node:child_process` and `Bun` bans. Add a lint fixture case: `fetch` in `src/lib/writing/x.ts` is rejected.

### Finish

- [x] **Step 11: Full check.** Run `bun run check`. Everything passes with line coverage of at least 80%.
  - `writing:check` prints five `writing: draft at` lines and no fatal issue, before the type check runs.
  - The build log shows the same warnings once.
  - `verify:built` passes.
- [x] **Step 12: Records.** The conductor writes `code-summary.md` (with a `**Developer:**` line), `source-manifest.json` and `traceability.json`.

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
