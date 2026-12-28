# Security and reliability design: u4-writing

Builds on: `nfr-requirements/security-requirements.md` (NFR2.2, NFR6.6, NFR7.3, NFR7.4, NFR8.5, NFR10.11, NFR10.12, NFR11.4, NFR13.1, NFR13.2, and its review fixes), `nfr-requirements/tech-stack-decisions.md` (TS-11 to TS-13), and `functional-design/` (BR1.1 to BR3.4, BR1.8 to BR1.12, BR2.7).

## Patterns

| Pattern | Where | Serves |
|---|---|---|
| **Two gates, one schema.** Astro's collection schema (strict Zod) is the first gate, for front-matter shape: BR1.1, BR1.2, BR1.5. The U4 loader is the second gate, for everything that needs the raw text, line numbers or other files. Both read one shared Zod object, `writingFrontMatter`, from `src/lib/writing/schema.ts`, so the shapes can't drift | NFR10.12, NFR11.4 |
| **One scanner, pure checks.** `scanLines(text)` returns each line tagged `code`, `heading(level, text)`, `setext-underline` or `prose`, with inline code spans and HTML comments marked inside prose lines. Every body rule (BR1.6, BR1.8, BR1.10 to BR1.12, BR2.1, BR2.3) reads its result, so "outside code" means the same thing in every rule | NFR13.1, NFR2.2 |
| **Collect, then fail once.** Each check returns `WritingIssue[]` and never throws. The loader runs every check on every file, then throws one `WritingError` listing every fatal issue (`<file>:<line> <field> <message>`). A thrown file-read error is caught per file and becomes a fatal issue naming that file | NFR10.12 |
| **Refuse risky text at the source.** BR1.11 (raw script, iframe and style markup) and BR1.12 (plain email, `mailto:`, `utm_`) stop the build before Astro renders anything. The skeleton's CSP and `verify:built` stay as the second line on the built pages | NFR6.6, NFR5 |
| **Placeholders are loud.** A draft gets a warning; a published `TODO:` is fatal (BR1.7, BR1.8). U9 reads `draft` from the same loader | NFR7.3 |
| **No numbers in prose.** The schema has no field for a number about this build, and U5 draws them from the export by `workedStep`. Nothing in U4 reads the receipts export | NFR13.2 |
| **No network, no shell.** `src/lib/writing/**` joins the ESLint no-network block. It reads files with `node:fs` only | NFR5 |
| **Load once per build.** `getWriting()` memoises the loader result for the build process, so warnings print once however many pages call it. Tests call the uncached `loadWriting(root)` | NFR10.11 |

## Precise contracts

1. `scanLines(text: string): ScannedLine[]` is pure. It drops a leading BOM and treats CRLF as LF.
2. `checkPiece(file, frontMatter, body, kind, terms): WritingIssue[]` is pure. `checkAll(pieces): WritingIssue[]` covers the cross-file rules BR1.3 and BR2.2.
3. `loadWriting(root): { guides, notes, issues }` throws a `WritingError` only when an issue is fatal. Warnings come back in `issues`.
4. `order(pieces)`, `guidesPage(pieces)`, `latest(pieces, n)` and `featured(pieces)` are pure and stable (BR3.1 to BR3.4).
5. `findTerms(general: ScannedLine[], terms): { term, line }[]` is pure and case-sensitive. A term doesn't match when a letter or digit touches it on either side, and the spaces in a phrase match any whitespace.

## Coverage

Each rule gets a happy-path test and at least two failing or edge cases, over `tests/fixtures/writing/`. A real-content test runs the loader on `src/content/` and asserts that there are no fatal issues and that the five starter pieces are present. The 80% line floor stands (NFR10.11).

## Review fixes (iteration 1, READY: 2 Major, 5 Minor)

- **Two schemas, and dates as written text (Major 1).** `schema.ts` exports `guideFrontMatter` and `noteFrontMatter`. Each is a strict object: a note refuses `workAnchor` and `workedStep` (BR1.1).
  - **Dates.** `date` must be written quoted, as `date: '2026-12-20'`. Both schemas take only a string matching `YYYY-MM-DD` that is a real calendar date.
  - **An unquoted date** reaches Astro as a `Date` object and is refused, with the message "write the date in quotes, 'YYYY-MM-DD'". The loader's core-schema YAML reads the same file as a string, and BR1.2's real-date check applies there, so the two readers agree. The starter files and fixtures quote their dates. A test feeds the collection schema both a quoted and an unquoted date.
- **Slug sync without `astro:content` (Major 2).** `src/lib/writing/paths.ts` exports `GUIDES_DIR`, `NOTES_DIR`, the glob pattern and `slugOf(fileName)`. Both `content.config.ts` (a glob loader `generateId` that calls `slugOf`) and the loader import them. The Vitest test checks `slugOf` and the shared constants. `getWriting()` then compares its slugs with `getCollection('guides')` and `getCollection('notes')` ids at build time, and fails on a difference, naming the slug.
- **README excluded from the glob (minor 1).** The pattern is `['*.md', '!README.md']`, matching BR1.9.
- **Contract owners (minor 2).** `checkPiece` also returns the BR2.1 and BR2.7 issues, through `split.ts`, which reports them rather than throwing. A BR1.12 hit in the front matter names the field instead of a line.
- **Pattern rows (minor 3).** Two more patterns:
  - **Human review where code can't judge.** NFR7.4 and NFR8.5 are kept by Oskari's content review before launch. `rules.md` "Content rules" lists what he checks, and U9's launch checklist prints it.
  - **Lint scope with a test.** `src/lib/writing/**/*.ts` joins the first no-network block, which also bans `node:child_process` and the `Bun` global (NFR5.10). The lint fixture test adds a `fetch` in `src/lib/writing/x.ts` and expects a refusal.
- **"All at once" scope (minor 5).** NFR10.12's "every fatal issue at once" holds inside the loader. Astro's own schema errors can stop the build first, naming one file. To keep the full list first, the `bun run check` script runs the loader before `astro build`, as `bun run writing:check` (`scripts/writing-check.ts`, which prints all issues and exits 1 on a fatal). It runs first in `bun run check`, before `astro check` (see infrastructure design), so every fatal issue is listed before Astro sees the files.
