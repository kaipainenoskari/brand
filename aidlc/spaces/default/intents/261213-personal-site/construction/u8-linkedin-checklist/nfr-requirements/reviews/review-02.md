## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-12-20
**Iteration:** 2
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261213-personal-site/construction/u8-linkedin-checklist/nfr-requirements/security-requirements.md > NFR11.18; tech-stack-decisions.md > TS-U8-3 (last bullet of Decision, "`.gitignore` gains `out/.*.tmp`"); memory.md > Deviations | The requirement makes the work edit `.gitignore`, which is Oskari's own file, and adds a test that fails unless the line is there. The edit is not needed. Temp-file-then-rename already exists in the repo without any ignore entry: `src/integrations/shown-numbers.ts` writes `<file>.tmp` and `scripts/receipts/run.ts` writes `.receipts.<pid>.<time>.tmp`; both remove the temp file when the write or rename fails. The only leftover is a hard crash in the millisecond between the write and the rename, which leaves one untracked file that no command reads. | Remove `out/.*.tmp` from NFR11.18, TS-U8-3 and the memory.md Deviations line, and drop the test that fails unless `.gitignore` holds it. Say instead that `.gitignore` is not changed. Approach: the port writes `out/.<name>.tmp` (fixed name, no `wx` flag, so a leftover from a crash is overwritten by the next write). It renames over the target, and on any failure removes the temp file in a `finally`-style cleanup (as `writeShownNumbers` does). Accept the crash-window leftover as a visible untracked file, which Oskari can delete, and record it as a residual risk. If he wants it ignored, that is his decision to add later. | Resolved (reviewer) |
| R-02 | Minor | security-requirements.md > NFR11.18; tech-stack-decisions.md > TS-U8-3 | The text says rename "replaces the target in one step on Linux and on Windows" and that the target is "either the old file or the new one". Rename over an existing file does work on Windows (replace-existing move) in Node and Bun. But it fails with EPERM or EBUSY when the target is open without delete-share (editor, virus scanner, indexer), and TS-U8-3 itself names that case. The text has no retry or hint for it. Without an fsync of the temp file, a power loss can also leave a zero-length target. The test that renames onto a directory covers a different failure. | Reword the guarantee as "a failed write or rename leaves the old file and no temp file; no protection against power loss". Add that an EPERM or EBUSY on rename is reported as "not written" with the code, and Oskari retries. Optionally add one test with an injected rename that throws EPERM. | Resolved (reviewer) |
| R-03 | Minor | security-requirements.md > NFR11.15; tech-stack-decisions.md > TS-U8-3 | "`JSON.stringify` keeps non-ASCII characters as themselves" is true, but a lone surrogate (broken text pasted into brand data) is written as a `udXXX` escape. The golden test with `é`, `–` and an emoji will not catch this. | Add one line: a field with a lone surrogate is escaped, round-trips through the reader, and is not a reason to refuse. Or state that the case is out of scope. | Resolved (reviewer) |
| R-04 | Minor | security-requirements.md > NFR11.11 | The pass condition "with today's brand data (all drafts) the command refuses with 19 problems" ties a test to content that Oskari is about to edit (the headline rewrite and the U9 review). That test goes red when the drafts are fixed, for no code reason. | Run this check against a fixture, or state that it is a one-time Build and Test observation and not a standing test. | Resolved (reviewer) |
| R-05 | Minor | security-requirements.md > NFR6.15 | The standing test searches the committed `out/linkedin.md` for the word `location` and for `@`. Oskari's own writing could use "location" legitimately (for example "event location") and would fail `bun run check` with a misleading privacy message. The brand data has no location field, so the word search adds little. | Search the fixture outputs for the word `location`, since the fixture is controlled. For the committed files search only `@`, `(at)`, `mailto:` and the real address pattern. | Resolved (reviewer) |
| R-06 | Minor | security-requirements.md > NFR11.17 | The pass condition is vacuous today ("Now: BR3.3's version must be 1 test"). The later-change condition is only checked when someone changes the format. | Keep it, but mark it as a rule for the next format change and not a check that runs now. | Resolved (reviewer) |

> R-01 Reviewer note: NFR11.18, TS-U8-3 and the memory.md Deviations line no longer edit `.gitignore`, and the test that required the line is gone. The port matches the existing code: fixed name `out/.<name>.tmp`, no `wx`, rename over the target, temp removed on failure (same shape as `src/integrations/shown-numbers.ts` and `scripts/receipts/run.ts`). The crash leftover is recorded as a residual risk in the threats table. `.gitignore` carries only Oskari's earlier uncommitted edits (`.env.example`, `.vercel/`, `coverage/`, `tests/.tmp/`) and nothing from U8.

> R-02 Reviewer note: The guarantee now reads "a failed write or rename leaves the old target and no temp file", states no fsync and no power-loss protection, and reports `EPERM` or `EBUSY` as "not written" with the code. An injected-`EPERM` test is added. Power loss is listed as a residual risk.

> R-03 Reviewer note: NFR11.15 and TS-U8-3 state the lone-surrogate case (escaped, round-trips, not a reason to refuse), with its own test.

> R-04 Reviewer note: NFR11.11 uses a fixture copy under `tests/fixtures/linkedin/`, and the run on real data is a one-time Build and Test observation.

> R-05 Reviewer note: NFR6.15 searches for the word `location` only in fixture outputs. The committed files are searched for `@`, `(at)`, `mailto:` and the brand data address.

> R-06 Reviewer note: NFR11.17 is labelled a rule for the next format change, and its pass condition says nothing is checked while version 1 is the only format.

### Validation Tool Results

| Tool | Result | Interpretation |
| --- | --- | --- |
| Compare NFR11.18 and TS-U8-3 with `src/integrations/shown-numbers.ts` and `scripts/receipts/run.ts` | Both existing writers use a temp file, `rename`, and `rm` of the temp file on failure, with no ignore entry | The claim "as the existing code does" holds. U8's fixed temp name without `wx` is a small, stated variation, and the alternatives section explains why it differs from receipts' unique name. |
| `git diff .gitignore` | Only Oskari's earlier additions; no `out/` or `.tmp` pattern | U8's work does not change the file, and no U8 text or test depends on a change to it. |
| grep of the U8 nfr-requirements files and functional design for `gitignore` and `.tmp` | Only statements that `.gitignore` is not changed, and the temp name, in the expected places | No contradiction between NFR11.18, TS-U8-3, the threats table and memory.md. |
| Cross-check of NFR10.31 (real-file tests only under `tests/.tmp/`) with the NFR11.18 real-port tests | Consistent; `tests/.tmp/` is ignored | The new `EPERM`, leftover-temp and rename-failure tests are testable inside the existing rules. |
| traceability.json coverage of NFR1 to NFR13 | Unchanged and complete | No ID was added or removed by the fixes. |

### Summary

All six iteration-1 findings are fixed and checked against the repo: the `.gitignore` edit is gone, the write guarantee is honest about fsync and Windows rename failures, and the three test-scope fixes are in place. The fixes added no contradictions or untestable requirements.
