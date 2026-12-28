# Code summary: u2-brand-data

**Developer:** aidlc-developer-agent (built the code from the approved plan; the orchestrating session then re-ran the check and wrote this summary)

Builds on: `code-generation-plan.md` and `unit-test-instructions.md` (this folder, approved), and the u2-brand-data design folders.

## Result

Build steps 1 to 13 are done. I re-ran `bun run receipts`, then `bun run check`, on their own afterwards, and all passed:
- the type check had 0 errors in 41 files;
- ESLint and Prettier are clean;
- 130 Vitest tests in 14 files passed;
- the build made 1 page;
- `verify:built` reported "every page in dist/ passed".

Coverage at the first build was 90.22% of lines (360/399; 90.25%, 361/400, after the revision 2 re-check, see below), 90.57% of statements, 81.37% of branches and 91.04% of functions. The 80% threshold is unchanged.

The homepage still shows the Ownership card, "15 stages", linked to the record.

The build prints 28 warnings, each starting `brand data:`:
- 27 are drafts;
- 1 says `claim "trust" left off: receipt "review-findings" not in the export`, which is expected until U3 counts review findings.

## Files

- **Created:**
  - `src/lib/brand/drafts.ts`, `warnings.ts`, `photo-metadata.ts`;
  - `tests/lib/drafts.test.ts`, `match.test.ts`, `warnings.test.ts`, `photo-metadata.test.ts`, `brand-email.test.ts`;
  - `tests/fixtures/data/brand-bad-email.yaml`, `brand-missing-photo.yaml`.
- **Modified:**
  - `src/lib/brand/schema.ts`, `load.ts`;
  - `src/lib/receipts/match.ts`;
  - `src/components/ReceiptCard.astro`, `src/pages/index.astro`;
  - `src/data/brand.yaml`;
  - `scripts/verify-built.ts`;
  - `tests/lib/schemas.test.ts`, `loaders.test.ts`, `tests/verify-built.test.ts`;
  - the brand fixtures in `tests/fixtures/data/`;
  - `src/data/receipts.json`, which was regenerated and still counts 15 stages.
- **Already in place:** `src/assets/photo.jpg`, which Oskari supplied and which was cropped to 800 × 800 with no metadata.

## Drafts Oskari still writes (27 `TODO:` fields in `src/data/brand.yaml`)

- **Profile:** `currentRole`, `nowLine`, `shortBio`, `longBio`, `atSmartly`, `links.linkedin`, `links.site`.
- **Claims:** the `statement` and `summary` of all four.
- **Experience:**
  - the roles for Smartly and Bonwal Oy;
  - every summary, each starting `TODO: dates`.
- **Education:** both `institution` fields, written `TODO: dates; institution`.
- **Projects:** the `oneLine` and `url` for Chess Prep and lichess-move-db.
- **Dates:** every date is the placeholder `1900-01`. Smartly has no end date, so it reads as current.

## Deviations from the plan

1. Education has no summary field, so its date flag sits in `institution`.
2. Past experience and education entries use `end: 1900-01` rather than no end date, so none of them claims to be current by accident.
3. Aalto is written as "Aalto", with the role "Course assistant", as the brief puts it.
4. The projects are only Chess Prep and lichess-move-db, as FR4.2 says. Chess Coach is not in the brand data, because its case study comes after launch.
5. The real-file tests in Steps 4 and 8 passed only once Step 9 had written the new content. They were re-run after it.
6. Small interface choices:
   - `verify-built.ts` exports `verifyPage` for the checks that run on every page, and `normaliseForEmail`, which decodes all numeric entities.
   - `verifyBuilt` takes an optional context.
   - `summaryOnly` is typed as `ClaimId[]`.
   - `link.href` also refuses `//host`.
   - The repo email test scans every regular file at the repo root.
7. The Prettier fixes were made by hand. The plan names no `--write` run.

## Test coverage

| File | Tests |
|---|---|
| `schemas.test.ts` | 27 |
| `loaders.test.ts` and `drafts.test.ts` | 17 |
| `match.test.ts` and `warnings.test.ts` | 10 |
| `photo-metadata.test.ts` | 12 |
| `verify-built.test.ts` | 23 |
| `brand-email.test.ts` | 4 |

The skeleton's other test files are unchanged and still pass.

## Not executed here

- GitHub Actions and the Vercel build: these need a push.
- No commit was made.

## After review (READY, 1 Medium and 4 Low)

- **Fixed in code:**
  - The placeholder date `1900-01` now counts as a draft on its own, so the build lists 38 draft warnings instead of 27 (finding 3).
  - The built-page check also decodes `%40` (finding 2).
  - A test now checks every JPEG under `src/assets/`, not just the named photo (finding 4).
- **Check after the fixes:** `bun run check` passed again, with 133 tests and 90.25% line coverage.
- **The photo (finding 5):** `src/assets/photo.jpg` stays in the manifest. Oskari supplied it, and this Unit's session cropped it and removed its metadata.
- **Left for Oskari (finding 1, Medium):** the plain email address also appears in the AI-DLC records under `aidlc/`. It is in `requirements.md`, the requirements questions file and an audit log shard, all of which quote Oskari's own answer. The repo email test covers code and tests, not these records. The audit log is append-only and the records are approved, so they are not edited here. The one-time pre-public search (NFR5.9) lists these files with the design brief. Before the repo goes public, Oskari chooses one of these:
  - redact them and rewrite history;
  - accept them as they are;
  - publish a fresh history.

## Revision 2 re-check (2026-12-17)

Plan steps 15 to 18 are done. Steps 1 to 14 were not changed.

- **Files changed:**
  - `src/data/brand.yaml`: the Applied AI claim's `link.href` is now `/guides#notes` (text still "See the notes"), and `profile.identityLine` is now the draft `'TODO: Applied-AI engineer who takes ownership and builds trust, on his way to scaling that to team level.'`.
  - `tests/lib/loaders.test.ts`: the real-file test no longer pins the identity-line wording. It asserts the name, a non-empty identity line, and the Ownership claim with `stages-done`.
  - `traceability.json` (this folder): FR3.1 added, targeting `src/data/brand.yaml`.
- **Check:** `bun run check` passed:
  - the type check had 0 errors, 0 warnings and 0 hints in 41 files;
  - ESLint and Prettier are clean;
  - 133 Vitest tests in 14 files passed;
  - line coverage is 90.25% (361/400); statements 90.6%, branches 81.52%, functions 91.04%. The 80% threshold is unchanged;
  - the build made 1 page;
  - `verify:built` reported "every page in dist/ passed".
- **Draft warning:** the build log prints `brand data: draft at profile.identityLine` as its first line. It now prints 40 `brand data:` lines: 39 drafts and the expected `claim "trust" left off` line.
- **U1 checks:** the built-page check compares the h1 with the brand-data identity line, not a fixed string, so it passes with the draft. No U1 test needed a change.
- **Left open:**
  - Until Oskari rewrites the identity line for FR3.1 rev 2, the homepage h1 and the page description show it with the `TODO:` prefix. The launch check fails on it, as for every other draft.
  - The test fixtures in `tests/fixtures/data/` still use `/notes` as their own Applied AI link. They are independent test data, valid under R-09, and do not pin the real link, so they were left as they are.
  - `/guides` is not built yet; the Applied AI claim has no receipt keys and is not drawn on the homepage, so no built link points at it today.
