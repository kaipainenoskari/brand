# Tech stack decisions: u3-receipts

Builds on: `construction/u3-receipts/functional-design/rules.md` (R-02 to R-11), `functional-spec.md` (W1 to W3), `security-requirements.md` (this folder), and the earlier Units' stack: Bun scripts, Zod 4 strict objects, Vitest with V8 coverage, and the no-network lint rule on `scripts/receipts/**`.

No new dependency is added.

## TS-7: Parsing the record's Markdown

**Context.** The rule reads two kinds of Markdown: question sections with `[Answer]:` lines, and one findings table per review file. The real files come in two table layouts, with headings at two levels and bold lead-ins (`rules.md`, revision note).

**Decision.** Write small line-based parsers in `scripts/receipts/decisions.ts` and `scripts/receipts/findings.ts`:
- **Line rules:** they split on LF and match the anchored line patterns named in R-02 to R-07.
- **Table rows:** each row is split on unescaped `|`.
- **Purity:** each parser is a pure function, from text and path to the result plus notices, and throws only for R-11 cases, naming the file and line.

**Consequences.**
- Positive: there is no dependency.
- Positive: every rule maps to a few lines and is tested on fixture text.
- Positive: the parsers behave exactly as `rules.md` says, and a Markdown library's own idea of a table cannot get in the way.
- Negative: they understand only the shapes in `rules.md`. A new layout gives 0 findings and a notice, not a guess.

**Alternatives rejected.**
- `remark` or `markdown-it` with a table plugin: this adds a dependency tree to a command that only reads the record. It would also still need the same anchor and placeholder rules on top.
- Regex over the whole file: too fragile for the multi-table files the review found.

## TS-8: Export schema v2

**Context.** The export grows from a single receipts list to receipts, timeline, decisions, findings and the loop (`entities.md`). The build must refuse a file that does not match what the receipts command writes (NFR11.2, NFR11.3).

**Decision.** `src/lib/receipts/schema.ts` defines the v2 export with `z.strictObject` for every entity in `entities.md`, with `formatVersion: z.literal(2)` and `countingRuleVersion: z.literal(1)` (rev 2: `z.literal(2)`, see TS-10). The receipts command validates its own output against the same schema before it writes, so a bad export is never written.

**Consequences.**
- Positive: the writer and the reader share one shape.
- Negative: a rule change means a schema change, which is intended (NFR11.3).

**Alternatives rejected.**
- Keeping v1 and adding a second file for the timeline: there would then be two digests to keep in step, against ADR-002's single committed export.
- A hand-written TypeScript type with no runtime check: a stale or hand-edited export would reach the page unchecked.

## TS-9: Where the pure proof functions live

**Context.** The build needs the proof rules and a staleness check (W2), and U8's launch check (U9 since revision 2) needs exactly the same answers (ADR-003). Today the digest lives only in the receipts script.

**Decision.**
- `receiptState`, `proofWarnings` and `isStale` live in `src/lib/receipts/` (`state.ts`, `proof.ts`), so the Astro build and U8's check import the same code.
- The digest moves to `src/lib/receipts/digest.ts`, together with the one file-selection function `selectDigestFiles(paths)` (R-23) and one reader, `readDigestSet(root)`, in `src/lib/receipts/digest-set.ts`. The reader uses `node:fs` only, never `Bun.*`, because Astro builds run under Node.
- The receipts script imports both, so the file set is defined once.
- A test asserts that the script path and the build path give the same digest for the same record (review M1).
- The no-network ESLint rule is widened to cover `src/lib/receipts/**` too.

**Consequences.**
- Positive: one implementation serves both the command and the build.
- Negative: the build reads the digest set from disk. That set is the record files only, which are committed, and it is a read, not a network call. (Rev 2: the digest also covers the facts R-38a lists, so the build also runs the fact readers; see TS-10.)

**Alternatives rejected.**
- Storing a precomputed "current digest" in the export: it is the same value the export already holds, so it could never detect staleness.
- Keeping a second copy of the digest code in `src/`: the two copies could drift into false "fresh" or false "stale" results.

## TS-10 (revision 2, 2026-12-17): Reading the loop and agent facts

**Context.** Revision 2 of the functional design (R-26 to R-38 and the R-xxa fixes) reads four new inputs:
- the audit shards, which hold about 21,000 lines today;
- step diaries, for fix lines;
- the `**Developer:**` lines in code summaries;
- `Builds on:` paths.

The export gains `totals`, `loops`, `laps`, `agents`, `context`, `loopTotals` and `events`. The digest (R-38a) covers the facts read from these inputs, so the build and U9's launch check must compute the same facts to tell whether the export is stale.

**Decision.**
- **Fact readers sit beside the digest code.** They are in `src/lib/receipts/facts/`: `events.ts` (R-26, R-26a), `laps.ts` (R-27 to R-29), `diary.ts` (R-32a) and `agents.ts` (R-33, R-34). Each is a pure parser over file text, plus a thin `node:fs` reader. They use no `Bun.*`, so the Astro build under Node runs them. The receipts command, the build's staleness check and U9 import the same functions.
- **The loop functions are pure.** `lapCause`, `loopExit`, `fixSource` and `loopTotals` live in `src/lib/receipts/loop.ts`.
- **One pass over the audit shard.** It is read line by line, split at `## ` headings, and only the `**Event**:` line and the fields the seven kept types need are parsed: `Timestamp`, `Stage`, `Unit`, `Gate Stages`, `Target`, `Direction`, `Plan Target`, `Details`, `Autonomous`, and whether `User Input` or `Person Reply` is present (for `byOskari`; their text is never kept). Every other line is skipped unparsed (NFR10.6).
- **The schema version changes.** `countingRuleVersion: z.literal(2)`, and every new entity is a `z.strictObject`. The identifier fields use the slug pattern from NFR8.4.
- **The no-network ESLint rule** already covers `src/lib/receipts/**`, which includes `facts/`.

**Consequences.**
- Positive: there is still one implementation of every rule, and the staleness check stays exact.
- Negative: the build now reads the audit shard too, which adds a few hundred milliseconds. Build and Test measures it against NFR10.6.

**Alternatives rejected.**
- Keeping the parsers in `scripts/receipts/` and storing their output digest in the export: the build couldn't recompute it, so it could never notice that the record had changed.
- A general Markdown parser library for the audit log: one more dependency for a fixed `**Field**: value` format. A tested line reader is enough, as in TS-7.
