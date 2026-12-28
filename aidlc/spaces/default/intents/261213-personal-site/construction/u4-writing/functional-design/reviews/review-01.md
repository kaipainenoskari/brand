## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-12-18
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261213-personal-site/construction/u4-writing/functional-design/entities.md > Guide attributes general and inThisBuild; functional-spec.md > Hand-offs (U5) | The guide body is split into two Markdown strings (`general`, `inThisBuild`) and handed to U5 to draw, but nothing says how a string becomes HTML. `package.json` has no Markdown renderer and no MDX (Q1 chose plain Markdown). Astro does not render a raw Markdown string by itself. If the files go through Astro's own content rendering, the split into two parts cannot be rendered separately. BR2.1 also needs a real heading and fence scanner, and the spec does not say whether that is a Markdown parser or hand-written line scanning. | State in the spec how the two parts are rendered (for example a named Markdown library added as a dependency, or the loader returning HTML), who owns that dependency (U4 or U5), and which scanner finds the heading and the fences. Put the heading and fence rules in BR2.1 and BR2.3 so both use one scanner. | New |
| R-02 | Minor | rules.md > BR2.2 | The statement says each `workAnchor` is used by "exactly one guide", but the logic only fails on an invalid value or a duplicate. A missing guide, so a Work section with no guide, passes. | Either change the statement to "at most one", or add a rule for the launch pair and say whether the check belongs to U4 or U9. | New |
| R-03 | Minor | rules.md > BR2.3; functional-spec.md > Edge cases | "Whole word or phrase" is not testable for hyphenated or multi-word terms such as `AI-DLC` and `Unit of work`, or for plurals such as `Bolts`. Inline code spans are not mentioned. Only fenced code and link URLs are named as excluded. | Define the word boundary (for example non-alphanumeric on both sides), say whether plurals match, and say whether inline code is excluded. Add one test case for each. | New |
| R-04 | Minor | rules.md > BR2.1; functional-spec.md > Edge cases | "Text exactly 'In this build'" does not say how trailing spaces, closing `#` marks, setext headings, `~~~` fences or indented fences are treated. CRLF and a leading BOM are not covered for front-matter delimiters. | List the accepted heading forms and the fence types in BR2.1, and add CRLF, BOM and `~~~` fixture cases. | New |
| R-05 | Minor | rules.md > BR1.1; entities.md > Note.kind and Guide.kind | The Guide says `kind` is set by the folder and never written in the file. The Note lists `kind` with no such constraint. BR1.1 refuses any key "not in entities.md", so a `kind:` line is allowed on a note and refused on a guide. | Mark `kind` as derived on both entities. Say that writing it in front matter is an unknown key. | New |
| R-06 | Minor | functional-spec.md > W1 step 2; rules.md | Folder handling has no rule IDs. Skipping a "file of another type" with a warning is not in `rules.md`. Which extensions count as writing (`.md` only?), nested folders, files like `.DS_Store` or `README.md`, case on Windows, a missing or empty folder, and the "kebab-case" definition (digits allowed?) are unspecified. | Add a rule for file discovery. Give the kebab-case pattern, for example lowercase letters, digits and single hyphens. State that an empty folder is valid and that `latest(3)` returns an empty list. | New |
| R-07 | Minor | entities.md > Guide.workedStep; functional-design-questions.md > Q6 | Q6's example key `inception/domain-design` has no `#n`. The entity, BR2.4 and the real export (`inception/domain-design#1`, `construction/u1-skeleton/code-generation#1`) all use `#n`. The BR2.4 shape does match the real keys. The starter `#loop` guide must carry a workedStep (BR2.5) but nothing says which real key it holds. U5's existence check would then fail the build on a placeholder. | Correct the Q6 example. Name a real approved step key for the starter loop guide, and say that "lower-case slug" allows digits and hyphens (`u1-skeleton`). | New |
| R-08 | Minor | rules.md > BR1.7; functional-spec.md > Scope | Starter pieces have a `TODO:` gist. Removing `draft` publishes the piece even if the `TODO:` gist or placeholder body remains, and no rule catches it. | Add a warning, or a U9 failure, for a `TODO:` gist or body on a piece with `draft` unset. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| Cross-check of workedStep shape against `src/data/receipts.json` stepKey values | Matches `ideation/x#1`, `inception/x#1` and `construction/u1-skeleton/x#1` | BR2.4 fits the real export. |
| Cross-check of U4 scope, U5, U7, U8 and U9 hand-offs against `unit-of-work.md` | Consistent: U4 structure, build checks and lists; U5 step existence and approval; U9 drafts, terms and two-way links. `latest(3)` and `featured()` are exposed for U7 and U8. | The split of checks is sound. Only the rendering gap above remains. |
| Traceability of FR3.3 and FR5.1 to FR5.4 in `traceability.json` | Every ID maps to rules that exist. FR5.5 is not listed but is handled through BR2.2. | No broken references. |

### Summary

The design is implementable. The rules are mostly testable, the checks split cleanly between U4, U5 and U9, and the workedStep shape matches the real export keys. The one Major finding is that the guide parts are Markdown strings with no stated way to render them and no Markdown dependency. Seven Minor findings cover ambiguity in the heading, fence and term rules and a few missing edge cases. Fix them in the same pass before Code Generation.
