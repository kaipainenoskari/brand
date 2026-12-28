# Functional specification: u8-linkedin-checklist

Builds on: `functional-design-questions.md` (Q1 to Q8, all answered "A (recommended)"), `entities.md` and `rules.md` in this folder (their YAML blocks are the source of truth for data and rules), `inception/units-generation/unit-of-work.md` (U8), `inception/requirements-analysis/requirements.md` (FR1.2, FR8.1 to FR8.4, FR6.3, NFR6, NFR11), `inception/domain-design/components.md` and `decisions.md` (ADR-005, ADR-006, ADR-007), `inception/refined-mockups/mockups.md` ("Off-site outputs"), `ideation/rough-mockups/wireframes.md` ("LinkedIn paste checklist"), and the U7 render pattern.

## Scope

U8 builds the LinkedInChecklist component. It is a library plus two entry scripts, with three commands:

- `bun run linkedin` writes `out/linkedin.md`, the paste checklist Oskari reads.
- `bun run linkedin:check` runs inside `bun run check`. It fails when the committed checklist is out of date.
- `bun run linkedin:published` records what Oskari just pasted, in `out/linkedin-published.json`.

The Unit has no network access, no token and no LinkedIn API, because LinkedIn has none for personal profiles. It reads brand data through U2's loader and the writing through U4's loader, and writes only those two files. U9 calls the same pure render to list the LinkedIn items as "confirm by hand".

Out of scope: setting anything on LinkedIn, checking the live LinkedIn profile, the photo file itself (U2, FR6.4), and the GitHub profile (U7).

**FR8.1 refined.** FR8.1 says "the build writes a checklist". Q3 A refines that: the build is `bun run check`. Every check run, locally and in GitHub Actions on every push, proves the committed `out/linkedin.md` matches a fresh render (BR7.3). The site build on the host (`astro build`) does not write it, because the host cannot commit a file and the changes list only helps Oskari when the file is committed. A note recording this is appended under FR8 in `inception/requirements-analysis/requirements.md`.

## Workflows

### W1. Render (pure)

Input: the loaded brand data (`LoadedBrandData`, with `drafts`), the loaded writing (`LoadedWriting`), and the snapshot, which is absent, valid, or already refused as broken by the caller.

1. Build the fields in BR1.1 order: headline (BR1.2), about (BR1.3), then for each experience entry its title, company, dates and description (BR1.4, BR1.5), then featured (BR1.6).
2. Measure the four measured kinds against the limits table (BR2.1, BR2.2) and set `overLimit` (BR2.4).
3. Compare each field with the snapshot (BR4.1), then build the changes list: new and changed sections, removed entries, or "Nothing changed" (BR4.2 to BR4.4).
4. Collect the problems in BR6.1 order.
5. Write the Markdown (BR7.2, BR7.4, template below).
6. Return the RenderResult: fields, changes, manual items, markdown and problems.

Render reads no file, clock, environment variable or commit (BR1.7).

### W2. `bun run linkedin`

1. Refuse any option (BR7.5).
2. Load brand data and the writing. A loader failure prints its lines with the prefix `linkedin: ` and exits 1.
3. Read the snapshot. A missing file means absent. A broken file stops the command with exit 1 and writes nothing (BR3.3).
4. Run W1. Print each problem as `linkedin: warning: <message>`.
5. Write `out/linkedin.md`, creating `out/` if it is missing. A failed write prints `linkedin: cannot write out/linkedin.md (<reason>)` and exits 1.
6. Print the done line and exit 0. Over-limit fields and drafts never change the exit code (BR2.4).

### W3. `bun run linkedin:check` (inside `bun run check`)

Steps 1 to 4 are the same as W2. Then the command compares the committed `out/linkedin.md`, with CRLF turned into LF, against the render:

- **Missing or different:** prints the stale message and exits 1.
- **Equal:** prints the passed line with the warning count and exits 0.

The command never writes. `package.json`'s `check` runs it right after `profile:check` (BR7.3).

### W4. `bun run linkedin:published`

