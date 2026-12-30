# Code generation plan: u1-skeleton (walking skeleton)

## Summary

- Builds: the project setup with one check command, a brand data loader, the receipts command counting done stages into a committed export, and a homepage showing the Ownership receipt with its GitHub link
- Touches: `package.json`, the config files at the root, `.gitignore`, `vercel.json`, `.github/workflows/check.yml`, `src/` (data, lib, components, layouts, pages), `scripts/`, `tests/`
- Tests: about 40 Vitest tests in 9 files: unit tests for counting, digest, loaders, link and commit, built-page check and lint rule; an integration test for the receipts command's file writing; and the real-record test

Builds on:
- `construction/u1-skeleton/functional-design/functional-spec.md` and `frontend-components.md`;
- `construction/u1-skeleton/nfr-requirements/` and `nfr-design/`;
- `construction/u1-skeleton/infrastructure-design/`;
- `inception/units-generation/unit-of-work.md` (U1);
- `inception/requirements-analysis/requirements.md`.

Methodology (Testing Contract): **test-after**. Each layer is implemented, then its tests are written and run before the next layer. The runner is ready before the first test. No user stories exist; steps trace to FR, NFR and the design.

## Existing files

- `.gitignore` already exists, with the AI-DLC block and a `# site` block. Step 1 adds missing lines to the `# site` block only (NFR5.2); the AI-DLC block is untouched.
- `docs/`, `.claude/`, `aidlc/` are left as they are. They are excluded from Prettier, ESLint and TypeScript so that the check covers only the site's code.

## Steps

### Setup

- [x] **Step 1: Project structure and production config** (NFR10, NFR5.2, tech-stack-decisions)
  - `package.json`:
    - `"type": "module"` and `"packageManager": "bun@1.4.5"`;
    - `engines.node` set to the Node 24 LTS major, which Vercel supports;
    - scripts `typecheck` (`astro check && tsc --noEmit`), `lint` (`eslint . && prettier --check .`), `test` (`vitest run --coverage`), `build` (`astro build`), `verify:built` (`bun scripts/verify-built.ts`), `check` (all five in that order, stopping at the first failure), `preview` (`astro preview`), `receipts` (`bun scripts/receipts/run.ts`).
  - Dependencies: `astro`, `zod`, `yaml`. Dev dependencies:
    - `typescript` and `@astrojs/check`;
    - `vitest` and `@vitest/coverage-v8`;
    - `eslint`, `@eslint/js`, `typescript-eslint`, `eslint-plugin-astro` and `jiti` (for the TS config);
    - `prettier` and `prettier-plugin-astro`;
    - `@types/node`.

    Installed with `bun add`, which writes the committed lockfile.
  - `tsconfig.json`: extends `astro/tsconfigs/strictest`; includes `src`, `scripts`, `tests` and the root `*.ts` configs.
  - `astro.config.ts`: `output: 'static'`, `build.inlineStylesheets: 'never'` (CSP, infrastructure-specification).
  - `eslint.config.ts`:
    - the recommended, typescript-eslint and Astro configs;
    - ignores `dist`, `.astro`, `coverage`, `.claude`, `aidlc`, `docs`;
    - the no-network rules scoped to `scripts/receipts/**` (security-design NFR5.8).
  - `.prettierrc.json` with `prettier-plugin-astro`, and `.prettierignore` covering `dist`, `.astro`, `coverage`, `.claude`, `aidlc`, `docs`, `bun.lock`, `src/data/receipts.json`.
  - `.gitignore`: add `coverage/`, `.vercel/` and `!.env.example`.
- [x] **Step 2: Test runner** (Testing Contract runner step, NFR10.4)
  - `vitest.config.ts`:
    - `environment: 'node'` and `include: ['tests/**/*.test.ts']`;
    - coverage `provider: 'v8'` over `src/**/*.ts` and `scripts/**/*.ts`, excluding `**/*.config.ts`, `**/*.d.ts` and `**/types.ts`;
    - `thresholds.lines: 80`.
  - One smoke test file `tests/setup.test.ts` that passes, to prove the unit command runs. It is deleted in Step 12, once real tests exist.
  - Run `bunx vitest run tests/setup.test.ts` and record it in `unit-test-instructions.md`.

### Data model layer (functional-spec: Data the skeleton uses)

- [x] **Step 3: Schemas** (FR1.1 thin, FR2.1, NFR5.7)
  - `src/lib/brand/schema.ts`: `z.strictObject`.
    - `name`: non-empty string.
    - `identityLine`: non-empty string.
    - `claims`: a list of at least one item, each with `id`, `label` and `receiptKey` (all non-empty); claim ids must be unique.
  - `src/lib/receipts/schema.ts`: `z.strictObject`.
    - Top level: `formatVersion: z.literal(1)`, `generatedAt` (ISO date-time), `commit` (40 lowercase hex), `recordsDigest` (64 lowercase hex), `receipts`.
    - Each entry of `receipts`: `key`, `count` (integer ≥ 0), `unit`, `sourcePath` (the path pattern from security-design).
  - Exported TypeScript types are inferred from the schemas.
