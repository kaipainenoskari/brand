# Unit test instructions: u8-linkedin-checklist

Builds on:
- `code-generation-plan.md` (this folder);
- `construction/u8-linkedin-checklist/nfr-design/logical-components.md` ("Test plan", "Ports", "Lint test", "Vitest configuration", "Coverage", review fixes 1 to 6);
- `security-design.md` ("Test design per NFR", "Durable writes", "Mark published");
- `nfr-requirements/security-requirements.md` (NFR10.28 to NFR10.32);
- the Vitest setup from U1 and U7: V8 coverage over `src/**/*.ts` and `scripts/**/*.ts`, a global `lines: 80`, `setupFiles: ['tests/setup/no-network.ts']`, `unstubGlobals: true`.

## Runner

Vitest is already set up. U8 adds no package and no test tooling (TS-U8-7). The tests use only `vitest`, `eslint` (the `ESLint` class, as `tests/github/lint.test.ts` does), `node:fs` and `node:path`.

Changes to `vitest.config.ts`:
- line floors of 80% for `src/lib/linkedin/**`, `scripts/linkedin/**` and `src/lib/text/**`, each held on its own;
- the global floor and the U5 and U7 floors stay, and so do `setupFiles` and `unstubGlobals`;
- no exclusion is added.

What the tests import:
- `src/lib/text/markdown.ts`, `src/lib/linkedin/*` and `scripts/linkedin/*` (each entry script's exported `main()`, driven in-process);
- U2's `loadBrandData` and `findDrafts`, and U4's `loadWriting` and `TERMS_PATH`, for fixtures;
- `src/lib/github/markdown.ts`, only for the re-export identity check;
- `package.json` and `vitest.config.ts`, for `config.test.ts`.

No test imports `astro:content`, starts a child process or stubs `fetch`.

## Commands

All commands run from the repository root, as written.

**1. U8's tests, unit-scoped, without coverage.** This includes the helper-move regression and the network lint test:

```
bunx vitest run tests/text tests/linkedin tests/github/markdown.test.ts tests/github/lint.test.ts tests/lint-no-network.test.ts
```

**2. U7 regression after the helper move (NFR10.32).** U7's tests must pass with no edit other than the moved cases:

```
bunx vitest run tests/github tests/setup
```

**3. U8's own coverage floors, unit-scoped.** This runs as its own command, with no step after it:

```
bunx vitest run tests/text tests/linkedin --coverage '--coverage.include=src/lib/text/**' '--coverage.include=src/lib/linkedin/**' '--coverage.include=scripts/linkedin/**'
```

- The narrowed `include` measures only U8's three folders, so the global 80% and the three U8 floors apply to U8 code alone. No threshold is changed.
- If this exits non-zero only because a U5 or U7 per-folder floor matches no file in this run, with every test passing, record that with U8's results. It is not a failed test.
- The authoritative floor check is Build and Test's full `bun run test`.

**4. The staleness check alone.** No network and no environment:

```
bun run linkedin:check
```

**5. One area at a time**, for example:

```
bunx vitest run tests/linkedin/snapshot.test.ts
bunx vitest run tests/linkedin/published-script.test.ts
bunx vitest run tests/linkedin/lint.test.ts
```

The project-wide `bun run check` runs everything, the floors on the full suite included. Build and Test runs it once for the assembled project, not per unit.

## Test files

| File | Covers |
|---|---|
| `tests/text/markdown.test.ts` (new; cases moved from U7) | `oneLine`, `escapeText` (eleven characters, bare URLs, line count), `siteBase` (origin, draft, not-origin); the re-exports from `src/lib/github/markdown.ts` are the same functions (u7 BR1.8, BR1.10, NFR10.32) |
| `tests/github/markdown.test.ts` (three blocks moved out) | `escapeLineStart`, `encodeTarget`, `linkOrText`, unchanged, still importing `escapeText` through the re-export |
| `tests/linkedin/limits.test.ts` | the four limits and their notes; code-point length (`é`, astral emoji, line breaks); comma grouping without a locale; the figure at, under and over the limit; no limit number outside `limits.ts` (BR2.1 to BR2.4, NFR13.5) |
| `tests/linkedin/copy.test.ts` | every message, broken-snapshot reason, header line and by-hand line word for word; no unfilled placeholder; no fixed phrase in any other U8 file (NFR7.7) |
| `tests/linkedin/fields.test.ts` | BR1.1 keys and order; headline, About with CRLF, experience title, company, dates and description; currentRole on the first ongoing entry only; featured order, site-only, draft site; `profile.email` never read (BR1.1 to BR1.6, BR6.3) |
| `tests/linkedin/snapshot.test.ts` | golden `snapshot-full.json`; each broken reason, including `2027-02-30`, `[]`, `null`, a missing `fields` and `__proto__`; CRLF parses the same; insertion-order-independent bytes; literal non-ASCII; lone-surrogate round trip; key patterns (BR3.1, BR3.3, BR3.4, NFR11.14, NFR11.15, NFR11.17) |
| `tests/linkedin/changes.test.ts` | all new with no snapshot; `changed (title)` after a currentRole change; `changed (title, description)`; section order; new, changed and same per field; removed entry before Featured; Nothing changed; a renamed id (BR3.2, BR4.1 to BR4.4, FR1.2, FR8.3) |
| `tests/linkedin/problems.test.ts` | the 19 problems of `brand-today.yaml` in order; none for the full fixture or unused drafts; site address; featured draft piece; over limit; role mismatch and no current position (BR6.1, BR1.5, BR2.4) |
| `tests/linkedin/markdown.test.ts` | golden `linkedin-full.md` and `linkedin-today.md`; the longer fence for a run of backticks; `Acme [x]*` with a line break escaped on one line in headings and changes lines, raw in its fence; marks match the changes list; the "By hand" block (BR4.5, BR6.2, BR7.2, BR7.4, NFR6.16) |
| `tests/linkedin/render.test.ts` | `render()` equals the golden; byte identity under two fake system times; fixed header lines; no CR, no BOM, one final LF; `isStale` on CRLF, changed and missing; same-origin URLs only and no image or HTML; fields carry `changed`; real-data render under 1,000 ms (BR1.7, NFR6.17, NFR10.24, NFR10.25, NFR10.27) |
| `tests/linkedin/disk-files.test.ts` | real writes under `tests/.tmp/u8-disk/`: replace, directory target, injected `EPERM` rename, crash leftover, absent and error reads (NFR11.18) |
| `tests/linkedin/sources.test.ts` | real files load; absent snapshot; brand and writing loader failures as `linkedin: ` lines; `cannot read (EACCES)`; recorded paths stay in `src/data/`, `src/content/` and `out/linkedin*` (NFR8.8, BR3.3) |
| `tests/linkedin/render-script.test.ts` | `bun run linkedin` writes, warns and exits 0; `--check` passes, or fails on stale, missing or unreadable files; CRLF passes; warnings never change the exit code; loader failure; `--force`; failed write; byte-identical runs; import without running (BR7.1, BR7.3, BR7.5, BR2.4, NFR10.26, NFR10.28) |
| `tests/linkedin/published-script.test.ts` | full mark published (snapshot then checklist, keys equal, markedAt from the clock); one refusal per problem kind; the 19-problem refusal; nothing changed with two clocks; CRLF up-to-date checklist; first and second write failures, then `linkedin:check`; removed keys leave the snapshot; 23:30 and 00:30 local clocks; `--force` and `--check` refused (BR5.1 to BR5.4, NFR10.29, NFR11.11 to NFR11.13, NFR11.16) |
| `tests/linkedin/broken-snapshot.test.ts` | every broken reason and a read error on all three commands: exit 1, the message, no write (BR3.3, NFR11.14) |
| `tests/linkedin/env.test.ts` | both commands succeed with `process.env = {}`, and it is restored after a failure too (NFR5.26) |
| `tests/linkedin/lint.test.ts` | each reported and allowed sample for `src/lib/text/`, `src/lib/linkedin/` and `scripts/linkedin/`; `calculateConfigForFile` pattern counts, with U7's still 2 (NFR5.25, NFR5.27, NFR8.8, NFR10.28) |
| `tests/linkedin/config.test.ts` | the three scripts; `linkedin:check` directly after `profile:check`; the three `lines: 80` floors and the U7 floors still present; the checkers report a misplaced step and a 79 (NFR10.26, NFR10.30) |
| `tests/linkedin/source-scan.test.ts` | the banned words (`hotmail`, `(at)`, `process.env`, `.env`, `_TOKEN`, `toLocale`, `Intl.`, `localeCompare`, a second `new Date(`, `stubGlobal`, disk writes outside the two allowed test files): today's files pass, each fixture string is reported, and the scan skips itself (NFR5.26, NFR6.16, NFR10.24, NFR10.29, NFR10.31) |
| `tests/linkedin/privacy.test.ts` | the full fixture's checklist and snapshot hold no sentinel, `@`, `(at)`, `mailto:` or `location`; the committed `out/linkedin.md` and `out/linkedin-published.json`, when present, hold no `@`, `(at)`, `mailto:` or the brand data address (BR6.3, NFR6.15) |
| `tests/lint-no-network.test.ts`, `tests/github/lint.test.ts` | unchanged earlier tests, run to prove the lint merge broke nothing |

Helpers, not test files:
- `tests/linkedin/fixtures.ts`:
  - fixture paths and loaders;
  - `golden(name)`, which reads with CRLF turned into LF;
  - `crlf(text)`;
  - `withData(brand, change)`, which recomputes `drafts` with `findDrafts`.
- `tests/linkedin/memory-files.ts`:
  - an in-memory `LinkedInFiles` that records every read and write in order;
  - `failWrite(n, code)` and `failRead(path, code)`;
  - no temporary files.
- `tests/linkedin/harness.ts`:
  - `runRender(args, state)` and `runPublished(args, state, clock)`;
  - both always pass the in-memory port, fixture inputs and loaders;
  - both return `{ code, lines, files }`.

## Fixtures

All U8 fixtures are under `tests/fixtures/linkedin/`, which Prettier already ignores.

| Fixture | Holds |
|---|---|
| `brand-full.yaml` | no drafts; site `https://example.test`; `currentRole` and the ongoing Smartly entry's `role` both `Software Engineer`; four experience entries (Smartly from 2025-02, ongoing; Example Oy 2023-01 to 2024-06; Example University; Team Project 3); `é`, `–` and an emoji in the About text; email the sentinel `u8-sentinel(at)example.test`; no photo |
| `brand-today.yaml` | today's all-drafts brand data with every draft path and `1900-01` date kept (19 problems), `identityLine` `TODO: identity line`, email `someone(at)example.test`, no photo |
| `brand-site-path.yaml` | `brand-full.yaml` with site `https://example.test/blog` |
| `brand-invalid.yaml` | `profile.shortBio` over 160 characters, for the loader failure |
| `writing/full/` | both method guides and two notes; one guide (2026-11-01) and one note (2026-12-01) featured; no drafts |
| `writing/featured-draft/` | both method guides, the featured one a draft |
| `writing/none-featured/` | both method guides, one note, nothing featured |
| `snapshots/valid.json` | the full fixture's fields, `markedAt` 2027-01-15 |
| `snapshots/broken-*.json` | one per reason: `not-json`, `version-missing`, `version-text`, `version-2`, `top-array`, `top-null`, `marked-at-feb-30`, `marked-at-month-13`, `unknown-key`, `fields-missing`, `fields-not-text`, `unknown-field-key`, `proto-key` |
| `golden/linkedin-full.md`, `golden/linkedin-today.md`, `golden/snapshot-full.json` | hand-written expected outputs from the functional spec's template and example |

U4's `tests/fixtures/writing/broken` is reused for the writing-loader failure.

Fixture rules:
- **Odd text is built in the test.** Cases needing a run of backticks, `Acme [x]*` with a line break, a lone surrogate, an over-limit field, a role of `Developer`, or no ongoing entry change a loaded fixture object rather than adding YAML files.
- **CRLF copies are built in the test with `crlf()` and never committed**, because `core.autocrlf=true` would normalise a committed CRLF fixture.
- **No fixture holds a plain email address**, Oskari's address in any form, or the words "Applied AI Engineer". The job title in fixtures is `Software Engineer`.
- **Expected values are written in the tests or golden files**, never computed by the code under test. Each module has its happy path and at least two error or edge cases.

Estimated volume: about 200 test cases in 20 test files (Standard strategy: 5 to 8 per component as a minimum, with more for each BR3, BR5 and BR7 rule, which each have their own test).

## The offline and no-secret guarantee

- `tests/setup/no-network.ts` makes `fetch` throw in every test file. No U8 test calls `vi.stubGlobal('fetch', ...)`, and `source-scan.test.ts` fails if one does.
- No U8 test needs a network, a token, a LinkedIn account or an environment variable. `env.test.ts` proves both commands run with an empty `process.env`.
- Command tests always go through `harness.ts` and the in-memory port, so no test writes to the real `out/`. Only `disk-files.test.ts` touches disk, under `tests/.tmp/u8-disk/`, which is git-ignored. `privacy.test.ts` and `sources.test.ts` read real files but never write them.
- The real `bun run linkedin:published` refusal on today's brand data, the three command timings, and an offline `bun run test` are one-time Build and Test observations, not standing tests (NFR10.27, NFR10.31, NFR11.11).

## Clock, environment and file injection

- `markedAt` comes only from the injected `clock`. Tests pass `() => new Date(2027, 0, 15, 23, 30)` or `() => new Date(2027, 0, 15, 0, 30)`. Both are local time on any machine, so the expected date is `2027-01-15` everywhere.
- The determinism tests in `render.test.ts` and `render-script.test.ts` use `vi.useFakeTimers()` with `vi.setSystemTime` (2027-01-15 and 2031-07-01) and restore real timers in `afterEach`.
- Entry-script tests inject `inputs`, `out`, `files`, `loaders` and, for mark published, `clock`. They never use `defaultDeps()`, `console`, `diskFiles()` or `process.argv`.
- `env.test.ts` is the only test that changes `process.env`. It saves the object and restores it in `finally`.

## Coverage floors

- 80% lines globally, as before.
- 80% lines in `src/lib/linkedin/**`, `scripts/linkedin/**` and `src/lib/text/**`, each on its own (NFR10.30, team Testing Posture).
- U5's and U7's folder and file floors stay as they are.
- No exclusion is added for U8. The only line expected to be unreached in each entry script is its `if (import.meta.main)` call. `files.ts` is covered by `disk-files.test.ts`.
- Build and Test checks every floor on the full suite with `bun run test`. Command 3 is U8's own unit-scoped look at its three folders.
- If a folder falls under its floor, add tests or move logic into `src/lib/linkedin/`. No step may lower a floor or add an exclusion.

## Expected results

- **Commands 1 and 2:** every test passes. U7's tests need no edit except the three `describe` blocks moved to `tests/text/markdown.test.ts`.
- **Command 3:** every test passes, and each of the three U8 folders reports at least 80% lines.
- **Command 4** prints the 19 `linkedin: warning:` lines for today's brand data and `linkedin:check: out/linkedin.md is up to date (19 warning(s))`, and exits 0. Before Step 20 of the plan has produced `out/linkedin.md`, it prints `linkedin: out/linkedin.md is out of date; run bun run linkedin and commit it` and exits 1. That is expected, not a failed test.
- **`bun run check`** (Build and Test):
  - `profile:check` still reports `out/github` up to date with 13 warnings;
  - `linkedin:check` passes with 19 warnings;
  - type check, ESLint, Prettier, tests with all floors, `build` and `verify:built` pass.
- **No test output** contains a plain email address, `mailto:`, a token-shaped string or an HTTP request.
