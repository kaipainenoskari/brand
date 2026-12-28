# Entities: u9-consistency-check

Builds on: `functional-design-questions.md` (Q1 to Q7, all answered "A", message f2bda09e), `inception/domain-design/components.md` (ConsistencyCheck with CheckResult), `decisions.md` (ADR-003, ADR-007), `inception/requirements-analysis/requirements.md` (FR9.1, FR9.2, FR5.1, FR5.4, FR5.5, NFR13), `inception/units-generation/unit-of-work.md` (U9), and the code U2 to U8 left for U9: `src/lib/brand/` (loader, `findDrafts`, `PLACEHOLDER_DATE`), `src/lib/receipts/proof.ts` (`proofWarnings`, `isStale`) and `facts/` (`currentDigest`), `src/lib/writing/` (loader, `splitGuide`, `findTerms`), `src/lib/site/views/profile.ts` (`experienceRows`, `educationRows`, `contactView`), `scripts/verify/` (page loader, record links), `src/lib/github/render.ts` and `src/lib/linkedin/render.ts`.

ConsistencyCheck owns one entity from Domain Design, CheckResult, here split into the run, its items and their problems, plus the by-hand list. It stores nothing: every value is read at run time from brand data, the writing, the receipts export, the fresh build in `dist/`, `.astro/shown-numbers.json` and the committed files in `out/` (ADR-006). It writes no file and makes no network call (Q4 A, Q6 A).