- [x] **Step 4: Schema tests**: `tests/lib/schemas.test.ts`, 8 tests.
  - Brand data: a valid file; an unknown key; an empty identity line; no claims; duplicate claim ids.
  - Export: valid; `formatVersion: 2`; a bad `sourcePath` (`../x`, `C:\x`, `/x`, `a?b`).
  - Run them.

### Data access layer (loaders and receipts command I/O)

- [x] **Step 5: Loaders** (functional-spec W2 steps 1-3, NFR5.7)
  - `src/lib/brand/load.ts`:
    - reads `src/data/brand.yaml` with `parseDocument`;
    - throws on parse errors and warnings;
    - validates with the schema;
    - on failure, throws an error naming the file and the field path.
  - `src/lib/receipts/load.ts`: reads `src/data/receipts.json` with `JSON.parse` and validates it, with the same error rule (the version error names the found and expected version).
  - `src/lib/receipts/match.ts`: finds each claim's receipt, and throws naming the claim and the key when it is missing.
  - The loaders take a path argument (defaulting to the real file), so tests can use fixtures.
- [x] **Step 6: Loader tests**: `tests/lib/loaders.test.ts`, 8 tests.
  - The real brand file and export load.
  - A missing file.
  - Invalid YAML.
  - A YAML warning, such as a duplicate key.
  - Invalid JSON.
  - A field error message that names the path.
  - A claim matched to its receipt.
  - A missing receipt key.
  - Fixtures go in `tests/fixtures/data/`. Run them.

### Business logic layer (receipts command)

- [x] **Step 7: Counting, digest, link and commit** (functional-spec counting rule and W1, FR2.1, FR2.2)
  - `scripts/receipts/count.ts`: a pure function from the record text to `{ count, errors }`.
    - Reads LF or CRLF.
    - The section starts at the exact line `## Stage Progress` and ends at the next `## ` followed by a non-`#` character.
    - Skips blank lines, `### ` headings and `<!-- -->` lines.
    - Matches stage lines `- [<box>] <slug> — <EXECUTE|SKIP>` and counts `x`.
    - Errors: a malformed line (with its line number), a missing section, or a repeated slug.
  - `scripts/receipts/digest.ts`:
    - SHA-256 over sorted `(repo-relative forward-slash path, "\n", LF-normalised content)`.
  - `src/lib/receipts/link.ts`:
    - `buildRecordUrl(commit, sourcePath)` uses the repo URL constant `https://github.com/kaipainenoskari/brand`;
    - it validates the 40-hex commit and the path pattern, refusing `..`.
  - `src/lib/receipts/commit.ts`: `resolveBuildCommit(env, gitHead)`.
    - The order is `VERCEL_GIT_COMMIT_SHA`, then `GITHUB_SHA`, then `git rev-parse HEAD`.
    - It throws when none of them gives a commit.
- [x] **Step 8: Business logic tests**, in three files.
  - `tests/receipts/count.test.ts` (8 tests) uses fixture `tests/fixtures/records/stage-progress.md`. The fixture copies the real layout: comment, blanks, five phase headings, EXECUTE and SKIP lines, every box, and CRLF and LF variants. Its expected count is written in the test.
    - Malformed line.
    - Missing section.
    - Repeated slug.
    - Zero done.
    - Section end at the next `## `.
  - `tests/receipts/digest.test.ts` (5 tests):
    - stable for the same input;
    - the same for CRLF and LF;
    - changes with the content;
    - changes with the path;
    - independent of the order the files are passed in.
  - `tests/lib/link-commit.test.ts` (8 tests):
    - URL built;
    - refused paths (absolute, backslash, drive, `?`, `#`, `%`, `..`);
    - bad commit;
    - the env order for all three sources;
    - none available.
  - Run them.

### Receipts command (integration boundary: files and git)

- [x] **Step 9: Receipts CLI** (functional-spec W1, NFR5.8, NFR10.3)
  - `scripts/receipts/run.ts` reads the record file read-only through `node:fs/promises`, counts it and computes the digest.
  - It reads `HEAD` with `git rev-parse HEAD` through `Bun.spawnSync` (allowed: a local process, not a network module). Running git is the one exception to the `child_process` ban: it is isolated in `scripts/receipts/git.ts`, which the lint rule allows by name.
  - It writes `src/data/receipts.json` atomically: a temporary file in the same folder, then rename. On a rename failure it deletes the temporary file, keeps the old export and exits 1.
  - It warns when `git status --porcelain -- <record>` shows the record has uncommitted changes.
  - It prints the count, path, digest and run time.
  - The record path and the output path are arguments, defaulting to the real ones.
  - It exits 1 with a named error on any failure and writes nothing.