```mermaid
stateDiagram-v2
  [*] --> Loading
  Loading --> Stopped: loader failure or broken snapshot
  Loading --> Rendered
  Rendered --> Refused: any problem (BR5.2)
  Rendered --> Unchanged: snapshot exists and nothing changed (BR5.3)
  Rendered --> SnapshotWritten: write out/linkedin-published.json
  SnapshotWritten --> Done: re-render and write out/linkedin.md
  SnapshotWritten --> HalfDone: checklist write fails (BR5.4)
  Loading --> WriteFailed: snapshot write fails
  Stopped --> [*]
  Refused --> [*]
  Unchanged --> [*]
  Done --> [*]
  HalfDone --> [*]
  WriteFailed --> [*]
```

Text version of the diagram:

1. Refuse any option.
2. Load the sources and the snapshot, as W2 does.
3. Render. If there is any problem, print the refusal, each problem and `Nothing written.`, then exit 1 (BR5.2).
4. If a snapshot exists and nothing changed, write no snapshot and rewrite the checklist only if it differs. Print `nothing changed since <markedAt>; snapshot kept` and exit 0 (BR5.3).
5. Otherwise build the snapshot from the rendered fields, with `markedAt` set to the injected clock's local date. Write it (BR3.1, BR3.4). If the write fails, nothing is written and the command exits 1.
6. Render again with the new snapshot. The changes list now says "Nothing changed". Write `out/linkedin.md`. If that write fails, print that the snapshot was written and that Oskari should run `bun run linkedin`, then exit 1 (BR5.4).
7. Print the done line and exit 0.

Oskari's routine:

1. Change brand data.
2. Run `bun run linkedin`, read the changes list, and paste each changed section into LinkedIn.
3. Do the by-hand items.
4. Run `bun run linkedin:published`.
5. Commit the brand data change and both files.

Anything not yet pasted keeps showing as changed, so stopping halfway is safe.

### W5. Lifecycle of the snapshot

| State | How it gets there | What the checklist shows |
|---|---|---|
| Absent | never marked published | `Last marked published: never`; every section `new` (BR3.2) |
| Current | mark published just ran | `Last marked published: <date>`; `Nothing changed` (BR4.4) |
| Behind | brand data or writing changed after the last mark | the date; the changed, new and removed sections |
| Broken | hand edit or bad merge | nothing: every command stops and names the file (BR3.3); fix it with `git checkout` of the last good version |

## The checklist file

### Template

`<…>` is filled in. Everything else is fixed text. `FENCE` stands for a run of at least three backticks, one longer than the longest run inside the text (BR7.4). `<mark>` is empty, ` - new` or ` - changed` (BR4.5). `<figure>` is `<length> / <limit>`, followed by ` OVER LIMIT by <N>` when the field is over (BR2.3, BR2.4).

```text
<!-- Generated from brand data by bun run linkedin. Edits here are overwritten. -->

# LinkedIn update

Built from brand data by bun run linkedin. Last marked published: <markedAt | never>

## What changed since the last publish

- <section>: <new | changed | changed (<parts>)>
- Experience: <company>: removed - delete it on LinkedIn by hand
  (or the single line: Nothing changed)

## Fields

### [ ] Headline   <figure><mark>

FENCE
<identity line>
FENCE

### [ ] About   <figure><mark>

FENCE
<long bio>

<at Smartly>
FENCE

### [ ] Experience: <organisation>   description <figure> · title <figure><mark>

Title:

FENCE
<role, or currentRole for the current position>
FENCE

Company:

FENCE
<organisation>
FENCE

Dates:

FENCE
<start> – <end | present>
FENCE

Description:

FENCE
<summary>
FENCE

... one section per experience entry, in brand data order (the About page order)

### [ ] Featured<mark>

1. Site
2. <featured piece title>

FENCE
<site URL>
<piece URL>
FENCE

## By hand

- [ ] Photo
- [ ] Banner
- [ ] GitHub pinned repositories
- [ ] Contact info: email in LinkedIn's own field, never in About
```

### Example rendered from today's brand data

Today's `src/data/brand.yaml` has these properties:

- Every text field is a `TODO:` draft.
- Every date is the `1900-01` placeholder.
- The site address is a draft.
- No snapshot exists.
- No piece of writing is marked `featured`.

Figures were counted with the BR2.2 rule.

````text
<!-- Generated from brand data by bun run linkedin. Edits here are overwritten. -->

# LinkedIn update

