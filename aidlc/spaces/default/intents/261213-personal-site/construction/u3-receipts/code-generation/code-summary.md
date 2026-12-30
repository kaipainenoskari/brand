# Code summary: u3-receipts

**Developer:** aidlc-developer-agent (built the code from the approved plan, revision 2)

Builds on: `code-generation-plan.md` and `unit-test-instructions.md` (this folder, approved), `construction/u3-receipts/functional-design/`, `construction/u3-receipts/nfr-requirements/`, `construction/u3-receipts/nfr-design/` and `construction/u3-receipts/infrastructure-design/`.

## Result

All 19 build steps are done and ticked in the plan. After writing this summary I re-ran `bun run receipts`, then `bun run check`, each on its own, and both passed:
- the type check had 0 errors in 68 files;
- ESLint and Prettier are clean;
- 363 Vitest tests in 26 files passed;
- the build made 1 page;
- `verify:built` passed. On this machine it warns once that the record links point at paths git does not track yet, because nothing is committed. In CI the same links fail until the record is committed.

Coverage is 96.3% of lines (1251/1299), 96.35% of statements, 87.27% of branches and 96.35% of functions. The 80% threshold is unchanged.

The homepage now draws two claims:
- **Ownership** shows three counts, each with its own link: stages done to `aidlc-state.md` with `/blob/`; decisions and review findings to the record folder with `/tree/`.
- **Trust** shows review findings, linked with `/tree/`.

The build prints `receipts: export is current`, the `brand data:` draft warnings (the identity line included), and no proof warning.

## Files

- **Created:**
  - Record readers, run by both the command and the build: `src/lib/receipts/errors.ts`, `scrub.ts`, `state.ts`, `proof.ts`, `loop.ts`, `totals.ts`, `timeline.ts`, `digest.ts`, `digest-set.ts`, `facts/events.ts`, `facts/laps.ts`, `facts/diary.ts`, `facts/agents.ts`, `facts/index.ts`.
  - Parsers, run only by the command: `scripts/receipts/decisions.ts`, `findings.ts`.
  - Tests:
    - `tests/receipts/scrub.test.ts`, `loop.test.ts`, `totals.test.ts`, `events.test.ts`, `timeline.test.ts`, `laps.test.ts`, `diary.test.ts`, `agents.test.ts`, `decisions.test.ts`, `findings.test.ts`, `snapshot.test.ts`;
    - the snapshot `tests/receipts/__snapshots__/fixture-export.json`;
    - `tests/lib/state.test.ts`, `proof.test.ts`.
  - Fixtures:
    - the fixture record under `tests/fixtures/record/`, including its audit shard and an engine file;
    - `tests/fixtures/memory/team.md`;
    - `tests/fixtures/data/receipts-version-1.json`.
- **Modified:**
  - Receipts library: `src/lib/receipts/schema.ts` (v2), `load.ts`, `link.ts`.
  - Brand and pages: `src/lib/brand/warnings.ts`, `src/pages/index.astro`, `src/components/ReceiptCard.astro`.
  - Data: `src/data/brand.yaml` (Ownership keys), and `src/data/receipts.json` (regenerated as v2).
  - Scripts: `scripts/receipts/run.ts`, `scripts/receipts/digest.ts` (now a re-export), `scripts/verify-built.ts`.
  - Config: `eslint.config.ts`, `.prettierignore`.
  - Tests:
    - `tests/lib/schemas.test.ts`, `loaders.test.ts`, `link-commit.test.ts`, `warnings.test.ts`;
    - `tests/receipts/run.test.ts`, `digest.test.ts`, `real-record.test.ts`;
    - `tests/lint-no-network.test.ts`, `tests/verify-built.test.ts`.
  - Test fixtures: `tests/fixtures/data/receipts-valid.json`, `tests/fixtures/html/pass.html`.
- **Deleted:** `src/lib/receipts/match.ts`, `tests/lib/match.test.ts`, `tests/fixtures/data/receipts-version-2.json` (renamed to the v1 fixture).

## Key decisions

