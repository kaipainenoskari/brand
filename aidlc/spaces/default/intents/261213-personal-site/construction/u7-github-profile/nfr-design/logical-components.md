Builds on: `security-design.md` (this folder), `construction/u7-github-profile/nfr-requirements/` (`security-requirements.md` NFR5.11 to NFR11.10; `tech-stack-decisions.md` TS-U7-1 to TS-U7-9 and its "Review fixes", which override earlier text), `functional-design/` (`functional-spec.md` W1 to W5, "Messages", "Module layout", "What is testable without a network" and both "Review fixes" sections; `rules.md`; `entities.md`), U5's `construction/u5-site-pages/nfr-design/logical-components.md` (format), and the code: `src/lib/brand/load.ts`, `schema.ts`; `src/lib/writing/paths.ts`, `order.ts`, `schema.ts`, `types.ts`, `load.ts`; `src/lib/receipts/commit.ts`; `src/lib/site/copy.ts`, `src/lib/site/views/home.ts`, `views/loop.ts`, `src/pages/guides/[slug].astro`; `scripts/writing-check.ts`, `scripts/receipts/run.ts`; `eslint.config.ts`, `vitest.config.ts`, `package.json`, `.github/workflows/check.yml`, `.prettierignore`, `vercel.json`, `tests/lint-no-network.test.ts`, `tests/site/copy.test.ts`.

# Logical components: u7-github-profile

U7 is a `library` Unit with no server and no page. Its code runs in three places: the check command, the render-only command, and one hand-started GitHub Actions job. The code is split by what it may touch:

- **Pure TypeScript in `src/lib/github/`** holds every rule: render, problems, compare, plan, preflight order, report. It reads no file, environment variable, clock or network. All of it is tested with fixtures and a fake client.
- **Thin I/O in `scripts/github/`** joins the pure code to the world. Two entry scripts read and write files and print. The one adapter, `api.ts`, is the only code that calls the network and the only code that holds the token.
- **`.github/workflows/profile.yml`** runs publish, and a test checks every rule of it.

## Placement rules

1. **The network lives in `scripts/github/api.ts` only.** It is the only file allowed the global `fetch`, and no file in U7 may import a network module.
2. **The token never enters `src/lib/github/`.** `publish()` gets a picked `PublishEnv` without it and a `connect` callback, and only `api.ts` reads `PROFILE_TOKEN` (`security-design.md`, "The token closure in the adapter").
3. **`src/lib/github/` imports only its own files, `src/lib/brand/`, `src/lib/writing/` and `src/lib/receipts/commit.ts`.** Value imports from those libraries come only from their pure modules; the loaders are type imports only. It never imports the site library or any other receipts module (BR7.1, NFR8.7).
4. **Nothing imports `scripts/github/`** except its own entry scripts and the tests. U9 calls `render()` from `src/lib/github/render.ts`, never a script (functional spec "Hand-offs").
5. **Entry scripts keep `main()` thin and export it.** As `scripts/writing-check.ts` does, each script exports `main(...)`, which returns the exit code. The script runs it only under `if (import.meta.main)`, so tests import and drive it in-process (NFR10.20).

- **Chosen: the pure `publish()` returns a `PublishReport`, and the entry script prints its lines and appends the summary.** Every rule that decides what is said stays pure and testable. The only I/O left in the entry script is "print these lines, append this text to this file", tested once with an injected writer.
- **Rejected: passing a summary-writer callback into `publish()`,** as NFR10.18 words it. That would work too, but it puts an I/O call inside the rule code for no gain. The report already holds the exact lines (entities `PublishReport.lines`). See Assumption 1.

## Module inventory

### Pure library

All files are in `src/lib/github/`. "Fails" means returns a value describing the failure, never a throw, unless stated.

