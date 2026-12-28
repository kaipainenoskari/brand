# Logical components: u3-receipts

Builds on: `security-design.md` (this folder), `nfr-requirements/tech-stack-decisions.md` (TS-7 to TS-9), `functional-design/functional-spec.md` (W1 to W3, the change table) and `entities.md`.

## Components

| Component | File | Role | Runs in |
|---|---|---|---|
| Stage counter | `scripts/receipts/count.ts` | R-01, unchanged | command |
| Questions parser | `scripts/receipts/decisions.ts` | R-02 to R-04 | command |
| Review parser | `scripts/receipts/findings.ts` | R-05 to R-11, with the same-ID merge | command |
| Timeline builder | `scripts/receipts/timeline.ts` | R-12 to R-16 | command |
| Loop builder | `scripts/receipts/loop.ts` | R-17, R-18 | command |
| Export runner | `scripts/receipts/run.ts` | W1: git check, read, parse, build, validate, write | command |
| Git reader | `scripts/receipts/git.ts` | commit and status, unchanged | command |
| Scrubber | `src/lib/receipts/scrub.ts` | emails and local paths (NFR6.4) | command |
| Digest | `src/lib/receipts/digest.ts`, `digest-set.ts` | R-23, shared, `node:fs` only | command, build, tests |
| Export schema and loader | `src/lib/receipts/schema.ts`, `load.ts` | v2, version refusal | build, command (validate) |
| Receipt state | `src/lib/receipts/state.ts` | R-20 | build, U8 |
| Proof rules | `src/lib/receipts/proof.ts` | R-21, `isStale` (R-24) | build, U8 |
| Record links | `src/lib/receipts/link.ts` | `/blob/` and `/tree/` (R-22) | build |
| Built-page check | `scripts/verify-built.ts` | adds `/tree/` record links that must exist | check |

`src/lib/receipts/match.ts` is removed. `scripts/receipts/digest.ts` becomes a one-line re-export, kept so the existing import path still works.

## Data flow

```mermaid
flowchart LR
  REC["Committed record files"] --> DS["digest-set (node:fs)"]
  DS --> CMD["receipts command"]
  DS -.->|recordsDigest| EXP
  CMD --> P1["questions parser"]
  CMD --> P2["review parser"]
  P1 --> SC["scrubber"]
  P2 --> SC
  SC --> TL["timeline and loop"]
  TL --> V["v2 schema check"]
  V --> EXP["src/data/receipts.json"]
  EXP --> LD["loader"]
  DS --> ST["staleness"]
  LD --> RS["receipt state and proof rules"]
  ST --> BLD["Astro build"]
  RS --> BLD
  BLD --> VB["verify:built"]
```

Text version: the receipts command reads the record through the shared digest set, parses the questions and review files, scrubs the text, builds the timeline and the loop, and validates the result before writing the export. The build loads the export, checks it against the record's current digest (a notice only), computes the receipt states and proof warnings, and renders. The built-page check then checks the links.

## Failure handling

| Where | Failure | Handling |
|---|---|---|
| Command | unreadable file, broken findings table | `RecordFormatError` naming the file and line, exit 1, nothing written |
| Command | own output fails the schema | exit 1, nothing written |
| Command | unknown layout, no answer line | notice, carry on |
| Build | export missing, wrong version, bad shape | stops, naming the field or the version line |
| Build | stale export | one-line notice, carry on |
| Build | missing receipt, untraceable number, too few receipts | `receipts:` warning, carry on (U8 fails on them) |
| Check | record link to a path that does not exist | `verify:built` fails, naming the page and link |

## Revision 2 (2026-12-17): loop and agent components

Builds on: `nfr-requirements/` revision 2 (NFR6.5, C-06.2 rev 2, C-06.3, NFR8.3, NFR8.4, NFR10.10, NFR11.3 rev 2; TS-10) and `functional-design/` revision 2 (R-26 to R-38 and the R-xxa fixes).

**Replaced:** the "Loop builder" row above (R-17, R-18) is superseded by the rows below, and `scripts/receipts/loop.ts` is not created.

| Component | File | Role | Runs in |
|---|---|---|---|
| Audit event reader | `src/lib/receipts/facts/events.ts` | R-26, R-26a: one pass over `audit/*.md`, keeping only the facts of the seven kept types | command, build, U9 |
| Lap reader | `src/lib/receipts/facts/laps.ts` | R-27 to R-29: verdict, reviewer, lap times | command, build, U9 |
| Diary reader | `src/lib/receipts/facts/diary.ts` | R-32a: the matching fix line's link, never its text | command, build, U9 |
| Agent and context reader | `src/lib/receipts/facts/agents.ts` | R-33, R-34 | command, build, U9 |
| Loop functions | `src/lib/receipts/loop.ts` | `lapCause`, `loopExit`, `fixSource`, `loopTotals` (R-30a, R-31a to R-31c, R-32a, R-37a), all pure | command, build (consistency), U9 |
| Totals | `src/lib/receipts/totals.ts` | R-36, pure | command, build (consistency) |
| Digest (extended) | `src/lib/receipts/digest.ts` | R-38a: the R-23 files, then canonical JSON of `events`, `agents`, `context` and each `fixSource` | command, build, tests |
| Export runner (extended) | `scripts/receipts/run.ts` | W1 revision 2: also writes `totals`, `loops`, `laps`, `agents`, `context`, `loopTotals`, `events` | command |
| Export schema (extended) | `src/lib/receipts/schema.ts` | `countingRuleVersion: 2`, strict objects, slug patterns (NFR8.4), consistency checks (W2) | build, command |

