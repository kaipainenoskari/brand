## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-12-18
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Minor | aidlc/spaces/default/intents/261213-personal-site/construction/u4-writing/infrastructure-design/cicd-pipeline.md > Decision, first bullet | The order contradicts the nfr-design. security-design.md (the "All at once" scope fix) says `writing:check` runs "after the tests and before the build". This file puts it first, before type check. The reason given here is right: `astro check` runs Astro's sync first (node_modules/astro/dist/cli/check/index.js calls `sync`, which loads the collections and runs the content layer). A schema error would therefore stop the run on `astro check` before the full list prints. The two documents still disagree on the order. | Say in this file that it replaces the nfr-design order, or have the nfr-design text updated. The implementer should build `check` as `writing:check` first. | New |
| R-02 | Minor | aidlc/spaces/default/intents/261213-personal-site/construction/u4-writing/infrastructure-design/cicd-pipeline.md > Decision, Lint and Run time bullets | `.prettierignore` does not cover `src/content/` or `src/data/aidlc-terms.yaml` (only `src/data/receipts.json` is ignored), so `prettier --check .` checks the starter Markdown and the term list. Nothing says the starter files must be Prettier-formatted. Prettier rewrites Markdown tables, list markers and escapes, so a hand-written draft can fail `bun run lint` on Vercel and in CI. | Add a line that the starter content and the term YAML are written in Prettier's format and checked by `lint`. Or add a Prettier ignore for `src/content/` and say so. | New |
| R-03 | Minor | aidlc/spaces/default/intents/261213-personal-site/construction/u4-writing/infrastructure-design/cicd-pipeline.md > Decision | `vitest.config.ts` counts `scripts/**/*.ts` toward the 80% line floor. The new `scripts/writing-check.ts` is not named as covered by a test, so an untested script can pull the floor under 80 and fail `check`. | State that `writing-check.ts` stays thin, or that a test runs it (a fixture tree with a fatal and a warning). | New |
| R-04 | Minor | aidlc/spaces/default/intents/261213-personal-site/construction/u4-writing/infrastructure-design/cicd-pipeline.md > Decision, content bullet | The doc says `writing:check` and the build read the same committed files in the Actions checkout and the Vercel clone. It does not say how the folder root is found. `scripts/writing-check.ts` runs from the repo root. Under `astro build` the pages are bundled, so a root found from `import.meta.url` would point into the build output. `getWriting()` and `loadWriting(root)` only say a `root` is passed. | Say that `getWriting()` uses the project root (the working directory, which both Actions and Vercel set to the repo root) and not a path relative to the module. | New |
| R-05 | Minor | aidlc/spaces/default/intents/261213-personal-site/construction/u4-writing/infrastructure-design/cicd-pipeline.md > Release routine | Warnings (drafts, AI-DLC terms) print only in the log of `writing:check` and the build. On Vercel the log is the only place Oskari sees them, and the doc does not say that. The traceability marks NFR2.2, NFR6.6, NFR7.3, NFR7.4, NFR8.5, NFR13.1 and NFR13.2 N/A with a fixed reason. That is acceptable, but the warning-only path has no pipeline-side check until U9. | One sentence is enough: warnings are read in the check output, and U9 is the gate that fails on them. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| Read of node_modules/astro (7.5.2) `cli/check` and `core/sync` | `astro check` runs `sync()` first. `sync()` loads the content config, runs `contentLayer.sync()` and writes the types. | The reason for putting `writing:check` first is correct. |
| .gitignore, .prettierignore, eslint.config.ts ignores, tsconfig exclude | `src/content` and `src/data/aidlc-terms.yaml` are ignored by none of them. `src/data/receipts.json` is ignored by Prettier only. | The content is committed and present on Actions and Vercel. Prettier does check it (see Minor 2). |
| .github/workflows/check.yml, vercel.json | Both run `bun run check`. The Actions job has `timeout-minutes: 10`. `buildCommand` is `bun run check`. The CSP and headers apply to pages only. | "No workflow change" and "no hosting change" hold. A few milliseconds for the writing check is plausible and the 10-minute cap has room. Rollback by promoting the previous deployment and reverting the commit is correct for a static site. |
| traceability.json | The 11 upstream IDs are covered, 4 OK and 7 N/A with a reason. | Consistent with the document. |

### Summary

The decision is sound. Putting `writing:check` first in `check` is right: `astro check` runs the content sync first, so an Astro schema error would otherwise stop the run before the full list prints. The content is not ignored anywhere, and nothing needs to change in hosting or rollback. There are five minor gaps (the order against the nfr-design text, Prettier on the content files, the coverage floor, the root path, where warnings show) and none of them blocks implementation.