| Module | Exports (signatures) | Responsibility | Rules |
|---|---|---|---|
| `markdown.ts` | `oneLine(value: string): string`; `escapeText(value: string): string`; `escapeLineStart(value: string): string`; `type SiteBase = { kind: 'origin'; origin: string } \| { kind: 'draft' } \| { kind: 'not-origin'; value: string }`; `siteBase(site: string): SiteBase`; `encodeTarget(url: string): string`; `linkOrText(label: string, target: string \| undefined): string` | One-line text; inline, line-start and bare-URL escaping; the site origin rule; link targets with `(` and `)` percent-encoded; plain label when the target is a draft or missing. U8 may reuse it (ADR-005) | BR1.8 to BR1.10 |
| `pieces.ts` | `interface ProfilePieces { method: { anchor: WorkAnchor; guide: Guide \| undefined }[]; latest: Piece[] }`; `selectPieces(writing: LoadedWriting): ProfilePieces` | The two method guides in `WORK_ANCHORS` order and `latest([...guides, ...notes], 3)`, Home's call. Shared by `readme.ts` and `problems.ts`, so the README and the problem list can never pick different pieces | BR1.3, BR1.6 |
| `readme.ts` | `renderReadme(brand: LoadedBrandData, writing: LoadedWriting): string` | The README in BR1.2's block order, from `copy.ts` headings, `METHOD_TITLES`, `pieceHref` and the brand data; email from `displayEmail` only; LF joins and one trailing LF | BR1.1 to BR1.12 |
| `fields.ts` | `interface ProfileFieldValues { name: string; bio: string; website: string }`; `renderFields(brand: LoadedBrandData): ProfileFieldValues`; `fieldsJson(fields: ProfileFieldValues): string` | The three fields copied as stored; pretty JSON, two-space indent, keys in order, one trailing LF | BR2.1, BR2.2, BR7.2 |
| `problems.ts` | `type ProblemKind = 'brand-draft' \| 'site-address' \| 'piece-draft' \| 'missing-guide'`; `interface ProfileProblem { kind: ProblemKind; where: string; message: string }`; `findProblems(brand: LoadedBrandData, writing: LoadedWriting): ProfileProblem[]` | Used brand data drafts in file order (only the paths BR3.1 lists), the site-address problem, missing guides, then draft pieces in README order, each file once | BR3.1 |
| `render.ts` | `interface RenderResult { readme: string; fields: ProfileFieldValues; problems: ProfileProblem[] }`; `render(brand: LoadedBrandData, writing: LoadedWriting): RenderResult`; `OUT_FILES = { readme: 'out/github/README.md', fields: 'out/github/fields.json' } as const`; `type OutFile = 'README.md' \| 'fields.json'`; `staleFiles(result: RenderResult, committed: Record<OutFile, string \| undefined>): OutFile[]` | The one render that `bun run profile`, `profile:check`, publish and U9 use. The staleness compare reads CR LF as LF, and treats a missing file as stale | W1, BR7.3 |
| `copy.ts` | `README_COMMENT`, `HEADINGS`, `NO_PIECES`, `OPERATIONS` (the eight operation names), and one function or constant per row of the functional spec's "Messages" table (for example `notInActions()`, `notMain(ref)`, `noToken(repository)`, `staleFile(file)`, `updated(parts, shortCommit)`) | Every fixed word U7 prints or writes; nothing else in U7 holds message text. On the U9 content review list (NFR7.6) | Messages, NFR7.6 |
| `client.ts` | `type FieldName = 'name' \| 'bio' \| 'website'`; `interface RepoRef { owner: string; name: string }`; `interface RemoteUser { login: string; id: number; name: string \| null; bio: string \| null; website: string \| null }`; `type StoredFields = Record<FieldName, string \| null>`; `interface RemoteReadme { sha: string; bytes: Uint8Array \| undefined }`; `interface CommitIdentity { name: string; email: string }`; `interface ReadmeWrite { branch: string; message: string; text: string; sha: string \| undefined; author: CommitIdentity }`; `type Operation`; `interface GitHubClient` (below); `class GitHubError extends Error { readonly operation: Operation; readonly status: number \| null }`; `MESSAGE_MAX = 200`; `shapeMessage(raw: string): string` | The port and its error type, plus the pure message shaping | BR6.6, NFR5.23 |
| `compare.ts` | `type ReadmePlan = 'create' \| 'update' \| 'same'`; `interface PublishPlan { readme: ReadmePlan; fieldChanges: FieldName[] }`; `planReadme(rendered: string, remote: RemoteReadme \| undefined): ReadmePlan`; `planFields(rendered: ProfileFieldValues, remote: StoredFields): FieldName[]`; `storedMismatches(sent: Partial<Record<FieldName, string>>, stored: StoredFields): FieldName[]`; `planPublish(render: RenderResult, remote: { readme: RemoteReadme \| undefined; fields: StoredFields }): PublishPlan` | Byte compare through `TextEncoder`, with missing bytes counting as different; field compare with null read as empty text, in the fixed order; the BR2.3 check of stored values | BR5.1, BR5.3, BR2.3, NFR11.10 |
| `publish.ts` | `interface PublishEnv { GITHUB_ACTIONS?: string; GITHUB_REF?: string; GITHUB_REPOSITORY?: string; GITHUB_SHA?: string; VERCEL_GIT_COMMIT_SHA?: string }`; `type Connect = () => GitHubClient \| undefined`; `type FailedCheck` (the nine PreflightResult values); `interface PreflightResult { status: 'ready' \| 'stopped'; failedCheck?: FailedCheck; message?: string; remote?: RemoteProfile }`; `preflight(env: PublishEnv, handle: string, connect: Connect): Promise<{ result: PreflightResult; client?: GitHubClient }>`; `publish(render: RenderResult, handle: string, env: PublishEnv, connect: Connect): Promise<PublishReport>` | The run order: refuse on problems; BR4.1 to BR4.5 in order with the "Preflight error mapping" (`security-design.md`); short commit through `resolveBuildCommit(env)`; README compare, guarded write, one re-read; fields compare, write, stored-value check; the outcome | BR3.3, BR4.1 to BR4.7, BR5.1 to BR5.5, BR6.1 to BR6.4 |
| `report.ts` | `type PublishOutcome` (the seven values in entities); `interface PublishReport { outcome: PublishOutcome; readme: 'changed' \| 'unchanged' \| 'failed' \| 'unknown' \| 'not-tried'; fields: Record<FieldName, 'changed' \| 'unchanged' \| 'failed' \| 'not-tried'>; lines: string[]; error?: string; exitCode: 0 \| 1 }`; `formatError(error: GitHubError): string`; `summaryMarkdown(report: PublishReport): string` | The report lines from `copy.ts`; exit code 0 only for nothing-changed and updated; the summary section headed "GitHub profile publish", each line escaped with `escapeText` so GitHub's text cannot add Markdown to the summary page | BR6.4 to BR6.6 |

`GitHubClient` (in `client.ts`). Each method makes exactly one request, returns checked values, and throws only `GitHubError`:

| Method | Returns | Request (in `api.ts`) |
|---|---|---|
| `getUser()` | `RemoteUser` | `GET api /user` |
| `getRepository(repo: RepoRef)` | `{ defaultBranch: string }` | `GET api /repos/<owner>/<name>` |
| `canPush(repo: RepoRef)` | `boolean`: `true` for 200, `false` for 401, 403 or 404; anything else throws | `GET git /<owner>/<name>.git/info/refs?service=git-receive-pack` |
| `getReadme(repo: RepoRef, branch: string, purpose: 'read' \| 're-read')` | `RemoteReadme \| undefined` (404 gives `undefined`) | `GET api /repos/<owner>/<name>/contents/README.md?ref=<branch>` |
| `putReadme(repo: RepoRef, write: ReadmeWrite)` | `void` | `PUT api /repos/<owner>/<name>/contents/README.md` |
| `updateProfile(changes: Partial<Record<FieldName, string>>, purpose: 'probe' \| 'update')` | `StoredFields` | `PATCH api /user`, body built key by key, `website` sent as `blog` |

