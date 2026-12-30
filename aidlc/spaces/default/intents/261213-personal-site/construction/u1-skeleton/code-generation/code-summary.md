# Code summary: u1-skeleton

**Developer:** aidlc-developer-agent (built the code from the approved plan; the orchestrating session then re-ran the check and wrote this summary)

Builds on: `code-generation-plan.md` and `unit-test-instructions.md` (this folder, approved), and the u1-skeleton design folders.

## Result

These are the figures from the original build. For the current figures (133 tests, 90.25% lines, which include U2's code), see "Revision 2 re-check (2026-12-17)" below.

All 16 build steps are done. `bun run check` passes (exit 0). It was run by the developer and again on its own afterwards. The run covers:

- the type check: astro check, 0 errors in 33 files, and `tsc --noEmit`;
- ESLint and Prettier;
- 63 Vitest tests in 9 files, all passing;
- coverage, `astro build` (1 page), and `verify:built` (passes).

Coverage: lines 81.14% (185/228), statements 81.54%, branches 69.06%, functions 75%. The 80% lines threshold is unchanged.

The real export holds `stages-done`: **15**. Its source path is `aidlc/spaces/default/intents/261213-personal-site/aidlc-state.md`, its commit is `fcd497b…`, and its digest is `ce110684…`.

The built homepage has:

- `lang="en"`;
- one `<main>`;
- one h1 with the identity line from the mockups;
- an h2 "Ownership";
- one link, labelled "15 stages, source record", to the record file on GitHub at the build commit;
- no script, no `.js` file and no inline style.

## Files created

- Config:
  - `package.json` and `bun.lock`;
  - `tsconfig.json`, `astro.config.ts`, `eslint.config.ts`, `vitest.config.ts`;
  - `.prettierrc.json`, `.prettierignore`;
  - `vercel.json` and `.github/workflows/check.yml`.
- Data: `src/data/brand.yaml`, `src/data/receipts.json` (generated).
- Library: `src/lib/format-issues.ts`, `src/lib/brand/{schema,load}.ts`, `src/lib/receipts/{schema,load,match,link,commit}.ts`.
- Pages: `src/layouts/BaseLayout.astro`, `src/components/ReceiptCard.astro`, `src/pages/index.astro`.
- Scripts: `scripts/receipts/{count,digest,git,run}.ts`, `scripts/receipts/bun.d.ts`, `scripts/verify-built.ts`.
- Tests: 9 files under `tests/`, plus fixtures in `tests/fixtures/{data,records,html,lint}/`.

## Files modified

- `.gitignore`: four lines added to the `# site` block (`!.env.example`, `.vercel/`, `coverage/`, `tests/.tmp/`), as the approved plan named. The AI-DLC block is unchanged.

## Key decisions and deviations from the plan

1. TypeScript is pinned to `~6.0.3`, not 7. typescript-eslint and @astrojs/check do not support TypeScript 7 yet.
2. A small `scripts/receipts/bun.d.ts` declares `Bun.spawnSync`, instead of adding a Bun types package.
3. `tests/fixtures` is in `.prettierignore`. The fixtures are deliberately malformed.
4. Prettier uses `endOfLine: auto`, because git on Windows checks out CRLF (`core.autocrlf=true`).
5. The CRLF counting case is built in memory from the single LF fixture.
6. `verifyHtml` takes a third argument: the identity line and a file-exists check.
7. `brand.yaml` was written in Step 6, not Step 12, because the loader test needs it. Its content is as planned.
8. `tests/.tmp/` was added to `.gitignore` and to ESLint's ignores.
9. Small additions, none of them a data-model element:
   - the shared error formatter `format-issues.ts`;
   - `readGitHead()` for the build;
   - `package-manager-cache: false` on setup-node;
   - `framework` and `$schema` in `vercel.json`;
   - `name`, `version` and `private` in `package.json`;
   - `types: ["node"]`.
10. There are 63 tests rather than about 40: table-driven cases add more, and some cases are folded into one test.
11. The receipts command runs `git status` before writing, so a git failure never follows a written export.

## Test coverage

| Area | Tests |
|---|---|
| Schemas | 8 tests (11 cases) |
| Loaders | 8 |
| Link and commit | 8 (refused paths as 7 cases) |
| Counting | 8, on a fixture copying the real record's layout, LF and CRLF |
| Digest | 5 |
| Receipts command, files and git boundary | 6 |
| Real record against export | 2 |
| Built-page check | 7 |
| No-network lint rule | 3 |

The coverage margin is thin. The lowest-covered files are:

- `scripts/receipts/git.ts` (10%): it runs real git, which tests stub out by design.
- `scripts/verify-built.ts` (64%): its command-line part, which reads `dist/`, has no unit test.

Later Units should test their new code well, or the 80% floor will be hit.

## Tests written but not executed here

- The GitHub Actions workflow and the Vercel build need a push and the Vercel project, which are Oskari's checkpoint steps.
- Real git in `git.ts` and `readGitHead` is stubbed in tests. It ran once for real through `bun run receipts`.
- `bun run preview` (the W4 demo) belongs to the skeleton checkpoint.

## Reminder

The real-record test fails whenever an AI-DLC step marks another stage done. Before committing, run `bun run receipts`, then `bun run check`, then commit.

## Revision 2 re-check (2026-12-17)

**No code change.** The approved plan is unchanged, and nothing in the four design re-check sections asks U1 for code now.

What was checked:

- The re-check sections in `functional-spec.md`, `security-requirements.md`, `performance-design.md` and `infrastructure-specification.md`. Each says nothing changes in U1 now. The later changes belong to other Units:
  - U6 changes the Content-Security-Policy to `script-src 'self'` and amends `scripts/verify-built.ts` to allow `/scripts/loops.js` and one JSON data block on Home and Work;
  - U7 owns the token workflow;
  - U3 extends the receipts export, keeping U1's fields.
- The U1-owned files against the plan's steps:
  - `package.json` scripts, in the planned order;
  - `tsconfig.json`, `astro.config.ts` (`output: 'static'`, `inlineStylesheets: 'never'`), `vitest.config.ts` (80% lines threshold unchanged), `eslint.config.ts` (no-network rules on `scripts/receipts/**`, with `git.ts` the only process exception), `.prettierrc.json` and `.prettierignore`;
  - `.gitignore`: only the four `# site` lines are added;
  - `vercel.json`: `bun run check` as the build command, the five headers, and CSP still `script-src 'none'`;
  - `.github/workflows/check.yml`: push trigger, `contents: read`, SHA-pinned actions, `persist-credentials: false`, frozen install, then `bun run check`.
- `scripts/verify-built.ts` still refuses any `<script`, any `.js` or `.mjs` file in `dist/`, and inline styles. The built `dist/index.html` has no `<script`. `index.astro`, `BaseLayout.astro` and `ReceiptCard.astro` have no `client:`, `<script` or `style=`.

Check result (`bun run check`, exit 0):

- Type check: astro check 0 errors, 0 warnings, 0 hints in 41 files; `tsc --noEmit` passes.
- ESLint and Prettier pass.
- Vitest: **133 tests in 14 files, all passing**. U1's nine test files hold 101 of them; U2 extended several of them and added the other five files.
- Coverage over the whole suite: lines **90.25%** (361/400), statements 90.6%, branches 81.52%, functions 91.04%. The 80% lines threshold is unchanged.
- `astro build`: 1 page. `verify:built`: every page passed.
- The real-record test passes. The export still holds `stages-done`: 15 at commit `fcd497b…`.

Notes:

- The working tree also holds U2's code (`src/lib/brand/{warnings,drafts,photo-metadata}.ts`, a wider brand schema, `src/assets/photo.jpg`, five more test files). It was built before the pivot and is not part of this re-check. That's why the numbers above differ from U1's original 63 tests and 81.14% lines.
- The build prints U2's draft-field warnings and leaves claim `trust` off because its receipt `review-findings` is not in the export yet (U3). Both are expected and don't fail the check.
