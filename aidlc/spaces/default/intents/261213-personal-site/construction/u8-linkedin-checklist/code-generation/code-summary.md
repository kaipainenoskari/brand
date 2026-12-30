# Code summary: u8-linkedin-checklist

**Developer:** aidlc-developer-agent (built the code from the approved plan)

Builds on: `code-generation-plan.md` and `unit-test-instructions.md` (this folder, approved), and `construction/u8-linkedin-checklist/functional-design/`, `nfr-requirements/`, `nfr-design/` and `infrastructure-design/`, including their "Review fixes" sections.

## Result

All 22 steps are done and ticked in the plan. The last `bun run check` passed (exit 0, about 1 minute 32 seconds on Oskari's computer):

- `writing:check` printed its warnings as before;
- `profile:check: out/github is up to date (13 warning(s))`, so U7 is unchanged after the helper move;
- `linkedin:check: out/linkedin.md is up to date (19 warning(s))`;
- the type check found 0 errors (`astro check` and `tsc`); ESLint and Prettier are clean;
- 1,540 Vitest tests in 116 files passed (1,176 in 97 files before this Unit). The U8 tests are 388 tests in 19 files (`tests/linkedin/` and `tests/text/`);
- the build and `verify:built` passed as before. `verify:built` still warns that record links point at paths git does not track yet, because nothing is committed.

`bun run linkedin` printed the 19 problems of today's brand data in the functional spec's order, then `linkedin: wrote out/linkedin.md (19 warning(s))`. `out/linkedin.md` has the template layout, `Last marked published: never`, every section marked `- new`, the headline draft at `105 / 220`, all four experience sections in full, and Featured with the site draft only. It holds no `@`, no `(at)` and no `mailto:`. `out/linkedin-published.json` was not created, `bun run linkedin:published` was not run, and nothing was committed.

No test reaches the network or reads the environment: `tests/setup/no-network.ts` makes `fetch` throw, no U8 test stubs a global, and `env.test.ts` runs the commands with an empty `process.env`.

## Coverage

Lines, from the full `bun run test`. Every floor holds, and none was lowered or excluded:

| Threshold | Lines |
|---|---|
| global | 97.9% |
| `src/lib/linkedin/**` (new) | 99.27% |
| `scripts/linkedin/**` (new) | 97.6% |
| `src/lib/text/**` (new) | 100% |
| `src/lib/github/**`, `scripts/github/**` (U7) | 99.62%, 96.58% |
| U5's floors | unchanged and held |

The unit-scoped run (command 3 of `unit-test-instructions.md`) also passed: 388 tests, 98.8% lines over the three U8 folders. The lines it does not reach are each entry script's `if (import.meta.main)` call and `published.ts`'s real clock in `defaultDeps()`.

## Files

- **Created:**
  - Shared text helpers `src/lib/text/markdown.ts` (`oneLine`, `escapeText`, `siteBase`, moved from U7).
  - Pure library `src/lib/linkedin/`: `limits.ts`, `copy.ts`, `fields.ts`, `snapshot.ts`, `changes.ts`, `problems.ts`, `markdown.ts`, `render.ts`.
  - Scripts `scripts/linkedin/`: `files.ts` (the disk port, atomic write), `sources.ts`, `render.ts` (`bun run linkedin`, `linkedin:check`), `published.ts` (`bun run linkedin:published`, the only `new Date()`).
  - The committed render `out/linkedin.md` (left in the working tree for Oskari to commit).
  - Tests: `tests/text/markdown.test.ts`; in `tests/linkedin/`, 18 test files plus the helpers `fixtures.ts`, `memory-files.ts` and `harness.ts`.
  - Fixtures in `tests/fixtures/linkedin/`: four brand data files, three writing roots, three golden files, `snapshots/valid.json` and 13 `snapshots/broken-*.json`.
- **Changed:**
  - `src/lib/github/markdown.ts` re-exports the three moved helpers and the `SiteBase` type from `src/lib/text/markdown.ts`; its own helpers are unchanged.
  - `tests/github/markdown.test.ts` loses the three moved `describe` blocks; they now live in `tests/text/markdown.test.ts`, with one new case proving the re-exports are the same functions.
  - `eslint.config.ts`: shared `pureGlobals()` and `pureSyntax()`; U7's library fence also allows `src/lib/text`; new blocks for `src/lib/text/**`, `src/lib/linkedin/**` and `scripts/linkedin/**`.
  - `vitest.config.ts`: 80% line floors on the three U8 folders.
  - `package.json`: scripts `linkedin`, `linkedin:check`, `linkedin:published`; `check` runs `linkedin:check` right after `profile:check`. No dependency and no lockfile change.
  - `.gitignore`, the design spec, `src/data/brand.yaml`, `bun.lock`, `check.yml`, `vercel.json` and `.prettierignore` have no U8 change.

Prettier's own `--write` was run on the new U8 TypeScript files to apply the project format; it changed only layout.

## How the requirements are met

- **FR8.1, BR1.1 to BR1.7, BR7.1, BR7.2, BR7.4:** `fields.ts` builds the fields in a fixed order from brand data and the featured writing; `markdown.ts` writes them in the template, each text in a fence one backtick longer than its longest run; `render.ts` is pure and gives the same bytes for the same inputs.
- **FR8.2, BR2.1 to BR2.4, BR6.1:** `limits.ts` holds the four limits and counts code points; `problems.ts` lists drafts, the site address, draft featured pieces, over-limit fields and the role check in BR6.1's order. `bun run linkedin` prints them as warnings and exits 0; `linkedin:published` refuses on any of them and writes nothing.
- **FR8.3, BR4.1 to BR4.5:** `changes.ts` compares each field with the snapshot, names the changed experience parts, lists removed entries before Featured, and gives the heading marks.
- **FR8.4, BR3.1 to BR3.5, BR5.1 to BR5.4:** `snapshot.ts` reads only version 1, checks it in a fixed order and writes sorted keys; `published.ts` writes the snapshot first, then the checklist, keeps the snapshot when nothing changed, and says which file failed.
- **FR1.2, BR1.5:** the current entry's title is `profile.currentRole`; a different `role` on that entry, or no current entry, is a problem.
- **BR6.2, BR6.3, NFR6.15 to NFR6.17:** the email is never read; the four by-hand items come from `copy.ts`; the only links are the site's own address and piece paths.
- **NFR5.25 to NFR5.27, NFR8.8, NFR10.24, NFR10.28, NFR10.29, NFR10.31:** the ESLint fences, `source-scan.test.ts`, the injected ports and `harness.ts`.
- **NFR11.11 to NFR11.18:** `files.ts` writes through a `.tmp` file and a rename, and cleans up on failure; the command tests cover each failure order.
- **NFR10.26, NFR10.30, NFR10.32:** `package.json`, `vitest.config.ts`, and `config.test.ts`; U7's tests and `profile:check` pass after the move.

The added broken-snapshot reason `fields must be an object of texts` covers a missing or non-object `fields` (Resolved contradiction in the plan); it is in `copy.ts` and tested in `snapshot.test.ts` and `broken-snapshot.test.ts`.

## Traceability

`traceability.json` maps every upstream ID to the file that builds it, and the traceability check passes with no gap. Eight rows are `N/A`: NFR5.11, NFR5.24, NFR6.14, NFR7.6, NFR8.7, NFR9.1, NFR10.23 and NFR11.10 are U7's IDs, cited in U8's design only as the start of each new series.

## Deviations

- The moved `oneLine` test uses the sample string `Software Engineer` instead of U7's earlier sample title, so that Oskari's title is right everywhere. The assertion is unchanged.
- `published.ts` re-renders against a snapshot built from the fields it just wrote, not by parsing the written text again.
- Everything else follows the plan and its Resolved contradictions 1 to 14; each applied one is in `memory.md`.

## Reminders

- **Commit `out/linkedin.md` with every brand data, featured-writing or snapshot change.** `bun run check` runs `linkedin:check`, which fails when the committed file differs from a fresh render: run `bun run linkedin` and commit the file. After `bun run linkedin:published`, commit `out/linkedin-published.json` and `out/linkedin.md` together.
- **The headline still shows the old job title.** `out/linkedin.md` renders today's `identityLine` draft exactly as stored in `src/data/brand.yaml`, and that draft still names the old title. U8 does not edit brand data (Assumption 4). Rewriting the draft around Oskari's title, Software Engineer, is the U2 content hand-off; then run `bun run linkedin` and commit.
- `linkedin:published` refuses while any of the 19 problems remains.

## Hand-offs to Build and Test

- The three command timings (`bun run linkedin`, `linkedin:check`, `linkedin:published`) against NFR10.27's budget. `render()` alone is under 1,000 ms in `render.test.ts`.
- The `check.yml` run time with `linkedin:check` added, against the 3-minute budget (U5 NFR10.13, U7 NFR10.17). Locally the whole `bun run check` took about 1 minute 32 seconds.
- One offline `bun run test` run (NFR10.31).
- One real `bun run linkedin:published` on today's brand data, which must refuse with 19 problems and write nothing (NFR11.11).
- Smoke items 3 and 4 of `cicd-pipeline.md`.
- Assumption 6 is answered: the unit-scoped coverage run passed with the U5 and U7 per-folder floors matching no file in it.

## Code review (iteration 1, READY: 0 Major, 3 Minor)

| # | Finding | Outcome |
|---|---|---|
| 1 | A crash between write and rename can leave an untracked `out/.*.tmp` file | Accepted residual risk as designed (NFR11.18). `.gitignore` is Oskari's file and stays unchanged; ignoring the temp file is his call. Handed to U9 as a note for the release routine. |
| 2 | `isCalendarDate` accepts year `0000` | Accepted: the date comes from the injected clock, never from input. |
| 3 | `keepSnapshot` treats an unreadable checklist as stale and rewrites it without showing the read error code | Accepted: the outcome is safe (the file is rewritten from the snapshot). |
