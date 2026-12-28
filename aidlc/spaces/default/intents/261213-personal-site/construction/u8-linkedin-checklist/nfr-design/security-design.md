Builds on: `construction/u8-linkedin-checklist/nfr-requirements/security-requirements.md` (NFR5.25 to NFR5.27, NFR6.15 to NFR6.17, NFR7.7, NFR8.8, NFR9.2, NFR10.24 to NFR10.32, NFR11.11 to NFR11.18, NFR13.5, "Threats considered", and its "Review fixes", which override earlier text), `tech-stack-decisions.md` (TS-U8-1 to TS-U8-7), `functional-design/functional-spec.md` (W1 to W5, "The checklist file", "The snapshot file", "Messages", "Module layout" steps 1 to 6, "Edge cases", "Hand-offs", and both "Review fixes" sections), `rules.md` (BR1.1 to BR7.5), `entities.md`, U7's `nfr-design/security-design.md` and `logical-components.md` (format and fences), and the code: `eslint.config.ts`, `vitest.config.ts`, `package.json`, `vercel.json`, `tests/setup/no-network.ts`, `tests/github/lint.test.ts`, `tests/github/fixtures.ts`, `src/lib/github/markdown.ts`, `scripts/github/render.ts`, `scripts/github/sources.ts`, `src/integrations/shown-numbers.ts`, `scripts/receipts/run.ts`, `src/lib/brand/load.ts`, `src/lib/writing/load.ts`, `src/lib/writing/order.ts`, `.gitignore`, `.prettierignore`.

# Security, privacy and reliability design: u8-linkedin-checklist

U8 holds no secret, calls no network and writes only two committed files: `out/linkedin.md` (the paste checklist) and `out/linkedin-published.json` (the snapshot of what Oskari last pasted). Both are public once the repository is public (NFR8). The design keeps six things true, and each has a test that fails when it stops being true:

1. **No email, location or phone number reaches either file.** The field builder never reads `profile.email`, and the only contact text is a fixed by-hand line.
2. **No network, no secret, no environment.** Lint fences refuse the means, a source scan refuses the names, and the throwing `fetch` stays on in every test.
3. **The same inputs give the same bytes on every machine.** No clock, locale or `Intl` in the pure code, and CRLF on Oskari's Windows checkout never makes the check fail or the files churn.
4. **A stale or broken file fails `bun run check`.** `linkedin:check` runs right after `profile:check`; a broken snapshot stops every command.
5. **The snapshot is never half-written, silently shortened or overwritten while broken.** It is checked on every read, written with stable bytes, and replaced through a temporary file and a rename.
6. **Mark published records only clean, pasted text, and says exactly which file it wrote.** Any problem refuses with no write; the snapshot is written before the checklist.

Code-level placement (which file holds what, the exact lint blocks and thresholds) is in `logical-components.md`; this document says how each requirement is met and which test proves it.

## Defence layers

Each risk is stopped at the earliest layer that can see it, and a later layer checks it again:

| Layer | When | What it stops |
|---|---|---|
| 1. Lint fences | `bun run lint` | any I/O, clock, environment or network in `src/lib/text/` and `src/lib/linkedin/`; network and process modules, `fetch`, `Bun` and `process.env` in `scripts/linkedin/`; any import of GitHub, site or receipts code from U8 (NFR5.25, NFR5.27, NFR8.8, NFR10.28) |
| 2. Source scans | `bun run test` | the words lint cannot see: `hotmail`, `(at)`, `_TOKEN`, `.env`, `toLocale`, `Intl.`, `localeCompare`, a stray `new Date(` (NFR5.26, NFR6.16, NFR10.24, NFR10.29) |
| 3. Unit and command tests | `bun run test` | every BR rule through fixtures, an in-memory file port and an injected clock; the real file port under `tests/.tmp/` only (NFR10.31) |
| 4. The staleness check | `linkedin:check` in `bun run check`, on Oskari's computer, in `check.yml` and on Vercel (`vercel.json` `buildCommand` is `bun run check`) | a committed checklist that is not the render of the checked commit, and a broken snapshot (NFR10.26, NFR11.14) |
| 5. Git | at every commit | a bad write or a bad hand edit: the last committed version of both files is one `git checkout` away |
| 6. Hand checks in Build and Test | once | the three command timings, the offline test run, the one refusal on the real brand data (NFR10.27, NFR10.31, NFR11.11) |

- **Chosen: every layer runs without a network or a token.** Layers 1 to 4 run identically on Oskari's computer, in GitHub Actions and on Vercel, so a check that passes locally passes everywhere.
- **Rejected: relying on review alone for purity and privacy.** U7 showed the lint fence plus a lint test catches what review misses (TS-U7-6, TS-U8-1).

## Privacy

