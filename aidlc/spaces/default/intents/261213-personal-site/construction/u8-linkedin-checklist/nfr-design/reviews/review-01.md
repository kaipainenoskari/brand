## Review

**Reviewer:** aidlc-architecture-reviewer-agent
**Verdict:** READY
**Iteration:** 1
**Date:** 2026-12-20
**Verdict Dictated:** no

### Prior findings

| ID | Now | Severity | Note |
| --- | --- | --- | --- |

### New findings

| Severity | Location | Finding | Required action |
| --- | --- | --- | --- |
| Minor | aidlc/spaces/default/intents/261213-personal-site/construction/u8-linkedin-checklist/nfr-design/logical-components.md > Moving the shared helpers, step 3 | Step 3 says the staying blocks of `tests/github/markdown.test.ts` keep "their imports unchanged". Once the `oneLine`, `escapeText` and `siteBase` blocks move out, the file still imports `oneLine` and `siteBase`, and its `lineCount` helper (line 11, used only by the moved `escapeText` case) is no longer used. The unused names fail `@typescript-eslint/no-unused-vars` in `bun run lint`, so the Bolt would not pass `bun run check`. The moved cases also need `lineCount` defined in `tests/text/markdown.test.ts`. | In step 3, say that `oneLine` and `siteBase` leave the import list and `lineCount` moves with the `escapeText` case. Keep `escapeText` imported from `src/lib/github/markdown.ts` in the staying file, as already written. |
| Minor | aidlc/spaces/default/intents/261213-personal-site/construction/u8-linkedin-checklist/nfr-design/security-design.md > Test design per NFR, NFR10.31 and `source-scan.test.ts` row | The test-file scan fails any file under `tests/linkedin/` or `tests/text/` that names `stubGlobal`, `diskFiles`, `writeFile`, `rename`, `rm` or `mkdir`. The same file, `source-scan.test.ts`, holds a fixture string for each banned word, and the scan covers `tests/linkedin/`, so it would flag itself. Nothing says how it is excluded. | State that the scan skips `source-scan.test.ts` itself, or that its fixture strings are built so the scanned text never contains the literal word. Add one case showing the scan does flag a different test file. |
| Minor | aidlc/spaces/default/intents/261213-personal-site/construction/u8-linkedin-checklist/nfr-design/logical-components.md > Changes to `eslint.config.ts`, `scripts/linkedin/**` block | The env fence selects only `process.env` and `import.meta.env`. Because `process` stays allowed in the scripts, `const { env } = process` and `process['env']` pass lint. The source scan (`.env` property access) does not catch them either. `env.test.ts` only proves the scripts do not fail with an empty environment, not that they never read it. | Add a selector for `process` used as a destructuring source and for a computed `process[...]` access, with one lint case each. Or record these two forms as an accepted gap in "Accepted residual risks". |
| Minor | aidlc/spaces/default/intents/261213-personal-site/construction/u8-linkedin-checklist/nfr-design/security-design.md > Durable writes (`diskFiles(fs)` takes a `WriteFs`) vs logical-components.md > `files.ts` (`DiskFs`) | The two documents name the injectable file-system type differently, `WriteFs` and `DiskFs`. `WriteFs` is also the name of the existing type in `src/integrations/shown-numbers.ts`, which has no `readFile`. | Use `DiskFs` in `security-design.md`, and say it extends the `WriteFs` shape with `readFile` rather than reusing the name. |
| Minor | aidlc/spaces/default/intents/261213-personal-site/construction/u8-linkedin-checklist/nfr-design/security-design.md > Content sources, "Fixed text reviewed" | The design says `copy.ts` is "the only home of fixed text", but the four limit notes (`FieldLimit.checked`) live in `limits.ts`. The `copy.test.ts` scan checks messages, headings and by-hand lines only, so the limit notes fall outside the "no fixed text elsewhere" guarantee. | Either state that `limits.ts` is the second reviewed home and keep it on the U9 list, as the document already does, or have `limits.ts` take its notes from `copy.ts`. Reword the "only home" claim to match. |
| Minor | aidlc/spaces/default/intents/261213-personal-site/construction/u8-linkedin-checklist/nfr-design/security-design.md > Reading and validation, check 2 | Check 2 gives the reason `version must be 1 (found <v>)`, but `<v>` is undefined when the top-level value is not an object (an array, `null`, a string). The snapshot test lists "a top-level array", so the expected text for it must be settled. | Say that a non-object top-level value reports `found <JSON.stringify of the value>`, or `found nothing` for an array or `null`. Pin the chosen wording in the `snapshot.test.ts` case. |

None of the findings above is Major or Critical.

### Validation Tool Results

| Tool | Result | Interpretation |
| --- | --- | --- |
| traceability.json against `security-requirements.md` NFR rows | PASS: 41 upstream ids and 41 coverage rows match; the 27 U8 NFRs (NFR5.25 to NFR13.5) all have status OK and a target | Every U8 NFR has a design section and a named test in "Test design per NFR". |
| Flat-config read-through of `eslint.config.ts` against the three new blocks | PASS | The three new `files` globs match no existing block. Each new block sets each rule once, so no later block replaces an earlier one. `regex` and `allowTypeImports` are already used by the U7 G1 block. The G1 widening only adds `../text/`. `githubLibraryGlobals = pureGlobals('src/lib/github')` produces the same message text as today. `tests/github/lint.test.ts` filters by rule id and its `patterns` length of 2 stays true. |
| `vitest.config.ts` thresholds | PASS | The three new keys use the same `'<folder>/**': { lines: 80 }` form as the U7 entries. `test` runs `vitest run --coverage`, so the floors are enforced. |
| Helper move against `src/lib/github/markdown.ts` and `tests/github/markdown.test.ts` | PASS with one Minor | The five `describe` blocks match the design. `siteBase` depends only on `DRAFT_PREFIX`. `export { ... } from '../text/markdown.ts'` passes the widened G1 fence. The import cleanup is the one gap (first finding). |
| `.gitignore` | PASS | The design leaves it unchanged and records the leftover `.tmp` file as an accepted residual risk. |

### Summary

The design is implementable. Every U8 NFR has a design section and a named test, and the exact eslint blocks work with flat config. The thresholds match the existing glob form, and the helper move keeps U7 green apart from an unused-import cleanup that the design does not mention. The six interpretations the lead flagged hold up: the new `fields must be an object of texts` reason keeps the spec's check order, and the `SourceLoaders` port is the only way to observe loader paths. `files.ts`, the single `deps` object and the stricter scripts allow-list are all supersets of the functional spec. The failed-write message in the "nothing changed" branch reuses W2's wording. Only Minor wording and test-harness gaps remain.

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| - | - | - | No findings | No action required | Resolved |
