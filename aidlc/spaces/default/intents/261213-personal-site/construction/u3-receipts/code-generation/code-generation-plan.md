# Code generation plan: u3-receipts (receipts), revision 2

## Summary

- **Builds:** the full receipts rule, now with the loop and agent data. Revision 2 replaces the plan written before the pivot; nothing from that plan was built. It:
  - counts decisions, findings and reviews with the anchored rules the first design review tested against the real record;
  - builds the timeline, the running totals, the loops of loops (laps, causes, exits, Oskari's approvals) and the agent graph (agents and shared context), from the record and the audit facts;
  - writes the v2 export (`countingRuleVersion: 2`), scrubbed and validated before the write, with the extended digest;
  - adds the shared fact readers, so the build can tell whether the export is stale, plus the missing-audit fallback;
  - adds the pure receipt-state and proof-warning rules, which replace the matcher;
  - adds `/tree/` folder links, and checks that every record link points at a tracked file.
- **Touches:**
  - `scripts/receipts/`, `src/lib/receipts/` (new `facts/`, `timeline.ts`, `loop.ts`, `totals.ts`), `src/lib/brand/warnings.ts`;
  - `src/pages/index.astro`, `scripts/verify-built.ts`, `eslint.config.ts`;
  - `src/data/brand.yaml` (Ownership keys only), `src/data/receipts.json` (regenerated);
  - `tests/`.
- **Tests:** about 120 new or changed Vitest tests, in about 22 files, over a new fixture record that includes an audit shard and diaries.

Builds on:
- `construction/u3-receipts/functional-design/` revision 2: `entities.md`, `rules.md` R-01 to R-39 with the R-xxa review fixes, and `functional-spec.md` (W1 to W3, "Revision 2" and its review fixes);
- `construction/u3-receipts/nfr-requirements/` revision 2: NFR6.4, NFR6.5, NFR8.2 to NFR8.4, NFR10.6 to NFR10.10, NFR11.2, NFR11.3, C-06.1 to C-06.3, NFR5.10; TS-7 to TS-10;
- `construction/u3-receipts/nfr-design/` revision 2: `security-design.md` patterns and contracts, `logical-components.md` (file layout, which overrides the functional spec's file table);
- `construction/u3-receipts/infrastructure-design/cicd-pipeline.md` (lint change, tracked-link check with its no-`.git` fallback, release routine);
- `inception/units-generation/unit-of-work.md` (U3, revision 2) and `inception/requirements-analysis/requirements.md` (FR2.1 to FR2.8, FR3.4, FR4.1, FR4.3, FR4.4, FR4.6 data side, NFR11);
- the existing skeleton and brand data code.

Oskari asked for this rewrite at the plan approval (message d57b83c8): "rewrite the plan for revision 2 (loop and agent data)".

Methodology (Testing Contract): **test-after**. Each layer is implemented, then its tests are written and run before the next layer. The runner from U1 is already in place. No user stories exist; steps trace to FR, NFR and the design.

## Existing files

**Changed in place:**
- `scripts/receipts/run.ts`, `scripts/receipts/digest.ts` (becomes a re-export);
- `src/lib/receipts/schema.ts`, `load.ts`, `link.ts`;
- `src/lib/brand/warnings.ts`, `src/pages/index.astro`, `scripts/verify-built.ts`;
- `eslint.config.ts`, `src/data/brand.yaml`, `src/data/receipts.json`;
- `tests/receipts/run.test.ts`, `digest.test.ts`, `real-record.test.ts`;
- `tests/lint-no-network.test.ts`, `tests/verify-built.test.ts`, `tests/lib/loaders.test.ts`, `schemas.test.ts`, `link-commit.test.ts`, `warnings.test.ts`;
- the receipts fixtures in `tests/fixtures/data/`.

**Removed:** `src/lib/receipts/match.ts`. Its test `tests/lib/match.test.ts` becomes `tests/lib/state.test.ts`.

**Limits:**
- No new dependency.
- The 80% line threshold stays.
- `.gitignore`, `docs/` and `aidlc/` are not touched. The record and the audit log are read, never written.
- Nothing is drawn: the timeline, findings and totals chart are U5's; the loop graph, agent graph, legend and `replayTimeline` are U6's.

## Steps

### Fixture record

- [x] **Step 1: Fixture record** (FR2.6; functional spec W3 and its revision 2 lists). Create `tests/fixtures/record/`, shaped like the real record:
  - an `aidlc-state.md` with a Stage Progress section (`x`, `-`, `?` and `R` boxes) and a `Current Stage` line;
  - two ideation-style stage folders, one inception-style folder, and `construction/u1-demo/<stage>/` folders including `code-generation/` with a `code-summary.md` that has a `**Developer:**` line, and a second Unit's `code-generation/` without one;
  - `audit/demo.md`: an audit shard with each kept event type (`GATE_APPROVED` with `User Input`, one with `Autonomous: true`, `GATE_REJECTED`, `PLAN_APPROVAL_RECORDED` approve and changes, `STAGE_JUMPED` backward, `REVIEW_COMPLETED`, `UNIT_STARTED`, `UNIT_COMPLETED`), one skipped type, and marker strings in `Feedback`, `Person Reply` and `User Input`;
  - step diaries (`memory.md`) with `## Deviations` lines in newest-first order, including two matching fix lines and one dated before its lap.

  Between them, the files hold every case listed in the functional spec's W3, its revision 2 list and its review-fix list:
  - both table layouts, the bold `**New findings**` lead-in, and a `### New Findings` table followed by a placeholder `### Findings` table;
  - `Resolved`, `Unresolved` and `New` statuses, the same ID in review-01 and review-02, and `review-9` and `review-10`;
  - mid-line `[Answer]:`, a `## Plan Approval` answer, multi-letter answers, a default note, an X answer with an email, a finding with a `C:\Users\…` path;
  - loops: `NOT-READY` then `READY` (cause `fix`); `READY`, `GATE_REJECTED`, `READY` (`oskari-changes`); `READY`, jump, `READY` (`revisited`); a last lap failed with a diary fix and a later Oskari approval (`not-checked-again` with approval); a mismatched review-event count (null times); a reopened Construction step; a waiting Construction step; a plan approval before the code step's last review;
  - one engine file under `.aidlc-engine/`.

### Shared library: data model and pure rules

- [x] **Step 2: Scrubber and errors** (NFR6.4). Write `src/lib/receipts/scrub.ts` (`scrubText`: emails first, using the brand data's `(at)` function, then the path patterns) and `src/lib/receipts/errors.ts` (`RecordFormatError { path, line, reason }`, `Notice`). `scripts/receipts/` imports them. Write `tests/receipts/scrub.test.ts`: each pattern with both separators, and text left alone.
- [x] **Step 3: Export schema v2 and loader** (TS-8, TS-10; NFR11.2, NFR11.3, NFR8.2 to NFR8.4; entities revision 2). Write the v2 strict schema in `schema.ts` for every entity, including `totals`, `loops` (with `approval`), `laps`, `agents`, `context`, `loopTotals` and `events`. Use `formatVersion: 2` and `countingRuleVersion: 2`, slug patterns for the identifier fields, and the repo-path shape for every href. In `load.ts`, the version check comes first and names both versions, then the full parse, then the consistency checks: every lap's step has a loop, `loopTotals` equals a recount, and the last `totals` point equals the receipts. Update the schema and loader tests: v1 refused; rule version 1 and 3 refused; extra key refused; non-slug `agent` refused; an href with a scheme or `..` refused; inconsistent totals refused; valid v2 accepted. Replace the receipts fixtures with v2 ones.
- [x] **Step 4: Receipt state and proof rules** (R-20, R-21, R-24). Write `src/lib/receipts/state.ts` (`receiptState`, `receiptStates`) and `proof.ts` (`proofWarnings`, `isStale`). Delete `match.ts`. Move its tests to `tests/lib/state.test.ts`, and add `tests/lib/proof.test.ts`: each warning code, a count of 0 still counted, and fewer than three claims.
- [x] **Step 5: Folder links** (R-22). Add `buildRecordTreeUrl` to `link.ts`, with the same path refusals as `/blob/`. Extend `tests/lib/link-commit.test.ts`.
- [x] **Step 6: Loop functions and totals** (R-30a, R-31a to R-31c, R-32a's selection, R-36, R-37a; NFR design contract 3). Write `src/lib/receipts/loop.ts` (`lapCause`, `loopExit`, `stepApproval`, `fixSource`, `loopTotals`) and `totals.ts` (`totals`), all pure and total. Write `tests/receipts/loop.test.ts` and `totals.test.ts`, with the happy path plus at least two edge cases each: every cause, including null times; every exit in its precedence order; approval kinds `gate`, `checkpoint` and `plan`; an automatic checkpoint never approving; an approval before the reopening jump dropped; the six totals over a written fixture; the last totals point equal to the counts.

### Shared library: fact readers (data access)

- [x] **Step 7: Audit event reader** (R-26, R-26a; NFR6.5, NFR10.10; TS-10). Write `src/lib/receipts/facts/events.ts`: `readEvents(text, path)` makes one pass, splits at `## ` headings, takes the type from `**Event**:`, and keeps only the seven types and their needed fields. `byOskari` is true when `User Input` or `Person Reply` is present and `Autonomous: true` is not; their values are never read. Add a `node:fs` reader for `audit/*.md`. Write `tests/receipts/events.test.ts`: every kept type mapped; the skipped type ignored; plan approve versus changes; a forward jump ignored; a kept type missing `Timestamp` or `Stage`/`Target` fatal with its line; a `UNIT_*` without `Unit` fatal; the marker strings absent from the output; CRLF.
- [x] **Step 8: Timeline** (R-12 to R-16, R-31a; NFR design review fix 1). Write `src/lib/receipts/timeline.ts`: `steps(state, folders, events)` gives the ordered steps with `done`, `waiting` and `reopened`, using `unit-started` and `unit-completed` for Construction. Write `tests/receipts/timeline.test.ts`: the step order across phases and Units; the `?` and `R` boxes; initialization giving no step; a Construction step done, waiting (both the open `unit-started` and the current-stage cases) and reopened; equal start and complete times counting as done.
- [x] **Step 9: Lap, diary, agent and context readers** (R-27 to R-29, R-32a, R-33, R-34; C-06.3, NFR8.3). Write `src/lib/receipts/facts/laps.ts` (`readLaps`: verdict, reviewer and lap times by event order), `diary.ts` (`findFixLine`: the earliest matching line at or after the lap time, returning `{ href, at }`, never the text) and `agents.ts` (lead `orchestrator` linked to the state file, reviewer per review file, developer from `**Developer:**`, and context per R-34 from `Builds on:` paths). Write `laps.test.ts`, `diary.test.ts` and `agents.test.ts`: a missing verdict or reviewer fatal; a mismatched event count giving null times and a notice; the earlier of two diary lines taken; a line before the lap not taken; the diary marker text absent; no developer run without the line; context only for files that exist.
- [x] **Step 10: Digest set and extended digest** (R-23, R-38a, R-39; TS-9; NFR design contract 4). Write `src/lib/receipts/digest.ts`: `digest(files, facts)`, with the R-23 files byte-order sorted, then canonical JSON of `events`, `agents`, `context` and each `fixSource`. Write `digest-set.ts` (`selectDigestFiles`, `readDigestSet(root)`) and `facts/index.ts` (`readFacts(root)`, which returns the facts or `{ auditMissing: true }`), all with `node:fs` only. `scripts/receipts/digest.ts` re-exports. Update `tests/receipts/digest.test.ts`: a hash written into the test for the fixture; a selected file changed; an engine file added with no change; CRLF equal to LF; a changed `**Developer:**` line, `Builds on:` path, kept audit event or diary fix line each changing the digest; a changed skipped audit event leaving it unchanged; the missing `audit/` folder reported.

### Receipts command (repository and data access)

- [x] **Step 11: Questions parser** (R-02 to R-04; TS-7). Write `scripts/receipts/decisions.ts`: `parseQuestions(text, path)` returns `{ result, notices }`. Write `tests/receipts/decisions.test.ts`: the anchored answer and the mid-line ignore; the Plan Approval ignore; multi-letter answers, the default note, X answers and the email scrubbed; an empty answer; CRLF.
- [x] **Step 12: Review parser** (R-05 to R-11). Write `scripts/receipts/findings.ts`: `parseReview(text, path)` and `mergeFindings(perFile)`. Write `tests/receipts/findings.test.ts`: the anchor order and lead-in; the later placeholder table ignored and placeholder rows skipped; settled and raised statuses; the same-ID merge and review-10 after review-9; a wrong cell count fatal with its line; no anchor giving a notice; path scrubbing; CRLF.
- [x] **Step 13: Export runner** (W1 revision 2; R-19, R-35, R-39). Change `run.ts` to build the v2 export: counts and presence rules, timeline, laps, loops with approvals, agents, context, totals, `loopTotals`, events, then the extended digest. It validates before the atomic write, prints the counts, the six loop numbers, the step and lap counts, the digest, the run time and any notices, and catches `RecordFormatError` only in main (exit 1). With no `audit/` folder it stops, naming it. Update `tests/receipts/run.test.ts`: the fixture gives the expected counts and six loop numbers written in the test; a broken table writes nothing; no review files leaves those keys absent; a missing audit folder writes nothing. Add `tests/receipts/snapshot.test.ts` with `toMatchFileSnapshot`, leaving out `generatedAt` and `commit`.

### Build and pages (frontend behaviour)

- [x] **Step 14: Homepage, warnings and brand keys** (W2; FR2.3, FR2.4, FR3.4; R-39).
  - `warnings.ts` uses `receiptStates`.
  - `index.astro` loads v2 (with the consistency checks). It runs `readDigestSet` plus `readFacts` and `isStale`, and prints the stale notice, or the "audit log not found; staleness not checked" notice. It draws counted claims through `receiptStates`, and runs `proofWarnings` on the numbers it shows, printing each as `receipts:`.
  - In `brand.yaml`, the Ownership `receiptKeys` become `[stages-done, decisions, review-findings]`. Trust stays `[review-findings]`, so it is now drawn.

  Update `tests/lib/warnings.test.ts`.
- [x] **Step 15: Built-page check** (C-06.1, NFR8.3; infrastructure fixes). In `verify-built.ts`:
  - accept `/tree/<commit>/` record links to folders that exist;
  - check every record link's path against the tracked set from `git ls-files`. An untracked path fails when `GITHUB_SHA` or `VERCEL` is set, and otherwise gives one warning;
  - when `git ls-files` fails (no `.git`), fall back to checking that each path exists in the working tree, with one notice.

  Extend `tests/verify-built.test.ts`: a tree link to an existing folder; one to a missing folder; untracked in CI fails; untracked locally warns; the no-git fallback passes and notices. Pass the tracked list in as a parameter, so tests run no git.

### Config

- [x] **Step 16: Lint scope** (NFR5.10). In `eslint.config.ts`, widen the no-network block to `src/lib/receipts/**/*.ts`, which covers `facts/`. Add `src/lib/receipts/commit.ts` to the `git.ts` block. Make the virtual file path a parameter in `tests/lint-no-network.test.ts`, and add the cases: `fetch` under `src/lib/receipts/facts` rejected, and `commit.ts`'s import passing.

### Finish

- [x] **Step 17: Real-record test and export** (R-25, R-39; NFR10.7; NFR11.2; C-06.2, C-06.3; FR4.6 data pass).
  - Always assert that the export is valid v2 and that `stages-done` keeps its v1 count rule.
  - Recount only when the digest is fresh.
  - Run the rule over the real record and assert:
    - nothing is fatal, and settled is never more than raised;
    - the loop totals and last totals point equal the counts;
    - every lap's verdict equals its review file's;
    - every agent name is found in its linked file;
    - every non-null approval points to a `byOskari` event after the step's last reopening jump;
    - no U2 step has a `checkpoint` approval;
    - `domain-design` and `refined-mockups` have approval kind `gate`;
    - at least one `byOskari` gate approval exists.
  - With no `audit/` folder, skip the event assertions and print why.
  - Pass with a fixture export whose digest differs.

  Then run `bun run receipts` to regenerate `src/data/receipts.json` as v2.
- [x] **Step 18: Full check.** Run `bun run check`. Everything passes with line coverage of at least 80%. The build log shows:
  - the `brand data:` draft warnings, including the identity line;
  - the `receipts:` lines;
  - Trust now drawn.

  `verify:built` warns about untracked record links on this machine and passes, because nothing is committed yet. The receipts command's printed run time is under 5 seconds (NFR10.6).
- [x] **Step 19: Records.** The conductor writes `code-summary.md`, with a `**Developer:**` line (FR2.8), `source-manifest.json` and `traceability.json`.

## Testing Contract

```json
{
  "version": 1,
  "methodology": "test-after",
  "source": "team",
  "ordering": "For each testable layer, we implement it first, then write and run that layer's tests before moving to the next layer.",
  "scope": "classic",
  "test_strategy": "standard",
  "project_type": "greenfield",
  "applicable_notes": [
    {
      "layer": "org",
      "text": "We treat tests as a first-class deliverable in every Bolt. The specific\nmethodology (TDD, BDD, ATDD, or classic test-after) is affirmed at\npractices-discovery and recorded in `team.md` under this heading with explicit\n`Methodology` and `Ordering` fields; Code Generation resolves those fields\nindependently from coverage, tooling, and scope notes.\n\nWhen no posture has been affirmed, our default per scope is:\n- **Methodology**: test-after\n- **Ordering**: implement each applicable testable layer, then write and run\n  that layer's tests.\n- `mvp`, `enterprise`, `feature`, `infra` add an 80% line-coverage\n  floor and CI execution before merge.\n- `bugfix`, `security-patch` add a targeted regression for the specific\n  bug/vulnerability and require the existing suite to remain green.\n- `express` uses the Minimal strategy: requirement-driven unit tests (one per\n  requirement, with a happy-path floor per component); existing tests remain\n  green.\n- `poc`, `refactor`, `workshop`, `classic` add no extra new-test floor and require the\n  existing suite to remain green.\n\nThe active `Test Strategy` still applies in every scope and determines test\nvolume/types. Scope floors are additive; they never reduce or replace the\nselected strategy.\n\nBuild and Test verifies defined coverage floors and affirmed quality targets;\nthey may not be weakened to make a step pass.\n\nAffirm a stricter posture in `team.md` if the team commits to one."
    },
    {
      "layer": "team",
      "text": "We treat tests as part of every Bolt, not a later phase.\n\n- **Methodology**: test-after\n- **Methodology evidence**: Affirmed for this site in this interview (Q3, answer A): tests are written after each part is built and run straight away, which suits a site whose content and design will still change.\n- **Ordering**: For each testable layer, we implement it first, then write and run that layer's tests before moving to the next layer.\n- Coverage: at least 80% line coverage on new TypeScript code (data loading, the receipts step, the GitHub and LinkedIn generators). Content files and page markup are covered by the build and the smoke check instead. Build and Test checks the floor and may not lower it to make a step pass.\n- Test volume and types follow the workflow's `Standard` test strategy.\n- One command runs type check, lint, tests and the site build. It must pass on Oskari's computer before work lands on `main`, and the same command runs in GitHub Actions on every push.\n- Tooling: Vitest with its built-in coverage. How pages are smoke-checked is decided in Build and Test."
    }
  ],
  "obligations": {
    "strategy": "standard",
    "strategy_volume": [
      "Five to eight tests per component.",
      "Unit tests plus integration tests for key boundaries.",
      "Add E2E, performance, or security tests when requirements demand them."
    ],
    "scope_floor": [
      "Keep the existing test suite green.",
      "This scope adds no extra new-test floor beyond the selected test strategy."
    ],
    "combination_rule": "Apply every selected-strategy obligation and every scope-floor obligation; neither replaces the other, and a targeted scope regression may add the narrowest necessary test type beyond the strategy default."
  },
  "plan_profile": {
    "methodology": "test-after",
    "runner_step": "Bootstrap the minimal test runner/configuration and record the exact unit-scoped command.",
    "runner_ready_before_first_test": true,
    "testable_layers": [
      "Data model / database behavior",
      "Repository / data access",
      "Business logic",
      "API / endpoint",
      "Frontend behavior"
    ],
    "steps": [
      "Project structure and production configuration skeleton.",
      "Bootstrap the minimal test runner/configuration and record the exact unit-scoped command.",
      "Data model / database behavior - implement.",
      "Data model / database behavior - write and run its tests after implementation.",
      "Repository / data access - implement.",
      "Repository / data access - write and run its tests after implementation.",
      "Business logic - implement.",
      "Business logic - write and run its tests after implementation.",
      "API / endpoint - implement.",
      "API / endpoint - write and run its tests after implementation.",
      "Frontend behavior - implement.",
      "Frontend behavior - write and run its tests after implementation.",
      "Environment/build configuration.",
      "Documentation and traceability."
    ]
  },
  "input_sha256": "sha256:abdccd74b3176d8bc79cd530d119b6ff3c48918aea15f051249ca181164721ab",
  "contract_sha256": "sha256:993aa604164b87fd146a38ade5d8fdb08c031e86eb96c885d61f9ec04da42511"
}
```
