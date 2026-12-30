# Functional spec: u4-writing (guides and notes)

Builds on: `entities.md` and `rules.md` (this folder; their YAML blocks are the source of truth), `functional-design-questions.md` (Q1-Q6, all A, message 114bb9da), `inception/units-generation/unit-of-work.md` (U4), `inception/requirements-analysis/requirements.md` (FR3.3, FR5.1 to FR5.4, NFR13), `inception/domain-design/components.md` (Writing; ADR-004, ADR-009).

No user stories exist for this work; the requirements above stand in for them.

## Scope

U4 builds the structure for guides and notes, and checks them. It doesn't write their prose: Oskari writes the two guides and three notes (FR5.1). U4 also doesn't draw anything. U5 draws the pages, the guide layout and the "In this build" numbers from the receipts export, and it checks that the worked step is approved. U9 runs the launch checks. U4 provides:
- the content folders and front-matter schema for guides and notes;
- a loader that reads every piece, applies BR1.x and BR2.x, and returns the pieces plus a list of `WritingIssue`;
- the guide splitter (general part and "In this build" part, BR2.1);
- the term list and the term finder (BR2.3, BR2.6);
- the ordering functions: all, Guides page, latest three and featured (BR3.1 to BR3.4);
- five starter files, one per launch piece. Each has `draft: true`, the topic title from FR5.1, a `TODO:` gist and placeholder body text, so the pages and checks have something real to run on (Q3 A).

## Workflows

### W1. Load writing (every build, and the tests)

1. Read the term list file. If it fails BR2.6, stop.
2. List the guide files and the note files. A file of another type in those folders is skipped with a warning.
3. For each file:
   - read the front matter and body, and apply BR1.1 to BR1.6;
   - for a guide, split the body at its heading (BR2.1) and apply BR2.2, BR2.4 and BR2.5;
   - then apply BR1.7 (draft warning) and, for a guide, BR2.3 (terms in the general part).
4. Check slugs across all files (BR1.3) and `workAnchor` across guides (BR2.2).
5. If any issue is fatal, stop the build. The message lists every fatal issue, each naming its file and field, not only the first.
6. Otherwise print each warning as one `writing:` line and return the pieces.

The loader is pure apart from reading files, so the tests run it on a fixture folder.

### W2. Lists the site and profiles use

- `allWriting()`: every piece by BR3.1.
- `guidesPage()`: by BR3.2.
- `latest(3)`: by BR3.3, for the homepage (FR3.3) and the GitHub profile (U7).
- `featured()`: by BR3.4, for the LinkedIn checklist (U8).

Drafts are included in every list (Q3 A), and U9 blocks launch while any remain.

### W3. Draft lifecycle (a piece's states)

```mermaid
stateDiagram-v2
  [*] --> Draft: starter file, draft true
  Draft --> Draft: Oskari edits prose (build warns)
  Draft --> Published: Oskari removes draft
  Published --> Published: edits
  Published --> Draft: draft set again
```

Text version: every launch piece starts as a draft. While it is a draft the build warns, and the launch check fails. Removing the flag publishes it. There is no other state.

## Entity relationships (derived from `entities.md`)

```mermaid
erDiagram
  GUIDE ||--o{ SOURCE : lists
  NOTE ||--o{ SOURCE : lists
  TERMLIST ||--o{ GUIDE : "checks general part of"
  GUIDE }o--o| EXPORT_STEP : "workedStep (checked by U5)"
```

Text version: guides and notes each list zero or more sources. The term list checks the general part of every guide. A guide may name one export step, which U5 resolves.

## Rules summary (derived from `rules.md`)

- **Stops the build:** bad or unknown front matter, a missing title, date or gist, a bad slug, a non-https source, an empty body, a wrong count of `## In this build` headings, a bad or repeated `workAnchor`, a badly shaped `workedStep`, the `#loop` guide without a worked step, and a bad term list.
- **Warns:** no sources, a draft, and an AI-DLC term in a general part. U9 turns the last two into failures.
- **Order:** newest first, then guides before notes, then title.

## Edge cases

- **Both guides on the same date as a note:** the guides list first (BR3.1).
- **Fewer than three pieces:** `latest(3)` returns what there is.
- **The heading inside a fenced code block:** it doesn't count (BR2.1). It is matched only as a real heading line outside fences, so a guide can show the heading as an example.
- **A term inside a code block or link URL in the general part:** it isn't matched (BR2.3). Terms in link text are matched.
- **CRLF files:** they read the same as LF.
- **A note with `workAnchor` or `workedStep`:** refused as an unknown key (BR1.1).

## Hand-offs

- **U5:** `workAnchor` and `workedStep`. U5 checks that the step exists in the export and has a recorded approval, and draws the numbers (FR5.4). U5 also draws the general part, the "In this build" part, the source list and the draft-free pages.
- **U7, U8:** `latest(3)` and `featured()`.
- **U9:** fails on drafts and on AI-DLC terms (BR1.7, BR2.3), and checks the two-way links (FR5.5).

## Review fixes (iteration 1, READY: 1 Major, 7 Minor)

- **Rendering, and who owns it (Major).** Rendering uses Astro's built-in Markdown for content collections. U4 defines a `guides` collection and a `notes` collection with the glob loader and a Zod schema mirroring `entities.md`, in Astro's content config. There is no new dependency and no MDX (Q1 A). The whole body is rendered once by Astro's `render(entry)`, so the general part and the "In this build" part are never rendered separately. The `## In this build` heading gets the id `in-this-build`. U5's guide layout draws the rendered body and then, right after it, the export numbers for `workedStep` and the link to `workAnchor`. "In this build" is the last section of a guide, so the numbers follow its prose.

  The `general` and `inThisBuild` strings in `entities.md` are therefore check inputs only: the BR2.7 scanner makes them for BR2.1 and BR2.3, and nothing renders them. The loader (W1) runs the BR rules over the raw files with that one scanner. The collection schema refuses what it can (BR1.1, BR1.2, BR1.5), and the loader reports the rest with file and line.
- **File discovery** is now rule BR1.9. The heading and fence edge cases are rule BR2.7, and published placeholders are rule BR1.8.
- **Starter Loops guide.** It sets `workedStep: inception/units-generation#1`. That step's loop exits `approved`, with a gate approval by Oskari in today's export. Oskari can change it when he writes the guide, and U5 checks it on every build.
