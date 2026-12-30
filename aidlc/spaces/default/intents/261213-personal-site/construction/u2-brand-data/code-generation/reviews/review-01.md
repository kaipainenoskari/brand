**Reviewer:** aidlc-architecture-reviewer-agent
**Verdict:** READY
**Iteration:** 1
**Date:** 2026-12-16
**Verdict Dictated:** No, the brief did not name a verdict; this is my own judgement.

### Validation Run

`bun run check` from the repo root passed. Type check, ESLint and Prettier were clean. Vitest passed with the coverage summary showing Lines 90.22% (360/399), Statements 90.57%, Branches 81.37% and Functions 91.04%. The `astro build` made 1 page and printed 28 `brand data:` warnings (27 drafts, plus `claim "trust" left off: receipt "review-findings" not in the export`). `verify:built` printed "every page in dist/ passed".

The unit command from unit-test-instructions.md (`bunx vitest run` over the 8 unit test files) passed: 8 files, 93 tests.

The real-record test passed, so the receipts export is current. I did not run `bun run receipts`.

`vitest.config.ts` still has `thresholds.lines: 80`, with coverage over `src/**/*.ts` and `scripts/**/*.ts`. The floor is intact. The weakest file is `src/lib/receipts/commit.ts` at 75% lines. It belongs to the skeleton and the overall floor still holds.

Traceability targets: every target in traceability.json that I checked exists (`schema.ts`, `load.ts`, `drafts.ts`, `photo-metadata.ts`, `brand.yaml`, `verify-built.ts`, the three test files, `package.json`, `vitest.config.ts`). The two `N/A` rows (NFR5.9, NFR7.2) give reasons. The source-manifest paths match what exists.

Design checks, with the evidence:
- Rules R-02 to R-16 are in the code. The schemas are strict, so a `location` key is refused. `claims` must be exactly the four ids in order. Dates, duplicate ids, the 160-character bio, `https` URLs, internal hrefs without `..` or `//`, and draft detection are all implemented.
- The email is stored only as `oskari.kaipainen(at)hotmail.com`, matching FR6.3. The schema regex refuses any plain `@`. The loader derives `plainEmail` in memory only.
- `verify-built.ts` decodes numeric and named entities, lower-cases, and rejects the plain address and `mailto:` on every `.html` page. It checks the homepage h1, JS files and receipt links as well.
- The JPEG walker handles non-JPEG input, truncation, overlong and too-short segment lengths, fill bytes, standalone markers (RSTn and TEM), EOI or SOI before SOS, and end of file before SOS. It refuses every APP1, APP13 and COM segment.
- The matcher draws a claim only when it has at least one key and every key is in the export. The warnings cover photo, drafts and missing keys. Cards follow claim order, and each links to the first receipt's source record.
- Photo containment has a schema regex (`src/assets/*.jpg`, no `..`) and a loader `relative()` check that also catches a different drive.
- The tests are meaningful. They use specific bad inputs, in-memory byte arrays, a run-time-built email needle, and a fail-closed missing-folder case. I found no always-pass tests.
- I found no guessed fact in `brand.yaml`. Every uncertain value is a `TODO:` draft or the `1900-01` placeholder. The photo alt text comes from the approved functional-spec. The GitHub URL, identity line, Aalto course assistant role and MSc/BSc come from the brief.
- The deviations are acceptable. `end: 1900-01` on past entries is safer than an open end. The extra `//host` refusal in `link.href` is stricter than the design. The export of `verifyPage` is a harmless interface choice.

### Prior Findings

None.

### New Findings

| # | Severity | File | Finding | Suggested fix |
|---|---|---|---|---|
| 1 | Medium | tests/lib/brand-email.test.ts; aidlc/spaces/default/intents/261213-personal-site/inception/requirements-analysis/requirements.md | R-04 says the plain email appears "nowhere in the repo". The repo test scans only `src/`, `scripts/`, `tests/` and root files. The plain address is committed in `inception/requirements-analysis/requirements.md`, in `requirements-analysis-questions.md` and in the `audit/` shard. These are in the `aidlc/` tree, which the shipped `.gitignore` says is version-controlled. The unit's own design leaves this to a manual history search (NFR5.9 is marked N/A). | Before the repo goes public, have Oskari redact or rewrite those three files and the audit line to the parenthesis form. Optionally widen the scan to `aidlc/`, `docs/` and `.github/`. |
| 2 | Low | scripts/verify-built.ts | The built-page check only reads `.html` files. It does not look for the address in other output such as a future `.xml`, `.txt`, `.json` or source map. It also does not catch a URL-encoded `%40` form. | Scan every text file in `dist/`, and add `%40` to the normalisation. |
| 3 | Low | src/data/brand.yaml; src/lib/brand/warnings.ts | The `1900-01` placeholder dates are not themselves flagged as drafts. They are only flagged through "TODO: dates" in a neighbouring summary or institution. If Oskari rewrites a summary and forgets the dates, a fake 1900 date can ship. Smartly also reads as a current role. | Make the warnings (and the launch check) treat any `1900-01` as a draft date. |
| 4 | Low | tests/lib/photo-metadata.test.ts | R-12 is tested only for the photo named by `profile.photo.src`. Another JPEG added under `src/assets/` would go unchecked. | Walk every `.jpg` or `.jpeg` in `src/assets/` in the test. |
| 5 | Low | aidlc/spaces/default/intents/261213-personal-site/construction/u2-brand-data/code-generation/source-manifest.json | The manifest lists `src/assets/photo.jpg` as a file this Unit writes, but Oskari supplied it and code-summary.md says so. The photo is untracked in git. | Move it to a "supplied by Oskari" note, and make sure it is committed with the Unit. |

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| - | - | - | No findings | No action required | Resolved |