Built from brand data by bun run linkedin. Last marked published: never

## What changed since the last publish

- Headline: new
- About: new
- Experience: Smartly: new
- Experience: Bonwal Oy: new
- Experience: Aalto: new
- Experience: Software Project 3: new
- Featured: new

## Fields

### [ ] Headline   105 / 220 - new

```
TODO: Applied-AI engineer who takes ownership and builds trust, on his way to scaling that to team level.
```

### [ ] About   114 / 2,600 - new

```
TODO: long bio, plain text, blank lines between paragraphs

TODO: At Smartly, own practice and lessons only (C-04)
```

### [ ] Experience: Smartly   description 55 / 2,000 · title 18 / 100 - new

Title:

```
TODO: current role
```

Company:

```
Smartly
```

Dates:

```
1900-01 – present
```

Description:

```
TODO: dates; one-line summary, own practice only (C-04)
```

### [ ] Experience: Bonwal Oy   description 29 / 2,000 · title 16 / 100 - new

(Title "TODO: role title", Company "Bonwal Oy", Dates "1900-01 – 1900-01", Description "TODO: dates; one-line summary", each in its own fence as above.)

### [ ] Experience: Aalto   description 29 / 2,000 · title 16 / 100 - new

(Title "Course assistant", Company "Aalto", Dates "1900-01 – 1900-01", Description "TODO: dates; one-line summary".)

### [ ] Experience: Software Project 3   description 79 / 2,000 · title 12 / 100 - new

(Title "Scrum Master", Company "Software Project 3", Dates "1900-01 – 1900-01", Description "TODO: dates; one-line summary of the Scrum Master role, no client detail (C-03)".)

### [ ] Featured - new

1. Site

```
TODO: site URL once the domain is chosen
```

## By hand

- [ ] Photo
- [ ] Banner
- [ ] GitHub pinned repositories
- [ ] Contact info: email in LinkedIn's own field, never in About
````

The real file writes every experience section in full. The bracketed lines above only shorten this example.

Once Oskari replaces the drafts, the Smartly section's Title fence reads `Software Engineer`, which is `profile.currentRole` and equal to the entry's `role` (BR1.5, R-01 A). Its heading then reads `title 17 / 100`. The headline above is today's draft `identityLine`, copied as it stands in `brand.yaml`. Oskari has said he is a software engineer, not an applied-AI engineer, so that draft is due to be rewritten when he fills in brand data (hand-off to U2 content and the U9 content review). U8 renders whatever the file holds.

Warnings printed by `bun run linkedin` for today's data, in BR6.1 order:

```text
linkedin: warning: brand data profile.identityLine is a draft
linkedin: warning: brand data profile.currentRole is a draft
linkedin: warning: brand data profile.longBio is a draft
linkedin: warning: brand data profile.atSmartly is a draft
linkedin: warning: brand data profile.links.site is a draft
linkedin: warning: brand data experience.0.role is a draft
linkedin: warning: brand data experience.0.start is a draft
linkedin: warning: brand data experience.0.summary is a draft
linkedin: warning: brand data experience.1.role is a draft
linkedin: warning: brand data experience.1.start is a draft
linkedin: warning: brand data experience.1.end is a draft
linkedin: warning: brand data experience.1.summary is a draft
linkedin: warning: brand data experience.2.start is a draft
linkedin: warning: brand data experience.2.end is a draft
linkedin: warning: brand data experience.2.summary is a draft
linkedin: warning: brand data experience.3.start is a draft
linkedin: warning: brand data experience.3.end is a draft
linkedin: warning: brand data experience.3.summary is a draft
linkedin: warning: experience Smartly: title "TODO: current role" (profile.currentRole) differs from its role "TODO: role title" on the About page
linkedin: wrote out/linkedin.md (19 warning(s))
```

`bun run linkedin:published` refuses today with the same 19 problems. The draft list follows the key order that U2's `findDrafts` walks, which is the order of `brand.yaml`.

### The snapshot file

```json
{
  "version": 1,
  "markedAt": "2027-01-15",
  "fields": {
    "about": "<long bio>\n\n<at Smartly>",
    "experience/smartly/company": "Smartly",
    "experience/smartly/dates": "2025-02 – present",
    "experience/smartly/description": "<summary>",
    "experience/smartly/title": "<current role>",
    "featured": "https://<site>\nhttps://<site>/guides/<slug>/",
    "headline": "<identity line>"
  }
}
```

