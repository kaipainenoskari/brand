# Functional spec: u1-skeleton (walking skeleton)

Builds on: `inception/units-generation/unit-of-work.md` (U1), `inception/units-generation/unit-of-work-story-map.md` (U1 rows: FR1.1, FR2.1, FR2.2, FR3.1, NFR5, NFR10), `inception/requirements-analysis/requirements.md`, `inception/domain-design/components.md` (BrandData, Receipts, Site) and `decisions.md` (ADR-001, ADR-002, ADR-006), answers in `functional-design-questions.md` (Q1-Q5 all A).

U1 is a `ui` Unit: it writes no `entities.md` or `rules.md`. This file is self-contained and is the source of truth for the skeleton's workflows; the page structure is in `frontend-components.md`. Each piece is the first real version of code that Units 2, 3 and 5 grow, not a throwaway.

## What the skeleton proves

The walking skeleton is the thinnest version of the site that runs end to end. It proves four joins:

1. A brand data file is loaded and checked at build time (BrandData).
2. A receipts command turns one real record into a committed export with a records digest (Receipts, ADR-002).
3. The site build reads only the brand data and the export, and renders a homepage (Site, ADR-006).
4. One check command runs type check, lint, tests with coverage and the build, locally and in GitHub Actions (NFR10).

## Data the skeleton uses

Shapes are logical; field names are illustrative.

### Brand data (`src/data/brand.yaml`, Q2 A)

| Field | Required | Notes |
|---|---|---|
| `name` | yes | Non-empty text |
| `identityLine` | yes | Non-empty text; the homepage's only h1 (FR3.1) |
| `claims` | yes | List with at least one claim |
| `claims[].id` | yes | `ownership` in the skeleton; unique |
| `claims[].label` | yes | Shown label, e.g. "Ownership" |
| `claims[].receiptKey` | yes | Names a receipt in the export; `stages-done` in the skeleton |

Unit 2 adds the rest of FR1.1 (role, experience, education, projects, links, bios, email, photo). Unknown fields are refused, so a typo is not silently ignored.

### Receipts export (`src/data/receipts.json`, committed)

| Field | Notes |
|---|---|
| `formatVersion` | `1`; a change to the format updates this and the file in the same commit (team practice, Deployment) |
| `generatedAt` | When the command ran (ISO date-time) |
| `commit` | The commit checked out when the command ran, for reference only (ADR-002) |
| `recordsDigest` | SHA-256 over the path and content of every record file read, in sorted path order |
| `receipts[]` | One entry per receipt |
| `receipts[].key` | `stages-done` |
| `receipts[].count` | Whole number ≥ 0 |
| `receipts[].unit` | Word shown after the count: "stages" |
| `receipts[].sourcePath` | Repo-relative path of the record file the count came from |

## Counting rule, first version (Q1 A)

The skeleton counts **stages marked done** in this site's build record:

- File: `aidlc/spaces/default/intents/261213-personal-site/aidlc-state.md`.
- Section: the lines after the line that is exactly `## Stage Progress`, up to the next line that starts with `## ` followed by a non-`#` character (so `### ` phase headings stay inside the section). Line endings are read as LF whether the file has LF or CRLF.
- Lines skipped without counting: blank lines, `### ` phase headings, and HTML comment lines (`<!-- ... -->`).
- Stage lines have the form `- [<box>] <slug> — <EXECUTE|SKIP>`, where the dash before the decision is an em dash (U+2014) and `<box>` is one of ` `, `x`, `-`, `?`, `R`, `S`.
- A stage counts when its box is `x`. Every other box does not count. The SKIP stages are never `x` today; if one ever is, it still counts as done.
- Any other line in the section is malformed and stops the command (W1 step 3).
- Each stage counts once; a repeated slug is an error, not a second count.
- A fixture test copies the real file's layout (comment line, blank lines, phase headings, EXECUTE and SKIP lines, every box) with its expected count written in the test.

This includes the 3 setup stages, so it can differ by 3 from the "x of 22 stages" progress line the workflow prints. Unit 3 replaces this with the full written counting rule (FR2.6) and its fixture tests, and may change what counts.

## Workflows

### W1. Run the receipts command (by hand, after the records change)

1. Oskari runs `bun run receipts`.
2. The command reads the build record file. If it is missing or unreadable, it stops with an error naming the path and writes nothing.
3. It finds the `## Stage Progress` section. If the section is missing, or a line in it does not match the checkbox pattern, it stops with an error naming the line number.
4. It counts done stages (counting rule above).
5. It computes the records digest: SHA-256 over, for each record file in sorted order, its repo-relative path with forward slashes, a newline, and its content with line endings normalised to LF. So the same records give the same digest on Windows, in GitHub Actions and on Vercel.
6. It reads the current commit. If there is no git repository, it stops with an error.
7. It writes `src/data/receipts.json`, replacing the old file in one step (write to a temporary file in the same folder, then rename). If the rename fails, for example because Windows has the file open, it deletes the temporary file, leaves the old export untouched and stops with an error naming the path, so a failure never leaves half a file.
8. It prints the count, the source path and the digest. If the record file has uncommitted changes, it also prints a warning that the export only matches the linked file once the records and the export are committed together.
9. Oskari reviews the diff and commits the export with the records in the same commit.

The command only reads the records (U1 constraint). It never calls the network.

### W2. Build the site