- **Two places for the code.** `src/lib/receipts/` uses `node:fs` and `node:crypto` only. The build therefore recomputes the digest with the same `readFacts` the command uses. The question and review table parsers stay in `scripts/receipts/`. The no-network lint block now covers both folders. `commit.ts` joins `git.ts` as the only files that may start git.
- **Interpretation: when a step is reopened.** A step is reopened when:
  - it is not done and not waiting;
  - a backward jump targets it or an earlier step;
  - in Construction, the step had started or completed before that jump.

  A jump is placed at the first step of its target stage, or otherwise at the next step in Stage Progress order. Under this rule the three pre-jump U3 steps are done, not reopened, because they were completed again after the jump. U3 Code Generation has no unit activity, so it is neither reopened nor waiting.
- **Digest of diary lines.** `findFixLine` returns a SHA-256 of the line, which goes into the digest only. A changed diary fix line therefore makes the export stale, and the export never holds its text (R-38a).
- **Same finding ID.** IDs are compared with case ignored, so `F-1` and `f-1` across passes are one finding (R-08).
- **Option text.** A chosen option's text is taken as written, including any "(recommended)" marker in the option line.
- **Approvals.** A gate approval needs a step outside Construction. A checkpoint approval needs the step's Unit. A plan approval applies only to the Unit's Code Generation step and links to its questions file.
- **The build's staleness line.** One of `receipts: export is current`, `receipts: export is stale; run bun run receipts` or `receipts: audit log not found; staleness not checked`.

## Fixture numbers (written by hand in the tests, FR2.6)

- **Counts:** stages done 5, decisions 7, review findings 12, findings settled 5, reviews 15.
- **Loop totals:** loops 9, checks 15, checks failed 4, fixed and checked again 5, fixed but not checked again 2, approved by Oskari 6.
- **Size:** 11 steps and 15 laps.
- **Agents:** 11 lead runs, 15 reviewer runs and 1 developer run.

## Test coverage

Every row of `unit-test-instructions.md` has a happy path and at least two failure or edge cases. The real-record test:
- skips its event assertions, with a printed reason, when `audit/` is missing;
- recounts only when the export is fresh;
- passes with a fixture export whose digest differs.

## Tests not executed

None. Every test file ran in `bun run check`.

## Deviations

- **Email helper.** There was no shared brand-data `(at)` function to reuse. `scrub.ts` has its own `toParenthesisEmail`, which gives the same output.
- **Receipt card links.** `ReceiptCard.astro` now draws one link per count, each with its own record link, instead of one link per card. With a single link, the proof rules would have warned that the aggregate counts were untraceable (R-21, R-22).
- **Shell edits.** Two fixture changes were made with the shell instead of the file tools:
  - a rename with `mv` (`receipts-version-2.json` to `receipts-version-1.json`, then rewritten with the file tool);
  - one `sed -i` correcting three hand-counted totals in `tests/receipts/events.test.ts` (14 review events, 6 gate approvals and 37 kept events, where I had first written 15, 7 and 39).
- **Formatting and the snapshot.** `.prettierignore` now lists `tests/receipts/__snapshots__`, because Prettier reformats the snapshot JSON and would break `toMatchFileSnapshot`. Prettier `--write` was run on the files this unit changed.
- **Real-record privacy test.** It checks that each event has exactly its six fields and that the export has no plain email. It does not search for the words "User Input" or "Person Reply", because the record's own finding texts legitimately mention those field names.

## Code review (iteration 1, READY: 0 Major, 3 Minor)

- **R-31a example corrected** in `functional-design/rules.md`. The code is right and was not changed.
- **Known limit: jumps carry no Unit.** A backward jump to a Construction stage name would be placed at U1's step and reopen that stage for every Unit. The only jump in the record today targets `requirements-analysis`, so the export is correct. If a Construction-stage jump ever happens, the timeline needs the jump's Unit, which the audit entry doesn't hold today.
- **Known limit: field lines inside a reply.** The event reader takes the first `**Name**:` line of each field. A multi-line `User Input` that itself contains such a line could set `Unit`, `Gate Stages` or `Autonomous`. It cannot leak text, because only the six fields are copied. At worst it misplaces or drops an approval. The engine writes those fields before the reply line, so the first match is the engine's own today. A test pinning this belongs in U9's consistency checks.