The values above are placeholders. In the real file every value is the exact rendered text, and the file holds one group of four keys per experience entry.

## Messages

Every message the Unit prints. `<…>` is filled in. All fixed text lives in `src/lib/linkedin/copy.ts`, as U7 keeps its text in `src/lib/github/copy.ts`.

| When | Message |
|---|---|
| Problem: used draft | `brand data <path> is a draft` |
| Problem: site address | `brand data profile.links.site must be the site's address only, like https://example.test (found <value>)` |
| Problem: featured draft piece | `<file> is marked featured but is a draft` |
| Problem: over limit | `<section> <part> is over LinkedIn's limit: <length> / <limit> (OVER LIMIT by <N>)` |
| Problem: role mismatch | `experience <organisation>: title "<currentRole>" (profile.currentRole) differs from its role "<role>" on the About page` |
| Problem: no current position | `profile.currentRole has no current position: every experience entry has an end date` |
| Warning line | `linkedin: warning: <problem>` |
| Render done | `linkedin: wrote out/linkedin.md (<n> warning(s))` |
| Check stale | `linkedin: out/linkedin.md is out of date; run bun run linkedin and commit it` |
| Check passed | `linkedin:check: out/linkedin.md is up to date (<n> warning(s))` |
| Loader failure | `linkedin: <loader message>` |
| Broken snapshot | `linkedin: out/linkedin-published.json cannot be used: <reason>. Restore it from git; nothing was written.` |
| Refused | `linkedin: refusing to mark published: <n> problem(s)`, each problem line, then `Nothing written.` |
| Nothing changed | `linkedin: nothing changed since <markedAt>; snapshot kept` |
| Marked | `linkedin: marked published on <markedAt> (<n> field(s)); commit out/linkedin-published.json and out/linkedin.md together` |
| Snapshot write failed | `linkedin: cannot write out/linkedin-published.json (<reason>). Nothing written.` |
| Checklist write failed after snapshot | `linkedin: snapshot written, but cannot write out/linkedin.md (<reason>). Run bun run linkedin before you commit.` |
| Checklist write failed (W2) | `linkedin: cannot write out/linkedin.md (<reason>)` |
| Unknown option | `linkedin: unknown option <option>` |

The broken-snapshot reasons are: `cannot read (<code>)`, `not valid JSON`, `version must be 1 (found <v>)`, `markedAt must be a date YYYY-MM-DD`, `unknown key <key>`, `fields.<key> must be text`, and `unknown field key <key>`.

## Module layout (proposal for Code Generation)

| Module | Holds | Pure |
|---|---|---|
| `src/lib/linkedin/limits.ts` | the `LIMITS` table with `checked` notes (BR2.1), `measure(text)` (BR2.2), `figure(length, limit)` (BR2.3, BR2.4) | yes |
| `src/lib/linkedin/fields.ts` | `buildFields(brand, writing): ChecklistField[]` without change marks (BR1.1 to BR1.6) | yes |
| `src/lib/linkedin/snapshot.ts` | `parseSnapshot(text): Snapshot \| BrokenSnapshot` (BR3.3), `snapshotJson(fields, markedAt)` (BR3.1, BR3.4), the fieldKey patterns | yes |
| `src/lib/linkedin/changes.ts` | `compare(fields, snapshot)`: field marks and the Change list (BR4.1 to BR4.4) | yes |
| `src/lib/linkedin/problems.ts` | `findProblems(brand, writing, fields)` (BR6.1, BR1.5, BR2.4) | yes |
| `src/lib/linkedin/markdown.ts` | `renderChecklist(...)`: the template, fences, escaping (BR7.2, BR7.4, BR4.5, BR6.2) | yes |
| `src/lib/linkedin/render.ts` | `render(brand, writing, snapshot): RenderResult`; `isStale(result, committed)` | yes |
| `src/lib/linkedin/copy.ts` | every fixed message and the ManualItem list | yes |
| `scripts/linkedin/sources.ts` | loads brand data (U2) and the writing (U4) unchanged, and reads the snapshot file (absent on `ENOENT`, otherwise parsed) | no (files) |
| `scripts/linkedin/render.ts` | `bun run linkedin` and `bun run linkedin:check` (`--check`), with injectable output and file ports as in `scripts/github/render.ts` | no (files) |
| `scripts/linkedin/published.ts` | `bun run linkedin:published`, with injectable clock, output and file ports | no (files, clock) |