- [x] **Step 10: Receipts CLI tests**: `tests/receipts/run.test.ts`, 6 tests, as integration tests on a temporary folder inside `tests/.tmp/` (gitignored), with a fake git function.
  - It writes a valid export.
  - An invalid record leaves the existing export byte-for-byte unchanged.
  - A missing record.
  - A failed rename cleans up (simulated).
  - A dirty-record warning is printed.
  - The output parses with the export schema.
  - Run them.
- [x] **Step 11: Generate the real export**
  - Run `bun run receipts` to write `src/data/receipts.json` from this site's record.
  - Add the real-record test `tests/receipts/real-record.test.ts`, 2 tests:
    - Recount the committed record with `count.ts` and compare the result with the export's `stages-done` count. The failure message says "Run `bun run receipts` and commit the export with the records".
    - The export's `sourcePath` exists in the repo.
  - Run them.

### Frontend layer

- [x] **Step 12: Brand data and pages** (FR3.1, FR2.2, frontend-components)
  - `src/data/brand.yaml` holds `name: Oskari Kaipainen`, the identity line from the approved mockups, and one claim: `id: ownership`, `label: Ownership`, `receiptKey: stages-done`.
  - `src/layouts/BaseLayout.astro` renders `lang="en"`, the title and meta description from the brand data, and one `<main>`.
  - `src/components/ReceiptCard.astro` renders an h2 label and one `<a>` carrying the count and unit. Its accessible name is "<count> <unit>, source record" (`aria-label`), and it has `data-testid="receipt-link"`.
  - `src/pages/index.astro` loads the brand data and the export, matches the claims, resolves the build commit, builds the links, and renders the h1 identity line and one ReceiptCard per claim. It has no `client:` directive, no `<script>` and no `style` attribute.
  - Delete `tests/setup.test.ts`.
- [x] **Step 13: Built-page check and its tests** (NFR10.2, functional-spec W3 step 5)
  - `scripts/verify-built.ts` exports `verifyHtml(html, files)` and a CLI that reads `dist/`. It fails when:
    - there is any `<script`;
    - any `.js` file is in `dist/`;
    - there is any `<style` element or `style=` attribute;
    - the page does not have exactly one `<h1>`;
    - the h1 text is not the brand identity line;
    - a receipt link does not start with the GitHub blob URL or points at a `sourcePath` that does not exist in the repo.
  - `tests/verify-built.test.ts`, 7 tests on small HTML fixtures:
    - a page that passes;
    - a script tag;
    - a `.js` file;
    - an inline style;
    - two h1s;
    - the wrong h1;
    - a bad link.
  - Run `bun run build`, `bun run verify:built` and the tests.
- [x] **Step 14: Lint rule test** (NFR5.8): `tests/lint-no-network.test.ts`, 3 tests. It runs ESLint's API on fixture snippets: `fetch(...)` errors, `import http from 'node:http'` errors, and a plain `node:fs` read passes.

### Environment, build and pipeline

- [x] **Step 15: Hosting and CI config** (infrastructure-specification, cicd-pipeline, NFR5.3-NFR5.5)
  - `vercel.json` sets:
    - `installCommand: bun install --frozen-lockfile`;
    - `buildCommand: bun run check`;
    - `outputDirectory: dist`;
    - the five security headers on `/(.*)`.
  - `.github/workflows/check.yml`:
    - triggers on `push`, with `permissions: contents: read`, `timeout-minutes: 10`, on `ubuntu-latest`;
    - `actions/checkout`, `actions/setup-node`, `oven-sh/setup-bun` and `actions/cache` are each pinned to a full commit SHA with its tag in a comment;
    - checkout uses `persist-credentials: false`;
    - Node reads `node-version-file: package.json`, and Bun reads `bun-version-file: package.json`;
    - the cache is keyed on `bun.lock`;
    - it runs `bun install --frozen-lockfile`, then `bun run check`.
  - The SHAs are looked up from each action's release tag at build time.
- [x] **Step 16: Full check**
  - Run `bun run check` end to end and fix anything it finds, without lowering any threshold.
  - Record the coverage figure.

### Documentation and traceability

- [x] **Step 17: Documentation**
  - Write `code-summary.md`, `source-manifest.json` and `traceability.json` in the record folder.
  - No README is added; the repository's README is a later Unit's or Oskari's choice.

## Not in this plan

These are Oskari's console steps at the skeleton checkpoint (infrastructure-specification):
- making the repository public after the NFR5.9 search;
- connecting the Vercel project;
- turning on secret scanning, push protection and Dependabot alerts;
- reading the first preview build log.

Committing, pushing and squash-merging happen at the checkpoint, when Oskari asks.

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