`purpose` only picks the operation name in a `GitHubError` (`README read` or `README re-read`, `profile probe` or `profile update`). It changes nothing in the request.

### Adapter and entry scripts

All files are in `scripts/github/`.

| Module | Exports (signatures) | Responsibility | Failure behaviour |
|---|---|---|---|
| `api.ts` | `ORIGINS`, `USER_AGENT`, `API_VERSION`, `TIMEOUT_MS` (constants); `connectFromEnv(env: Record<string, string \| undefined>): GitHubClient \| undefined`; `createGitHubClient(token: string): GitHubClient` | The real `GitHubClient`. It holds one private `request(origin, path, ...)`, the Zod answer schemas, Base64 encoding and decoding through `Buffer`, error shaping and redaction (`security-design.md`, "The adapter's requests", "Checked answers", "Error text"). About 150 lines. It never retries | every failure is a `GitHubError` with operation, status and shaped message; nothing else escapes |
| `sources.ts` | `interface SourceInputs { root: string; brandPath: string; termsFile?: string }`; `defaultInputs(root?: string): SourceInputs`; `loadSources(inputs: SourceInputs): Promise<{ brand: LoadedBrandData; writing: LoadedWriting }>`; `loaderMessage(error: unknown): string[]` | Calls U2's `loadBrandData` and U4's `loadWriting`, shared by both entry scripts. Turns a loader failure into `profile: <message>` lines (one per issue for a `WritingError`) | rethrows nothing; the entry script prints the lines and exits 1 (BR3.4) |
| `render.ts` | `interface RenderOutput { log(line: string): void; warn(line: string): void; error(line: string): void }`; `interface RenderFiles { read(path: string): Promise<string \| undefined>; write(path: string, text: string): Promise<void> }`; `main(args?: readonly string[], inputs?: SourceInputs, out?: RenderOutput, files?: RenderFiles): Promise<number>` | `bun run profile` (no argument): load, render, warn, create `out/github/` and write both files. `profile:check` (`--check`): load, render, warn, read both files, report stale files. Any other argument prints `profile: unknown option <arg>` and exits 1 | exit 1 on loader failure, a stale or missing file, an unknown option, or a failed write (`profile: cannot write <path>: <reason>`) |
| `publish.ts` | `interface PublishDeps { env: Record<string, string \| undefined>; inputs: SourceInputs; out: { log(line: string): void; error(line: string): void }; appendFile(path: string, text: string): Promise<void>; connect(env: Record<string, string \| undefined>): GitHubClient \| undefined }`; `pickPublishEnv(env: Record<string, string \| undefined>): PublishEnv`; `main(deps?: PublishDeps): Promise<number>` | `bun run profile:publish`: load and render; call `publish(render, handle, pickPublishEnv(env), () => deps.connect(deps.env))`; print the report lines (standard output when the exit code is 0, standard error otherwise); append `summaryMarkdown(report)` to `GITHUB_STEP_SUMMARY` when it is set. Defaults: `process.env`, `console`, `node:fs/promises` `appendFile` and `connectFromEnv` | loader failure: the lines, also appended to the summary, then exit 1. An unexpected exception: `profile: unexpected error (<error name>)` and exit 1, with no message text, because only `api.ts` can redact. A summary append failure is printed as `profile: cannot write the summary page: <reason>` and keeps the report's exit code |

TS-U7-2 holds throughout: the scripts use only `fetch`, `AbortSignal.timeout`, `Buffer`, `TextEncoder` and `node:fs/promises`. They use no `Bun.*` API, so Vitest under Node runs them in-process.

### Workflow

| File | Holds |
|---|---|
| `.github/workflows/profile.yml` | The job in `security-design.md`, "The publish workflow": trigger, permissions, concurrency, the `profile` Environment, the seven steps, the timeouts. It is written in Code Generation; `check.yml` is not changed |

### Moved into the writing library

BR1.12 and the "Module layout" proposal move two of U5's helpers into the writing library, so `src/lib/github/` never imports the site library and the README and Home cannot drift:

| Helper | From | To | U5 files changed | U5 files untouched |
|---|---|---|---|---|
| `METHOD_TITLES` | `src/lib/site/copy.ts` | `src/lib/writing/schema.ts`, next to `WORK_ANCHORS`: `{ '#agent-graph': 'Agent graph', '#loop': 'Loop' } as const satisfies Record<WorkAnchor, string>` | `copy.ts`: the definition is replaced by `export { METHOD_TITLES } from '../writing/schema.ts'`. `views/home.ts` imports it from `../../writing/schema.ts` | `tests/site/copy.test.ts`: it reads every export of `copy.ts` with `import * as copy`, so the re-export keeps the titles inside its term and draft checks |
| `pieceHref(slug: string): string` (returns `/guides/<slug>/`) | `src/lib/site/views/home.ts` | `src/lib/writing/paths.ts` | `views/home.ts`: the definition is replaced by `import { pieceHref } from '../../writing/paths.ts'` plus `export { pieceHref }` | `views/loop.ts` and `src/pages/guides/[slug].astro` still import it from `home.ts` |