```yaml
entities:
  - name: LaunchRun
    description: One run of bun run launch, from start to exit code (Q1 A, Q2 A)
    owner: ConsistencyCheck
    identifier: startedAt
    source: created by scripts/launch/run.ts when the command starts; never written to disk
    attributes:
      - { name: startedAt, type: datetime, required: true, constraints: "the clock time when the run starts; the shown-numbers file must be newer (BR6.2)" }
      - { name: staleness, type: enum, required: true, allowed: [current, stale, audit-missing, error], constraints: "taken before bun run check starts, so the test runs first as ADR-007 orders (BR1.3); error when the record or the export could not be read" }
      - { name: stalenessError, type: string, required: false, constraints: "the kept error message, set only when staleness is error; item 8 prints it (BR9.1)" }
      - { name: precheck, type: enum, required: true, allowed: [passed, failed, interrupted], constraints: "the outcome of the child bun run check (BR1.4)" }
      - { name: items, type: list<CheckItem>, required: true, constraints: "empty when precheck is not passed; otherwise exactly items 1 to 8 in number order (BR1.5)" }
      - { name: byHand, type: list<ByHandItem>, required: true, constraints: "printed only when precheck passed (BR11.1)" }
      - { name: exitCode, type: integer, required: true, allowed: [0, 1, 130], constraints: "0 only when precheck passed and every item is PASS; 130 when interrupted; else 1 (BR1.6)" }
    constraints:
      - "a run writes no file, commits nothing and reads nothing over the network (BR1.7)"

  - name: CheckItem
    description: One automatic item of the launch check and its result; Domain Design's CheckResult (FR9.1, FR9.2, Q5 A)
    owner: ConsistencyCheck
    identifier: number
    source: computed by one pure item function per number in src/lib/launch/items/
    attributes:
      - { name: number, type: integer, required: true, unique: true, min: 1, max: 8 }
      - { name: name, type: string, required: true, constraints: "fixed text from copy.ts: 1 'Identity line and current role match', 2 'Experience and education entries match', 3 'Every claim links to its proof', 4 'Site, GitHub profile and LinkedIn link to each other', 5 'No untraceable number, enough receipts', 6 'Guides and Work link both ways; guides stand alone', 7 'Nothing left in draft', 8 'Receipts are current'" }
      - { name: status, type: enum, required: true, allowed: [PASS, FAIL], constraints: "FAIL when problems is not empty, else PASS" }
      - { name: automatic, type: boolean, required: true, default: true, constraints: "always true for a CheckItem; the by-hand part lives in byHandLine and ByHandItem" }
      - { name: problems, type: list<ItemProblem>, required: true, constraints: "in a stable order: by place, then by message" }
      - { name: notes, type: list<string>, required: false, constraints: "information lines that never fail the item, e.g. item 2's 'not in the README, by design'" }
      - { name: byHandLine, type: string, required: false, constraints: "set for items 1 to 4 only: the LinkedIn part of the item, printed as BY HAND under it (FR9.2)" }
    constraints:
      - "items 1 to 5 are FR9.1's five items in its order; item 6 is the guide check of U9 rev 2; items 7 and 8 are Q5 A's additions"

  - name: ItemProblem
    description: One reason an item failed, naming where to fix it
    owner: ConsistencyCheck
    identifier: "place + message"
    source: produced by the item functions
    attributes:
      - { name: place, type: string, required: true, constraints: "a built page path (e.g. 'about/index.html'), a committed file (e.g. 'out/github/README.md'), a brand data path (e.g. 'profile.links.site') or a writing file path" }
      - { name: message, type: string, required: true, constraints: "one line, from copy.ts; quotes expected and found text, each masked first and then cut to 80 characters with '…'; never contains a plain email address (BR10.4)" }

  - name: ComparedValue
    description: A value item 1, 2, 3 or 4 compares, as expected from brand data and as found in one output (Q3 A)
    owner: ConsistencyCheck
    identifier: "item + place + what"
    source: the expected side from brand data; the found side read from dist/ or out/github/
    attributes:
      - { name: what, type: string, required: true, constraints: "e.g. 'identity line', 'experience smartly title', 'claim trust link'" }
      - { name: expected, type: string, required: true, constraints: "brand data as written, white space collapsed; no entity decoding (BR2.1)" }
      - { name: found, type: string, required: false, constraints: "as a reader sees it: entities decoded once in a built page, Markdown escapes removed in the README; white space collapsed (BR2.1); absent when the marker or line was not found, which is a problem of its own" }
    constraints:
      - "expected and found are equal after normalising, or the item records an ItemProblem"

  - name: ByHandItem
    description: One job only Oskari can do before or at launch (Q7 A)
    owner: ConsistencyCheck
    identifier: key
    source: one fixed list in src/lib/launch/copy.ts; group 1 is filled from U8's render() result; group 4 also names any leftover tmp file found
    attributes:
      - { name: key, type: string, required: true, unique: true }
      - { name: group, type: enum, required: true, allowed: [linkedin, before-announcing, content-review, housekeeping] }
      - { name: text, type: string, required: true, constraints: "one line, starting with a verb; names files by repo path" }
      - { name: found, type: list<string>, required: false, constraints: "for the tmp-file line only: the leftover out/.*.tmp paths found this run" }
    constraints:
      - "a ByHandItem never changes the exit code (FR9.2)"
      - "the list holds no address, token or secret; the email appears nowhere in it"
```

## Summary

| Entity | What it is | Where it comes from |
|---|---|---|
| LaunchRun | One `bun run launch` run: staleness taken first, the `bun run check` outcome, the eight items, the by-hand list, the exit code | the entry script |
| CheckItem | One automatic item (1 to 8) with PASS or FAIL and its problems; items 1 to 4 also carry their LinkedIn line | pure item functions |
| ItemProblem | One failure line naming the page, file or brand data path to fix | item functions |
| ComparedValue | An expected value from brand data and the value found in a built page or committed file | items 1 to 4 |
| ByHandItem | One job for Oskari, in four groups | `copy.ts`, U8's `render()` |

Nothing here is stored. The run reads what `bun run check` just built and the committed files, and prints.

## Corrections from NFR Requirements (2026-12-22)

- LaunchRun: `staleness` gains `error`, with `stalenessError` for its message, because `currentDigest()` and the export loader can throw.
- ItemProblem: quoted values are masked before they are cut.
- ComparedValue: how `expected` and `found` are read is stated per source (BR2.1).

Reasons are in `functional-spec.md` under the same heading.
