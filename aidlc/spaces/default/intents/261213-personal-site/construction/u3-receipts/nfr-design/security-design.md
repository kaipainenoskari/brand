# Security and reliability design: u3-receipts

Builds on: `construction/u3-receipts/nfr-requirements/security-requirements.md` (NFR11.2, NFR11.3, NFR6.4, NFR8.2, C-06.1, C-06.2, NFR5.10, NFR10.6 to NFR10.9) and `tech-stack-decisions.md` (TS-7 to TS-9), `functional-design/rules.md` (R-01 to R-25), and the skeleton and brand data designs (NFR5.1, NFR5.8, NFR5.9, NFR6.1, NFR6.3, NFR10.1, NFR10.3 to NFR10.5), which stay in force unchanged.

## Patterns

| Pattern | Where | Serves |
|---|---|---|
| **Read-only parse, one pure function per file kind.** `parseQuestions(text, path)` and `parseReview(text, path)` return results plus notices and throw only the R-11 `RecordFormatError` naming the file and line. Each normalises CRLF to LF first | `scripts/receipts/decisions.ts`, `findings.ts` | NFR10.9, R-11, TS-7 |
| **Scrub at the boundary.** One `scrubText(text, repoRoot)` runs on every string that enters the export (choice, note, question title, finding text). It rewrites email addresses with the same `(at)` function the brand data uses, and turns absolute local paths into repo-relative ones or `<local path>` | `src/lib/receipts/scrub.ts`, called by the parsers | NFR6.4, NFR6.1 |
| **Validate before write.** The command parses its own output with the v2 strict schema before the atomic write (temp file, then rename, as in the skeleton). A failure writes nothing and exits non-zero | `scripts/receipts/run.ts`, `src/lib/receipts/schema.ts` | NFR8.2, NFR11.2, TS-8 |
| **Refuse unknown versions.** The loader checks `formatVersion` and `countingRuleVersion` before the full parse, so v1 gives one clear line: `receipts.json is format 1; run bun run receipts` | `src/lib/receipts/load.ts` | NFR11.2, NFR11.3 |
| **One digest set.** `selectDigestFiles(paths)` (R-23) and `readDigestSet(root)` with `node:fs` only are shared by the command, the build and the tests. `digest(files)` is pure | `src/lib/receipts/digest.ts`, `digest-set.ts` | TS-9, NFR10.7 |
| **Notice, not failure, for staleness.** The build compares the digests and prints one line. The real-record test checks validity always and recounts only when fresh | `src/pages/index.astro` (through `proof.ts`), `tests/receipts/real-record.test.ts` | NFR10.7, R-24, R-25 |
| **Proof by link.** Every receipt, step, decision and finding has a repo-relative path. `link.ts` builds `/blob/<commit>/` for files and `/tree/<commit>/` for folders, and refuses `..`, absolute or backslash paths (skeleton rule). `verify:built` checks that every record link on a page points at a path that exists in the working tree | `src/lib/receipts/link.ts`, `scripts/verify-built.ts` | C-06.1, NFR5.1 |
| **Honest approval.** `approval` is computed only from Stage Progress boxes and the phase. There is no input that can set `oskari` for a Construction step | `scripts/receipts/loop.ts` | C-06.2, R-17 |
| **No network, wider scope.** The ESLint no-network block now covers `scripts/receipts/**` and `src/lib/receipts/**`. `git.ts` keeps its own block (it may run `git`, nothing else). The lint fixture test gains one file under `src/lib/receipts` | `eslint.config.ts`, `tests/lint/` | NFR5.10, NFR5.8 |

## Precise contracts

- **`RecordFormatError`:** `{ path, line, reason }`. Its message is `<path>:<line>: <reason>`. The command prints it and exits 1. Only a broken chosen table and an unreadable file raise it.
- **Notices:** `{ path, reason }`, printed by the command as `receipts: notice: <path>: <reason>`. They never fail anything.
- **Same-ID merge (R-08):** the key is `(stepKey, findingId)`, with the ID trimmed and compared case-blind. Review files are compared by the number in their name, not by text.
- **Snapshot (NFR11.3):** `tests/receipts/snapshot.test.ts` uses Vitest's `toMatchFileSnapshot` on the fixture record's export (without `generatedAt` and `commit`). Its header comment says to raise `countingRuleVersion` when the snapshot changes because of a rule change.
- **Parity (TS-9):** a test computes the digest with the script's entry and the build's entry over the fixture record, and asserts they are equal. A second test asserts that adding an unrelated file (an engine file) to the fixture does not change the digest.
- **CRLF (NFR10.9):** each parser test runs on the fixture and on `text.replace(/\n/g, '\r\n')`, with equal results.

