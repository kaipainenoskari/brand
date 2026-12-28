# Code summary: u4-writing

**Developer:** aidlc-developer-agent (built the code from the approved plan)

Builds on: `code-generation-plan.md` and `unit-test-instructions.md` (this folder, approved), `construction/u4-writing/functional-design/`, `construction/u4-writing/nfr-requirements/`, `construction/u4-writing/nfr-design/` and `construction/u4-writing/infrastructure-design/cicd-pipeline.md`.

## Result

All build steps (1 to 11) are done and ticked in the plan; this file and its two JSON siblings are Step 12. `bun run check` passed end to end:
- `writing:check` ran first. It printed five `writing: draft at` lines, four `writing: no sources in` lines and `writing:check: 2 guide(s), 3 note(s), 9 warning(s), no fatal issue`, before the type check started;
- the type check had 0 errors in 89 files;
- ESLint and Prettier are clean;
- 464 Vitest tests in 35 files passed (363 before; 101 new: 100 in `tests/writing/` and one lint case);
- the build made 1 page and printed the same nine `writing:` lines once;
- `verify:built` passed. On this machine it warns that the record links point at paths git does not track yet, because nothing is committed.

Coverage is 96.22% of lines (1658/1723), 96.28% of statements, 87.98% of branches and 96.08% of functions. The 80% threshold is unchanged. `src/lib/writing/` alone is at 96.34% of lines. Its one uncovered file is `build.ts` (0%): it imports `astro:content` and runs only inside the Astro build, as the test instructions say.

## Files

