**Reviewer:** aidlc-architecture-reviewer-agent
**Verdict:** NOT-READY
**Iteration:** 1
**Date:** 2026-12-16
**Verdict Dictated:** no, the brief asked for an independent check and named no verdict.

### Prior Findings

None.

### New Findings

| # | Severity | File | Finding | Suggested fix |
|---|---|---|---|---|
| 1 | High | construction/u3-receipts/infrastructure-design/cicd-pipeline.md ("Decision: no pipeline or hosting change") | The note says the widened lint block runs inside `bun run check` and needs no change. `src/lib/receipts/commit.ts` imports `execFileSync` from `node:child_process` and runs `git rev-parse HEAD`. The current block in `eslint.config.ts` bans `child_process`, and its only exemption is `scripts/receipts/git.ts` by name. If the block is widened to `src/lib/receipts/**` as the security design says, `commit.ts` fails lint. Then `bun run check` fails in Actions and on Vercel, and nothing can be published. The note does not mention this. | Say that `eslint.config.ts` changes, and how. Either exempt `src/lib/receipts/commit.ts` by name in the same way as `git.ts` (network ban only, no `child_process` ban), or move the git call out of the widened folder. Add a lint-fixture case for the exemption. Also state the `Bun.*` rule: it must not be applied to `src/lib/receipts`, or `Bun.file` use there would be rejected as intended and nothing else should break. |
| 2 | Medium | construction/u3-receipts/infrastructure-design/cicd-pipeline.md ("The build needs the record files") | The claim that Vercel and Actions both find the record holds only for committed files. `aidlc/spaces/default/intents/` is untracked in git today. The record is also partly git-ignored (`.aidlc-engine/`, `.aidlc-*`). The digest set (R-23) is the state file, questions files and `reviews/review-NN.md`, and these are not ignored. But a digest computed on the local machine can still differ from one computed on a clean checkout if any selected file is uncommitted. The note does not say the record must be committed before the first push. | Add a release step: commit the record files, then check that `git status` shows no untracked or modified files under the record folder before the export is generated. Note that the stale-export notice is the only guard, and it does not fail the build. |
| 3 | Medium | construction/u3-receipts/infrastructure-design/cicd-pipeline.md ("Release routine", "no pipeline change") | The `/tree/` and `/blob/` link check in `scripts/verify-built.ts` uses `existsSync` on the working tree, not on tracked files. A link to a file that exists locally but is untracked or git-ignored passes on Oskari's machine, and the page then points at a 404 on GitHub once published. In CI the check does catch it, but only after the push. The note counts C-06.1 as satisfied by this check without saying so. | Either make the check use `git ls-files` (and allow for a missing `.git`), or state in the note that the check is only fully reliable in Actions and Vercel and that Oskari should rely on that run before the launch. |
| 4 | Low | construction/u3-receipts/infrastructure-design/cicd-pipeline.md ("Rollback") | The claim that reverting the squashed commit restores a matching v1 pair is true only while it is the last commit to touch `receipts.json` and the loader. If a later commit regenerates the export in v2 (for example the next stage), a plain revert of this commit conflicts or leaves a v2 export with a v1 loader. The note also does not cover the Vercel preview from a Bolt branch, whose commit links go stale if the branch is deleted after the squash merge. | Say the rollback is a revert of the latest commits in reverse order, not only this one, and that the export must be regenerated after any revert. Note the stale preview links as accepted. |
| 5 | Low | construction/u3-receipts/infrastructure-design/traceability.json | The traceability and the note disagree. NFR10.3 and NFR10.6 are marked `OK` with target `cicd-pipeline.md`, but the note says nothing about the 5-second command time or the run-time print. C-06.1 is cited in the note but is not in `upstream_ids`. C-06.2 and NFR10.4, which the security design builds on, are also missing. NFR5.10 is marked `OK` although the note misses the `commit.ts` clash (finding 1). | Add the missing IDs. Mark NFR10.3 and NFR10.6 as `N/A` (code-level) or add a line in the note covering them. Hold NFR5.10 as partial until finding 1 is fixed. |

Checks that held: the commit value comes from `VERCEL_GIT_COMMIT_SHA` or `GITHUB_SHA`, then `git rev-parse`, so shallow clones are fine, and `check.yml` triggers on `push` only, so `GITHUB_SHA` is a real commit. `vercel.json` runs the same `bun run check`. There is no `.vercelignore` and no `.gitattributes`. The digest normalises CRLF to LF and backslashes to slashes, so Windows and Linux agree. No new dependency is added.

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| - | - | - | No findings | No action required | Resolved |