**Shared helpers.** U8 reuses the following existing code:

- `pieceHref` and `featured()` from `src/lib/writing/` (U4).
- `findDrafts` output (`brand.drafts`) and `DRAFT_PREFIX` from `src/lib/brand/` (U2).
- `siteBase`, `oneLine` and `escapeText` from U7's `src/lib/github/markdown.ts`.

To keep LinkedInChecklist from depending on GitHubProfile (ADR-005 names this cost), Code Generation moves those three helpers to a neutral `src/lib/text/markdown.ts`. `src/lib/github/markdown.ts` re-exports them, so U7's callers (`readme.ts`, `problems.ts`, `report.ts`) and their tests stay as they are. The design steps below must land in the same Bolt, so `bun run check` stays green:

1. **Move the helpers.** `src/lib/text/markdown.ts` holds `siteBase`, `oneLine` and `escapeText`, and imports only `../brand/schema.ts` (for `DRAFT_PREFIX`). Only the `siteBase`, `oneLine` and `escapeText` cases of `tests/github/markdown.test.ts` move to `tests/text/markdown.test.ts`; the `escapeLineStart` and `encodeTarget` cases stay, because those helpers stay in `src/lib/github/markdown.ts`, and U7's tests keep passing through the re-export.
2. **Widen U7's import fence.** In `eslint.config.ts`, the `src/lib/github/**` block's first pattern also allows `../text/<file>.ts`. Its message becomes "src/lib/github imports only its own files, src/lib/brand, src/lib/writing and src/lib/text."
3. **Add a `src/lib/text/**` lint block.** It allows only its own files and value imports from `../brand/schema.ts`, and uses the same purity bans as `src/lib/github`: `githubLibraryGlobals` (fetch, WebSocket, XMLHttpRequest, process, Bun, Date, performance, globalThis and the rest of that list), no `import.meta` and no dynamic import.
4. **Add a `src/lib/linkedin/**` lint block** (BR1.7, BR7.1):
   - It may import its own files, `../brand/` and `../writing/` (values only from schema, order, paths, types and drafts; anything as a type) and `../text/`.
   - It never imports `src/lib/github`, `src/lib/site` or `src/lib/receipts`.
   - It uses the same purity bans as `src/lib/github`: the `githubLibraryGlobals` list, no `import.meta` and no dynamic import.
5. **Add a `scripts/linkedin/**` lint block.** It bans every network module (`networkModules`) and `child_process`, the globals `fetch`, `WebSocket`, `XMLHttpRequest` and `Bun`, and imports of `scripts/github/**` and `src/lib/github/**`. File access goes through `node:fs/promises`, as `scripts/github/render.ts` does.
6. **Add coverage floors.** `vitest.config.ts` thresholds gain `'src/lib/linkedin/**': { lines: 80 }`, `'scripts/linkedin/**': { lines: 80 }` and `'src/lib/text/**': { lines: 80 }`, next to the two U7 entries. The U7 entries stay unchanged.

`package.json` gains three scripts:

- `"linkedin": "bun scripts/linkedin/render.ts"`
- `"linkedin:check": "bun scripts/linkedin/render.ts --check"`
- `"linkedin:published": "bun scripts/linkedin/published.ts"`

`check` gains `bun run linkedin:check` after `bun run profile:check`. The ESLint import restriction from BR7.1 covers `src/lib/linkedin/` and `scripts/linkedin/`.

Taken together, BR1.7's purity is enforced by lint as well as by tests. Everything here can be tested without a network. Clock and files are injected, as U7's render script does. Coverage: the 80% line floor applies to `src/lib/linkedin/` and `scripts/linkedin/` (team Testing Posture).

## Entity relationships (derived from `entities.md`)

