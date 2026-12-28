# Security, privacy and reliability requirements: u3-receipts

Builds on:
- `construction/u3-receipts/functional-design/functional-spec.md` and `rules.md` (R-01 to R-25, FR2.7; revision 2 adds R-26 to R-38 and the R-xxa fixes, see "Revision 2" at the end);
- `inception/requirements-analysis/requirements.md` (NFR6, NFR8, NFR10, NFR11, C-06);
- the skeleton's NFR set (NFR5.1 to NFR5.9, NFR10.1 to NFR10.4) and the brand data NFR set (NFR6.1 to NFR6.3, NFR10.5), which still apply unchanged.

No questions were needed for this step: the functional answers and the earlier Units' choices settle every point.

The export is committed and shown on a public site, so every string the record holds can reach the page. The risks are three:
- a number with no proof;
- a private value carried from the record into the export;
- a slow or fragile command that blocks the check.

| ID | Requirement | Pass condition |
|---|---|---|
| NFR11.2 (rev 2: the regenerated file also holds `totals`, `loops`, `laps`, `agents`, `context`, `loopTotals` and `events`; the digest also covers R-38a's facts) | The export's format change keeps data readable. v1 becomes v2 in one commit, with the loader, the schema, the tests and the regenerated `receipts.json` together. Every v1 receipt (`stages-done`) keeps its key, count, unit and `sourcePath` | A test loads the regenerated file and checks every v1 field: `stages-done` keeps its count, unit and `sourcePath`, and `commit` and `generatedAt` are present. The loader refuses `formatVersion: 1` with a message saying to run `bun run receipts`. The digest set widens on purpose from the one state file to R-23's set, so the v2 digest differs from v1 |
| NFR11.3 (superseded: pass condition replaced by NFR11.3 in Revision 2) | The counting rule is versioned. A change to any rule in `rules.md` raises `countingRuleVersion`, and the build refuses an export whose version it does not know | A schema test refuses `countingRuleVersion: 2`. A snapshot test of the rule's output over the fixture record fails when the output changes, which prompts a version bump (review L4) |
| NFR6.4 | No plain email address reaches the export from record text (decisions, notes, finding text). Absolute local paths (`C:\Users\…`, `/home/…`) in finding text are reduced to their repo-relative part, or to `<local path>` (review L6). Secrets are not expected in the record (project rule), and NFR5.9's pre-public search covers them | A test runs the rule over a fixture whose answer holds an address and finds only the `(at)` form. The repo email test (U2) already scans `src/data/receipts.json` |
| NFR8.2 | The export holds only text from this repo's own committed record: question titles, chosen option texts, and finding text. It holds no file contents beyond those cells | The export schema has no free-form fields beyond those listed in `entities.md`. Strict objects refuse extra keys |
| C-06.1 | No number without proof. Every count, step and finding in the export carries its record path, and a number whose source is absent is left out (R-19) | Proof-rule and receipt-state tests (R-19 to R-21). The built-page check accepts only `/blob/` or `/tree/` links to paths that exist. Links use the build commit (skeleton rule), so a record file is linked from a commit that contains it. The receipts routine is `bun run receipts`, then `bun run check`, then commit, so the export and its records are committed together (review L2) |
| C-06.2 (superseded: replaced by C-06.2 in Revision 2; Construction steps can now hold Oskari's plan or checkpoint approval) | The loop never claims an approval the record does not show (R-17) | A test over the real record: every Construction step has `approval: not-in-record`, and only stages ticked `x` outside Construction have `oskari` |
| NFR5.10 | The new parsers in `scripts/receipts/` stay read-only and make no network call (skeleton NFR5.8, extended to the new files) | The existing ESLint rule covers `scripts/receipts/**`, and the lint fixture test still passes |
| NFR10.6 (superseded: extended by NFR10.6 in Revision 2) | `bun run receipts` stays under 5 seconds on the real record (skeleton NFR10.3) | The command prints its run time, and Build and Test reads it. There is no timing assertion in the tests, because one would be flaky (review L3) |
| NFR10.9 | Windows line endings do not change any count | The fixture tests run each rule on the LF fixture and on a CRLF copy made in memory, and the counts are equal (review L5) |
| NFR10.7 | A stale export never fails `bun run check`. It only prints a notice (unit-of-work constraint, R-24, R-25) | The real-record test passes with a fixture export whose digest differs from the record |
| NFR10.8 | Coverage stays at or above 80% of lines. Each new module has tests for the happy path and at least two failure cases | `bun run check` |

## Threats considered

| Threat | Handled by |
|---|---|
| A review file's table changes shape in a future AI-DLC version | Only a broken chosen table is fatal (R-11). An unknown layout gives 0 findings and a notice, and U8's check compares the counts before launch |
| An answer quotes a private value (an email) | R-04 and R-10 rewrite emails. The repo and page email checks catch any other route |
| The record is edited to inflate a count | The records are committed, so every count links to the file it came from, and the edit sits in public git history |
| An engine file that changes every step makes the export always stale | The digest set is only the files the counts come from (R-23) |

## Revision 2 (2026-12-17): the loop and agent data

Builds on: `construction/u3-receipts/functional-design/` revision 2 and its review fixes (R-26 to R-38, R-26a to R-38a; Q6 to Q8 all A), and ADR-008 as Q7 widened it. No new questions: the functional answers settle every point.

Revision 2 adds three inputs the export did not read before: the audit log, the step diaries (fix lines only) and the code summaries' `**Developer:**` lines. It also adds new outputs: loops, laps, agents, context, totals and record events. The requirements below are new or replace a row above.

| ID | Requirement | Pass condition |
|---|---|---|
| NFR6.5 (new) | **No audit or diary text reaches the export.** The audit log holds Oskari's own replies and feedback, so from each kept event the export takes only its type, time, stage, Unit, gate stages and the `byOskari` flag (R-26). From a diary it takes only the link to the matching line, never the line's text (R-32a) | A fixture audit entry whose `Feedback`, `Person Reply` and `User Input` hold a marker string: the marker is nowhere in the export. A fixture diary line with a marker: same. The schema's RecordEvent, LoopLap and StepLoop objects are strict and have no text field |
| C-06.2 (replaces the row above) | **No approval or cause is claimed without its record.** `approval` is set only from a `byOskari` event later than the last jump reopening the step (R-31b). `oskari-changes` and `revisited` need their event between two timed laps (R-30a). An automatic checkpoint (`Autonomous: true`) never gives an approval | Fixture tests for each case, including the automatic checkpoint and null lap times. Real-record test: every non-null `approval` points to a `byOskari` event, and no U2 step has a `checkpoint` approval |
| C-06.3 (new) | **Every agent shown is named in the file it links to** (FR2.8) | Real-record test: for each AgentRun except `orchestrator`, the agent string is found in its linked file. `orchestrator` links to `aidlc-state.md` |
| NFR8.3 (new) | **Agents and context hold only names and repo paths,** never file contents | Strict schema objects; `context` and `agents` hrefs are repo-relative paths that exist at build time (built-page check) |
| NFR11.3 (replaces the pass condition above) | The counting rule is versioned. Revision 2 sets `countingRuleVersion: 2` | A schema test refuses `countingRuleVersion: 3`. The snapshot test over the fixture record still prompts a bump on any output change |
| NFR10.6 (extends the row above) | `bun run receipts` stays under 5 seconds on the real record, now including the audit shard (about 21,000 lines today) | The printed run time, read at Build and Test. The shard is read once, line by line, keeping only the seven event types |
| NFR8.4 (new) | **Identifier fields carry identifiers only.** RecordEvent `stage`, `unit` and `stages`, and AgentRun `agent`, must each be a lower-case slug: letters and digits in groups joined by single hyphens (for example `aidlc-architecture-reviewer-agent`, `orchestrator`, `u3-receipts`). A value that fails stops the receipts command, naming the source file | Schema tests refuse a value with spaces or punctuation; the real record passes |
| NFR10.10 (new) | **A format change in the audit log or a review file fails loudly, never silently.** A kept event type missing `Timestamp` or `Stage`/`Target` stops the command (R-26), as does a `UNIT_STARTED` or `UNIT_COMPLETED` without `Unit` (R-26a), and a review file without a verdict (R-28) or reviewer line (R-29). A step whose review events don't match its review files gets null times and a printed notice (R-27). It never gets a guessed cause | Fixture tests for both |

**Threats added by revision 2**

| Threat | Handled by |
|---|---|
| Oskari's chat text in the audit log is copied into the export and shown on the site. (The shard is itself committed to the public repo; keeping its text out of the export keeps it off the site and out of every page Oskari presents.) | NFR6.5: only six fixed fields per event, strict schema with slug patterns (NFR8.4), marker tests |
| An automatic checkpoint is shown as Oskari's approval | `byOskari` requires his reply and no `Autonomous: true` (R-26), tested on the real U2 gates |
| AI-DLC renames an event type later | The kept types are a fixed list. A rename leaves its events unread, so no approval or cause is shown, which errs toward claiming less. The real-record test asserts at least one `byOskari` gate approval, so losing them all fails the check |
| A hand-written diary time drifts | It only picks which matching diary line is linked, never a count (R-32a) |
