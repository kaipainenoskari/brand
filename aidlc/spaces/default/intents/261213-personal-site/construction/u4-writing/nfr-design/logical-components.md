# Logical components: u4-writing

Builds on: `security-design.md` (this folder), `nfr-requirements/tech-stack-decisions.md` (TS-11 to TS-13), `functional-design/functional-spec.md` (W1 to W3 and the review fixes).

| Component | File | Role | Runs in |
|---|---|---|---|
| Collections | `src/content.config.ts` | `guides` and `notes` with the glob loader and the shared schema (TS-11) | build |
| Front-matter schema | `src/lib/writing/schema.ts` | `writingFrontMatter` for Guide and Note, strict | build, tests |
| Line scanner | `src/lib/writing/scan.ts` | BR2.7 | build, tests, U9 |
| Guide splitter | `src/lib/writing/split.ts` | BR2.1, giving `general` and `inThisBuild` lines | build, tests, U9 |
| Term list and finder | `src/lib/writing/terms.ts`, `src/data/aidlc-terms.yaml` | BR2.3, BR2.6 (TS-13) | build, tests, U9 |
| Checks | `src/lib/writing/check.ts` | BR1.3, BR1.6 to BR1.12, BR2.2, BR2.4, BR2.5 | build, tests |
| Loader | `src/lib/writing/load.ts` | W1: discover (BR1.9), parse, check, collect, fail once; `getWriting()` memoised | build, tests, U9 |
| Ordering | `src/lib/writing/order.ts` | BR3.1 to BR3.4 | build, U7, U8 |
| Starter content | `src/content/guides/agent-graphs.md`, `loops.md`; `src/content/notes/*.md` (three) | five `draft: true` pieces with the FR5.1 topics; the Loops guide has `workedStep: inception/units-generation#1` | build |
| Build hook | `src/pages/index.astro` | calls `getWriting()` once so every build checks the writing, before U5 adds the pages that show it | build |

## Data flow

```mermaid
flowchart LR
  MD["src/content/guides and notes (.md)"] --> COL["Astro collections + schema"]
  MD --> LD["writing loader"]
  TL["aidlc-terms.yaml"] --> LD
  LD --> SC["line scanner"]
  SC --> CK["checks"]
  CK --> ISS["issues: warnings printed, fatals stop"]
  LD --> ORD["ordering"]
  COL --> U5["U5 pages: render(entry)"]
  ORD --> U5
  ORD --> U7U8["U7 profile, U8 checklist"]
  LD --> U9["U9 launch check"]
```

Text version: the Markdown files feed two readers. Astro's collections check the front-matter shape and later render the pages (U5). The U4 loader reads the same files and the term list, scans them line by line, and runs every check. It prints warnings, stops the build on fatals, and hands ordered lists to U5, U7 and U8. U9 calls the same loader.

## Failure handling

| Where | Failure | Handling |
|---|---|---|
| Build | front-matter shape | Astro stops, naming the file and field |
| Build | any fatal BR rule | one `WritingError` listing every fatal issue with file and line |
| Build | draft, no sources, AI-DLC term, skipped file | one `writing:` line each, and the build carries on |
| Build | unreadable file or term list | fatal issue naming the file |
| Check | slugs of the loader and the collections differ | a test fails |

## Review fixes (iteration 1)

| Component | File | Role | Runs in |
|---|---|---|---|
| Shared paths | `src/lib/writing/paths.ts` | the folders, the glob with `!README.md`, and `slugOf`, imported by the collections and the loader | build, tests |
| Front-matter schemas | `src/lib/writing/schema.ts` | `guideFrontMatter` and `noteFrontMatter`, strict, with quoted string dates (replaces the single `writingFrontMatter`) | build, tests |
| Writing check script | `scripts/writing-check.ts` | runs `loadWriting`, prints every issue, exits 1 on a fatal; added to `bun run check` before `astro build` | check |
| Lint scope | `eslint.config.ts` | `src/lib/writing/**/*.ts` and `scripts/writing-check.ts` join the no-network block, with a lint fixture test | check |