```mermaid
erDiagram
  RenderResult ||--|{ ChecklistField : "has"
  RenderResult ||--o{ Change : "lists"
  RenderResult ||--|{ ManualItem : "lists"
  RenderResult ||--o{ ChecklistProblem : "raises"
  ChecklistField }o--o| FieldLimit : "measured against"
  PublishSnapshot ||--o{ ChecklistField : "compared by fieldKey"
```

Text version: one render has many fields, changes, by-hand items and problems. Each measured field has one limit. The snapshot is compared with the fields key by key.

## Rules summary (derived from `rules.md`)

| Group | Rules | In short |
|---|---|---|
| Field sources | BR1.1 to BR1.7 | Headline from identityLine; About from longBio and atSmartly; experience from the entries, with currentRole as the current position's title; Featured is the site plus featured writing; pure render |
| Limits | BR2.1 to BR2.4 | 220 / 2,600 / 100 / 2,000, counted in code points; OVER LIMIT by N; text never cut; warning only |
| Snapshot | BR3.1 to BR3.5 | `out/linkedin-published.json`, version 1, sorted keys; absent means never; broken stops |
| Changes | BR4.1 to BR4.5 | Exact text by key; one line per section; parts named; removed entries; Nothing changed |
| Mark published | BR5.1 to BR5.4 | Refuses on any problem; nothing changed writes nothing; snapshot first |
| Problems and privacy | BR6.1 to BR6.3 | Used drafts only; four by-hand items; no email, location or phone |
| Commands | BR7.1 to BR7.5 | `linkedin`, `linkedin:check` in `check`, no commit hash, safe fences |

## Edge cases

| Case | Behaviour |
|---|---|
| No snapshot (first run) | `never`, every section new (BR3.2) |
| Snapshot broken by a hand edit or merge conflict markers | Every command stops and names the file (BR3.3) |
| Two experience entries share an organisation | Headings repeat the organisation. Keys use the unique entry id, so changes stay correct. The changes line names the organisation, and the order tells them apart |
| Experience entry id renamed | The old id shows as removed and the new one as new. Oskari edits the one LinkedIn entry |
| No entry is ongoing | Every title is its role; role-mismatch problem (BR1.5) |
| Several ongoing entries | Only the first in file order takes currentRole |
| Field exactly at its limit | Not flagged (BR2.4) |
| Text with emoji or accented letters | Counted in code points (BR2.2). LinkedIn may count differently: confirmed by hand with the limits (see open questions) |
| Text with a run of backticks | Longer fence (BR7.4) |
| CRLF in the committed checklist (Windows checkout) | Normalised before comparing (BR7.3) |
| Site address is a draft | Featured shows the draft and paths; warning; mark published refuses |
| A featured piece is a draft | Listed, piece-draft problem; mark published refuses |
| No piece is featured | Featured is the site line only |
| Mark published with nothing changed | No write; date kept (BR5.3) |
| Snapshot written, checklist write fails | Message says so; `linkedin:check` fails until `bun run linkedin` runs (BR5.4) |
| Oskari pastes only some sections, then stops | He does not mark published, so the rest keep showing as changed |
| An experience entry is deleted from brand data | Listed as "removed - delete it on LinkedIn by hand" (BR4.3) on every render until mark published. Only then does its four-key group leave `out/linkedin-published.json`, because the snapshot now records what was pasted. This is the one place a field leaves a committed file, and it is always listed as removed first, so nothing is dropped silently (NFR11, BR3.5) |
| A company name from the snapshot holds Markdown or a line break | Made one line and escaped before it is written (BR4.3, BR7.4) |
| LinkedIn changes a limit | One-line change in `limits.ts` plus its note; the checklist is re-rendered in the same commit |

## Requirement coverage

| Requirement | Covered by |
|---|---|
| FR1.2 (checklist side) | BR1.2, BR1.3, BR1.4, BR1.5 (changing currentRole changes the checklist and its changes list), BR7.3 (a stale checklist fails `bun run check`) |
| FR8.1 | BR1.1 to BR1.7, BR2.1 to BR2.3, BR7.1 to BR7.5 (the build is the check command, Q3 A) |
| FR8.2 | BR2.4, BR5.2 |
| FR8.3 | BR1.5, BR4.1 to BR4.5, BR6.2 |
| FR8.4 | BR3.1 to BR3.3, BR4.4, BR5.1 to BR5.4 |
| FR6.3, NFR6 (email form, no location) | BR6.3 |
| NFR11 (data readability) | BR3.3, BR3.4, BR3.5 |