- **No email, location or phone (NFR6.15, BR6.3).** `buildFields` in `src/lib/linkedin/fields.ts` reads only `profile.identityLine`, `profile.longBio`, `profile.atSmartly`, `profile.currentRole`, `profile.links.site`, the `experience` entries and the featured writing. It never reads `profile.email`, `displayEmail` or `plainEmail`. Brand data has no location or phone field, and U8 adds none (Q1 A). The snapshot holds only the rendered field texts, so it cannot hold more than the checklist does.
  - Fixture test (`tests/linkedin/privacy.test.ts`): `tests/fixtures/linkedin/brand-full.yaml` sets `profile.email` to the sentinel `u8-sentinel(at)example.test`, which matches the schema's `(at)` form. The full fixture's checklist and snapshot JSON are searched for the sentinel, `@`, `(at)`, `mailto:` and the word `location`; any hit fails.
  - Committed-file test (same file): when `out/linkedin.md` and `out/linkedin-published.json` exist, they are searched for `@`, `(at)`, `mailto:` and the brand data address as `loadBrandData` returns it, in both its stored and plain forms. The word `location` is not searched for in the committed files, because Oskari's own writing may use it (R-05 of the requirements review).
- **The email is never written by U8 (NFR6.16, BR6.2).** The only contact text is the fixed `MANUAL_ITEMS` entry in `src/lib/linkedin/copy.ts`: "Contact info: email in LinkedIn's own field, never in About". Oskari enters his address (written in this record only as `oskari.kaipainen(at)hotmail.com`) into LinkedIn's own contact field by hand.
  - Golden test of the "By hand" block (`tests/linkedin/markdown.test.ts`).
  - Source scan (`tests/linkedin/source-scan.test.ts`): every file under `src/lib/linkedin/` and `scripts/linkedin/` is read as text, and the test fails if any holds `hotmail` or `(at)`.
- **Links only to the site itself (NFR6.17, BR1.6).** The renderer has no image or HTML output path. Featured URLs are built only from `siteBase(links.site)` and `pieceHref(slug)`. Field texts are written inside fences, where a Markdown viewer shows them as code, never as links or images.
  - Render test (`tests/linkedin/render.test.ts`): the full fixture's checklist must not contain `![`, `<img` or `<iframe`, and every `http` URL found by `/https?:\/\/[^\s`]+/g` must have the origin of the fixture's `links.site`.

## No network and no secrets

- **No network call (NFR5.25, BR7.1).** Two lint layers stop it:
  - `src/lib/text/**` and `src/lib/linkedin/**` are allow-list fenced (only their own files and named library files may be imported, so no package and no Node built-in passes). They also ban the `githubLibraryGlobals` list (`fetch`, `WebSocket`, `XMLHttpRequest`, `process`, `Bun`, `Date`, `performance`, `globalThis`), `import.meta` and dynamic `import()`.
  - `scripts/linkedin/**` is allow-list fenced too: its own files, four library folders, `node:fs/promises` and `node:path`. It also keeps the explicit `bannedImports([...networkModules, 'child_process'])` paths for a clear message, and bans the globals `fetch`, `WebSocket`, `XMLHttpRequest` and `Bun`.
  - The throwing `fetch` from `tests/setup/no-network.ts` stays on for every U8 test. No U8 test calls `vi.stubGlobal('fetch', ...)`, and the source scan fails if a file under `tests/linkedin/` or `tests/text/` names `stubGlobal`. The scan skips `source-scan.test.ts` itself, which holds the banned words as fixture strings; a case passes such a fixture string under the name of another test file and expects it to be reported.
  - Test: `tests/linkedin/lint.test.ts` lints one sample per banned global and module as a file in each folder; each must be reported, and one clean sample per folder must pass. The exact cases are in `logical-components.md`, "Lint test".
- **No secret and no environment (NFR5.26).**
  - Lint: the `scripts/linkedin/**` block bans `process.env` (`MemberExpression[object.name='process'][property.name='env']`), `import.meta.env` (`MemberExpression[object.type='MetaProperty'][property.name='env']`), and the two other ways to reach `env` through `process`: `MemberExpression[object.name='process'][computed=true]` (`process['env']`), `VariableDeclarator[init.name='process'][id.type='ObjectPattern']` (`const { env } = process`) and `AssignmentExpression[right.name='process'][left.type='ObjectPattern']` (`({ env } = process)`), all in `no-restricted-syntax`. `process.argv`, `process.cwd()` and `process.exit()` stay allowed. Each form has its own lint case. `Bun.env` is already covered by the `Bun` global ban. The library blocks ban `process` and `import.meta` outright.
  - Source scan: every file under `src/lib/linkedin/` and `scripts/linkedin/` fails on `process.env`, a `.env` property access (`/\.env\b/`) or `_TOKEN`.
  - Empty-environment test (`tests/linkedin/env.test.ts`): the test saves `process.env`, assigns `process.env = {}` (Node and Bun both allow replacing the object), runs `main()` of both entry scripts with fixtures and the in-memory port, and restores the saved object in `finally`. Both commands must succeed. The project rule "NEVER commit the GitHub token or any other secret" has nothing to guard in U8, and no secret is set up for it.
