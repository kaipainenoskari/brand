# Security, privacy and reliability requirements: u4-writing

Builds on: `construction/u4-writing/functional-design/functional-spec.md` (W1 to W3 and the review fixes) and `rules.md` (BR1.1 to BR3.4, BR1.8, BR1.9, BR2.7), `inception/requirements-analysis/requirements.md` (NFR2, NFR5 to NFR8, NFR10, NFR11, NFR13, C-01, C-02), and the skeleton's NFR set (NFR5.1 to NFR5.10, NFR10.1 to NFR10.9), which still applies unchanged.

No questions were needed for this step: the functional answers (Q1 to Q6) and the review fixes settle every point. Guides and notes are public text in a public repo. The risks are that a piece says something it shouldn't, that a placeholder goes live, or that a guide's teaching drifts into this framework's own words.

| ID | Requirement | Pass condition |
|---|---|---|
| NFR6.6 | No piece holds a plain email address, a location or a tracking link | A test over the guides and notes folders fails on a plain `name@domain` form (the parenthesis form is allowed), on a URL with `utm_` parameters, and on a `mailto:` link. The built-page check already fails on a plain email in any page (U2) |
| NFR7.3 | Unfinished writing can't go live silently | A draft prints one `writing:` warning per file (BR1.7). A published piece with `TODO:` stops the build (BR1.8). The U9 launch check fails on any draft |
| NFR7.4 | The content rules C-01 (public thesis parts only) and C-02 (credit the lint-rules talk) are kept | Oskari's content review before launch. Not machine-checked; `rules.md` lists them |
| NFR8.5 | Writing holds no private repository content | Pieces quote only this repo or public sources. Each source link is `https://` (BR1.5), and Oskari's review checks quotes |
| NFR13.1 | A guide's general part uses no AI-DLC term | The build warns on each term found (BR2.3), and the U9 launch check fails on any. A test feeds each term form (case, punctuation, line break inside a phrase, a match inside code that must be ignored) |
| NFR13.2 | Every number in "In this build" comes from the record | Guides contain no hand-typed numbers about this build: the U5 layout draws them from the export by `workedStep` (Q1 A). Oskari's review checks the prose. U5's proof rules check the drawn numbers |
| NFR2.2 | Guide and note pages keep the accessibility basics | The rendered body's headings sit under the page's one h1: a piece's body uses `##` and lower, never `#`. A level-1 heading in a body stops the build, naming the line (BR1.10). U5's automatic checks cover the rest |
| NFR10.12 | A writing error is reported with its place, and all at once | Every fatal issue names its file and, where it has one, its field or line. The build lists every fatal issue before stopping, not only the first (W1 step 5). Tests cover a folder with several broken files |
| NFR10.11 | The new code keeps the 80% line floor | `bun run check` passes with coverage of at least 80% lines, with tests for each BR rule plus the happy path |
| NFR11.4 | The writing format stays readable as it changes | A change to the front-matter schema updates the starter files, the fixtures and the tests in the same commit and drops no field |

## Threats considered

| Threat | Handled by |
|---|---|
| A placeholder sentence or `TODO:` goes live | BR1.7, BR1.8, U9 |
| The general part slips into this framework's terms, so the guide can't stand alone | BR2.3 warning, U9 failure (NFR13.1) |
| A hand-typed number in "In this build" drifts from the record | No numbers in the prose; U5 draws them (NFR13.2) |
| A source link points somewhere unsafe | `https://` only (BR1.5); Oskari's review |
| Raw HTML in a Markdown body adds a script or an inline style | The skeleton's CSP refuses inline scripts and styles in the built pages, and `verify:built` fails on `<script>` and `style=` (U1). The loader also stops the build on raw `<script`, `<iframe`, `<style` or `style=` in a body (BR1.11) |

## Review fixes (iteration 1, READY: 2 Major, 2 Minor)

- **IDs renumbered (Major 1).** NFR10.10 and NFR11.2 were already U3's IDs. U4's rows are now NFR10.12 (errors reported with their place, all at once) and NFR11.4 (the writing format stays readable). NFR10.11 is U4's own and is unchanged.
- **Every check now has a rule (Major 2).** These checks now sit in `functional-design/rules.md` as BR1.10 to BR1.12. Each one stops the build:
  - BR1.10: no level-1 heading in a body (NFR2.2);
  - BR1.11: no raw `<script`, `<iframe`, `<style` or `style=` in a body (the raw-HTML threat);
  - BR1.12: no plain email address, `mailto:` link or `utm_` parameter anywhere in a piece (NFR6.6).

  The NFR2.2 and threat-table wording "warns" now reads "stops the build". U4's loader enforces BR1.10, so a `#` in a guide body can't reach a page.
- **Term list without false positives (minor 2).** BR2.3 now matches terms case-sensitively, exactly as each term is written in the list. "Inception" as a proper noun matches; "the inception of the idea" doesn't. `conductor` is removed from TS-13's starting list. For a real false positive, Oskari edits the list or rephrases; U9 reads the same list, so the two always agree.
- **Traceability (minor 1).** `traceability.json` now covers NFR2, NFR6, NFR7, NFR8, NFR10, NFR11 and NFR13 with their child IDs.