## Coverage

All new modules sit in `src/lib/receipts/` and `scripts/receipts/`. The coverage config already includes both, so the 80% floor applies (NFR10.8). Each has a happy-path test and at least two failure or edge tests (construction rule).

## Unchanged

The receipts command stays manual, with no network and with the git status check first (NFR5.8). The brand data checks (email in pages and repo, photo metadata, drafts) stay as built. No new dependency is added, so the install and audit settings do not change (NFR5.9, NFR10.1).

## Review fixes (iteration 1)

- **Replacing the matcher (High).** `match.ts` and its `matchClaims` go away. `state.ts` exports `receiptStates(claims, receipts)`, which returns `{ drawn, summaryOnly, missing }` in the same shape `matchClaims` returned. Each `missing` entry also carries `missingKeys`. Three importers change in the same commit:
  - `src/lib/brand/warnings.ts`
  - `src/pages/index.astro`
  - `tests/lib/match.test.ts`, which becomes `tests/lib/state.test.ts`
- **Local-path scrub (Medium).** `scrubText` does not take a repo root. It replaces, by pattern only:
  - Windows drive paths: `[A-Za-z]:\\` or `[A-Za-z]:/`, then non-space characters;
  - `/home/…`, `/Users/…` and `/root/…`.

  If the path holds `/aidlc/`, `/src/`, `/scripts/` or `/tests/` (or the same with `\`), it becomes the repo-relative part from that folder on. Otherwise it becomes `<local path>`. Emails are rewritten first. The tests cover each pattern on both separators.
- **Lint scope (Medium).** The lint fixture test takes the virtual file path as a parameter. It runs once with `scripts/receipts/x.ts` and once with `src/lib/receipts/x.ts`, and both must reject `fetch`. Code in `src/lib/receipts` uses `node:` modules only and never `Bun.*`, because the Astro build runs under Node. `bun.d.ts` stays under `scripts/`.
- **Digest (Medium).**
  - The field keeps its v1 name, `recordsDigest`; the design's "digest" means that field.
  - `readDigestSet(root)` walks `aidlc/spaces/default/intents/261213-personal-site` with `node:fs` `readdirSync(…, { recursive: true })`. It sorts the paths in byte order after making them forward-slash, then keeps those that `selectDigestFiles` accepts.
  - The parity test is replaced with a real check. The digest over the fixture equals a hash written into the test. Changing any selected file changes it, and adding an engine file does not. The script has no listing of its own left.
- **Same-ID merge order (Medium).** The highest-numbered review file wins (R-08). Review files are ordered by `parseInt` of the digits in `review-NN.md`, so `review-10` sorts after `review-9`. A file in a `reviews/` folder whose name does not match `review-\d+\.md` is not a review file (R-05) and gives a notice.
- **Failure gaps (Medium).**
  - A record with no questions or review files is fine. `decisions`, `review-findings`, `findings-settled` and `reviews` are then absent (R-19), and the command prints a notice.
  - An export without `recordsDigest` fails the schema, so the build stops naming the field.
  - `RecordFormatError` is defined in `scripts/receipts/errors.ts`. It is caught only in `run.ts`'s main function, which prints it and exits 1. The parsers never catch it.
- **Notices (Low).** Each parser returns `{ result, notices: Notice[] }`, where `Notice` is `{ path, reason }`. `run.ts` collects and prints them, and tests assert on the array.
- **Diagram (Low).** The digest set also feeds the export's `recordsDigest`. Text form: the command writes the digest it read into the export, and the build compares it with the digest it reads now.

## Revision 2 (2026-12-17): patterns for the loop and agent data

Builds on: `nfr-requirements/security-requirements.md` revision 2 and its review fixes, TS-10, and `functional-design/rules.md` R-26 to R-38 with the R-xxa fixes.

**Replaced:** the "Honest approval" pattern above. Approval is no longer computed from Stage Progress boxes only. It is replaced by "Approval only from Oskari's own events" below.

| Pattern | Where | Serves |
|---|---|---|
| **Facts, never text, from the audit log.** `readEvents(text, path)` returns `RecordEvent` objects built field by field: `type` from the `**Event**:` line, `at`, `stage`, `unit`, `stages` and `byOskari`. `byOskari` is true only when a `User Input` or `Person Reply` line is present and no `Autonomous: true` line is. Its value is never read. No other line's value is copied. The function has no code path that copies a free-text field into its result | NFR6.5, C-06.2 |
| **Links, never lines, from diaries.** `findFixLine(diaryText, lapAt, reviewNumber)` returns `{ href, at }` for the matching diary line (R-32a). The digest takes the line's text only to hash it, and the export never gets it | NFR6.5, R-38a |
| **Approval only from Oskari's own events.** `approval` (R-31b) is set only from a `byOskari` event later than the step's last reopening jump. An automatic checkpoint can't set it, and no input from the state file can | C-06.2 |
| **Names proven by their file.** An AgentRun's `agent` is the token read from its linked file (`**Reviewer:**`, `**Developer:**`), or the fixed `orchestrator` for the lead. A real-record test reads each linked file and finds the name in it | C-06.3, FR2.8 |
| **Slugs only in identifier fields.** The v2 schema's `stage`, `unit`, `stages[]` and `agent` must be lower-case slugs. The command validates its own output before writing, so a bad value stops the command and names its source | NFR8.4 |
| **Loud on format drift.** A kept audit event without its needed fields, or a review file without its verdict or reviewer, is a `RecordFormatError`. A step whose review-event count differs from its review files gets null times, a printed notice and no Oskari cause. An unknown event type is skipped, which can only lose an approval, never invent one. The real-record test asserts at least one `byOskari` gate approval, so losing them all fails the check | NFR10.10 |
| **One pass, line by line.** The audit reader reads each shard once with `node:fs`, splits it at `## ` headings and parses only the entries of kept types. It is timed in the command's run-time line | NFR10.6 |

**Precise contracts, revision 2**
1. `readEvents(text, path): RecordEvent[]`. It is pure, and it throws `RecordFormatError(path, line)` for a kept type that lacks a needed field.
2. `readLaps(reviewTexts, events, stepKey): LoopLap[]`, without causes. It throws on a missing verdict or reviewer.
3. `lapCause`, `loopExit`, `fixSource`, `loopTotals`, `totalsSeries`. These are pure and total: they never throw.
4. `digest(files, facts): string`. Its input order is fixed (the R-23 files in sorted order, then `events`, `agents`, `context`, `fixSource` as canonical JSON). A test shows that changing any one of them changes the digest.

**Coverage, revision 2.** Each new module has tests for the happy path and at least two failure cases, as listed in `functional-spec.md` "W3" and "Revision 2 review fixes". The marker tests (NFR6.5) and the slug tests (NFR8.4) are separate test cases. The 80% line floor stands.

### Revision 2 review fixes (iteration 1, READY: 2 Major, 4 Minor)

| Pattern | Where | Serves |
|---|---|---|
| **Every revision 2 link is a repo path that exists (Major 2).** `agents[].recordHref`, `context[].recordHref`, `laps[].reviewHref`, every `fixSource.href` and `loops[].approval.href` must be repo-relative paths: no scheme, no leading `/`, no `..`, forward slashes only. The schema refuses any other shape. The command checks that each one exists before writing, or it stops, naming the field. On built pages, `verify:built` checks that every `/blob/` or `/tree/` record link points to a path that exists at the build commit. It fails, naming the page and link, which extends the v1 "Proof by link" pattern to the new parts. U5 and U6 render the links; this design owns the check | NFR8.3 |
| **C-06.2 real-record assertions (minor 4).** The real-record test asserts three things: every non-null `approval` points to a `byOskari` event later than the step's last reopening jump; no U2 step has a `checkpoint` approval (its checkpoint was automatic); `domain-design` and `refined-mockups` have approval kind `gate` | C-06.2 |

**Superseded lines above (minor 2).** Revision 2 replaces these:
- **"Precise contracts":** the v1 `digest(files)` signature and its fixture hash test. Use contract 4 of revision 2, `digest(files, facts)`, which has a new fixture hash.
- **"Precise contracts":** "`RecordFormatError` only for a broken table or an unreadable file". Revision 2 adds the audit, review-header and slug cases (NFR10.10, NFR8.4).
- **"Refuse unknown versions":** the version message also names the counting rule. Example: `receipts.json has countingRuleVersion 1; this build expects 2. Run bun run receipts.`

**Added by Infrastructure Design review (2026-12-17).** Missing audit folder (R-39): the command stops; the build and check print a notice and pass; the real-record test skips its event assertions, printing why; U9 fails. Serves NFR10.7 (a stale or uncheckable export never fails the push check) and keeps the Operation-phase choice about publishing `audit/` open.