- **Never through U7's code (NFR5.27, ADR-005).** Neither U8 folder may import `src/lib/github/**` or `scripts/github/**`, so `scripts/github/api.ts` (the only file allowed `fetch`) is unreachable. Neither may import `src/lib/site/**` or `src/lib/receipts/**`. The shared helpers come from `src/lib/text/markdown.ts` (TS-U8-4).
  - Lint test: one sample per banned import in each folder: `../github/markdown.ts`, `../site/copy.ts` and `../receipts/load.ts` from `src/lib/linkedin/x.ts`; and `../github/api.ts`, `../../src/lib/github/markdown.ts`, `../../src/lib/site/copy.ts`, `../../src/lib/receipts/load.ts` and `../receipts/run.ts` from `scripts/linkedin/x.ts`. Each must be reported.

## Content sources

- **Only public brand data and the writing (NFR8.8, BR1.1, BR7.1).** `scripts/linkedin/sources.ts` loads brand data through U2's `loadBrandData` and the writing through U4's `loadWriting`, both unchanged, and reads the snapshot only through the file port. It reads nothing else. The import allow-lists make the receipts export, the AI-DLC record and the site library unreachable by import.
- **How "every file opened" is observed.** U2's and U4's loaders read through `node:fs/promises` themselves, so a file port cannot see their reads. The design therefore injects the two loaders as a `SourceLoaders` port (default: the real loaders) next to the file port.
  - Test (`tests/linkedin/sources.test.ts`): `bun run linkedin`'s `main()` runs on the real repository root, with recording wrappers around the real loaders and the in-memory file port (so nothing is written to disk). The test collects the brand path, the writing root plus the folders `loadWriting` reads (`GUIDES_DIR`, `NOTES_DIR`, `TERMS_PATH`), and every path the file port read or wrote. It fails on any path outside `src/data/`, `src/content/` and `out/linkedin*`.
- **Fixed text reviewed (NFR7.7, BR2.1).** Every fixed message, heading and by-hand line is in `src/lib/linkedin/copy.ts`; the limit notes are in `src/lib/linkedin/limits.ts`. U9's launch checklist lists both files with C-01 to C-04, next to U7's `copy.ts`.
  - Test (`tests/linkedin/copy.test.ts`): every row of the functional spec's "Messages" table, each broken-snapshot reason and the four by-hand lines are produced word for word by an export of `copy.ts`. A second case reads the other files under `src/lib/linkedin/` and `scripts/linkedin/` and fails if any holds a distinctive phrase of a message, a heading or a by-hand line as a literal (for example `refusing to mark published`, `is out of date`, `What changed since the last publish`, `Contact info`), so fixed text lives in exactly two reviewed files: `copy.ts` for messages, headings and by-hand lines, and `limits.ts` for the four limit notes (`FieldLimit.checked`). Both are on the U9 review list. A third case checks that each `LIMITS` entry's `checked` note is a non-empty one-line string, so the notes cannot silently disappear from the reviewed file.
- **Only lengths, limits and dates as numbers (NFR13.5).** Each length is `measure()` of the text printed beside it, each limit comes from `LIMITS`, each date from brand data or the snapshot. Tests of BR2.2, BR2.3 and BR1.7 prove it. U8 says nothing about the build.

## Determinism and line endings

- **No clock, locale or environment in the render (NFR10.24, BR1.7).** The library bans make `Date`, `process` and `performance` unreachable. Numbers are grouped by `figure()` with a digit loop (TS-U8-2). Sorting uses the default `sort()` and `<` comparisons, which order by UTF-16 code units, never `localeCompare`. The writing order comes from U4's `featured()`, which already uses a code-unit `compareText`.
  - Test (`tests/linkedin/render.test.ts`): the full fixture is rendered twice, with Vitest's fake system time (`vi.useFakeTimers()` and `vi.setSystemTime`) set to two different dates (2027-01-15 and 2031-07-01) between the calls, and the two checklists must be byte-identical. A second case runs `bun run linkedin`'s `main()` twice the same way and compares the written bytes. The checklist must not contain `\r` or start with the bytes `EF BB BF`, and must end with exactly one `\n`.
  - Source scan: every file under `src/lib/linkedin/` and `src/lib/text/` fails on `toLocale`, `Intl.` or `localeCompare`.
- **CRLF never fails the check or churns the files (NFR10.25, BR7.3, BR5.3).** Oskari's checkout has `core.autocrlf=true` and the repository has no `.gitattributes`, so a committed file can be CRLF on disk.
  - One pure function, `normaliseNewlines(text)` in `src/lib/linkedin/render.ts`, turns every `\r\n` into `\n`. `isStale(result, committed)` compares `normaliseNewlines(committed)` with `result.markdown`.
  - Mark published's "rewrite the checklist only if it differs" uses `isStale` too, so a CRLF copy of an up-to-date checklist is never rewritten.
  - The snapshot reader needs no conversion. `JSON.parse` accepts CR LF between tokens, and every field text is stored with `\n` escapes inside JSON strings, so CRLF on disk never changes a value.
  - Tests: a CRLF copy of a fresh render passes `linkedin:check` (`render-script.test.ts`). Mark published with nothing changed and a CRLF checklist records no write (`published-script.test.ts`). A snapshot saved with CRLF parses to the same fields as its LF copy (`snapshot.test.ts`).
  - **CRLF fixtures are built in the test, never committed.** Under `core.autocrlf=true` a committed CRLF fixture would be normalised by git, and the test would silently stop testing CRLF. Each test takes an LF fixture and applies `.replace(/\n/g, '\r\n')`. Golden files are read with CRLF turned into LF, as `tests/github/fixtures.ts` already does, while the byte checks above run on the render itself.

