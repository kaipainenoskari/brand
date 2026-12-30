**Reviewer:** aidlc-architecture-reviewer-agent
**Verdict:** READY
**Iteration:** 1
**Date:** 2026-12-15
**Verdict Dictated:** no, the brief asked me to check four questions and did not name a verdict.

### Prior Findings

None.

### New Findings

| # | Severity | File | Finding | Suggested fix |
|---|---|---|---|---|
| 1 | Medium | infrastructure-design/cicd-pipeline.md, "Pipeline file changes" | "No pipeline change" holds for GitHub Actions: `actions/checkout` with `persist-credentials: false` still leaves a `.git` directory, so `git ls-files` works. The design does not show the same for Vercel, which runs `bun run check` (and so Vitest and the repo email test) as its build command. Nothing here confirms that the Vercel build container has a `.git` directory or a usable git. The existing code hints at the doubt: `src/lib/receipts/commit.ts` falls back to `VERCEL_GIT_COMMIT_SHA` because `git rev-parse` may fail. The design also does not say whether the repo email test fails closed or open when git is missing. A failure there would stop every Vercel build; a silent skip would drop the email guard on the host that publishes. | Say which way the test behaves when `git ls-files` fails. Prefer a clear failure with a message, and skip it only when `VERCEL` is set (Actions still runs it). Alternatively, walk the file system for the same folders and root configs instead of calling git. Confirm on the first Vercel preview build and record the result in the design. |
| 2 | Low | infrastructure-design/cicd-pipeline.md, "What runs where" (warnings row) | Draft, photo-missing and left-off-claim warnings are only `console.warn` lines inside the build stage. The same `bun run check` log also holds typecheck, lint and test output. On a passing run, GitHub and Vercel show no badge or summary for warnings, so Oskari sees them only if he opens the log. The row's claim that they appear in both logs is true; the design does not say that nobody is pointed at them. The launch check in U8 is the real backstop. | State in the design that visibility is by design and that U8's launch check is the stop. Optionally have the build print the warnings under one fixed prefix (for example `BRAND WARNING:`) so a search finds them quickly. Optionally write them to the Actions job summary. |
| 3 | Low | infrastructure-design/cicd-pipeline.md, "One-time step" | The one-time step is sound, since it extends the skeleton's NFR5.9 search to git history, `docs/` and `aidlc/`. It does not say what happens if the plain address is found in history. Removing it needs a history rewrite, not a file edit, and the brief under `docs/` is already committed. Whether that is acceptable is left to Oskari without saying so. | Add one line: if the address is in history, the choices are to rewrite history before going public, to accept it, or to make the repo public from a fresh history. Name the decision owner. |
| 4 | Low | infrastructure-design/traceability.json | All eight distinct anchors resolve to real headings and slugs: `what-runs-where`, `content-workflow-oskari`, `pipeline-file-changes` and `one-time-step-added-to-the-skeletons-console-steps`. NFR11.1 is marked N/A with a reason, which is fine. This is a check, not a defect. The content-workflow step does not cover NFR7.2 beyond step 1 and the build log. | None needed. |

The content workflow is sound. Steps 1 to 4 are ordered correctly. The photo rule is enforced by a test. A bad brand edit stops the build before it goes live, and the Rollback section matches the skeleton.

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| - | - | - | No findings | No action required | Resolved |