## Hand-offs

- **U9 (consistency check):**
  - Calls `render()` and prints each Fields section and each by-hand item as "confirm by hand".
  - Adds one by-hand item: "Confirm the four limits in LinkedIn's profile editor and update the notes in `src/lib/linkedin/limits.ts`" (BR2.1).
  - Runs `linkedin:check` as part of its fresh build.
- **U2:** none. No new brand data field (Q1 A).
- **U7:** `siteBase`, `oneLine` and `escapeText` move to `src/lib/text/markdown.ts` and are re-exported from `src/lib/github/markdown.ts`. The `src/lib/github` import fence allows `../text/` (steps 1 and 2 under Module layout). U7's behaviour is unchanged and its tests stay green.
- **U7 and brand data, on currentRole (R-01 A):** `profile.currentRole` is a bare job title. Oskari's is "Software Engineer". U7's README "Now" block shows the same bare title as its first paragraph (u7 BR1.5). U7's test fixture value "Engineer at Example Oy" is a fixture only and needs no change, because U7 renders whatever text it is given. The real value in `src/data/brand.yaml` must be a bare title equal to the ongoing Smartly entry's `role`. U8 does not edit `brand.yaml`: Oskari fills in both values when he replaces the drafts.
- **U9:** the content review also checks that `profile.currentRole` is a bare job title equal to the ongoing entry's role, and the same text the README "Now" block shows.
- **Build and Test:** golden-file fixtures for the template, and the FR8.2, FR8.3 and FR8.4 pass tests named in BR2.4, BR1.5, BR3.2 and BR4.4.

## Sources

- `functional-design-questions.md` in this folder: Q1 to Q8, all answered "A (recommended)" by Oskari.
- `inception/units-generation/unit-of-work.md`, U8 section, and `unit-of-work-story-map.md` rows FR1.2 and FR8.1 to FR8.4.
- `inception/requirements-analysis/requirements.md`: FR1.2, FR6.3, FR8.1 to FR8.4, NFR6, NFR11, and the constraint "LinkedIn has no API for personal profiles".
- `inception/domain-design/components.md`: LinkedInChecklist, ChecklistField, PublishSnapshot, ManualItem, "LinkedIn field limits", run order; `decisions.md`: ADR-005, ADR-006, ADR-007.
- `inception/refined-mockups/mockups.md` "Off-site outputs"; `ideation/rough-mockups/wireframes.md` "LinkedIn paste checklist".
- Code: `src/lib/brand/schema.ts`, `load.ts`, `drafts.ts`; `src/lib/writing/order.ts`, `paths.ts`, `schema.ts`; `src/lib/site/views/profile.ts` (`experienceRows`, the About order); `src/lib/github/render.ts`, `markdown.ts`, `copy.ts`, `problems.ts`; `scripts/github/render.ts`, `sources.ts`; `src/data/brand.yaml`; `src/content/guides/`, `src/content/notes/`; `package.json`; `.prettierignore` (`out` is already ignored).
- LinkedIn limits: third-party lists only (a late-2025 LinkedIn post listing headline 220, About 2,600 and experience description 2,000; older LinkedIn articles giving 120 for the headline). LinkedIn's own help pages could not be read. The experience title limit of 100 is from general knowledge, not a source.
- Memory: `team.md` (Testing Posture: 80% line floor, one check command; Deployment: the brand data file and committed exports stay readable), `project.md` Forbidden (never commit a secret: U8 has none).

## Assumptions & Open Questions