1. The build loads `src/data/brand.yaml` and checks it against the brand data shape. On any problem it stops with an error naming the file and the field (Q3 A).
2. It loads `src/data/receipts.json` and checks it against the export shape. Same failure rule. A `formatVersion` other than `1` stops the build, naming the version found and the version expected.
3. For each claim, it finds the receipt with the claim's `receiptKey`. A missing receipt stops the build, naming the claim and the key (Q3 A).
4. It works out the build commit, taking the first that is set: `VERCEL_GIT_COMMIT_SHA` (Vercel), then `GITHUB_SHA` (GitHub Actions), then the checked-out commit (`HEAD`). If none is available, the build stops.
5. It builds each count's link: `https://github.com/kaipainenoskari/brand/blob/<build commit>/<sourcePath>` (Q4 A). The repository is public (Q5 A). The linked file shows the same count only when the export and the records were committed together and the export is current; a local build with uncommitted record changes links to the last committed version.
6. It renders the homepage (`frontend-components.md`) as static HTML with no client JavaScript.

The build does not count records itself and does not check the digest; the staleness test is Unit 3's and the check that fails on it is Unit 8's (ADR-002, ADR-007).

### W3. Run the check (`bun run check`)

In order, stopping at the first failure:

1. Type check (TypeScript strict, including `.astro` files).
2. Lint (ESLint with the TypeScript and Astro plugins) and the Prettier check.
3. Tests with coverage (Vitest); fails below 80% line coverage on the skeleton's TypeScript. They include the fixture test of the counting rule and a real-record test: it recounts the committed build record with the same counting code and checks the result equals the `stages-done` count in `src/data/receipts.json`. This is what proves the export holds the real count; it fails when the export is stale, which tells Oskari to rerun W1 before landing. (Unit 3 moves this into the staleness test outside the every-push check, as planned.)
4. Site build (W2).
5. Built-page check: the built homepage has exactly one h1 holding the identity line, and the count's link points at the GitHub path of an existing repo file.

The same command runs in GitHub Actions on every push (NFR10). It needs no secrets (NFR5).

### W4. Skeleton demo (checkpoint)

0. Precondition: the records and the export are committed together and pushed, so the build commit holds the same record the count came from.
1. Run `bun run check`; it passes, including the real-record test.
2. Run `bun run preview` and open the homepage locally.
3. See the identity line as the heading and the Ownership receipt showing the real done-stage count.
4. Follow the count's link; it opens the record file on GitHub at the build commit, which shows the same number of `[x]` stages.

## States

The skeleton has no runtime state. The export has two states, which Unit 3 makes visible:

| State | Meaning | Skeleton behaviour |
|---|---|---|
| Current | The digest matches the record file on disk | Built normally |
| Stale | The record changed since the export was written | Built normally; the count shown is the exported one. Rerun W1 |

## Errors and edge cases

| Case | Where | Behaviour |
|---|---|---|
| Brand file missing, invalid YAML, missing or unknown field | Build | Stops; names file and field |
| Export missing, invalid JSON or wrong shape | Build | Stops; names file and field |
| Claim's receipt key not in the export | Build | Stops; names claim and key |
| Build commit unknown | Build | Stops; says neither source was available |
| Record file missing or no Stage Progress section | Receipts command | Stops; writes nothing |
| Malformed line in Stage Progress | Receipts command | Stops; names the line |
| Repeated stage slug | Receipts command | Stops; names the slug |
| Zero stages done | Receipts command | Writes count 0; it is a true count |
| Records changed after export | Build / check | The build uses the exported count; the real-record test in the check fails until W1 is rerun |
| Export `formatVersion` unknown | Build | Stops; names the found and expected version |
| Rename of the new export fails | Receipts command | Temporary file removed; old export kept; stops |
| Record file has uncommitted changes | Receipts command | Writes the export and warns to commit both together |
| Repo not yet pushed or not public | Demo | Link fails to open; the demo step fails until the push |

## Security and privacy

- No token or secret is read, written or needed (NFR5, project rule). GitHub Actions runs the check with no secrets.
- The export holds only counts, paths, a digest and a commit id; nothing private (ADR-002).
- The receipts command only reads the records.

## Not in this Unit

Other pages, design tokens, the full brand data, notes, the proof rules and warnings, the stale notice, the GitHub and LinkedIn outputs, and the consistency check.

## Assumptions

- The build record stays at its current path for the life of this intent.
- `bun` runs Astro, Vitest and the scripts on Oskari's machine and in GitHub Actions.

## Revision 2 re-check (2026-12-17)

No change to U1's functional design. Checked against requirements revisions 2 to 5, Domain Design revision 2 and Units revision 2:
- U1's requirements (FR1.1, FR2.1, FR2.2, FR3.1, NFR5, NFR10) keep their pass conditions. FR3.1 revision 2 changes only the identity line's wording, which is brand data (U2) and content, not this spec.
- The receipts export U1 started is extended by U3 with StepLoop, LoopLap, AgentRun and SharedContext (ADR-008). U1's fields stay, so the export stays readable (NFR11).
- The homepage's single h1 and receipt card stay. The live loop graph hero is added by U6 into a slot U5 provides, and doesn't change U1's workflows W1 to W4.
- Unit numbers in this file predate revision 2; read them with the crosswalk in unit-of-work.md (for example, "Unit 8" in W2 is now U9, the consistency check).