- **Created:**
  - Writing library: `src/lib/writing/paths.ts`, `schema.ts`, `types.ts`, `scan.ts`, `split.ts`, `terms.ts`, `check.ts`, `order.ts`, `load.ts`, `build.ts`.
  - Collections: `src/content.config.ts`.
  - Script: `scripts/writing-check.ts`.
  - Data: `src/data/aidlc-terms.yaml` (TS-13's starting list, without `conductor`).
  - Starter content, all `draft: true` with a `TODO:` gist: `src/content/guides/agent-graphs.md`, `loops.md`; `src/content/notes/code-review-with-ai.md`, `lint-rules-for-agent-output.md`, `agent-workflows-tried.md`.
  - Tests: `tests/writing/schema.test.ts`, `scan.test.ts`, `split.test.ts`, `terms.test.ts`, `check.test.ts`, `order.test.ts`, `load.test.ts`, `script.test.ts`, `real-content.test.ts`.
  - Fixtures: `tests/fixtures/writing/ok/` (two guides, three notes, a `README.md` and a `.txt`), `tests/fixtures/writing/broken/` (22 files: one or more per fatal rule, plus the guide and note that share a slug), `tests/fixtures/writing/terms.yaml`, `terms-duplicate.yaml`.
- **Modified:** `package.json` (scripts only: `writing:check`, run first in `check`), `eslint.config.ts` (no-network block), `src/pages/index.astro` (one `await getWriting()`), `tests/lint-no-network.test.ts` (one case).
- **Not touched:** `.gitignore`, `docs/`, `vitest.config.ts`, the lockfile. No dependency was added.

## Key decisions

- **Fixture roots mirror the repo.** `loadWriting(root)` always reads `<root>/src/content/guides` and `<root>/src/content/notes`, so the fixtures sit at `tests/fixtures/writing/ok/src/content/...` and `broken/src/content/...`. The tests pass the fixture term list with `{ termsFile }`; the default is `<root>/src/data/aidlc-terms.yaml`.
- **Unquoted dates.** The loader's YAML (core schema) reads `date: 2026-11-01` as a string, so it would pass where Astro's reader gives a `Date` and refuses it. The loader therefore checks the YAML node itself: a plain (unquoted) `date` scalar is fatal with "write the date in quotes, 'YYYY-MM-DD'", naming its line. The two gates agree.
- **Line numbers.** `scanLines(text, firstLine)` and `checkPiece(..., bodyLine)` take an optional first line, so every body issue names its line in the file, not in the body.
- **Where each rule runs.** The schema has the shape rules (BR1.1, BR1.2, BR1.5, the `workAnchor` enum). `check.ts` has the rest. `workedStep` is a non-empty string in the schema, and its shape is BR2.4 in `checkPiece`. Slug shape and repeats (BR1.3) and anchor use (BR2.2) are in `checkAll`.
- **What counts as "outside code".** BR1.8 (`TODO:`) and BR1.10 skip fenced code. BR1.11 also skips inline code. BR1.12 (email, `mailto:`, `utm_`) reads every line, fences included, because code blocks are published too. BR2.3 also skips HTML comments and link URLs. Indented code blocks are read as prose, so no rule misses text in them.
- **Inline code spans** close on the same line. A span broken across lines is read as text, which can only add matches, never hide one.
- **Skipped files and subfolders.** A non-`.md` file or a `README.md` gets one warning and is skipped; subfolders are ignored without a warning.
- **A missing anchor** is reported against the guides folder path, because no single file is at fault.
- **Warning lines** read `writing: <message>`, plus ` (line n)` for a term hit. Fatal lines read `writing: <file>:<line> <field>: <message>`, leaving out what an issue doesn't have.
- **The BOM** is built as `String.fromCharCode(0xfeff)` (`BOM` in `scan.ts`). That keeps every source file free of the invisible character, which ESLint's `no-irregular-whitespace` refuses.

## Test coverage

Every row of `unit-test-instructions.md` has a happy path and at least two failure or edge cases. The expected issues for each fixture are written in the tests. The broken-folder test lists the folder and asserts that the one thrown `WritingError` names every file in it.

## Tests not executed

None. Every test file ran in `bun run check`.

## Deviations

- **CRLF and BOM fixtures are made at run time.** The plan put a CRLF file and a BOM file in `ok/`. Git can rewrite line ends on checkout (`core.autocrlf`), so a stored CRLF file isn't reliable on both Windows and the Linux CI. `load.test.ts` copies `ok/` into `tests/.tmp/`, writes one guide as CRLF and one with a BOM, and asserts the result equals the stored folder's. `scan.test.ts` and `split.test.ts` also feed CRLF and BOM text directly.
- **Extra fixture.** `broken/` also has `mailto-link.md`, since NFR6.6 names `mailto:` alongside the plain email and `utm_`.
- **Extra exports.** `load.ts` also exports `parseFile`, `checkText`, `listFolder`, `repoPath`, `formatIssue` and `compareSlugs`; `paths.ts` exports `TERMS_PATH`, `README` and `isSlug`; `terms.ts` exports `parseTerms` and `maskUrls`. Each is a pure piece of the planned modules, exported so it can be tested without Astro. `compareSlugs` is the comparison `build.ts` runs against `getCollection`.
- **Prettier `--write`** was run on the new TypeScript files in `src/lib/writing/`, `tests/writing/`, `scripts/writing-check.ts` and `src/content.config.ts` after the first `prettier --check` failed on line wrapping. The starter Markdown and the term list were written in Prettier's format and needed no change.
- **The "export is stale" line.** The build printed `receipts: export is stale; run bun run receipts`. Ticking this plan changed the record files the digest covers, and `bun run receipts` was not run, because it isn't part of this plan.

## Known limits

- The `#loop` worked step is checked for shape only. U5 checks that `inception/units-generation#1` exists in the export and has a recorded approval.
- A `TODO:` inside an HTML comment in a published body is fatal (BR1.8 skips only fenced code), even though the comment is not shown on the page.

## Code review (iteration 1, READY: 0 Major, 5 Minor)

- **Fixed: email false positive.** The plain-email pattern now needs a letter-only top-level domain, so `node@20.11.0` passes and `a.b@example.org` is still refused. A test covers both.
- **Fixed: style false positive.** `style=` is refused only inside a tag (`<p style="...">`), so "Writing style = plain" in prose passes. A test covers both. The message still reads `raw 'style=' markup`.
- **Fixed: brittle real-content test.** It still pins two guides and three notes (FR5.1's launch set), but it now expects a draft warning for exactly the pieces marked `draft`. Publishing a piece no longer breaks it.
- **Left as is, recorded:**
  - A bad term list stops before any file is read. Its error names the list file, so nothing is hidden.
  - An unquoted date skips that file's body checks until it is fixed.
  - A guide that fails its schema can add a "no guide uses workAnchor" line. Both clear once the named file is fixed.
- **Known limits kept**, the reviewer agreeing: a `TODO:` inside an HTML comment or inline code is fatal (BR1.8 skips only fenced code), and an inline code span must close on its line.
- **After the fixes,** `bun run check` passes with 466 tests and 96.22% lines.
