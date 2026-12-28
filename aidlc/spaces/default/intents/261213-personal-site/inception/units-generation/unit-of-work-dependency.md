# Unit dependencies

Builds on: `unit-of-work.md`, `inception/domain-design/components.md`. This file describes what can depend on what. It does not choose a build order or a critical path; Delivery Planning does.

## Edges

```yaml
units:
  - name: u1-skeleton
    kind: ui
    depends_on: []
  - name: u2-brand-data
    kind: library
    depends_on: [u1-skeleton]
  - name: u3-receipts
    kind: library
    depends_on: [u1-skeleton]
  - name: u4-writing
    kind: library
    depends_on: [u1-skeleton]
  - name: u5-site-pages
    kind: ui
    depends_on: [u2-brand-data, u3-receipts, u4-writing]
  - name: u6-diagrams
    kind: ui
    depends_on: [u3-receipts, u5-site-pages]
  - name: u7-github-profile
    kind: library
    depends_on: [u2-brand-data, u3-receipts, u4-writing]
  - name: u8-linkedin-checklist
    kind: library
    depends_on: [u2-brand-data, u4-writing]
  - name: u9-consistency-check
    kind: library
    depends_on: [u2-brand-data, u3-receipts, u4-writing, u5-site-pages, u6-diagrams, u7-github-profile, u8-linkedin-checklist]
```

```mermaid
graph TD
  u2-brand-data --> u1-skeleton
  u3-receipts --> u1-skeleton
  u4-writing --> u1-skeleton
  u5-site-pages --> u2-brand-data
  u5-site-pages --> u3-receipts
  u5-site-pages --> u4-writing
  u6-diagrams --> u3-receipts
  u6-diagrams --> u5-site-pages
  u7-github-profile --> u2-brand-data
  u7-github-profile --> u3-receipts
  u7-github-profile --> u4-writing
  u8-linkedin-checklist --> u2-brand-data
  u8-linkedin-checklist --> u4-writing
  u9-consistency-check --> u2-brand-data
  u9-consistency-check --> u3-receipts
  u9-consistency-check --> u4-writing
  u9-consistency-check --> u5-site-pages
  u9-consistency-check --> u6-diagrams
  u9-consistency-check --> u7-github-profile
  u9-consistency-check --> u8-linkedin-checklist
```

Text fallback: an arrow reads "depends on". U1 depends on nothing. U2, U3 and U4 depend on U1. U5 depends on U2, U3 and U4. U6 depends on U3 and U5. U7 depends on U2, U3 and U4. U8 depends on U2 and U4. U9 depends on U2 to U8. There are no cycles.

## Why each edge exists

| Unit | Depends on | Because its code or tests need |
|---|---|---|
| U2, U3, U4 | U1 | The project setup, check command, and the skeleton's loader, receipts command and export they grow |
| U5 | U2, U3, U4 | Full brand data types, the export, proof rules, guides and notes to render every page |
| U6 | U3, U5 | The loop and agent data in the export; the Home and Work pages and layout it draws into, and ShownNumber |
| U7 | U2, U3, U4 | Claims and facts, the counts the site shows, latest writing |
| U8 | U2, U4 | Facts for each field, writing marked featured |
| U9 | U2 to U8 | Expected values, proof rules and staleness test, guides for item 6, a fresh build with every shown number including diagrams, the README render-only mode, the checklist render |

## Integration points

| Between | What crosses | Mechanism |
|---|---|---|
| U2 to U5, U7, U8, U9 | Typed brand data (Profile, entries, claims) | In-process function call on the loaded file |
| U3 to U5, U7 | The receipts export | Committed JSON file read at build or run time |
| U3 to U5, U6, U9 | Proof rules | In-process pure functions; the caller passes claims, export and shown numbers |
| U4 to U5, U7, U8, U9 | Guides and notes, newest first | In-process content read |
| U3 to U6 | StepLoop, LoopLap, AgentRun, SharedContext | Committed export read at build time |
| U5 to U6 | Named diagram slots in the pages, and the ShownNumber collector | U6 components fill U5's slots; U6 registers its numbers through U5's collector |
| U6 to U9 | Diagram numbers in the shown-numbers list | Build output on disk |
| U5 to U9 | Built pages and the shown-numbers list | Build output on disk from a fresh build U9 triggers |
| U7 to U9 | Rendered README | Render-only function, no network |
| U8 to U9 | Rendered checklist | In-process function |

Exact shapes are pinned in Functional Design.

## Building side by side

Units with no path between them can be built at the same time, each in its own copy of the project (Q2 A):
- U2, U3 and U4, once U1 is done.
- U5, U7 and U8, once their dependencies are done (U8 needs only U2 and U4).
- U6 alongside U7 and U8, once U5 is done.

Each Unit's code and tests must pass with its own code, the Units it depends on, and the project as it stands.

## Walking skeleton

U1 is the first Unit in every valid order, since nothing else has zero dependencies. It runs on its own: it holds the project setup and a thin real version of BrandData, Receipts and Site. Its end-to-end result reads the brand file, counts one real record into the committed export, and shows that receipt on the homepage with a working record link. Later Units extend the same code rather than replacing it. Delivery Planning confirms the demo and the verification command.