- **Chosen: move the definitions and keep re-exports at the old places.** There is one definition each, so drift is impossible. No U5 importer, page or test has to change in the same commit, and `bun run typecheck` (`astro check` plus `tsc`) proves it. A test asserts that the re-exported value is the same object as the writing library's (`copy.METHOD_TITLES === METHOD_TITLES`, `home.pieceHref === pieceHref`).
- **Rejected: move and rewrite every importer, with no re-export.** It gives one import path, but it touches `loop.ts`, a page and the copy test's coverage of the titles, for no behaviour change.
- **Rejected: have `src/lib/github` define its own titles and link path.** That is the drift BR1.12 exists to prevent.

Both moved values are pure and fall under the existing `src/lib/writing/**` lint block, which already bans the network and `child_process`.

## Dependency direction and lint fences

```mermaid
flowchart TD
  WF[profile.yml] --> PS[scripts/github/publish.ts]
  PKG[package.json scripts] --> RS[scripts/github/render.ts]
  PKG --> PS
  RS --> SRC[scripts/github/sources.ts]
  PS --> SRC
  PS --> API[scripts/github/api.ts]
  RS --> LIB[src/lib/github]
  PS --> LIB
  API --> CL[src/lib/github/client.ts]
  SRC --> BR[src/lib/brand]
  SRC --> WR[src/lib/writing]
  LIB --> BR
  LIB --> WR
  LIB --> CM[src/lib/receipts/commit.ts]
  U9[U9 consistency check] --> LIB
  SITE[src/lib/site] --> WR
```

Text version: the workflow and the package scripts start the two entry scripts. Both use `sources.ts` to load brand data and writing. Both call the pure library, and only publish builds the adapter. The adapter depends only on the client types and shaping in `src/lib/github/client.ts`. The pure library depends on the brand and writing libraries and on `commit.ts`, and nothing in it points back at `scripts/` or at the site. The site library and U7 meet only in the writing library (`METHOD_TITLES`, `pieceHref`, `latest`).

`eslint.config.ts` gains three things:

- the existing `bannedImports(modules)` helper takes an optional `message` argument, so the new blocks name U7 in their messages;
- a `githubImportPatterns` constant;
- the blocks below.

No existing block's `files` matches the new folders. In every new block each option (`no-restricted-imports`, `no-restricted-globals`, `no-restricted-syntax`) is set once, with all its entries in one array. No file in `scripts/github/` or `src/lib/github/` is matched by two blocks that set the same option, because flat config would let the later one silently replace the earlier. No second rule for the same purpose (such as `@typescript-eslint/no-restricted-imports`) is added.

| Block | `files` / `ignores` | `no-restricted-imports` | `no-restricted-globals` | `no-restricted-syntax` |
|---|---|---|---|---|
| G1 pure library | `src/lib/github/**/*.ts` | `patterns`: the allow-list regex (P1) and the loaders type-only regex (P2) below | `fetch`, `WebSocket`, `XMLHttpRequest`, `process`, `Bun`, `Date`, `performance`, `globalThis` | `MetaProperty` (any `import.meta`, so `import.meta.env` too); `ImportExpression` (dynamic `import()`, which `no-restricted-imports` does not see) |
| S1 scripts, imports | `scripts/github/**/*.ts` | `paths`: `bannedImports([...networkModules, 'child_process'], <U7 message>)`; `patterns`: `githubImportPatterns` (P3) | not set here | not set |
| S2 scripts, globals | `scripts/github/**/*.ts`, ignores `scripts/github/api.ts` | not set here | `fetch`, `WebSocket`, `XMLHttpRequest`, `Bun`, with "Only scripts/github/api.ts calls the network" | not set |
| S3 the adapter | `scripts/github/api.ts` | not set here (S1 applies) | `WebSocket`, `XMLHttpRequest`, `Bun` (so `fetch` is allowed) | not set |

```text
P1 regex: ^(?!\./[a-z0-9-]+\.ts$|\.\./(?:brand|writing)/[a-z0-9-]+\.ts$|\.\./receipts/commit\.ts$)
   "src/lib/github imports only its own files, src/lib/brand, src/lib/writing and src/lib/receipts/commit.ts (BR7.1, NFR10.18)"
P2 regex: ^\.\./(?:brand|writing)/(?!(?:schema|order|paths|types)\.ts$)[a-z0-9-]+\.ts$   allowTypeImports: true
   "Only type imports from the loaders and other I/O modules: the render reads no file"
P3 group: ['**/lib/site', '**/lib/site/**'] and group: ['**/lib/receipts/*', '!**/lib/receipts/commit.ts']
   "scripts/github never imports the site library or receipts code other than commit.ts"
```

What the fences give:

- **P1 is an allow-list.** It refuses every package and Node built-in, so `node:fs`, `child_process` and the network modules are refused without listing them. It also refuses the site library and every receipts module but `commit.ts`.
- **P2 limits value imports.** From brand and writing, values come only from `schema.ts`, `order.ts`, `paths.ts` and `types.ts`. The loaders (`brand/load.ts`, `writing/load.ts`) and every other module stay type-only, written as `import type` declarations as the project already does. So `LoadedBrandData` and `LoadedWriting` can be named while `loadBrandData`, `loadWriting` and `writing/build.ts` (which imports `astro:content`) cannot be called. A pure helper needed later is added to that list only if it reads nothing. A loader is never added.
- **The ESLint version supports this.** ESLint 10.17's core `no-restricted-imports` supports `regex` and `allowTypeImports` in `patterns`, so no plugin rule is needed.

`tests/github/lint.test.ts` keeps the fences honest, in the style of `tests/lint-no-network.test.ts`. It lints fixture snippets as if they were files at the given paths:

- `src/lib/github/x.ts`: `fetch`, `process.env`, `Date.now()`, `performance.now()`, `globalThis.fetch`, `import.meta.env`, a dynamic `import()`, `node:fs`, `node:https`, `../site/copy.ts`, `../receipts/load.ts` and a value import of `../brand/load.ts` are each reported. A type import of `../brand/load.ts`, a value import of `../writing/order.ts` and `../receipts/commit.ts` pass.
- `scripts/github/render.ts`: `fetch` and `node:http` are reported. `node:fs/promises` passes.
- `scripts/github/api.ts`: `fetch` passes, while `WebSocket`, `node:https` and `../../src/lib/site/copy.ts` are reported.
- For one file in each folder, the test calls `ESLint.calculateConfigForFile` and checks that `no-restricted-imports` holds both its `paths` (where set) and its `patterns`. That catches a later block replacing them.
- The existing `tests/lint-no-network.test.ts` keeps passing unchanged; the `message` argument of `bannedImports` defaults to today's text.

## Package scripts

`package.json` `scripts` gains three entries and one change:

| Script | Value | Notes |
|---|---|---|
| `profile` | `bun scripts/github/render.ts` | render-only; writes `out/github/README.md` and `out/github/fields.json` (BR7.1) |
| `profile:check` | `bun scripts/github/render.ts --check` | the staleness check (BR7.3, TS-U7-5) |
| `profile:publish` | `bun scripts/github/publish.ts` | run only by `profile.yml`'s publish step |
| `check` | `bun run writing:check && bun run profile:check && bun run typecheck && bun run lint && bun run test && bun run build && bun run verify:built` | `profile:check` goes right after `writing:check`, before the type check |

`profile:check` sits second for three reasons. It is fast (under 5 seconds, NFR10.17). It uses the same loaders `writing:check` has just proven, so a writing problem is reported by `writing:check` first, with its own message. And its message ("run bun run profile and commit it") then reaches Oskari before the minutes of build. It needs no token and no network, so it runs unchanged on Oskari's computer, in `check.yml`, on Vercel (`vercel.json` `buildCommand` is `bun run check`), and in `profile.yml` before publish (BR7.4, NFR10.22).

## Vitest configuration

`vitest.config.ts` gains three things in `test` and two thresholds:

| Key | Value | Why |
|---|---|---|
| `setupFiles` | `['tests/setup/no-network.ts']` | Every test file, old and new, starts with a global `fetch` that throws `Error('fetch called in a test: the network is off in tests')` (NFR10.19, TS-U7-9) |
| `unstubGlobals` | `true` | Vitest restores every `vi.stubGlobal` after each test. Because the setup file assigns the throwing `fetch` directly (not through `vi.stubGlobal`), "restore" means back to the throwing one, so a test that stubs its own answers cannot leak them into the next |
| `coverage.thresholds['src/lib/github/**']` | `{ lines: 80 }` | the new pure code holds the floor on its own (NFR10.20) |
| `coverage.thresholds['scripts/github/**']` | `{ lines: 80 }` | the adapter and the two entry scripts hold it on their own |

`tests/setup/no-network.ts` is a few lines: it defines the throwing function and assigns it to `globalThis.fetch`. It is not a `*.test.ts` file, so `include` does not run it as a test, and it is outside the coverage `include`.

- **No existing test uses the network.** A search of `tests/` finds no `fetch` call, and the Astro fixture build runs in a child process (`spawnSync`), which the stub does not reach. The existing global `lines: 80` and U5's folder thresholds stay as they are.
- **The setup proves itself.** `tests/setup/no-network.test.ts` has two tests in order. The first calls `fetch('https://example.test')` without stubbing and expects that error. The second stubs `fetch`, and a third test after it expects the throwing one again, which shows that `unstubGlobals` restored it.

## Prettier

`.prettierignore` gains one line, `out`. `prettier --check .` in `bun run lint` would otherwise reformat the generated Markdown and JSON, and the generator alone decides their bytes (functional spec, edge cases). `out/` is not in `.gitignore` and must not be: `out/github/` is committed. ESLint does not lint `.md` or `.json`, so `eslint.config.ts`'s `ignores` needs no change.

## Test plan

