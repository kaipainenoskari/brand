## Review

**Reviewer:** aidlc-architecture-reviewer-agent
**Verdict:** READY
**Iteration:** 1
**Date:** 2026-12-20
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Minor | scripts/linkedin/files.ts > diskFiles().write | A crash between the temporary-file write and the rename leaves `out/.linkedin.md.tmp` or `out/.linkedin-published.json.tmp` untracked and not git-ignored. The design accepts this as a residual risk, but `git status` will show it and a later `git add out` could commit it. | Mention the leftover in the release routine, or add the two `.tmp` names to `.gitignore` when Oskari next edits it. No code change is needed now. | New |
| R-02 | Minor | src/lib/linkedin/snapshot.ts > isCalendarDate | Year `0000` passes the date check, so `0000-01-01` is a valid `markedAt`. It cannot arise from the clock and does no harm. | Optionally reject year 0, or leave as is. | New |
| R-03 | Minor | scripts/linkedin/published.ts > keepSnapshot | When the committed checklist cannot be read (a read `error`, not `absent`), it is treated as stale and overwritten. This is safe, because the file is generated and regenerable, but the read error code is never shown. | Optionally print the read error code before the rewrite. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
| --- | --- | --- |
| `bun run check` (ran it) | The tail shows the build and `verify:built` passed. The only warnings are the known untracked-record-link ones. I checked only the tail, so I did not re-read the earlier steps (profile:check, linkedin:check, type check, lint, tests). | Consistent with code-summary.md. U7's `profile:check` stays green after the helper move. |
| grep for the email in `src/lib/linkedin`, `scripts/linkedin`, `tests/linkedin` and `out/linkedin.md` | No address and no `mailto:`. The only hits are the word "email" in a by-hand item note, a comment, and the `/hotmail/i` scan pattern in `source-scan.test.ts`. | Privacy holds. `fields.ts` never reads the email field. `out/github/README.md` holds the address, which is U7's existing output and not U8's. |

### Summary

I found nothing that blocks the Unit; the three Minor items are optional. The checks below were by code reading, apart from the `bun run check` tail above.

- **Privacy:** `fields.ts` reads only `identityLine`, `longBio`, `atSmartly`, `currentRole`, the site link, the experience entries and the featured writing.
- **Snapshot read path:** `parseSnapshot` follows the specified check order and sends every failure to `broken`. The scripts never treat a broken snapshot as absent, so they never overwrite it.
- **Mark-published write order:** the snapshot is written first and the checklist second, each failure names the file that failed, and the nothing-changed path keeps `markedAt`. A failed snapshot write leaves both files untouched.
- **Durable writes:** writes go through a temporary file and a rename, the temporary file is removed on any failure, and `EPERM` is reported through `reasonOf`.
- **CRLF and counting:** CRLF is normalised in field text, and `isStale` normalises the committed file before comparing. Lengths are counted in code points with `Array.from`, and `groupDigits` uses no locale API.
- **Determinism:** `render()` is pure and the clock is injected only in `published.ts`.
- **Lint fences and env selectors:** `eslint.config.ts` has the text, library and script blocks with their env selectors, and `lint.test.ts` exercises both reports and allowed cases.
- **Test quality:** the 388 tests use real assertions, with golden files and per-reason broken-snapshot cases.
