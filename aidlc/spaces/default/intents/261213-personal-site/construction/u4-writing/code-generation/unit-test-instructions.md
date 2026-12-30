# Unit test instructions: u4-writing

Builds on: `code-generation-plan.md` (this folder), `construction/u4-writing/nfr-design/security-design.md` (precise contracts), and the skeleton's Vitest setup (`vitest.config.ts`: V8 coverage over `src/**/*.ts` and `scripts/**/*.ts`, `thresholds.lines: 80`).

## Runner

Vitest is already set up by U1, and nothing new is installed. The tests import only `src/lib/writing/*` and `scripts/writing-check.ts`, never `astro:content`. The `getCollection` comparison in `src/lib/writing/build.ts` runs only inside the Astro build.

## Commands

Unit-scoped run, without coverage, from the workspace root:

```
bunx vitest run tests/writing tests/lint-no-network.test.ts
```

Full check, including coverage and the build:

```
bun run check
```

## Test data

- `tests/fixtures/writing/ok/` and `tests/fixtures/writing/broken/` hold small Markdown files, one per case (plan Step 1).
- `tests/fixtures/writing/terms.yaml` and a bad terms file.
- The real-content test reads `src/content/` and `src/data/aidlc-terms.yaml` as they are.

No mocks are needed: the loader takes its root as a parameter, so every test points it at a fixture folder.

## What the tests must show

| Area | Happy path | Failure and edge cases (at least two) |
|---|---|---|
| Schemas | valid guide and note | unknown key; note with `workAnchor`; unquoted date; impossible date; non-https source; long gist |
| Scanner and splitter | one heading splits the body | heading in a fence ignored; zero or two headings; setext or level-3 form fatal; trailing `#`; BOM; CRLF |
| Terms | a listed term found in the general part | lower-case not matched; "Bolton" not matched; phrase across a line; terms in code, URLs and comments ignored; duplicate list fatal |
| Checks | ok fixtures give only the expected warnings | each broken fixture gives its fatal issue with file and line; parenthesis email allowed; `<script` in a fence allowed; `workedStep` without `#n` fails |
| Ordering | newest first | same-date tie order; guides before notes on the Guides page; fewer than three; input not changed |
| Loader | ok folder loads | broken folder lists every broken file in one error; missing folder; unreadable term list |
| Script | exit 0 on ok | exit 1 on broken |
| Real content | two guides, three notes, five draft warnings, no fatal | slugs equal the file names |
| Lint | existing cases still pass | `fetch` in `src/lib/writing` rejected |

The expected issues for each fixture are written in the tests, not computed by the code under test. No test may pass regardless of the code.
