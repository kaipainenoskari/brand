## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-12-18
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Minor | src/lib/writing/check.ts > PLAIN_EMAIL | The email pattern accepts a numeric domain, so a version pin such as `node@20.11.0` is a fatal "plain email address" (I ran it; fences are read too). A site about agent tooling will write pins like this, and the message "write it as name(at)domain" points the wrong way. | Require the last domain label to be letters only (for example end with `.[A-Za-z]{2,}`), and add a test with a version pin. Can wait until the first hit, but it is a one-line fix. | New |
| R-02 | Minor | src/lib/writing/check.ts > RISKY_MARKUP | `styles*=` matches ordinary prose such as "Writing style = plain" (I ran it) and is reported as raw markup. | Match `style=` only inside a tag, for example `<[^>]*sstyles*=`, or accept the false positive and note it in the unit test instructions. | New |
| R-03 | Minor | src/lib/writing/load.ts > loadWriting (`loadTerms` first) | A bad term list throws at once, before any guide or note is read. The doc comment says the term list's problems are included in the one error. This breaks collect-then-fail-once only for the term list case. | Either collect the term list issues with the file issues, or change the comment to say the term list fails first. | New |
| R-04 | Minor | src/lib/writing/load.ts > parseFile, loadWriting summaries | (a) A file with an unquoted date returns no front matter, so its body checks (TODO, privacy, headings) do not run until the date is fixed. (b) A guide that fails the schema is summarised without its `workAnchor`; when another guide exists, `checkAll` adds a spurious "no guide uses workAnchor" fatal. Both are fatal runs anyway, only noisier or slower to converge. | Optional: keep the front matter when only the date quoting failed, and carry `workAnchor` from the raw YAML for a failed guide. | New |
| R-05 | Minor | tests/writing/real-content.test.ts | The test pins exactly two guides, three notes and five drafts. It fails the first time Oskari publishes a real piece, which is not a defect in the code. | Loosen it to the invariants (no fatal issue, no AI-DLC term, one guide per anchor, loops workedStep) before real content lands, or flag it in the content-writing plan. | New |

### Known limits

- **TODO inside an HTML comment (and inside inline code) is fatal.** This matches BR1.8, which skips only fenced code, and the error names the line. It does not need fixing now.
- **Inline code must close on its line.** An unclosed span is read as text, which can only add term and markup hits, never hide one. This is the safe direction, so it does not need fixing now.

### What I checked and found sound

- **Rules.** BR1.1 to BR1.12, BR2.1 to BR2.7 and BR3.1 to BR3.4 each map to code in `schema.ts`, `check.ts`, `split.ts`, `terms.ts`, `scan.ts` or `order.ts`, and to a fixture or unit test. I spot-ran probes: a fenced `## In this build` is ignored, an unquoted date is refused, CRLF front matter works, `Bolt` is a warning only, and a `---` after a blank line is not a setext heading.
- **Scanner and term matcher.** Fences (backtick and tilde, length and char matched, unclosed to the end), ATX and setext headings, BOM and CRLF, and comments across lines are all covered by non-trivial tests. The matcher is case-sensitive, has letter-or-digit boundaries, matches phrases across whitespace and line breaks, does not join across a fence, and masks link URLs but not link text.
- **Loader and Astro agree.** `content.config.ts` and the loader share `GUIDES_DIR`, `NOTES_DIR`, `WRITING_GLOB`, `slugOf` and both strict schemas. `generateId` is `slugOf`. The loader also refuses unquoted dates, which Astro's reader turns into a `Date`. `build.ts` compares loader slugs with `getCollection` ids through the tested `compareSlugs` and throws on any difference, loading from `process.cwd()` once.
- **Collect-then-fail-once** works for file and folder issues: the broken-folder test asserts that one `WritingError` names every file in the fixture folder, and the script test checks the count.
- **Starter content.** All five pieces are `draft: true` with TODO gists; no AI-DLC term appears in a general part (the real-content test and the check run both confirm); the Loops `workedStep` `inception/units-generation#1` exists as a `stepKey` in `src/data/receipts.json`.
- **Temporary files.** The run-time copy in `tests/.tmp/` is removed in `afterEach`, the folder was absent after my run, and `tests/.tmp/` is in `.gitignore`.
- **Tests.** `bunx vitest run tests/writing`: 9 files, 100 tests passed. I found no test that passes whatever the code does; expected issues are written out in full.

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| bunx vitest run tests/writing | PASS: 100 tests in 9 files | Matches the developer's count. |
| bun run check (as reported by the developer) | PASS: 464 tests, 96.2% lines | Not re-run by me. The unit's one untested file is `build.ts`, which needs Astro's runtime and is covered by the build step. |

### Summary

No Critical or Major findings (0 Critical, 0 Major, 5 Minor). The code implements the rules as designed, and the loader, Astro collections and tests agree. The two known limits do not need fixing now; the email false positive on version pins is the one Minor worth fixing early.
