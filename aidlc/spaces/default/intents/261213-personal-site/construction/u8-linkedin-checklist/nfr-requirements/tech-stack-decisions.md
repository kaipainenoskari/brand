Builds on: `construction/u8-linkedin-checklist/functional-design/functional-spec.md` ("Module layout" steps 1 to 6, W2 to W4, "The snapshot file", "Edge cases", and both "Review fixes" sections), `rules.md` (BR1.7, BR2.2, BR2.3, BR3.1, BR3.4, BR5.1, BR5.4, BR7.1, BR7.3, BR7.4), `security-requirements.md` in this folder, U7's `tech-stack-decisions.md` (TS-U7-2, TS-U7-5, TS-U7-6, TS-U7-9), and the stack as built by U1 to U7 (Astro static output, TypeScript strict, Zod, `yaml`, Vitest with V8 coverage, ESLint, Bun).

# Tech stack decisions: u8-linkedin-checklist

U8 adds no dependency. It uses the same runtimes, packages and versions as U7 (TS-U7 "Versions relied on": Bun 1.4.5, Node 24.x, TypeScript ~6.0.3, Vitest ^5.1.2, ESLint ^10.17.0). `bun.lock` is installed with `--frozen-lockfile` (U1 NFR5.5) and does not change. The decisions below are a fresh series for this Unit, TS-U8-1 onwards.

| ID | Decision | New dependency |
|---|---|---|
| TS-U8-1 | Pure code in `src/lib/linkedin/`, I/O in `scripts/linkedin/`, tests in `tests/linkedin/`, fenced by ESLint | none |
| TS-U8-2 | Length counted in Unicode code points with the string iterator; numbers grouped by hand | none |
| TS-U8-3 | Snapshot written by `JSON.stringify` from a fixed-order object, then written atomically through a temporary file and rename | none |
| TS-U8-4 | `siteBase`, `oneLine` and `escapeText` move to a shared `src/lib/text/markdown.ts` | none |
| TS-U8-5 | `markedAt` from an injected clock, formatted from its local date fields | none |
| TS-U8-6 | Three scripts named `linkedin`, `linkedin:check`, `linkedin:published`; the check runs right after `profile:check` | none |
| TS-U8-7 | No new dependency, and only runtime features common to Bun and Node | none |

## TS-U8-1: Where the code lives, and the lint that fences it

**Context.** BR1.7 makes the render pure, and U9 must call it from the library side. NFR5.25, NFR5.27 and NFR10.28 need the fence to be checked by lint, not by review alone. U7 already proved this split (TS-U7-6).

**Decision.**
- `src/lib/linkedin/` holds the pure modules from the functional spec's Module layout: `limits`, `fields`, `snapshot`, `changes`, `problems`, `markdown`, `render`, `copy`.
- `scripts/linkedin/` holds `sources.ts`, `render.ts` (`linkedin` and `linkedin:check`) and `published.ts`. The file port, the output writer and the clock are arguments of an exported `main()`, which runs only when the file is the entry point.
- Tests go in `tests/linkedin/`, the shared-helper tests in `tests/text/`, and golden files in `tests/fixtures/linkedin/`.
- `eslint.config.ts` gains the three blocks from Module layout steps 3 to 5 and widens the `src/lib/github/**` fence (step 2). `vitest.config.ts` gains the three 80% floors (step 6, NFR10.30).
- `out/` is already in `.prettierignore`, so the generator alone decides the two files' format.

**Alternatives rejected.**
- **Inside `src/lib/github/`, as one "off-site profiles" library.** It would put LinkedIn next to the only code allowed a token path and `fetch` in its scripts, which ADR-005 keeps apart, and U9 would import GitHub code to reach the checklist.
- **Everything in `scripts/linkedin/`.** Fewer folders, but U9 could no longer import the render from the library side, and lint could not tell pure code from I/O by folder.
- **An Astro integration that renders during `astro build`.** Q3 A rejected it: the host cannot commit the file, and the changes list only helps when it is committed.

## TS-U8-2: Code point counting and number grouping

**Context.** BR2.2 counts length in Unicode code points after trimming and CRLF-to-LF, so an astral emoji counts 1. BR2.3 groups thousands with a comma the same way on every machine (NFR10.24).

**Decision.** `measure(text)` counts with the string iterator (`for (const _ of text)` or `Array.from(text).length`), which steps by code point. `figure()` groups digits with a small loop over the decimal string, inserting a comma every three digits from the right. Neither uses `Intl` or `toLocaleString`.

**Alternatives rejected.**
- **`text.length`.** Counts UTF-16 code units, so an astral emoji counts 2 and BR2.2's test fails.
- **`Intl.Segmenter` with grapheme clusters.** Closer to what a person sees, but its results depend on the runtime's ICU data, so Bun and Node, or two Node versions, could disagree, and LinkedIn's own counting method is unknown either way (open question in the functional spec, settled by Oskari's check in LinkedIn's editor, U9).
- **UTF-8 bytes through `TextEncoder`.** Counts `é` as 2; no character limit is stated in bytes.
- **`toLocaleString('en-US')`.** Depends on the runtime's locale data; a runtime built without full ICU may group differently.