**Data flow, revision 2 (text version).** The receipts command reads the record through the digest set and the four fact readers. It parses questions and reviews as before, then builds the timeline, laps, loops, agents, context and totals with the pure functions. It computes the extended digest, validates against the v2 schema (`countingRuleVersion: 2`) and writes the export. The build loads the export and checks its internal consistency (loop totals, last totals point). It recomputes the extended digest from disk with the same readers, printing a notice when stale, and renders. U9 imports the same readers and functions.

```mermaid
flowchart LR
  REC["Committed record files"] --> DS["digest set"]
  AUD["audit/*.md"] --> EV["events reader"]
  DIA["step diaries"] --> DR["diary reader"]
  SUM["code summaries, Builds on lines"] --> AG["agents and context reader"]
  REC --> LP["lap reader"]
  EV --> LF["loop functions"]
  LP --> LF
  DR --> LF
  DS --> CMD["receipts command"]
  LF --> CMD
  AG --> CMD
  EV --> DG["extended digest"]
  AG --> DG
  DR --> DG
  DS --> DG
  CMD --> EXP["src/data/receipts.json"]
  DG -.->|recordsDigest| EXP
  EXP --> BLD["build: load, consistency, staleness"]
  DG --> BLD
```

**Failure handling, revision 2 additions**

| Where | Failure | Handling |
|---|---|---|
| Command | a kept audit entry lacks a needed field; a review file lacks a verdict or reviewer; an identifier fails the slug pattern | `RecordFormatError` naming the file and line, exit 1, nothing written (NFR10.10, NFR8.4) |
| Command | a step's review events don't match its review files | notice; null lap times; cause `reworked` or `fix` only |
| Build | loop totals or the last totals point disagree with the export's own data | stops, naming the field |
| Build | the fact readers can't read a file the digest needs | stops, naming the file (the same `RecordFormatError`) |

### Revision 2 review fixes (iteration 1, READY: 2 Major, 4 Minor)

- **The step list moves to `src/lib/receipts/` (Major 1).** `timeline.ts` becomes `src/lib/receipts/timeline.ts`, with `steps(state, folders, events)` (R-12 to R-16, R-31a). That makes it importable by the command, the build and U9. It owns the `unit-started` and `unit-completed` logic for Construction progress. `scripts/receipts/timeline.ts` is not created. Because the build can rebuild the step list, it can recompute `agents`, `context` and each `fixSource`, and so the whole R-38a digest.
- **These paths override the functional spec's file table (minor 3).** The `src/lib/receipts/facts/*.ts`, `loop.ts`, `totals.ts` and `timeline.ts` paths replace the `scripts/receipts/events.ts`, `laps.ts`, `agents.ts`, `timeline.ts` and `loop.ts` paths in `functional-design/functional-spec.md`. `scripts/receipts/` keeps only `run.ts`, `count.ts`, `git.ts` and the command-only parsers for questions and reviews.
- **Name (minor 4).** The totals function is `totals()` in `totals.ts`. "`totalsSeries`" in `security-design.md` means the same function.
- **Diagrams (minor 1).** The first "Data flow" diagram above is replaced by the revision 2 diagram below. That diagram also shows the timeline module and the lap and fix-source inputs to the digest.

```mermaid
flowchart LR
  REC["Committed record files"] --> DS["digest set"]
  AUD["audit/*.md"] --> EV["events reader"]
  EV --> TLM["timeline (src/lib)"]
  REC --> TLM
  TLM --> LP["lap reader"]
  DIA["step diaries"] --> DR["diary reader"]
  SUM["code summaries, Builds on lines"] --> AG["agents and context reader"]
  TLM --> AG
  LP --> LF["loop functions"]
  DR --> LF
  EV --> LF
  LF --> CMD["receipts command"]
  AG --> CMD
  DS --> DG["extended digest"]
  EV --> DG
  AG --> DG
  LF -->|fixSource| DG
  CMD --> EXP["src/data/receipts.json"]
  DG -.->|recordsDigest| EXP
  EXP --> BLD["build: load, consistency, staleness"]
  DG --> BLD
```

Text version: the events reader and the record feed the timeline module, which gives the steps. The lap reader, the diary reader and the events feed the loop functions. The agents-and-context reader works per step. The digest hashes the digest set, the events, the agents and context, and every fix source. The command writes the export with that digest. The build recomputes the same digest with the same modules.
