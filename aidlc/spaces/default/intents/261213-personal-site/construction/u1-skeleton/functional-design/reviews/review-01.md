**Reviewer:** aidlc-architecture-reviewer-agent
**Verdict:** READY
**Iteration:** 1
**Date:** 2026-12-15
**Verdict Dictated:** No verdict was dictated; advisory single pass, one High and several Medium findings, none blocking implementation once the High is fixed in the spec wording.

### Prior Findings

None (iteration 1).

### New Findings

| # | Severity | Artifact | Finding | Suggested fix |
|---|---|---|---|---|
| 1 | High | functional-spec.md, Counting rule + W1 step 3 | Read literally, the counting rule fails on the real `aidlc-state.md`. The Stage Progress section holds an HTML comment line, blank lines and `### INITIALIZATION PHASE`-style sub-headings besides the `- [x] slug — EXECUTE` lines. W1 step 3 says any line that does not match the checkbox pattern stops the command. The command would error on the real record on its first run. Also "up to the next `## ` heading" must not stop at the `###` lines (a loose `^##` match would). | State the line classes: skip blank lines, `<!-- -->` comment lines and `### ` headings. Treat only lines starting `- [` as stage lines, and error only if one of those has an unknown box. End the section at the next `## ` heading (exactly two hashes plus space). Add a test using a copy of the real file as a fixture. |
| 2 | Medium | functional-spec.md, W2 step 5 / W4 step 4 (Q4 A) | The claim "the link always shows the same file the count came from" is not true. The count is taken from the working tree at export time; the link shows the file at the build commit. The records change at every stage, so any record edit committed after the export makes the linked file show a different number of `[x]` than the page. The demo's "shows the same number of `[x]`" can fail by design. Uncommitted record edits at export time cause the same mismatch. | Make the demo precondition explicit: records committed, then export, then the check, then the demo, with no record edits in between. Better, have the receipts command warn when the record file differs from `HEAD` (dirty), and record that the link shows the file as of the build commit and may differ when the export is stale (Unit 3's concern). Fix the Q4 wording accordingly. |
| 3 | Medium | functional-spec.md, W3 step 5 and W4 | The check does not prove the skeleton's real end-to-end result (export holds the real count). Step 5 only checks the h1 and that the link path points at an existing file. Nothing in `bun run check` ties the shown count to the real record, because the receipts step is not part of the check and the digest/staleness test is deferred. The "done when" then rests on a manual look. | Add one test or check step that recounts the real `aidlc-state.md` with the same counting function and asserts it equals the committed export's `stages-done` count (and ideally the digest). This is small, uses code Unit 3 keeps, and is allowed as a skeleton check. Note it can fail while records change, which is the expected stale signal. |
| 4 | Medium | functional-spec.md, Receipts export `recordsDigest` | The digest hashes file content. On Windows with git `autocrlf`, or a checkout in GitHub Actions, line endings can differ, so the same record gives a different digest on Oskari's machine and in CI. Unit 3 and Unit 8 build the staleness check on this value, so the problem would surface there. | Define the digest over content with line endings normalised to LF and paths in forward-slash, repo-relative form. Say so in the spec so U3 inherits it. |
| 5 | Medium | functional-spec.md, W2 step 4 | The build commit is read from `VERCEL_GIT_COMMIT_SHA` or from git. GitHub Actions has `GITHUB_SHA` and a pull-request merge commit differs from the pushed commit, and a build from a dirty or unpushed local tree links to a commit GitHub may not have. A failure to read git stops even a local `bun run check` in a tarball or shallow context. | Name the order: `VERCEL_GIT_COMMIT_SHA`, then `GITHUB_SHA`, then `git rev-parse HEAD`. Say a local build links to HEAD and the link only works once pushed (already in the edge table). Add a test for each source. |
| 6 | Low | functional-spec.md, W1 step 7 | Atomic write by temp file and rename: on Windows, renaming over an existing file can fail if the file is open (editor or Vite watcher). Not specified what happens then. | Say the temp file is in the same folder and a failed rename leaves the old export in place with an error; clean up the temp file. |
| 7 | Low | functional-spec.md, Export fields and W2 | Skeleton export validation says "wrong shape" and the brand data "unknown fields are refused", but the later Units (U2, U3) add fields. `formatVersion` is `1` with no rule for what the loader does with a higher or lower version. | State that the loader refuses any `formatVersion` it does not know, naming the version, so U3's format change forces an update in the same commit as the team practice requires. |
| 8 | Low | traceability.json | FR1.1 is marked OK against `functional-spec.md` although the skeleton covers only name, identity line and one claim (FR1.1 lists role, experience, education, projects, links, bios, email, photo). The functional-spec says Unit 2 adds the rest, but the trace row does not. NFR5 and NFR10 are in the spec and unit definition but not in `upstream_ids`. | Mark FR1.1 as thin/partial with a note that U2 completes it, and add NFR5 and NFR10 rows pointing at W3 and the Security section. |

Checked and fine: ADR-002 consistency (export read by build, build does not count, digest stored with commit for reference); ADR-006 (the homepage holds no text beyond fixed interface words); no secrets in W3 or CI (NFR5); FR3.1 and FR2.2 are covered by the h1 rule and the link rule; read-only handling of records; later Units (U2 loader, U3 counting, U5 components) can grow from the described pieces.

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| - | - | - | No findings | No action required | Resolved |