## Staleness and the check command

- **A stale checklist fails `bun run check` (NFR10.26, BR7.3).** `package.json`'s `check` becomes `writing:check`, `profile:check`, `linkedin:check`, then `typecheck`, `lint`, `test`, `build`, `verify:built` (TS-U8-6). A missing `out/linkedin.md`, or one that cannot be read, counts as stale. A broken snapshot exits 1 with its own message before any compare.
  - Test (`tests/linkedin/config.test.ts`): it parses `package.json` and splits `check` on `&&`. The step after `bun run profile:check` must be `bun run linkedin:check`, and `linkedin`, `linkedin:check` and `linkedin:published` must equal the functional spec's values exactly.
- **The check runs where the build runs.** `check.yml` runs `bun run check` on every push, and Vercel's `buildCommand` is `bun run check`. A stale checklist therefore cannot reach the live site's build either. `linkedin:check` reads no environment, so it behaves the same in all three places.

## The snapshot

### Reading and validation

`parseSnapshot(text)` in `src/lib/linkedin/snapshot.ts` returns either a valid snapshot or a `BrokenSnapshot` with the first reason (NFR11.14, BR3.3). Reading has three outcomes, decided in `scripts/linkedin/sources.ts`:

| File | Outcome |
|---|---|
| read fails with `ENOENT` | absent (BR3.2) |
| read fails with any other code | broken: `cannot read (<code>)` |
| read succeeds | `parseSnapshot(text)`: valid or broken |

`parseSnapshot` checks in a fixed order, and the first failing check gives the reason:

1. `JSON.parse` throws: `not valid JSON`.
2. The top-level value is not a plain object (an array, `null`, text, a number or a boolean): `version must be 1 (found nothing)`, because such a value has no `version` key. Otherwise, `version` missing gives `version must be 1 (found nothing)`, and `version` other than the number 1 gives `version must be 1 (found <v>)`, where `<v>` is `JSON.stringify` of the value (so the text `"1"` gives `found "1"`).
3. `markedAt` is not a real calendar date `YYYY-MM-DD`: `markedAt must be a date YYYY-MM-DD`. "Real" is checked by arithmetic (month 1 to 12, day 1 to the month's length, with the Gregorian leap-year rule), because the library may not use `Date`. `2027-02-30` and `2027-13-01` are refused; `2028-02-29` passes.
4. A top-level key other than `version`, `markedAt`, `fields`: `unknown key <key>`.
5. `fields` is missing or is not a plain object: `fields must be an object of texts` (see Assumption 1).
6. A field value that is not text, keys in file order: `fields.<key> must be text`.
7. A field key matching no fieldKey pattern, keys in file order: `unknown field key <key>`.

- **Patterns.** `headline`, `about` and `featured` exactly, and `experience/<id>/<part>`, where `<id>` matches brand data's `KEBAB_CASE` and `<part>` is `title`, `company`, `dates` or `description`. No pattern can match an integer-like key, so JavaScript's integer-key ordering never applies (TS-U8-3).
- **No prototype keys.** Valid fields are returned as a `ReadonlyMap<string, string>`, so a `__proto__` key in a hand-edited file is simply an unknown field key and never touches an object prototype.
- **A broken file is never absent and never overwritten.** Every command stops with `linkedin: out/linkedin-published.json cannot be used: <reason>. Restore it from git; nothing was written.` and exits 1. This happens before render, before any compare and before any write.
- **Tests:**
  - `tests/linkedin/snapshot.test.ts` has one case per reason above, including `2027-02-30`, a missing `fields`, and a top-level `[]` and `null`, each of which must give exactly `version must be 1 (found nothing)`.
  - `tests/linkedin/broken-snapshot.test.ts` drives all three commands against each broken fixture through the in-memory port. Each must exit 1, print the message with that reason, and leave both files byte-identical (the port records no write).
  - A read failing with `EACCES` gives `cannot read (EACCES)`, not absent.

### Writing: stable bytes

`snapshotJson(fields, markedAt)` builds a fresh object with keys `version`, `markedAt`, `fields` in that order. `fields` is filled in `[...keys].sort()` order (UTF-16 code units), so each experience entry's four keys sit together. It returns `JSON.stringify(object, null, 2) + '\n'` (NFR11.15, BR3.4, TS-U8-3).

- `JSON.stringify` writes non-ASCII characters as themselves and emits LF only. The file is UTF-8 without BOM because the port writes the string with `'utf8'`.
- A lone surrogate (broken text pasted into brand data) is written as a `\uXXXX` escape. That is valid JSON, reads back to the same text, and is not a reason to refuse.
- Tests (`tests/linkedin/snapshot.test.ts`):
  - golden file `tests/fixtures/linkedin/golden/snapshot-full.json`;
  - the same fields built in two insertion orders give byte-identical output;
  - `é`, `–` and an astral emoji are stored literally;
  - a lone surrogate is stored as its `\u` escape and `parseSnapshot` returns the same text;
  - every key produced by `buildFields` for the full fixture matches a fieldKey pattern and none is integer-like.
- **Nothing dropped silently (NFR11.16, BR3.5, BR4.3, BR5.1).** The new snapshot is built from the rendered fields only, so its keys are exactly the rendered keys. An entry removed from brand data is listed as "removed - delete it on LinkedIn by hand" on every render until mark published. Only then do its four keys leave the file.
  - Tests: BR5.1's test checks the written keys equal the rendered keys. BR4.3's test checks the removed line comes before Featured and the key group is gone after mark published.
- **The next format change (NFR11.17).** `SNAPSHOT_VERSION = 1` is one exported constant. Today `parseSnapshot` refuses any other version, so "the committed snapshot's version is the current one" holds through BR3.3. At a future version 2, the design is: `parseSnapshot` gains a converter from version 1, `linkedin:check` fails on a committed snapshot whose version is not `SNAPSHOT_VERSION`, and the committed file is converted in the same commit. There is no standing test beyond BR3.3's `version must be 1` case until then.

### Durable writes

Both files go through one real file port, `diskFiles` in `scripts/linkedin/files.ts`, which follows the pattern already in `src/integrations/shown-numbers.ts` (NFR11.18, TS-U8-3):

```text
write(target, text):
  temporary = join(dirname(target), '.' + basename(target) + '.tmp')
  try:
    mkdir(dirname(target), recursive)
    writeFile(temporary, text, 'utf8')        // no 'wx': a crash leftover is overwritten
    rename(temporary, target)                 // replaces the target on Windows too
  catch error:
    rm(temporary, force) and ignore its own failure
    rethrow error                             // the caller reports "not written (<code>)"
```

- **Fixed temporary names.** `out/.linkedin.md.tmp` and `out/.linkedin-published.json.tmp`. A fixed name means at most one leftover per file after a hard crash, and the next write overwrites it. No command ever reads a `.tmp` file.
- **`.gitignore` is not changed.** It is Oskari's own file. A crash between the write and the rename leaves one visible untracked file; that is an accepted residual risk (see "Threats and mitigations").
- **Windows locks.** When an editor, virus scanner or search indexer holds the target open, `rename` fails with `EPERM` or `EBUSY`. The port removes the temporary file and rethrows. The entry script reports the file as not written, with that code as the reason, through `reasonOf(error)`: the error's `code` when it is a string, otherwise its message. Oskari runs the command again. There is no automatic retry, because a retry loop would hide a lock that does not clear.
- **No fsync.** There is no protection against power loss right after a write. BR3.3 reports an empty or truncated snapshot as broken, and git holds the last committed version.
- **The file system calls are injectable.** `diskFiles(fs)` takes a `DiskFs` with `mkdir`, `writeFile`, `rename`, `rm` and `readFile` (default: `node:fs/promises`). It has the shape of `writeShownNumbers`'s `WriteFs` plus `readFile`, and is declared in `scripts/linkedin/files.ts` under its own name rather than reusing `WriteFs`, so a test can make `rename` throw `EPERM` without a real lock.
- **Tests (`tests/linkedin/disk-files.test.ts`, real files under `tests/.tmp/u8-disk/<case>/` only):**
  - a normal write replaces the target and leaves no `.tmp` file;
  - a rename onto a target that is a directory fails, leaves the directory untouched and no `.tmp` file, and rejects;
  - an injected `rename` that throws an error with `code: 'EPERM'` leaves the target unchanged and no `.tmp` file, and `reasonOf` gives `EPERM`;
  - a leftover `.linkedin-published.json.tmp` from an earlier crash is overwritten, and the write succeeds and leaves no `.tmp` file;
  - a read of a missing file gives absent, a read of a directory gives an error with its code.

## Mark published

`scripts/linkedin/published.ts` runs W4 in this order. Each step that can fail exits before the next one starts (NFR11.11 to NFR11.13, BR5.1 to BR5.4, BR7.5):

| Step | Failure | Exit | Writes |
|---|---|---|---|
| 1. Any argument | `linkedin: unknown option <option>`, before any read | 1 | none |
| 2. Load brand data and writing | `linkedin: <loader message>` lines | 1 | none |
| 3. Read the snapshot | broken: the broken-snapshot message | 1 | none |
| 4. Render | any problem: `linkedin: refusing to mark published: <n> problem(s)`, each problem, `Nothing written.` | 1 | none |
| 5. Snapshot exists and changes list empty | the checklist is written only if `isStale`; `linkedin: nothing changed since <markedAt>; snapshot kept` | 0 | at most the checklist |
| 6. Write the snapshot (`markedAt` from the clock) | `linkedin: cannot write out/linkedin-published.json (<reason>). Nothing written.` | 1 | none |
| 7. Re-render with the new snapshot, write the checklist | `linkedin: snapshot written, but cannot write out/linkedin.md (<reason>). Run bun run linkedin before you commit.` | 1 | the snapshot only |
| 8. Done | `linkedin: marked published on <markedAt> (<n> field(s)); commit out/linkedin-published.json and out/linkedin.md together` | 0 | both |

- **Refusal writes nothing.** Steps 1 to 4 never call `files.write`. A test per problem kind (used draft, site address, featured draft piece, over limit, role mismatch, no current position), plus unknown option, each broken reason and a loader failure, runs against the in-memory port. Each fails unless the exit is 1, the message names the cause, and the port recorded no write.
- **The 19-problem refusal uses a fixture.** `tests/fixtures/linkedin/brand-today.yaml` is a copy of today's all-drafts brand data, so editing `src/data/brand.yaml` never changes the test. The run on the real brand data is a one-time Build and Test observation.
- **Snapshot first, checklist second (NFR11.12).** The in-memory port can fail the n-th write. Failing the first write must leave both files byte-identical. Failing the second must leave the checklist byte-identical and print the "snapshot written" message. A third test then runs `linkedin:check` on that state and must exit 1.
- **Nothing changed writes nothing (NFR11.13, BR5.3).** Two runs with clocks a day apart: the second records no write, and `markedAt` keeps the first date. With an up-to-date checklist on disk, also as a CRLF copy, no write at all is recorded. In step 5, a failed checklist write reports `linkedin: cannot write out/linkedin.md (<reason>)` and exits 1 (Assumption 2).
- **`markedAt` from the injected clock only (NFR10.29, TS-U8-5).** `localDate(date)` in `published.ts` formats `getFullYear()`, `getMonth() + 1` and `getDate()`, zero-padded. The library receives `markedAt` as text.
  - Tests: a clock at 23:30 local time on 2027-01-15 gives `2027-01-15`, and a clock at 00:30 local time gives that local day. Both clocks are built with `new Date(2027, 0, 15, 23, 30)`, which is local time on any machine.
  - A source scan of `scripts/linkedin/` fails unless `new Date(` occurs exactly once, in `published.ts`'s `defaultDeps()`.

## Performance

- **Budget (NFR10.27, NFR9.2).** `render()` is linear in the number of fields: a few dozen strings, a sort of a few dozen keys, and one string build. The cost of a command is dominated by U2's and U4's loaders, which `profile:check` already runs in under 5 seconds (U7 NFR10.17).
  - `render()` under 1,000 ms on the real brand data and writing: a test in `tests/linkedin/render.test.ts` loads the real files, then times `render()` alone with `performance.now()`. That is allowed in tests, which are outside the lint fences.
  - Each of `bun run linkedin`, `linkedin:check` and `linkedin:published` under 5 seconds on Oskari's computer: timed by hand at Build and Test, and the times are recorded there.
  - `bun run check` under 3 minutes in `check.yml` (U5 NFR10.13): the run time of the U8 commit's `check.yml` run.
- **No caching, no parallel work.** Nothing is worth caching at this size, and a cache would be one more file that could go stale. U8 costs no money: no service, account, API or token, and only free public-repository CI minutes (NFR9.2).

## Threats and mitigations

| Threat | Mitigation | Checked by |
|---|---|---|
| The email, a location or a phone number reaches a public committed file | The field builder never reads `profile.email`; brand data has no location or phone; the contact line is fixed text (NFR6.15, NFR6.16) | `privacy.test.ts` on fixtures and the committed files; the `hotmail` and `(at)` source scan |
| The checklist loads or links to another site | No image or HTML output path; URLs only from `siteBase` and `pieceHref` (NFR6.17) | the origin test in `render.test.ts` |
| A network call, a token or an environment secret creeps into U8 | Allow-list import fences, global bans, syntax bans on `process.env`, `process[...]`, destructuring `process` and `import.meta.env`; the throwing `fetch` (NFR5.25, NFR5.26) | `lint.test.ts`; the source scan; `env.test.ts` |
| U8 picks up `fetch` or the token through U7's code | Neither U8 folder may import GitHub code; helpers come from `src/lib/text` (NFR5.27) | `lint.test.ts` import cases |
| The checklist publishes receipts, record or private data | Import allow-lists; loaders injected and their paths recorded (NFR8.8) | `sources.test.ts` path test |
| The check fails on one machine and passes on another, or CRLF churns the files | No clock, locale or `Intl`; `normaliseNewlines` before every compare; CRLF fixtures built in tests (NFR10.24, NFR10.25) | two-clock test; CRLF tests; source scan |
| A stale checklist is committed and Oskari pastes old text | `linkedin:check` right after `profile:check` in `check`, locally, in Actions and on Vercel (NFR10.26) | `config.test.ts`; `render-script.test.ts` |
| Mark published records drafts or over-limit text | Refuse on any problem before any write (NFR11.11) | one refusal test per kind, write count 0 |
| A failed write leaves Oskari unsure which file changed | Snapshot first; distinct messages per step (NFR11.12) | the failing-n-th-write tests |
| A broken snapshot is treated as "never", or overwritten | Three-way read result; stop before render (NFR11.14) | `broken-snapshot.test.ts` |
| A field disappears from the snapshot without being shown | New snapshot equals the rendered keys; removed entries listed first (NFR11.16) | BR4.3 and BR5.1 tests |
| A failed write or rename truncates a file | Temporary file plus rename; cleanup on failure (NFR11.18) | `disk-files.test.ts` |
| A hand-edited snapshot uses `__proto__` or other odd keys | Fields held in a `Map`; unknown keys refused | `snapshot.test.ts` |
| A test writes over Oskari's real `out/` files | The harness always passes the in-memory port; only `disk-files.test.ts` touches disk, under `tests/.tmp/` (NFR10.31) | the test-file scan in `source-scan.test.ts` |

### Accepted residual risks

- **A crash between the write and the rename leaves `out/.<name>.tmp`.** It is one visible untracked file that no command reads, and the next write overwrites it, or Oskari deletes it. `.gitignore` is Oskari's file and is not changed; ignoring the pattern is his decision to make later.
- **Power loss right after a write can leave an empty target (no fsync).** BR3.3 reports the snapshot as broken, and git restores the last committed version.
- **Two U8 commands run at the same moment** would share the fixed temporary names, and the later rename wins. Oskari is the only user and runs these by hand, one at a time. The worst case is a checklist that `linkedin:check` then reports as stale.
- **An editor adds a BOM or duplicate keys to the snapshot.** A BOM makes `JSON.parse` fail, which reports "not valid JSON", so the file is broken, never misread. With duplicate keys, `JSON.parse` keeps the last value, so a duplicated hand edit is read as that value. Git history shows the edit.
- **LinkedIn's limits or its way of counting differ from `LIMITS` and `measure()`.** A field can pass here and be refused there. This stays until Oskari confirms the limits in LinkedIn's editor (U9 by-hand item). The full text is always kept and never cut (BR2.4).
- **Someone with push access to `main` edits the snapshot to hide a change.** Oskari is the only person with push access, and the snapshot's history is in git.

## Test design per NFR

| NFR | Proved by | Test file |
|---|---|---|
| NFR5.25 | one lint sample per banned global and module, per folder, plus a clean sample; no `stubGlobal` in U8 tests | `tests/linkedin/lint.test.ts`, `tests/linkedin/source-scan.test.ts` |
| NFR5.26 | `process.env`, `.env`, `_TOKEN` scan; `main()` of both commands with `process.env = {}` | `tests/linkedin/source-scan.test.ts`, `tests/linkedin/env.test.ts` |
| NFR5.27 | one lint sample per banned import, per folder | `tests/linkedin/lint.test.ts` |
| NFR6.15 | sentinel email fixture scan; committed-file scan | `tests/linkedin/privacy.test.ts` |
| NFR6.16 | "By hand" golden; `hotmail` and `(at)` source scan | `tests/linkedin/markdown.test.ts`, `tests/linkedin/source-scan.test.ts` |
| NFR6.17 | no `![`, `<img`, `<iframe`; every URL on the site's origin | `tests/linkedin/render.test.ts` |
| NFR7.7 | every message from `copy.ts`; no fixed text elsewhere | `tests/linkedin/copy.test.ts` |
| NFR8.8 | recorded loader and port paths | `tests/linkedin/sources.test.ts` |
| NFR9.2 | the NFR10.27 timings | `tests/linkedin/render.test.ts`; Build and Test |
| NFR10.24 | two-clock byte identity; no CR, no BOM, one final LF; locale scan | `tests/linkedin/render.test.ts`, `tests/linkedin/source-scan.test.ts` |
| NFR10.25 | CRLF checklist passes the check; CRLF up-to-date checklist not rewritten; CRLF snapshot parses the same | `tests/linkedin/render-script.test.ts`, `tests/linkedin/published-script.test.ts`, `tests/linkedin/snapshot.test.ts` |
| NFR10.26 | stale, missing, CRLF and up-to-date-with-warnings cases; `package.json` order | `tests/linkedin/render-script.test.ts`, `tests/linkedin/config.test.ts` |
| NFR10.27 | `render()` under 1,000 ms on real files; command and CI timings by hand | `tests/linkedin/render.test.ts`; Build and Test |
| NFR10.28 | library lint samples; entry scripts import without running and are driven through `main()` | `tests/linkedin/lint.test.ts`, `tests/linkedin/render-script.test.ts`, `tests/linkedin/published-script.test.ts` |
| NFR10.29 | 23:30 and 00:30 local clocks; one `new Date(` | `tests/linkedin/published-script.test.ts`, `tests/linkedin/source-scan.test.ts` |
| NFR10.30 | the three thresholds carry `lines: 80` | `tests/linkedin/config.test.ts`; the floors themselves in `bun run test` |
| NFR10.31 | the test-file scan, which skips `source-scan.test.ts` itself and is shown to flag a fixture text given another test file's name; offline run once at Build and Test | `tests/linkedin/source-scan.test.ts`; Build and Test |
| NFR10.32 | U7's tests unchanged except the moved cases; re-exports are the same functions; `profile:check` passes | `tests/text/markdown.test.ts`, `tests/github/*`; `bun run check` |
| NFR11.11 | one refusal per problem kind, unknown option, broken snapshot, loader failure; 19-problem fixture | `tests/linkedin/published-script.test.ts`, `tests/linkedin/broken-snapshot.test.ts` |
| NFR11.12 | fail first write, fail second write, then `linkedin:check` | `tests/linkedin/published-script.test.ts` |
| NFR11.13 | two clocks, no second write; up-to-date checklist, no write | `tests/linkedin/published-script.test.ts` |
| NFR11.14 | one case per broken reason, on all three commands | `tests/linkedin/snapshot.test.ts`, `tests/linkedin/broken-snapshot.test.ts` |
| NFR11.15 | golden; two insertion orders; literal non-ASCII; lone surrogate round-trip | `tests/linkedin/snapshot.test.ts` |
| NFR11.16 | written keys equal rendered keys; removed line then key gone | `tests/linkedin/published-script.test.ts`, `tests/linkedin/changes.test.ts` |
| NFR11.17 | BR3.3's `version must be 1` case only, until a version 2 exists | `tests/linkedin/snapshot.test.ts` |
| NFR11.18 | normal write, directory target, injected `EPERM`, crash leftover | `tests/linkedin/disk-files.test.ts` |
| NFR13.5 | BR2.2, BR2.3 and BR1.7 tests | `tests/linkedin/limits.test.ts`, `tests/linkedin/render.test.ts` |

## Not designed here

- Setting anything on LinkedIn, or reading the live profile: LinkedIn has no API for personal profiles.
- Confirming the four limits and the emoji count in LinkedIn's editor (U9 by-hand item).
- The content of `brand.yaml`, including the headline draft that is due to be rewritten around Oskari's title, Software Engineer (U2 content and the U9 review).
- Ignoring `out/.*.tmp` in `.gitignore`: Oskari's own decision, not part of this Unit.

## Sources

- `construction/u8-linkedin-checklist/nfr-requirements/security-requirements.md`: every NFR row, "Threats considered", "Not in this Unit", and the review fixes R-01 to R-06.
- `construction/u8-linkedin-checklist/nfr-requirements/tech-stack-decisions.md`: TS-U8-1 to TS-U8-7.
- `construction/u8-linkedin-checklist/functional-design/functional-spec.md`: W1 to W5, "The checklist file", "The snapshot file", "Messages" and the broken-snapshot reasons, "Module layout" steps 1 to 6, "Edge cases", "Hand-offs", and both "Review fixes" sections.
- `construction/u8-linkedin-checklist/functional-design/rules.md`: BR1.1 to BR1.7, BR2.1 to BR2.4, BR3.1 to BR3.5, BR4.1 to BR4.5, BR5.1 to BR5.4, BR6.1 to BR6.3, BR7.1 to BR7.5; `entities.md`: ChecklistField, PublishSnapshot, ManualItem, Change, ChecklistProblem, RenderResult.
- `construction/u7-github-profile/nfr-design/security-design.md` and `logical-components.md`, including its "Review fixes" (format, the defence-layer table, the `Date` type-only lint case).
- Code: `eslint.config.ts` (`networkModules`, `bannedImports`, `githubLibraryGlobals`, the U7 blocks), `vitest.config.ts`, `package.json` (`check` chain), `vercel.json` (`buildCommand`), `.github/workflows/check.yml` (`bun run check`), `tests/setup/no-network.ts`, `tests/github/lint.test.ts`, `tests/github/fixtures.ts` (CRLF-normalised golden reads), `src/lib/github/markdown.ts`, `scripts/github/render.ts` (`main()`, `reasonOf`), `scripts/github/sources.ts`, `src/integrations/shown-numbers.ts` (`WriteFs`, temporary file and rename with cleanup), `scripts/receipts/run.ts`, `src/lib/brand/load.ts` and `src/lib/writing/load.ts` (they read through `node:fs/promises` themselves), `src/lib/writing/order.ts` (code-unit `compareText`), `src/lib/brand/schema.ts` (`KEBAB_CASE`, `PARENTHESIS_EMAIL`), `.gitignore` (`tests/.tmp/`), `.prettierignore` (`out`, `tests/fixtures`).
- Memory: `project.md` Forbidden (never commit a secret); `team.md` Testing Posture and Deployment; construction phase rules (error handling at file I/O, happy path plus two edge cases, no hardcoded secrets, validate input at system boundaries).

## Assumptions & Open Questions

1. **Interpretation: a snapshot with a missing or non-object `fields` gets the reason `fields must be an object of texts`.** BR3.3 counts "a missing or wrong-typed key" as broken, but the functional spec's reason list has no wording for this case. The other missing keys fit existing reasons: a missing `version` gives `version must be 1 (found nothing)`, and a missing `markedAt` gives the `markedAt` reason. Code Generation adds this one reason to `copy.ts` and to the "Messages" list. The checks run in the listed order, keys in file order, and the first failing check is reported.
2. **Interpretation: in mark published's "nothing changed" branch, a failed checklist write uses W2's message** `linkedin: cannot write out/linkedin.md (<reason>)` and exits 1, because no snapshot was written.
3. **Interpretation: the two loaders are injected as a `SourceLoaders` port.** NFR8.8's test asks for "every file the file port opens", but U2's and U4's loaders read files themselves. Injecting them, with the real loaders as the default, lets the test record their paths without changing either loader.
4. **Interpretation: a checklist that exists but cannot be read counts as stale** in `linkedin:check`, the same as a missing one.