- **Open question: the limits must be confirmed in LinkedIn's editor.** The four numbers are unverified (BR2.1). Before launch, Oskari types into LinkedIn's profile editor to confirm each limit, and also checks whether LinkedIn counts an emoji as one character or two. He then updates the `checked` notes, or a number. This is a U9 by-hand item (Hand-offs). Until then, a field close to a limit may pass here and still be refused by LinkedIn, or the other way round.
- **Settled: `currentRole` is a bare job title** (review finding R-01, Oskari chose option A, message e47f26b9). Oskari's title is "Software Engineer". BR1.5 uses `profile.currentRole` as the current position's LinkedIn title and requires it to equal that entry's `role`. A mismatch is a problem, and mark published refuses on it. This keeps FR1.2's pass example ("changing the current role updates the LinkedIn checklist") and FR8.3's ("after a change to the role, the checklist names that change") true without a new brand field (Q1 A). Changing the title means editing `currentRole` and the entry's `role` together. Until both match, the checklist and the warning show the change and mark published refuses.
- **Refinement of Q4 A: four keys per experience entry.** Q4 A named one snapshot key per entry, `experience/<entry id>`. The design stores four keys per entry: `experience/<id>/title`, `/company`, `/dates` and `/description`. Q6 A needs the changes list to name which part changed ("changed (title, description)"), and one key per part gives that with a plain text compare. The file stays a flat map of text by key (BR3.1).
- **Assumption: the dates field is shown but not measured.** LinkedIn takes dates from month and year pickers, so the dates field is for checking, not for pasting. It is still a field, so a date change shows up in the changes list.
- **Assumption: education and projects are not in the checklist.** FR8.1 names headline, About, experience and Featured only. Education changes rarely and is set by hand. Adding it later is a new field group, with no change to the snapshot format beyond new keys.
- **Assumption: markedAt is the local date on Oskari's computer.** The commit that writes the snapshot carries the exact time.

## Review fixes (iteration 1, NOT-READY: 2 Major, 4 Minor)

| # | Severity | Finding | Fix |
|---|---|---|---|
| R-01 | Major | BR1.5's equality rule assumed `currentRole` is a bare title, while U7 treats it as free text | Oskari chose option A (message e47f26b9): `profile.currentRole` is a bare job title, and his is "Software Engineer". BR1.5 now says so as a binding line, uses "Software Engineer" in its test, and keeps the mismatch blocking mark published. Entities, Assumptions (now "Settled") and Hand-offs (U7 "Now" shows the same bare title; U7's fixture is a fixture only; U9 and brand data must use a bare title equal to the ongoing entry's role) are updated. `src/data/brand.yaml` is not edited. |
| R-02 | Major | Moving the helpers to `src/lib/text` breaks U7's import lint; there was no lint block or coverage floor for the new folders | Module layout now has six design steps for Code Generation: move `siteBase`, `oneLine` and `escapeText` with their tests and re-export them; allow `../text/` in the `src/lib/github` fence; add lint blocks for `src/lib/text`, `src/lib/linkedin` (with the `src/lib/github` purity globals and syntax bans) and `scripts/linkedin` (network, process and GitHub import bans); add 80% line floors for `src/lib/linkedin/**`, `scripts/linkedin/**` and `src/lib/text/**`. U7's tests stay green through the re-export. |
| R-03 | Minor | BR1.7's test would fail on legitimate years and on hex-like words | The current-year and hex-run clauses are dropped. The test now checks that the three header lines are the fixed text with only markedAt filled in, and keeps the two-clock byte-identity test. |
| R-04 | Minor | Snapshot company text and organisations were not made one line and escaped | BR4.3 and BR7.4 now pass every organisation in headings and changes lines, and the removed line's snapshot company text, through `oneLine` and `escapeText`. Both rules gain a test with `[`, `*` and a line break. |
| R-05 | Minor | The four-keys-per-entry refinement of Q4 A was recorded only in the diary | Stated in Assumptions & Open Questions and in `entities.md` (ChecklistField constraints). |
| R-06 | Minor | Removed entries leaving the snapshot at mark published was not tied to NFR11 | New edge-case row: removed entries leave the snapshot only at mark published, after being listed as removed on every render before it. |

## Review fixes (iteration 2, READY: 0 Major, 2 Minor)

| # | Severity | Finding | Fix |
|---|---|---|---|
| 1 | Minor | BR7.2 still pointed at the removed hex test | BR7.2 now points at BR1.7's fixed three-header-lines test. |
| 2 | Minor | Module layout step 1 did not say which tests move | Only the `siteBase`, `oneLine` and `escapeText` cases move to `tests/text/markdown.test.ts`; the `escapeLineStart` and `encodeTarget` cases stay with their helpers in `src/lib/github/markdown.ts`. |