**Consequences.** If Oskari's check shows LinkedIn counts differently (for example an emoji as 2), `measure()` is the one function to change, with its BR2.2 test.

## TS-U8-3: Writing the snapshot: stable JSON, and atomic writes

**Context.** BR3.4 fixes the bytes of the snapshot so git diffs are readable and two runs agree (NFR11.15). NFR11.18 wants no half-written file after a crash or a failed write. On Oskari's Windows computer an editor, a virus scanner or the search indexer may hold a file open for a moment.

**Decision.**
- `snapshotJson(fields, markedAt)` builds a new object with keys `version`, `markedAt`, `fields` in that order, and a `fields` object filled in the order of `Object.keys(fields).sort()` (default sort is UTF-16 code-unit order, as BR3.4 says). It returns `JSON.stringify(object, null, 2) + '\n'`. `JSON.stringify` keeps non-ASCII characters as themselves, emits LF only, and keeps insertion order for string keys. No field key can be an integer-like string (every key starts with `headline`, `about`, `experience/` or `featured`), so JavaScript's rule that integer-like keys come first never applies; a test checks the key patterns.
- `JSON.stringify` writes a lone surrogate (broken text) as a `\uXXXX` escape; that is valid JSON and reads back to the same text (NFR11.15).
- The real file port in `scripts/linkedin/` follows the pattern already in `src/integrations/shown-numbers.ts` and `scripts/receipts/run.ts`. It writes each file to a fixed temporary name `out/.<name>.tmp` with `writeFile`, without the `wx` flag so a leftover from a crash is overwritten, then `rename`s it over the target. On any failure it removes the temporary file in a `finally`-style cleanup and reports the target as not written, with the error code as the reason (BR5.4's messages). So a failed write or rename leaves the old file and no temporary file. On Windows the rename replaces an existing target, but fails with `EPERM` or `EBUSY` while an editor, scanner or indexer holds the target open; that is reported as "not written" and Oskari runs the command again. There is no fsync, so there is no protection against power loss; BR3.3 and git cover that case. `.gitignore` is Oskari's own file and is not changed: a hard crash between the write and the rename leaves one untracked temporary file that no command reads (accepted residual risk, NFR11.18).
- Both files go through the same port, so `out/linkedin.md` gets the same protection at no extra cost.

**Alternatives rejected.**
- **Plain `writeFile`, as U7's `scripts/github/render.ts` does.** Simpler, and a truncated snapshot would still be caught as broken (BR3.3) and restored from git. But a crash between the snapshot write and the commit would then cost the record of that publish, and the fix is about ten lines. U7's files are fully regenerated from brand data, so plain writes stay right there.
- **A unique temporary name per run (`.<name>.<pid>.<time>.tmp`, as `scripts/receipts/run.ts` does).** Two runs never collide, but a crash leftover would never be overwritten; a fixed name keeps at most one leftover per file.
- **The `write-file-atomic` package.** Adds fsync and ownership handling, but it is a new dependency for ten lines, against TS-U8-7.
- **A stable-stringify package (`json-stable-stringify`, `fast-json-stable-stringify`).** They sort every level, which is more than BR3.4 needs, and they are a new dependency.
- **YAML for the snapshot (Q4 B).** Q4 A chose JSON; JSON needs no quoting rules for multi-line text and is parsed without a dependency.

## TS-U8-4: The shared `src/lib/text` module

**Context.** U8 needs `siteBase`, `oneLine` and `escapeText`, which U7 wrote in `src/lib/github/markdown.ts`. ADR-005 names the cost of LinkedInChecklist depending on GitHubProfile, and NFR5.27 bans that import.

**Decision.** Move the three helpers to `src/lib/text/markdown.ts`, which imports only `../brand/schema.ts` (for `DRAFT_PREFIX`). `src/lib/github/markdown.ts` re-exports them, so U7's callers and tests do not change (NFR10.32). `src/lib/text/**` gets its own lint block with the same purity bans, and its own 80% floor. The move, the widened U7 fence, the new lint blocks and the floors land in one Bolt (functional spec, Module layout steps 1 to 6).

**Alternatives rejected.**
- **Import the helpers from `src/lib/github/`.** No move, but U8 would depend on U7, breaking ADR-005 and NFR5.27.
- **Copy the three helpers into `src/lib/linkedin/`.** No coupling, but two copies of the escaping rules drift apart, and an escaping fix would have to be made twice.
- **Move every U7 Markdown helper, `escapeLineStart` and `encodeTarget` included.** U8 does not use them; moving them changes more of U7 for no gain.

## TS-U8-5: `markedAt` from an injected clock

**Context.** BR5.1 sets `markedAt` to "the injected clock's local date", and the functional spec assumes the local date on Oskari's computer. The pure library may not read the clock (BR1.7, NFR10.28).

**Decision.** `scripts/linkedin/published.ts` exports `main()` with a `clock: () => Date` argument; only the entry point passes `() => new Date()`. The script formats the date from `getFullYear()`, `getMonth() + 1` and `getDate()`, each zero-padded, so the value is the local calendar date (NFR10.29). The library receives `markedAt` as a string and never sees a `Date`.

**Alternatives rejected.**
- **`toISOString().slice(0, 10)`.** Gives the UTC date. In Finland (UTC+2, UTC+3 in summer) a publish marked between midnight and 02:00 or 03:00 local time would get yesterday's date.
- **A date library (`date-fns`, `dayjs`).** A new dependency for one zero-padded format.
- **The commit date.** The snapshot is written before the commit, and BR1.7 keeps commits out of the files.
- **Vitest fake timers instead of an injected clock.** Works, but every test would depend on global timer state, and the script would still read the global clock; an argument is simpler to test and to read.

## TS-U8-6: Script names and the check order

**Context.** Q3 A follows U7: one command writes, its `--check` mode runs in `bun run check`. BR7.3 places it after `profile:check`.

**Decision.** `package.json` gains `linkedin` (`bun scripts/linkedin/render.ts`), `linkedin:check` (`bun scripts/linkedin/render.ts --check`) and `linkedin:published` (`bun scripts/linkedin/published.ts`). `check` becomes `writing:check`, `profile:check`, `linkedin:check`, then `typecheck`, `lint`, `test`, `build`, `verify:built`, as before. The cheap content checks run first and each tells Oskari exactly what to run, as TS-U7-5 argued for `profile:check`.

**Alternatives rejected.**
- **`linkedin:check` after `test` or `build`.** A stale checklist would only be reported after minutes of other steps.
- **One `offsite:check` running both `profile:check` and `linkedin:check`.** Fewer entries, but one failure would hide which file is stale, and U7's script would change.
- **`linkedin:publish` as the name of mark published.** Too close to `profile:publish`, which really publishes to GitHub; `linkedin:published` says the command only records what Oskari already did by hand.
- **A Vitest test instead of a check script.** Rejected for U7 in TS-U7-5 for the same reasons: it would run under coverage and fail as a test, not with "run bun run linkedin and commit it".

## TS-U8-7: No new dependency; Bun and Node in common

**Context.** U8 is a few hundred lines of string work and two file writes. Scripts run with Bun; Vitest runs the tests under Node (TS-U7-2).

**Decision.** No new package in `dependencies` or `devDependencies`. U8 uses only `node:fs/promises` (`readFile`, `writeFile`, `rename`, `rm`, `mkdir`), `node:path`, the string iterator, `JSON` and `Date` (in the entry script only), all present in Bun 1.4.5 and Node 24. No `Bun.*` API anywhere in U8 (the lint bans the `Bun` global in both folders). Zod is not needed for the snapshot: its shape is three keys checked by hand-written guards in `snapshot.ts`, which give BR3.3's exact reason strings; Zod's messages would have to be mapped to them anyway.

**Alternatives rejected.**
- **`Bun.write` and `Bun.file`.** They do not run under Vitest, so the commands could not be tested in-process.
- **Zod for the snapshot.** Already installed, so no cost in packages, but BR3.3 fixes seven exact reasons and the first one found; a `safeParse` reports issues in its own order and wording, so the mapping would be as long as the guards.
- **`bun test` for U8's tests.** A second test runner splits the coverage floors and the setup (TS-U7-2).

## Sources

- `construction/u8-linkedin-checklist/functional-design/functional-spec.md`: "Module layout" steps 1 to 6 and the script list, W2 to W4, "The snapshot file", "Edge cases" (CRLF, LinkedIn changes a limit), "Assumptions & Open Questions" (markedAt is the local date; emoji counting unconfirmed), and the review fixes of iterations 1 and 2.
- `construction/u8-linkedin-checklist/functional-design/rules.md`: BR1.7, BR2.2, BR2.3, BR3.1, BR3.3, BR3.4, BR5.1, BR5.4, BR7.1, BR7.3, BR7.4.
- `construction/u8-linkedin-checklist/functional-design/functional-design-questions.md`: Q2 A, Q3 A, Q4 A.
- `security-requirements.md` in this folder: NFR5.25, NFR5.27, NFR10.24, NFR10.28 to NFR10.30, NFR10.32, NFR11.15, NFR11.18.
- `inception/domain-design/decisions.md`: ADR-005.
- U7 `nfr-requirements/tech-stack-decisions.md`: versions, TS-U7-2, TS-U7-5, TS-U7-6, TS-U7-9.
- Code: `package.json` (`check` chain, `profile` scripts, dependencies), `vitest.config.ts`, `eslint.config.ts`, `.prettierignore`, `.gitignore`, `scripts/github/render.ts` (`writeFile`, exported `main()`), `src/lib/github/markdown.ts` (`oneLine`, `escapeText`, `siteBase`).
- Memory: `team.md` Code Style (TypeScript strict, Prettier, ESLint) and Testing Posture (Vitest with built-in coverage, 80% lines on new TypeScript, one check command).

## Assumptions & Open Questions

None.