All tests live under `tests/github/`, plus the setup self-test and two additions to existing test files. Fixtures live under `tests/fixtures/github/`: brand data files, small writing folders, golden READMEs and `fields.json` files, and workflow fixtures. The fake client is `tests/github/fake-client.ts`. It answers from a fixture state, keeps what is written (so a second run sees the first run's writes), can fail any named call with a given `GitHubError`, and records every call in order as `{ operation, args }`, never a token.

Each module has its happy path and at least two error or edge cases. No test asserts only that a function ran (construction phase rule).

| Module | Happy path | Error and edge cases |
|---|---|---|
| `markdown.ts` (`markdown.test.ts`) | plain text passes unchanged; `https://example.test/` gives origin `https://example.test` | each of the eleven characters BR1.10 lists (backslash, backtick, `*`, `_`, `[`, `]`, `<`, `>`, `&`, `~`, the pipe character) escaped; `# Hi`, `- Hi`, `+ Hi`, `> Hi`, `1. Hi`, `1) Hi` as line starts; `https://x.test` and `www.x.test` kept from autolinking; a line break becomes one space; a `TODO:` site is a draft; `https://example.test/blog`, a query, a fragment and `http://` are not origins; a target with `(` `)` is percent-encoded (BR1.8 to BR1.10) |
| `pieces.ts` (`pieces.test.ts`) | both guides, agent graph first; latest three equal Home's `latestItems` for the same fixture, slug for slug | loop guide missing gives `guide: undefined`; fewer than three pieces; no pieces at all |
| `readme.ts` (`readme.test.ts`) | golden file for a full fixture with an origin site (BR1.2); golden file for today's drafts with no `](` (BR1.9) | rendered twice gives the same bytes (BR1.1); changing `currentRole` changes only the first Now paragraph, and the same for `nowLine` (BR1.5, FR1.2); no digit in the visible proof text (BR1.4); no `plainEmail`, `mailto:` or `@` in Contact (BR1.7); no `![`, `<img`, `<picture`, `<iframe` (NFR6.14); no CR, no BOM, no trailing spaces, one final LF (BR1.11); method lines start with `METHOD_TITLES` values (BR1.12); "No guides or notes yet." |
| `fields.ts` (`fields.test.ts`) | three keys, in order, values as stored | golden JSON format (BR7.2); no `location` key and no email (BR2.2, NFR6.11); a 160-character bio kept whole |
| `problems.ts` (`problems.test.ts`) | today's brand data and writing give exactly the 13 problems of the functional spec, in order | no problem from unused drafts (`longBio`, `atSmartly`, `claims.<n>.summary`, `links.github`); a site with a path gives one `site-address` problem; a missing guide gives `missing-guide` naming `#loop`; a draft piece used twice is named once (BR3.1) |
| `render.ts` (`render.test.ts`) | `render()` of the full fixture equals the golden files; `staleFiles` of a matching pair is empty | CR LF committed files are not stale; a changed README is stale; a missing `fields.json` is stale; `render()` on the real brand data and writing finishes in under 1,000 ms (NFR10.17) |
| `copy.ts` (`copy.test.ts`) | every message of the functional spec's table, word for word, through its function | no message contains a placeholder left unfilled (`<`); the AI-DLC term check of U4's term list on the README headings and comment |
| `client.ts` (`client.test.ts`) | `GitHubError` keeps operation, status and message, and has no other own enumerable keys; `shapeMessage` of a short line is unchanged | 1,000 characters over several lines with a tab and a NUL give one line of 200 characters; CR LF becomes one space; an empty input stays empty (NFR5.23) |
| `compare.ts` (`compare.test.ts`) | equal bytes give `same`; only bio differing gives `['bio']` | `undefined` remote gives `create`; one character different gives `update`; a trailing CR LF gives `update`; `bytes: undefined` gives `update` (NFR11.10); null compares equal to empty text; `storedMismatches` finds a trimmed value (BR2.3) |
| `publish.ts` (`publish.test.ts`, with the fake client) | from a fresh fake: README created and bio set; report "Profile updated: README changed, name unchanged, bio changed, website unchanged" and the commit line; exit 0. A second run: "Nothing changed", no write (NFR11.7, BR5.5) | one draft: refused with zero calls and `connect` never called (BR3.3); `GITHUB_ACTIONS` unset and `GITHUB_REF` `refs/heads/x`: stopped, `connect` never called (BR4.1); `connect` gives `undefined`: "No token" (BR4.2); each check failing in turn: nothing recorded after it (BR4.6), with 401, another login, repository 404, `canPush` false, probe 403, probe changing a value, 503 and a timeout each giving their message (BR4.3 to BR4.5, BR4.7); probe body with bio null holds only `name` and `blog`, and all-null sends `name: ''` (BR4.5); every update body holds only `name`, `bio`, `blog` (BR2.2); the write has the compared `sha`, the exact message `Update profile from brand@abcdef1` from `GITHUB_SHA`, and the noreply author and committer (BR5.2, BR5.4, NFR6.12); the README is written before the fields (BR6.1); the four BR6.2 re-read cases; both BR6.3 field-failure lines; a stored bio that differs is reported failed with exit 1 (BR2.3); a fake error carrying the token in a `headers` property never reaches a line (BR6.6); write counts never exceed one README write and one field update (NFR5.22) |
| `report.ts` (`report.test.ts`) | `summaryMarkdown` of an updated report starts with the heading and holds the same lines | a refused report and a stopped report each hold their lines and "Nothing changed." where BR3.3 says so; a GitHub message holding `*`, `<b>` and `[x](y)` shows as literal text in the summary; `formatError` with status `null` uses the "no answer" form |
| `api.ts` (`api.test.ts`, stubbed `fetch`) | a full publish's eight request kinds each have the right method, URL, headers, `redirect: 'manual'` and signal; the `PUT` body has Base64 of the UTF-8 README (a `·` and a `—` round-trip), the `sha` and author; `connectFromEnv` deletes the token from the env object | Basic on the push check only, Bearer elsewhere, `API_VERSION` equal to `2022-11-28` (NFR5.20); 200, 401, 403, 404, 500 and a network error on the push check map to yes, no, no, no, error, error (BR4.4); 301 gives one request and a failure (NFR5.19); a `TimeoutError` gives "timed out after 30 s" (NFR5.21); 500 gives exactly one request (NFR5.22); a user without `login`, a repository without `default_branch`, a README without `sha`, `type: "dir"` and a body that is not JSON each fail as "unexpected answer" (NFR5.24); a 404 README gives `undefined`; an answer `message` holding the token is redacted to `***`; a rejected `fetch` gives exactly "network error"; a path starting `//` is refused before `fetch`; a client object's keys, JSON and string form hold no token |
| `sources.ts` (`sources.test.ts`) | the real files load | an invalid brand fixture gives one `profile:` line naming the field; a writing fixture with a fatal issue gives one line per issue |
| `scripts/github/render.ts` (`render-script.test.ts`, injected files and output) | `main([])` with `PROFILE_TOKEN` unset writes both files, prints one `profile:` warning per problem and the "Render done" line, and exits 0 (BR3.2, BR7.1, NFR5.15); `main(['--check'])` on matching files exits 0 with the "Check passed" line | a stale README and a missing `fields.json` each exit 1 naming the file (BR7.3); CR LF files pass; a loader failure writes nothing and exits 1 (BR3.4); an unknown option exits 1; a failing write exits 1 naming the path |
| `scripts/github/publish.ts` (`publish-script.test.ts`, injected deps and a fake `connect`) | an updated run prints the lines on standard output, appends the summary to the `GITHUB_STEP_SUMMARY` path, and exits 0 | every write goes to the summary path only (NFR5.14); `PROFILE_TOKEN` set but `GITHUB_ACTIONS` unset: "Not in Actions" and `connect` not called (NFR5.15); no `GITHUB_STEP_SUMMARY`: the lines print and nothing is appended; a loader failure appends to the summary and exits 1; an unexpected exception prints only its error name; a failing summary append is reported and the exit code is kept; `pickPublishEnv` never copies `PROFILE_TOKEN` |
| Workflows (`workflows.test.ts`) | the real `profile.yml` and `check.yml` pass every rule | one failing fixture per rule in `security-design.md`, "The publish workflow" (NFR10.21, BR8.1 to BR8.4, NFR5.13, NFR5.16 to NFR5.18) |
| Names (`token-names.test.ts`) | today's tree passes | a fixture file under a temporary path naming `GITHUB_ENV`, and one naming `PROFILE_TOKEN` outside the allowed places, are each reported (NFR5.14, NFR5.15) |
| Lint (`lint.test.ts`) | allowed imports and globals pass | the reported cases listed under "Dependency direction and lint fences" |
| Setup (`tests/setup/no-network.test.ts`) | an unstubbed `fetch` rejects with the stub's error | a stubbed `fetch` answers inside its test, and the next test sees the throwing one again |
| Moved helpers (`tests/writing/paths.test.ts`, `tests/writing/schema.test.ts`, additions) | `pieceHref('loops')` is `/guides/loops/`; `METHOD_TITLES` keys equal `WORK_ANCHORS` | the re-exports from `src/lib/site/copy.ts` and `views/home.ts` are the same objects; U5's `tests/site/views/home.test.ts` and `copy.test.ts` pass unchanged |

Rendered files of every fixture are also scanned for the fake token, `github_pat_` and `ghp_` (BR8.5). The hand runs against real GitHub (NFR10.23) are listed in the functional spec's "Hand-offs" and are not automated.

## Data flow

### Render and check

```mermaid
flowchart LR
  B[src/data/brand.yaml] --> L[sources.ts: loadBrandData, loadWriting]
  W[src/content guides and notes] --> L
  L --> R[render: readme, fields, problems]
  R --> P[print problems as warnings]
  R --> M{mode}
  M -->|bun run profile| O[write out/github/README.md and fields.json]
  M -->|profile:check| C[read out/github files, CR LF as LF]
  C --> S{staleFiles empty?}
  S -->|yes| OK[exit 0]
  S -->|no| F[name each stale file, exit 1]
```

Text version: both commands load brand data and writing through the same loaders, render once in memory, and print each problem as a warning. `bun run profile` then writes the two files. `profile:check` instead reads the committed files, reading CR LF as LF, and exits 1 naming any file that is missing or differs. Neither reads the token or calls the network.

### Publish

```mermaid
sequenceDiagram
  participant WF as profile.yml publish step
  participant S as scripts/github/publish.ts
  participant P as src/lib/github publish()
  participant A as scripts/github/api.ts
  participant G as GitHub
  WF->>S: bun run profile:publish (PROFILE_TOKEN in env)
  S->>S: load, render, pickPublishEnv
  S->>P: publish(render, handle, env, connect)
  P->>P: refuse on problems; check Actions and main
  P->>A: connect() reads and removes PROFILE_TOKEN
  P->>A: getUser, getRepository, canPush, probe
  A->>G: one request each, 30 s limit, no redirects
  P->>A: getReadme, then putReadme only if it differs
  P->>A: updateProfile only for differing fields
  P-->>S: PublishReport (lines, exit code)
  S->>S: print lines, append summary
```

Text version: the publish step starts the entry script with the token in its environment. The script loads and renders, picks the five non-secret variables, and calls the pure `publish()`. That refuses on any problem and checks Actions and `main` before it calls `connect()`, which reads and removes the token and returns the adapter. Preflight makes the user, repository, push-check and probe requests in order and stops at the first failure. Then the README is read and written only when it differs, with its `sha`, and the fields are compared and only the differing ones sent. `publish()` returns the report, and the script prints its lines and appends them to the summary page.

## Failure behaviour

| Where | Failure | Outcome |
|---|---|---|
| `profile`, `profile:check`, publish | brand data or writing loader fails | `profile: <loader message>` lines, nothing written to `out/github/`, exit 1 (BR3.4) |
| `profile` | a file cannot be written | `profile: cannot write <path>: <reason>`, exit 1 |
| `profile:check` | a committed file is missing or stale | `profile: out/github/<file> is out of date; run bun run profile and commit it`, exit 1, and `bun run check` stops there |
| publish | any problem in the render | refused, zero GitHub calls, token not read, exit 1 (BR3.3) |
| publish | a preflight check fails | `Stopped before any change: <message>`, nothing written, exit 1 (BR4.6) |
| publish | the README write fails | one re-read, then "Nothing changed", landed, or "Outcome unknown"; the fields are not tried after a failure; exit 1 (BR6.2) |
| publish | the field update fails, or stored values differ | the matching BR6.3 line, exit 1 |
| publish | the summary file cannot be appended | one line saying so; the report's own exit code is kept |
| publish | an unexpected exception (a bug) | `profile: unexpected error (<name>)`, exit 1 |
| workflow | the job or step runs too long | GitHub stops it at 15 or 5 minutes. Any write already made was compared first, so running the workflow again is safe |

Blast radius:

- **Render and check failures** stay in this repository and stop the check before merge or before publish.
- **A publish failure** touches at most the one README and three fields. It always says which part changed, and the undo is the team's Deployment rule: revert and let the Action publish again.

## Coverage

The team floor is 80% line coverage on new TypeScript (NFR10.20, `team.md` Testing Posture). It is kept as follows:

- **What is measured.** The existing `coverage.include` (`src/**/*.ts`, `scripts/**/*.ts`) already covers both new folders. Their own thresholds mean each folder must reach 80% by itself, apart from the global figure.
- **No exclusions.** `client.ts` holds a class and a function, so it is not a `types.ts` file and stays measured. The entry scripts stay measured too: their `main()` is driven in-process by tests with injected dependencies, and the only unreached line is the `if (import.meta.main)` call.
- **The adapter's floor.** `api.ts`, the largest file in `scripts/github/`, is covered by the stubbed-`fetch` tests in "Test plan". If the folder falls under 80%, the fix is more tests or moving logic into `src/lib/github/`, never an exclusion. Build and Test may not lower the floor.

## Sources

- `security-design.md` (this folder).
- `construction/u7-github-profile/nfr-requirements/security-requirements.md`: NFR5.11 to NFR5.24, NFR6.11 to NFR6.14, NFR7.6, NFR8.7, NFR9.1, NFR10.17 to NFR10.23, NFR11.6 to NFR11.10.
- `construction/u7-github-profile/nfr-requirements/tech-stack-decisions.md`: TS-U7-1 to TS-U7-9 and its "Review fixes".
- `construction/u7-github-profile/functional-design/functional-spec.md`: W1 to W5, "Messages", "Module layout", "What is testable without a network", edge cases (Prettier and `out`), "Hand-offs", both "Review fixes" sections.
- `construction/u7-github-profile/functional-design/rules.md`: BR1.1 to BR8.5; `entities.md`: every entity and the GitHubClient port.
- `construction/u5-site-pages/nfr-design/logical-components.md` (format: placement rules, inventory, data flow, failure behaviour, coverage).
- Code: `src/lib/brand/load.ts` (`LoadedBrandData`), `src/lib/writing/load.ts` (`LoadedWriting`, `loadWriting`), `order.ts` (`latest`), `paths.ts`, `schema.ts` (`WORK_ANCHORS`), `src/lib/receipts/commit.ts`, `src/lib/site/copy.ts` (`METHOD_TITLES`), `src/lib/site/views/home.ts` (`pieceHref`), `views/loop.ts`, `src/pages/guides/[slug].astro`, `scripts/writing-check.ts` (entry style), `eslint.config.ts` (helpers and blocks), `node_modules/eslint` 10.17.0 (`regex` and `allowTypeImports` in `no-restricted-imports` patterns), `vitest.config.ts`, `package.json`, `.github/workflows/check.yml`, `.prettierignore`, `vercel.json`, `tests/lint-no-network.test.ts`, `tests/site/copy.test.ts` (`import * as copy`), `tests/site/fixture-build.test.ts` (`spawnSync`).
- Memory: `team.md` Testing Posture (test-after, 80% lines on new TypeScript, Vitest, one check command) and Code Style (TypeScript strict, ESLint and Prettier configs decide); construction phase rules (complete files, error handling at integration boundaries, happy path plus two edge cases per test file).

## Assumptions & Open Questions

1. **Interpretation: `publish()` returns the report, and the entry script writes the summary.** NFR10.18 says publish gets "the summary writer as an argument". This design keeps that writer one level up, in `scripts/github/publish.ts`, so the pure function has no I/O. Everything NFR10.18 asks for still holds: `src/lib/github/` reads no file, environment variable, clock or network. BR6.5's summary test drives the entry `main()` with an injected writer.
2. **Interpretation: two small modules beyond the functional spec's proposal.** `src/lib/github/pieces.ts` keeps the README and the problem list on the same pieces. `src/lib/github/report.ts` holds the report building the brief names. `scripts/github/sources.ts` shares loader handling between the two entry scripts. None adds behaviour.
3. **Interpretation: the moved helpers keep re-exports at their U5 homes.** They are not deleted there, so no U5 importer or test changes (see "Moved into the writing library").

## Review fixes (iteration 1, READY: 0 Major, 4 Minor)

These override the text above where they differ.

| # | Severity | Finding | Fix |
|---|---|---|---|
| 1 | Minor | `src/lib/github/problems.ts` needs U2's pure draft helper, but `src/lib/brand/drafts.ts` is not on the value-import allow-list | `src/lib/brand/drafts` joins the `src/lib/github` value-import allow-list. `problems.ts` calls `findDrafts` (and `PLACEHOLDER_DATE` where needed) from it instead of copying the draft rule, so U2 and U7 cannot drift. |
| 2 | Minor | The `no-restricted-globals` ban on `Date` and `process` may also report type-only uses under typescript-eslint | The lint test gains a case with `Date` used only as a type. If it is reported, the ban moves to `no-restricted-syntax` selectors that match only value uses (`NewExpression[callee.name='Date']`, `MemberExpression[object.name='Date']`, `CallExpression[callee.name='Date']`, `Identifier[name='process']` outside type positions); Code Generation picks whichever passes both the "type only is allowed" and "value use is refused" cases. |
| 3 | Minor | Redaction covers the trimmed token and the Basic credential, but not the raw untrimmed value; an empty or very short token would mangle messages | Redaction replaces the raw value, the trimmed value and the Basic credential with `***`, longest first. An empty token is never used for redaction (and is already refused by BR4.2 before any request). Test tokens are at least 40 characters and unlike any other text in the fixtures. |
| 4 | Minor | The publish job runs `bun run check` with real `GITHUB_ACTIONS`, `GITHUB_REF`, `GITHUB_SHA` and `GITHUB_STEP_SUMMARY` set | Every U7 test passes its environment object and summary path explicitly and never reads or changes the ambient `process.env`. A test runs the publish entry's env reader against an injected object while the ambient env holds different `GITHUB_*` values, and asserts only the injected values are used. |
