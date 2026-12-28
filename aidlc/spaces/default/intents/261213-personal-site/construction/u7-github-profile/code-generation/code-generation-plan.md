# Code generation plan: u7-github-profile (GitHub profile)

## Summary

- **Builds:** the GitHubProfile component.
  - A pure renderer in `src/lib/github/` for the profile README, the three profile fields (name, bio, website) and the problem list. It also holds the stale-file compare, the publish plan, the preflight order, the run order and the report.
  - The render-only command `bun run profile`, which writes `out/github/README.md` and `out/github/fields.json`.
  - The staleness check `bun run profile:check`, a step of `bun run check`.
  - The publish run `bun run profile:publish`. It goes through one network adapter, `scripts/github/api.ts`, the only code that calls `fetch` or holds the token.
  - `.github/workflows/profile.yml`, started by hand, with its workflow test.
- **Touches:**
  - New code: `src/lib/github/` (11 modules) and `scripts/github/` (4 modules).
  - Moved helpers, with re-exports left at the old places:
    - `METHOD_TITLES` moves to `src/lib/writing/schema.ts`; `src/lib/site/copy.ts` re-exports it.
    - `pieceHref` moves to `src/lib/writing/paths.ts`; `src/lib/site/views/home.ts` imports it and re-exports it.
  - Config: `package.json` (3 scripts plus the `check` chain; no dependency change), `vitest.config.ts`, `eslint.config.ts`, `.prettierignore`.
  - Workflow: `.github/workflows/profile.yml`, new. `check.yml` is not changed.
  - Generated and committed by the user later: `out/github/README.md` and `out/github/fields.json`.
  - Tests and fixtures: `tests/github/`, `tests/setup/`, `tests/fixtures/github/`, `tests/fixtures/workflows/`, plus additions to `tests/writing/`.
- **Tests:** about 210 new Vitest cases in about 21 files, with one fake `GitHubClient`, one stubbed `fetch` per adapter test, and golden files. Every existing test runs unchanged. `tests/site/copy.test.ts`, `tests/site/views/home.test.ts` and `tests/lint-no-network.test.ts` are run on purpose after Step 1 and Step 13.

Builds on:
- `construction/u7-github-profile/functional-design/`:
  - `functional-spec.md`: W1 to W5, "Messages", "Module layout", "What is testable without a network", the push check, the edge cases, both "Review fixes" sections;
  - `rules.md`: BR1.1 to BR8.5;
  - `entities.md`: every entity and the GitHubClient port.
- `construction/u7-github-profile/nfr-requirements/`:
  - `security-requirements.md`: NFR5.11 to NFR5.24, NFR6.11 to NFR6.14, NFR7.6, NFR8.7, NFR9.1, NFR10.17 to NFR10.23, NFR11.6 to NFR11.10, NFR13.4;
  - `tech-stack-decisions.md`: TS-U7-1 to TS-U7-9 and its review fixes.
- `construction/u7-github-profile/nfr-design/`:
  - `security-design.md`: the token closure, the adapter's requests, checked answers, error text, the preflight error mapping, safe writes, privacy;
  - `logical-components.md`: the placement rules, the module inventory and signatures, the lint fences G1 and S1 to S3 and patterns P1 to P3, package scripts, the Vitest configuration, the test plan, and its review fixes 1 to 4.
- `construction/u7-github-profile/infrastructure-design/cicd-pipeline.md`: the exact `profile.yml`, the `no-cache: true` rule, and its review fixes.
- The existing code:
  - U2's `src/lib/brand/` (`loadBrandData`, `LoadedBrandData.displayEmail` and `.drafts`, `findDrafts`, the schema);
  - U4's `src/lib/writing/` (`loadWriting`, `LoadedWriting`, `latest`, `WORK_ANCHORS`, `WritingError`);
  - U1's `src/lib/receipts/commit.ts` (`resolveBuildCommit`);
  - U5's `src/lib/site/copy.ts` and `views/home.ts`;
  - `scripts/writing-check.ts` (the entry-script style);
  - `eslint.config.ts`, `vitest.config.ts`, `package.json`, `.prettierignore`, `.github/workflows/check.yml`;
  - `tests/lint-no-network.test.ts`.

Methodology (Testing Contract): **test-after**. Each layer is written, then its tests are written and run before the next layer starts. The Vitest runner from U1 is already in place. No user stories exist, so steps trace to FR, NFR, BR and TS IDs.

**Limits:**
- Dependencies: no new dependency (TS-U7-1). Only `fetch`, `AbortSignal.timeout`, `Buffer`, `TextEncoder`, `node:fs/promises`, `zod` and `yaml` are used, and no `Bun.*` API in U7 code (TS-U7-2).
- GitHub, Vercel and secrets:
  - Nothing touches GitHub or Vercel settings. No token, Environment or secret is created. No real GitHub request is made in any step. Every network path is tested through the fake client or the stubbed `fetch`.
  - Nothing is committed. Every file stays in the working tree for Oskari to review and commit.
  - Secrets are never written. Test tokens are made-up strings of at least 40 characters that look like no other fixture text, and no `.env` file is written.
- Email: the email appears only as `oskari.kaipainen(at)hotmail.com`, the stored parenthesis form. That form appears in the generated `out/github/README.md` only. Fixtures use `someone(at)example.test`. No file contains the plain form or `mailto:`.
- Untouched: `check.yml`, `vercel.json`, `.gitignore` and `src/data/brand.yaml`. `out/` must stay committable and is not added to `.gitignore`.

## Step 1: Move the shared helpers into the writing library (BR1.12, BR1.6, BR7.1)

- [x] `src/lib/writing/schema.ts`: add `export const METHOD_TITLES = { '#agent-graph': 'Agent graph', '#loop': 'Loop' } as const satisfies Record<WorkAnchor, string>;` next to `WORK_ANCHORS`.
- [x] `src/lib/writing/paths.ts`: add `export function pieceHref(slug: string): string`, which returns `/guides/<slug>/`.
- [x] `src/lib/site/copy.ts`: replace the `METHOD_TITLES` definition with `export { METHOD_TITLES } from '../writing/schema.ts';`. The doc comment stays.
- [x] `src/lib/site/views/home.ts`:
  - import `METHOD_TITLES` from `../../writing/schema.ts`;
  - replace the `pieceHref` definition with `import { pieceHref } from '../../writing/paths.ts';` plus `export { pieceHref };`.
  - `views/loop.ts` and `src/pages/guides/[slug].astro` stay unchanged.
- [x] Tests:
  - New `tests/writing/paths.test.ts`:
    - `pieceHref('loops')` is `/guides/loops/`;
    - a slug with digits and dashes is kept as is;
    - `home.pieceHref === pieceHref`, so the two are the same function.
  - Add to `tests/writing/schema.test.ts`:
    - `Object.keys(METHOD_TITLES)` equals `WORK_ANCHORS`, in order;
    - the values are exactly `Agent graph` and `Loop`;
    - `copy.METHOD_TITLES === METHOD_TITLES`, so the two are the same object.
- [x] Run unchanged and see them pass: `tests/site/copy.test.ts`, `tests/site/views/home.test.ts`, `tests/site/views/loop.test.ts`. Run `bun run typecheck` (`astro check` plus `tsc`) to prove no importer broke.

## Step 2: Markdown helpers, `src/lib/github/markdown.ts` (BR1.8, BR1.9, BR1.10, NFR6.14)

- [x] Write the exports:
  - `oneLine(value: string): string`;
  - `escapeText(value: string): string`;
  - `escapeLineStart(value: string): string`;
  - `type SiteBase = { kind: 'origin'; origin: string } | { kind: 'draft' } | { kind: 'not-origin'; value: string }`;
  - `siteBase(site: string): SiteBase`;
  - `encodeTarget(url: string): string`;
  - `linkOrText(label: string, target: string | undefined): string`.
- [x] Behaviour:
  - `oneLine`: line breaks become one space, and spaces are trimmed at both ends.
  - `escapeText` backslash-escapes these characters: `\`, backtick, `*`, `_`, `[`, `]`, `<`, `>`, `&`, `~` and the pipe character. It also stops bare URLs becoming links: `https\://` and a leading `www\.`.
  - `escapeLineStart` escapes a leading `#`, `-`, `+` or `>`, and the `.` or `)` after a leading number.
  - `siteBase`:
    - a `TODO:` value gives `draft`;
    - an https URL with an empty or `/` path, no query and no fragment gives `origin` with no trailing slash;
    - anything else gives `not-origin`.
  - `encodeTarget` gives the URL's serialised form with `(` and `)` percent-encoded.
  - `linkOrText` gives the plain label when the target is `undefined`.
- [x] Write `tests/github/markdown.test.ts`.
  - Happy path:
    - plain text passes unchanged;
    - `https://example.test/` gives origin `https://example.test`;
    - a link is drawn when there is a target.
  - Edge and error cases:
    - each of the eleven characters is escaped;
    - `# Hi`, `- Hi`, `+ Hi`, `> Hi`, `1. Hi` and `1) Hi` at a line start each become a plain paragraph;
    - `https://x.test` and `www.x.test` do not become links;
    - CR LF and LF become one space;
    - a `TODO:` site is `draft`;
    - `https://example.test/blog`, a `?q`, a `#frag` and `http://example.test` are each `not-origin`;
    - a target with `(` and `)` is percent-encoded;
    - an `undefined` target gives the plain label;
    - every output has the same number of lines as its input.

## Step 3: Fixed text, `src/lib/github/copy.ts` (functional-spec "Messages", NFR7.6, BR1.2, BR6.6)

- [x] Write the constants:
  - `README_COMMENT`;
  - `HEADINGS` (`The method`, `The proof`, `Now`, `Latest guides and notes`, `Contact`);
  - `NO_PIECES` ("No guides or notes yet.");
  - `OPERATIONS`, the eight operation names: `user read`, `repository read`, `push check`, `profile probe`, `README read`, `README write`, `README re-read`, `profile update`.
- [x] Write one function or constant per row of the "Messages" table:
  - problems: `draftProblem(path)`, `siteAddressProblem(value)`, `missingGuideProblem(anchor)`, `pieceDraftProblem(file)`;
  - render and check: `renderDone(n)`, `staleFile(file)`, `checkPassed(n)`, `loaderFailure(message)`;
  - refusal and preflight stops: `refused(n)`, `NOTHING_CHANGED_LINE`, `notInActions()`, `notMain(ref)`, `noToken(repository)`, `tokenRefused()`, `wrongAccount(login, handle)`, `repoUnreadable(repo)`, `pushDenied(repo)`, `profileDenied()`, `probeChanged()`, `githubDown(detail)`;
  - outcomes: `nothingChanged()`, `updated(parts)`, `commitLine(shortCommit)`, `commitMessage(shortCommit)`, `readmeFailed(error)`, `outcomeUnknown(error, repo)`, `fieldsFailedReadmeChanged(error)`, `fieldsFailedReadmeUnchanged(error)`, `storedDiffers(field)`;
  - errors and the summary: `errorLine(op, status, message)`, `noAnswerLine(op, message)`, `stopped(message)`, `SUMMARY_HEADING` ("GitHub profile publish"), `unknownOption(arg)`, `cannotWrite(path, reason)`, `cannotWriteSummary(reason)`, `unexpectedError(name)`.
- [x] `copy.ts` is the only file in `src/lib/github/` that holds message text or names `PROFILE_TOKEN`.
- [x] Write `tests/github/copy.test.ts`.
  - Happy path: every message of the table, word for word, through its function, with sample values.
  - Edge cases:
    - no filled message keeps an unfilled `<` placeholder;
    - the README headings and comment hold no term from `src/data/aidlc-terms.yaml`, loaded with U4's `loadTerms`;
    - `commitMessage('abcdef1')` is exactly `Update profile from brand@abcdef1`;
    - `errorLine` with status `null` uses the "no answer" form.

## Step 4: Pieces and problems, `src/lib/github/pieces.ts` and `problems.ts` (BR1.3, BR1.6, BR3.1)

- [x] `pieces.ts`:
  - `interface ProfilePieces { method: { anchor: WorkAnchor; guide: Guide | undefined }[]; latest: Piece[] }`;
  - `selectPieces(writing: LoadedWriting): ProfilePieces`. The method guides come in `WORK_ANCHORS` order. The latest list is `latest([...writing.guides, ...writing.notes], 3)`, the call Home makes.
- [x] `problems.ts`:
  - `type ProblemKind = 'brand-draft' | 'site-address' | 'piece-draft' | 'missing-guide'`;
  - `interface ProfileProblem { kind: ProblemKind; where: string; message: string }`;
  - `findProblems(brand: LoadedBrandData, writing: LoadedWriting): ProfileProblem[]`, in this order:
    1. brand drafts, in file order, only on the used paths: `profile.name`, `identityLine`, `currentRole`, `nowLine`, `shortBio`, `links.linkedin`, `links.site`, and `claims.<n>.label`, `.statement` and `.link.text`;
    2. `site-address`;
    3. `missing-guide`;
    4. `piece-draft` for the method guides, then the latest three, each file once.
  - Drafts are read from `brand.drafts`, which is `findDrafts`' output (see Contradiction 10).
- [x] Fixtures under `tests/fixtures/github/`:
  - `brand-full.yaml`: no drafts; site `https://example.test/`; LinkedIn `https://www.linkedin.com/in/example`; email `someone(at)example.test`; no photo.
  - `brand-today.yaml`: a copy of today's `src/data/brand.yaml` with the photo removed and the email set to `someone(at)example.test`.
  - `brand-site-path.yaml`: site `https://example.test/blog`.
  - `brand-invalid.yaml`: `profile.shortBio` over 160 characters.
  - `writing/full/`: five dated pieces, both method guides and no drafts.
  - `writing/today/`: copies of today's five pieces.
  - `writing/no-loop/`, `writing/two-pieces/`, `writing/empty/`, and `writing/draft-latest/` (a draft among the latest three, which is also a method guide).
- [x] Write `tests/github/pieces.test.ts`.
  - Happy path:
    - both guides, agent graph first;
    - the latest three equal U5's `latestItems` for the same fixture, slug for slug.
  - Edge cases:
    - the loop guide missing gives `guide: undefined`;
    - two pieces give two;
    - none gives `[]`.
- [x] Write `tests/github/problems.test.ts`.
  - Happy path: `brand-today.yaml` with `writing/today/` gives exactly the 13 problems of the functional spec, in order, with the fixture file paths.
  - Edge cases:
    - `brand-full.yaml` gives none;
    - unused drafts (`longBio`, `atSmartly`, `claims.<n>.summary`, experience, `links.github`) give none;
    - `brand-site-path.yaml` gives one `site-address`;
    - `writing/no-loop/` gives one `missing-guide` naming `#loop`;
    - a draft that is both a method guide and in the latest three is named once.

## Step 5: README and fields, `src/lib/github/readme.ts` and `fields.ts` (BR1.1 to BR1.12, BR2.1, BR2.2, BR7.2, NFR6.11, NFR6.14, NFR13.4, FR1.2, FR7.1, FR7.2)

- [x] `readme.ts`: `renderReadme(brand: LoadedBrandData, writing: LoadedWriting): string`.
  - Blocks follow BR1.2's order, with headings from `copy.ts` and method titles from `METHOD_TITLES`.
  - Piece links use `pieceHref`. Claim links are `<origin><link.href>`.
  - The email comes from `displayEmail` only, never `plainEmail`.
  - Lines are joined with LF, and the text ends with one LF.
- [x] `fields.ts`:
  - `interface ProfileFieldValues { name: string; bio: string; website: string }`;
  - `renderFields(brand: LoadedBrandData): ProfileFieldValues`, with values copied as stored;
  - `fieldsJson(fields: ProfileFieldValues): string`, which is `JSON.stringify` with a two-space indent, keys in order, plus `\n`.
- [x] Golden files, written by hand from the functional spec's template and example rather than produced by the code:
  - `tests/fixtures/github/golden/README-full.md` and `fields-full.json`;
  - `tests/fixtures/github/golden/README-today.md` and `fields-today.json`.
- [x] Write `tests/github/readme.test.ts`.
  - Happy path:
    - `brand-full.yaml` with `writing/full/` equals `README-full.md` (BR1.2);
    - `brand-today.yaml` with `writing/today/` equals `README-today.md` and holds no `](` (BR1.9).
  - Edge cases:
    - two renders give the same bytes (BR1.1);
    - changing `currentRole` changes only the first Now paragraph, and changing `nowLine` changes only the second (BR1.5, FR1.2);
    - the visible proof text, with link targets removed, holds no digit (BR1.4);
    - no `plainEmail`, no `mailto:` and no `@` in Contact (BR1.7);
    - no `![`, `<img`, `<picture` or `<iframe` (NFR6.14);
    - no CR, no BOM, no trailing spaces, and exactly one final LF (BR1.11);
    - the method lines start with `**Agent graph**` and `**Loop**` (BR1.12);
    - `writing/empty/` gives "No guides or notes yet.";
    - a LinkedIn draft gives plain `LinkedIn`;
    - a site with a trailing slash never gives a `//` path.
- [x] Write `tests/github/fields.test.ts`.
  - Happy path: three keys, in order, with the stored values.
  - Edge cases:
    - output equals `fields-full.json` byte for byte (BR7.2);
    - no `location` key and no email in either form (BR2.2, NFR6.11);
    - a bio of exactly 160 characters is kept whole;
    - neither golden output holds the fake token, `github_pat_` or `ghp_` (BR8.5).

## Step 6: One render, `src/lib/github/render.ts` (W1, BR7.3, NFR10.17)

- [x] Write the exports:
  - `interface RenderResult { readme: string; fields: ProfileFieldValues; problems: ProfileProblem[] }`;
  - `render(brand: LoadedBrandData, writing: LoadedWriting): RenderResult`;
  - `OUT_FILES = { readme: 'out/github/README.md', fields: 'out/github/fields.json' } as const`;
  - `type OutFile = 'README.md' | 'fields.json'`;
  - `staleFiles(result: RenderResult, committed: Record<OutFile, string | undefined>): OutFile[]`. CR LF is read as LF, and a missing file is stale.
- [x] Write `tests/github/render.test.ts`.
  - Happy path:
    - the full fixture equals both golden files;
    - `staleFiles` of a matching pair is `[]`.
  - Edge cases:
    - committed CR LF files are not stale;
    - a one-character README change gives `['README.md']`;
    - a missing `fields.json` gives `['fields.json']`;
    - `render()` on the real `src/data/brand.yaml` and `src/content/` finishes in under 1,000 ms.

## Step 7: Port and compare, `src/lib/github/client.ts` and `compare.ts` (BR6.6, NFR5.23, BR5.1, BR5.3, BR2.3, NFR11.10)

- [x] `client.ts` exports:
  - `type FieldName = 'name' | 'bio' | 'website'`;
  - `interface RepoRef { owner: string; name: string }`;
  - `interface RemoteUser { login: string; id: number; name: string | null; bio: string | null; website: string | null }`;
  - `type StoredFields = Record<FieldName, string | null>`;
  - `interface RemoteReadme { sha: string; bytes: Uint8Array | undefined }`;
  - `interface CommitIdentity { name: string; email: string }`;
  - `interface ReadmeWrite { branch: string; message: string; text: string; sha: string | undefined; author: CommitIdentity }`;
  - `type Operation`, the eight names from `copy.OPERATIONS`;
  - `interface GitHubClient` with these methods:
    - `getUser(): Promise<RemoteUser>`;
    - `getRepository(repo: RepoRef): Promise<{ defaultBranch: string }>`;
    - `canPush(repo: RepoRef): Promise<boolean>`;
    - `getReadme(repo: RepoRef, branch: string, purpose: 'read' | 're-read'): Promise<RemoteReadme | undefined>`;
    - `putReadme(repo: RepoRef, write: ReadmeWrite): Promise<void>`;
    - `updateProfile(changes: Partial<Record<FieldName, string>>, purpose: 'probe' | 'update'): Promise<StoredFields>`;
  - `class GitHubError extends Error { readonly operation: Operation; readonly status: number | null }`, with no `cause`;
  - `MESSAGE_MAX = 200`;
  - `shapeMessage(raw: string): string`.
- [x] `compare.ts` exports:
  - `type ReadmePlan = 'create' | 'update' | 'same'`;
  - `interface PublishPlan { readme: ReadmePlan; fieldChanges: FieldName[] }`;
  - `planReadme(rendered: string, remote: RemoteReadme | undefined): ReadmePlan`, a byte compare against `TextEncoder` output;
  - `planFields(rendered: ProfileFieldValues, remote: StoredFields): FieldName[]`, with null read as empty text and the fixed order name, bio, website;
  - `storedMismatches(sent: Partial<Record<FieldName, string>>, stored: StoredFields): FieldName[]`;
  - `planPublish(render: RenderResult, remote: { readme: RemoteReadme | undefined; fields: StoredFields }): PublishPlan`.
- [x] Write `tests/github/client.test.ts`.
  - Happy path:
    - `GitHubError` keeps operation, status and message, and has no `cause`;
    - `shapeMessage` of a short line is unchanged.
  - Edge cases:
    - 1,000 characters over several lines, with a tab and a NUL, give one line of 200 characters with no control character;
    - exactly 200 characters are kept; 201 are cut to 200;
    - CR LF becomes one space;
    - empty input stays empty.
- [x] Write `tests/github/compare.test.ts`.
  - Happy path:
    - equal bytes give `same`;
    - only bio differing gives `['bio']`.
  - Edge cases:
    - an `undefined` remote gives `create`;
    - one character different gives `update`;
    - a trailing CR LF gives `update`;
    - `bytes: undefined` gives `update` (NFR11.10);
    - null equals empty text;
    - `storedMismatches` finds a trimmed bio (BR2.3).

## Step 8: Run order and report, `src/lib/github/report.ts` and `publish.ts` (BR3.3, BR4.1 to BR4.7, BR5.1 to BR5.5, BR6.1 to BR6.6, BR2.2, BR2.3, NFR5.22, NFR6.11, NFR6.12, NFR11.7 to NFR11.9)

- [x] `report.ts` exports:
  - `type PublishOutcome`: `nothing-changed`, `updated`, `refused`, `stopped`, `readme-failed`, `outcome-unknown` or `fields-failed`;
  - `interface PublishReport { outcome; readme: 'changed' | 'unchanged' | 'failed' | 'unknown' | 'not-tried'; fields: Record<FieldName, 'changed' | 'unchanged' | 'failed' | 'not-tried'>; lines: string[]; error?: string; exitCode: 0 | 1 }`. The exit code is 0 only for `nothing-changed` and `updated`.
  - `formatError(error: GitHubError): string`;
  - `summaryMarkdown(report: PublishReport): string`. It starts with the heading "GitHub profile publish", and every line is escaped with `escapeText`.
- [x] `publish.ts` exports:
  - `interface PublishEnv { GITHUB_ACTIONS?: string; GITHUB_REF?: string; GITHUB_REPOSITORY?: string; GITHUB_SHA?: string; VERCEL_GIT_COMMIT_SHA?: string }`;
  - `type Connect = () => GitHubClient | undefined`;
  - `type FailedCheck`, the nine values in entities `PreflightResult`;
  - `interface PreflightResult { status: 'ready' | 'stopped'; failedCheck?: FailedCheck; message?: string; remote?: RemoteProfile }`;
  - `preflight(env: PublishEnv, handle: string, connect: Connect): Promise<{ result: PreflightResult; client?: GitHubClient }>`;
  - `publish(render: RenderResult, handle: string, env: PublishEnv, connect: Connect): Promise<PublishReport>`.
- [x] `publish()` runs in this order:
  1. Refuse on any problem, before `connect`.
  2. Check `GITHUB_ACTIONS` and `GITHUB_REF`.
  3. Call `connect()`; `undefined` gives "No token".
  4. Read the user. Compare the login with the handle, ignoring case.
  5. Read the repository, built as `{ owner: handle, name: handle }`.
  6. Run `canPush`.
  7. Run the probe, sending the non-null keys only, or `{ name: '' }` when all three are null.
  8. Map preflight errors with the `security-design.md` table: null status, 3xx, 5xx and 429 give "GitHub down"; anything not named there gives the generic stop line.
  9. Work out the short commit as the first 7 characters of `resolveBuildCommit(env)`.
  10. Read the README, plan it, and make the guarded write, with author and committer `{ name: login, email: '<id>+<login>@users.noreply.github.com' }`. After a failed write, make one re-read, then: equal to the render means the write landed; the same `sha` (or still absent) means nothing changed; anything else means outcome unknown.
  11. Plan the fields, make one update with the differing fields only, then run `storedMismatches`.
  12. Build the report.
- [x] Write `tests/github/fake-client.ts`, a helper:
  - `createFakeClient(state: FakeState, failures?: Partial<Record<Operation, GitHubError | 'reject'>>)` returns `{ client, calls: { operation: Operation; args: unknown }[], state }`;
  - it keeps writes, so a second run sees them;
  - it never records a token.
- [x] Write `tests/github/report.test.ts`.
  - Happy path: an updated report's summary starts with the heading and holds the same lines.
  - Edge cases:
    - a refused report and a stopped report each hold their lines, with "Nothing changed." where BR3.3 says so;
    - a GitHub message holding `*`, `<b>` and `[x](y)` shows as literal text;
    - `formatError` with status `null` uses the no-answer form;
    - exit codes are right for all seven outcomes.
- [x] Write `tests/github/publish.test.ts`. Every test passes an explicit `PublishEnv` with `GITHUB_SHA: 'abcdef1234567890…'`.
  - Happy path:
    - against a fresh fake, the README is created and the bio set; the report reads "Profile updated: README changed, name unchanged, bio changed, website unchanged" with the commit line; exit 0;
    - a second run gives "Nothing changed", and the probe is the only update recorded (BR5.5, NFR11.7).
  - Refusal and the first checks:
    - one problem: refused, zero calls, `connect` never called (BR3.3);
    - `GITHUB_ACTIONS` unset, and `GITHUB_REF` set to `refs/heads/x`: stopped, `connect` never called (BR4.1);
    - `connect` gives `undefined`: the "No token" message naming `GITHUB_REPOSITORY` (BR4.2).
  - Each preflight check failing in turn, with nothing recorded after the failure (BR4.6):
    - 401 on the user read;
    - another login;
    - repository 404, and repository 403;
    - `canPush` false;
    - probe 403;
    - the probe changing a value;
    - 503;
    - 429;
    - status null with "timed out after 30 s";
    - a rate-limit 403 on the user read gives the generic line.
  - Probe bodies:
    - bio null: the probe body holds only `name` and `website`;
    - all three null: the probe body is `{ name: '' }` (BR4.5).
  - Write shape:
    - every update body holds only `name`, `bio` and `website` (BR2.2);
    - the write carries the compared `sha`, the message `Update profile from brand@abcdef1`, the default branch, and the noreply author and committer (BR5.2, BR5.4, NFR6.12);
    - handle `some-one` gives `some-one/some-one` in every repository call;
    - the email in either form never appears in any recorded argument except the README text (NFR6.11).
  - Order and failures:
    - the README is written before the fields (BR6.1);
    - the four BR6.2 re-read cases (old blob, rendered text, a third text, re-read error) give nothing changed, landed, outcome unknown and outcome unknown;
    - both BR6.3 lines appear, each with exit 1;
    - a stored bio that differs is reported failed (BR2.3);
    - a run after a field failure skips the README and finishes the fields (NFR11.7);
    - a fake error carrying the token in a `headers` property never reaches a line (BR6.6);
    - no outcome records more than one README write or more than one field update (NFR5.22).

## Step 9: The adapter, `scripts/github/api.ts` (NFR5.14, NFR5.19 to NFR5.24, BR4.4, BR4.7, BR6.6, BR8.5, TS-U7-1 to TS-U7-4)

- [x] Write the exports:
  - `ORIGINS = { api: 'https://api.github.com', git: 'https://github.com' } as const`;
  - `USER_AGENT = 'brand-profile-publish'`;
  - `API_VERSION = '2022-11-28'`;
  - `TIMEOUT_MS = 30_000`;
  - `connectFromEnv(env: Record<string, string | undefined>): GitHubClient | undefined`. It reads and trims `PROFILE_TOKEN`, deletes the key from `env`, and gives `undefined` when the value is blank.
  - `createGitHubClient(token: string): GitHubClient`. The token and the Basic credential `base64('x-access-token:' + token)` are local constants in a closure, never properties of the object.
- [x] One private `request(origin: 'api' | 'git', path, method, auth: 'bearer' | 'basic', operation, body?)`. It is the only `fetch` call in U7. It:
  - refuses a path that does not start with `/` or starts with `//`, before calling `fetch`;
  - re-checks the origin of the built URL;
  - sends `redirect: 'manual'` and `AbortSignal.timeout(TIMEOUT_MS)`;
  - sends the header table: `User-Agent` everywhere; `Accept` and `X-GitHub-Api-Version` on `api` only; Bearer on `api`; Basic on the push check only; `Content-Type` on `PATCH` and `PUT` only;
  - turns a 3xx into "redirect not followed", a `TimeoutError` or `AbortError` into "timed out after 30 s", and any other rejection into exactly "network error".
- [x] Zod schemas, one per answer, holding only the fields used:
  - user: `login`, a positive integer `id`, and `name`, `bio` and `blog`, each a string or null;
  - repository: `default_branch`;
  - contents: `type: 'file'`, a 40-hex `sha`, optional `content` and `encoding`;
  - `PUT`: `commit.sha`;
  - error: optional `message`.
  - A body that is not JSON, or one that fails its schema, gives "unexpected answer".
- [x] Content handling:
  - Base64 goes through `Buffer`.
  - `bytes` is set only when `encoding === 'base64'`.
  - A README 404 gives `undefined`.
  - The `PATCH` body is built key by key, with `website` sent as `blog`.
- [x] Error messages go through `shapeMessage`. Redaction then replaces the raw token, the trimmed token and the credential with `***`, longest first, and never uses an empty value.
- [x] Write `tests/github/api.test.ts`, with `vi.stubGlobal('fetch', ...)` per test and a 40-plus-character fake token.
  - Happy path:
    - a full publish's eight request kinds each have the right method, exact URL, headers, `redirect: 'manual'` and an `AbortSignal`;
    - the push check's URL is exactly `https://github.com/<h>/<h>.git/info/refs?service=git-receive-pack`;
    - the `PUT` body holds the Base64 of the UTF-8 README (`·` and `—` round-trip), the `sha`, the author and the committer;
    - `connectFromEnv` removes `PROFILE_TOKEN` from the given object.
  - Edge and error cases:
    - Basic is sent only on the push check, Bearer only elsewhere, and `API_VERSION === '2022-11-28'` (NFR5.20);
    - on the push check, 200, 401, 403, 404, 500 and a network error map to true, false, false, false, a `GitHubError` and a `GitHubError` (BR4.4);
    - a 301 gives one request and a failure (NFR5.19);
    - a `TimeoutError` gives "timed out after 30 s" (NFR5.21);
    - a 500 gives exactly one request (NFR5.22);
    - a user without `login`, an `id` as text, a repository without `default_branch`, a README without `sha`, `type: "dir"` and a non-JSON body each give "unexpected answer" (NFR5.24);
    - a README 404 gives `undefined`;
    - `encoding: "none"` gives `bytes: undefined`;
    - an answer `message` holding the token or the credential comes out as `***`;
    - a rejection whose message holds the URL gives exactly "network error";
    - a path starting `//` is refused before `fetch`;
    - `Object.keys(client)`, `JSON.stringify(client)` and `String(client)` hold neither the token nor the credential;
    - a blank token gives `undefined`;
    - the `PATCH` body never has a key other than `name`, `bio` and `blog`.

## Step 10: Entry scripts, `scripts/github/sources.ts`, `render.ts` and `publish.ts` (BR3.2, BR3.4, BR6.5, BR7.1, BR7.3, NFR5.14, NFR5.15, NFR10.20)

- [x] `sources.ts` exports:
  - `interface SourceInputs { root: string; brandPath: string; termsFile?: string }`;
  - `defaultInputs(root?: string): SourceInputs`;
  - `loadSources(inputs: SourceInputs): Promise<{ brand: LoadedBrandData; writing: LoadedWriting }>`;
  - `loaderMessage(error: unknown): string[]`, which gives one `profile: ` line per `WritingIssue` (through `formatIssue`) and one per line of a brand loader message.
- [x] `render.ts` exports:
  - `interface RenderOutput { log(line: string): void; warn(line: string): void; error(line: string): void }`;
  - `interface RenderFiles { read(path: string): Promise<string | undefined>; write(path: string, text: string): Promise<void> }`. The default `write` creates `out/github/` with `mkdir({ recursive: true })`.
  - `main(args?: readonly string[], inputs?: SourceInputs, out?: RenderOutput, files?: RenderFiles): Promise<number>`, run only under `if (import.meta.main)`.
  - `[]` renders and writes. `['--check']` compares with `staleFiles`. Any other argument gives `profile: unknown option <arg>` and exit 1.
- [x] `publish.ts` exports:
  - `interface PublishDeps { env; inputs; out: { log; error }; appendFile(path, text): Promise<void>; connect(env): GitHubClient | undefined }`;
  - `pickPublishEnv(env): PublishEnv`, which copies five named keys and never `PROFILE_TOKEN`;
  - `main(deps?: PublishDeps): Promise<number>`.
  - Behaviour:
    - report lines go to standard output on exit 0 and to standard error otherwise;
    - `summaryMarkdown` is appended to `GITHUB_STEP_SUMMARY` when it is set;
    - a loader failure is printed, appended to the summary, and exits 1;
    - an unexpected throw gives `profile: unexpected error (<name>)` and exit 1;
    - a failed summary append is printed and keeps the report's exit code.
- [x] Write `tests/github/sources.test.ts`.
  - Happy path: the real files load.
  - Edge cases:
    - `brand-invalid.yaml` gives one `profile:` line naming `profile.shortBio`;
    - U4's `tests/fixtures/writing/broken` gives one line per fatal issue;
    - a missing brand file gives a `profile: Cannot read brand data file …` line.
- [x] Write `tests/github/render-script.test.ts`, with injected inputs, output and in-memory files.
  - Happy path:
    - `main([])` with no `PROFILE_TOKEN` in any env writes both files, prints one `profile:` warning per problem and the "Render done" line, and exits 0 (BR3.2, BR7.1);
    - `main(['--check'])` on matching files exits 0 with "Check passed".
  - Edge cases:
    - a stale README exits 1 naming the file, and so does a missing `fields.json` (BR7.3);
    - CR LF files pass;
    - a loader failure writes nothing and exits 1 (BR3.4);
    - an unknown option exits 1;
    - a failing write exits 1 with `profile: cannot write out/github/README.md: <reason>`.
- [x] Write `tests/github/publish-script.test.ts`, with injected deps and a fake `connect`. The ambient `process.env` is never read.
  - Happy path: an updated run prints on standard output, appends the summary to the injected path only, and exits 0.
  - Edge cases:
    - every `appendFile` call goes to the summary path (NFR5.14);
    - `PROFILE_TOKEN` set but `GITHUB_ACTIONS` unset gives "Not in Actions", with `connect` not called (NFR5.15);
    - with no `GITHUB_STEP_SUMMARY`, nothing is appended;
    - a loader failure is appended and exits 1;
    - an unexpected exception prints only its error name;
    - a rejected `appendFile` is reported and the exit code is kept;
    - `pickPublishEnv` never copies `PROFILE_TOKEN`;
    - with ambient `GITHUB_*` values set through `vi.stubEnv` and restored in `afterEach` with `vi.unstubAllEnvs()`, only the injected values are used (logical-components review fix 4).

## Step 11: Package scripts (TS-U7-5, BR7.3, NFR10.22)

- [x] `package.json` `scripts` gains:
  - `"profile": "bun scripts/github/render.ts"`;
  - `"profile:check": "bun scripts/github/render.ts --check"`;
  - `"profile:publish": "bun scripts/github/publish.ts"`.
- [x] `check` becomes `bun run writing:check && bun run profile:check && bun run typecheck && bun run lint && bun run test && bun run build && bun run verify:built`, with `profile:check` right after `writing:check`.
- [x] No dependency or lockfile change. `bun.lock` is untouched.

## Step 12: Vitest offline setup and floors (NFR10.19, NFR10.20, TS-U7-9)

- [x] New `tests/setup/no-network.ts`. It assigns `globalThis.fetch` to a function that throws `Error('fetch called in a test: the network is off in tests')`.
- [x] `vitest.config.ts` gains:
  - `test.setupFiles: ['tests/setup/no-network.ts']`;
  - `test.unstubGlobals: true`;
  - `coverage.thresholds['src/lib/github/**'] = { lines: 80 }`;
  - `coverage.thresholds['scripts/github/**'] = { lines: 80 }`.
  - The global floor and U5's floors stay as they are.
- [x] New `tests/setup/no-network.test.ts`, with three tests in order:
  1. an unstubbed `fetch` throws the stub's error;
  2. a stubbed `fetch` answers inside its own test;
  3. the next test sees the throwing `fetch` again.

## Step 13: Lint fences and the lint test (BR7.1, BR1.12, NFR8.7, NFR10.18, TS-U7-6)

- [x] `eslint.config.ts`, merged into the existing helpers rather than duplicating them:
  - `bannedImports(modules, message = <today's text>)` gains the optional `message` argument;
  - a new `githubImportPatterns` constant (P3);
  - block G1, for `src/lib/github/**/*.ts`:
    - `no-restricted-imports` `patterns`: P1 (the allow-list regex) and P2 (`^\.\./(?:brand|writing)/(?!(?:schema|order|paths|types|drafts)\.ts$)[a-z0-9-]+\.ts$` with `allowTypeImports: true`);
    - `no-restricted-globals`: `fetch`, `WebSocket`, `XMLHttpRequest`, `process`, `Bun`, `Date`, `performance`, `globalThis`;
    - `no-restricted-syntax`: `MetaProperty` and `ImportExpression`;
  - block S1, for `scripts/github/**/*.ts`: `paths` from `bannedImports([...networkModules, 'child_process'], <U7 message>)`, and `patterns` from `githubImportPatterns`;
  - block S2, for `scripts/github/**/*.ts`, ignoring `api.ts`: `no-restricted-globals` `fetch`, `WebSocket`, `XMLHttpRequest`, `Bun`;
  - block S3, for `scripts/github/api.ts`: `no-restricted-globals` `WebSocket`, `XMLHttpRequest`, `Bun`.
  - Each option is set once per file, and no existing block's `files` matches the new folders.
- [x] If a type-only `Date` is reported (logical-components review fix 2), move the `Date` and `process` bans to `no-restricted-syntax` selectors that match value uses only, and record the change in the diary.
- [x] Write `tests/github/lint.test.ts`, in the style of `tests/lint-no-network.test.ts`, with `lintText` and `filePath`.
  - At `src/lib/github/x.ts`:
    - reported: `fetch`, `process.env`, `Date.now()`, `performance.now()`, `globalThis.fetch`, `import.meta.env`, `import('x')`, `node:fs`, `node:https`, `../site/copy.ts`, `../receipts/load.ts`, and a value import of `../brand/load.ts`;
    - passing: `import type` of `../brand/load.ts`, `../writing/order.ts`, `../brand/drafts.ts`, `../receipts/commit.ts`, and `Date` as a type only.
  - At `scripts/github/render.ts`:
    - reported: `fetch` and `node:http`;
    - passing: `node:fs/promises`.
  - At `scripts/github/api.ts`:
    - passing: `fetch`;
    - reported: `WebSocket`, `node:https` and `../../src/lib/site/copy.ts`.
  - `ESLint.calculateConfigForFile` on one file per folder shows `no-restricted-imports` holding both its `paths`, where set, and its `patterns`.
- [x] `tests/lint-no-network.test.ts` passes unchanged. `bun run lint` passes on the real U7 files.

## Step 14: Prettier (TS-U7-6, functional-spec edge cases)

- [x] `.prettierignore` gains one line, `out`. `out/` is not added to `.gitignore`.

## Step 15: The publish workflow, its test and the name scan (BR7.4, BR8.1 to BR8.5, NFR5.12, NFR5.13, NFR5.15 to NFR5.18, NFR9.1, NFR10.21, TS-U7-7)

- [x] Write `.github/workflows/profile.yml` character for character as in `infrastructure-design/cicd-pipeline.md` "The profile workflow file":
  - `workflow_dispatch` with no inputs;
  - top-level `contents: read`;
  - concurrency group `profile` with `cancel-in-progress: false`;
  - one job `publish` with `environment: profile` and `timeout-minutes: 15`;
  - the seven steps, with the action SHAs from `check.yml`;
  - `no-cache: true` on setup-bun;
  - `timeout-minutes: 5` on the publish step, and `PROFILE_TOKEN: ${{ secrets.PROFILE_TOKEN }}` in that step's `env` only.
  - Check it with `prettier --check`.
- [x] Fixtures: `tests/fixtures/workflows/pass/profile.yml`, plus one failing fixture per rule under `tests/fixtures/workflows/fail/`.
- [x] `tests/github/workflow-rules.ts`, a helper: `workflowProblems(files: { path: string; text: string }[], checkYml: string): string[]`.
- [x] Write `tests/github/workflows.test.ts`. It reads every file in `.github/workflows/`.
  - Happy path:
    - the real `profile.yml` and `check.yml` give no problem;
    - the pass fixture gives no problem.
  - One failing fixture per rule, each giving exactly its problem:
    - an extension other than `.yml` or `.yaml`;
    - a trigger other than `workflow_dispatch`, or any `inputs`;
    - a permission beyond `contents: read`, or a job-level `permissions` key;
    - no concurrency group, or one that cancels;
    - a second job;
    - no `environment: profile`;
    - a job timeout over 15, or a publish step timeout over 5;
    - a `uses:` value that is not a 40-hex SHA or differs from `check.yml`'s;
    - an action outside the three, or an `actions/cache` step;
    - `setup-node` without `package-manager-cache: false`;
    - `setup-bun` without `no-cache: true`;
    - `persist-credentials` not `false`;
    - an install without `--frozen-lockfile`;
    - `${{` inside any `run:`;
    - any other step order, or a guard that is not the first step;
    - `PROFILE_TOKEN` or `secrets.` anywhere except that one `env` line;
    - another workflow naming `profile:publish`, `scripts/github/publish` or `PROFILE_TOKEN`.
- [x] Write `tests/github/token-names.test.ts`.
  - Happy path: today's tree passes.
  - Edge cases:
    - a file in `src/lib/github/` other than `copy.ts` naming `PROFILE_TOKEN` is reported;
    - `GITHUB_ENV` or `GITHUB_OUTPUT` in `scripts/github/` or `src/lib/github/` is reported;
    - a project file outside `.github/workflows/profile.yml`, `scripts/github/`, `src/lib/github/` and `tests/` naming `PROFILE_TOKEN` is reported, shown with a temporary file under `tests/.tmp/` passed to the scanner function.
  - The file list comes from a filesystem walk with a fixed skip list (see Contradiction 6): `node_modules`, `dist`, `.astro`, `coverage`, `aidlc`, `.claude`, `tests/.tmp`, `.git`.

## Step 16: Produce the committed render

- [x] Run `bun run profile`. It prints the 13 `profile:` warnings of today's data and `profile: wrote out/github/README.md and out/github/fields.json (13 warning(s))`.
- [x] Check `out/github/README.md`:
  - it equals the functional spec's example;
  - its Contact line reads `oskari.kaipainen(at)hotmail.com · LinkedIn · Site`;
  - it holds no `@`, no `mailto:` and no `](`.
- [x] Check that `out/github/fields.json` equals the spec's JSON.
- [x] Run `bun run profile:check`; it exits 0.
- [x] Nothing is committed.

## Step 17: Full check

- [x] Run `bun run check`. Everything passes:
  - `writing:check` prints its warnings, then `profile:check: out/github is up to date (13 warning(s))`;
  - type check, lint (ESLint and Prettier) and tests pass, with at least 80% line coverage globally, in `src/lib/github/**` and in `scripts/github/**`, and with U5's floors kept;
  - build and `verify:built` pass as before.
- [x] If a floor is missed, add tests or move logic into `src/lib/github/`. Never add an exclusion or lower a floor.

## Step 18: Records

- [x] `code-summary.md` in `<R>/construction/u7-github-profile/code-generation/`:
  - a `**Developer:**` line;
  - the files created and changed;
  - the lint choice for `Date` and `process`;
  - the test count and coverage per folder;
  - the reminder that `out/github/` must be committed with any brand data or writing change;
  - the hand-offs: U9 runs 2 to 6 from NFR10.23, and the token setup is left to Oskari.
- [x] `traceability.json`:
  - run `bun .claude/tools/aidlc.ts engine sensor-traceability --stage code-generation --output-path aidlc/spaces/default/intents/261213-personal-site/construction/u7-github-profile/code-generation/traceability.json --write-upstream`;
  - then run the same command without `--write-upstream` and confirm it reports no gap.
- [x] `source-manifest.json`, in U5's format: every created or changed source, test, fixture, config and workflow file.
- [x] `memory.md`, under Deviations, with timestamps:
  - the problems test uses fixture copies of today's data rather than the live files;
  - the name scan walks the filesystem rather than running `git ls-files`;
  - `problems.ts` reads `brand.drafts`;
  - the lint selector choice, if it changed;
  - any contradiction resolution below that was applied.

## Contradictions in the designs

1. **`publish()` signature.** The functional spec's module layout has `publish(render, client, env, summary)`, and NFR10.18 passes a summary writer in. `logical-components.md` has `publish(render, handle, env, connect): Promise<PublishReport>`, and the entry script appends the summary. **Resolution:** follow `logical-components.md` (later stage, Assumption 1).
2. **`.prettierignore` entry.** `cicd-pipeline.md` says `out/github/`; `logical-components.md` and the brief say `out`. **Resolution:** add `out`. It covers `out/github/` and is the shorter rule.
3. **Bun cache in `profile.yml`.** `security-design.md`'s workflow table has no `no-cache` on setup-bun; `cicd-pipeline.md` adds `no-cache: true` and a test rule. **Resolution:** follow `cicd-pipeline.md`.
4. **"The real `check.yml` passes every rule."** `logical-components.md` says so. But `check.yml` has an `actions/cache` step, no `environment`, no `no-cache: true`, a 10-minute timeout and no publish step, so the profile-only rules would fail on it. **Resolution:** the rules on job shape, actions, cache, timeouts and step order apply to `profile.yml` only. Every file gets the extension rule, the `${{`-in-`run:` rule and the no-`PROFILE_TOKEN`/`secrets.`/publish-mention rule.
5. **Workflow fixture folder.** `logical-components.md` puts workflow fixtures under `tests/fixtures/github/`; `security-design.md` and `cicd-pipeline.md` say `tests/fixtures/workflows/`. **Resolution:** use `tests/fixtures/workflows/`.
6. **`git ls-files` in the name scan.** `security-design.md` lists files with `git ls-files`. But nothing in this repository is tracked yet: `git status` shows every project file untracked, so the test would pass with zero files. Also, `bun run test` runs inside Vercel's build, where `git` may not be on the path. **Resolution:** walk the filesystem with a fixed skip list (`node_modules`, `dist`, `.astro`, `coverage`, `aidlc`, `.claude`, `tests/.tmp`, `.git`). It sees the same project files whether or not they are committed, and it needs no git.
7. **Which commit `resolveBuildCommit` picks.** BR5.4 says the short commit comes from `GITHUB_SHA` in Actions. U1's resolver prefers `VERCEL_GIT_COMMIT_SHA`, and `PublishEnv` carries it. The resolver also falls back to `git rev-parse HEAD`, or throws. **Resolution:** keep U1's resolver unchanged. In the Actions job `VERCEL_GIT_COMMIT_SHA` is unset, so `GITHUB_SHA` wins. Every publish test sets only `GITHUB_SHA`. A throw (no commit at all) reaches the entry script's `profile: unexpected error (Error)` path with nothing changed, because the commit is worked out before any write.
8. **Piece paths in problems.** The functional spec's problem lines show `src/content/guides/loops.md`. But U4's loader builds `file` relative to `process.cwd()`, not to the root it is given. Fixture runs therefore name `tests/fixtures/github/writing/today/src/content/guides/loops.md`. **Resolution:** keep U4's loader unchanged, and let the fixture tests expect the cwd-relative path. Real runs from the repository root print exactly the spec's paths.
9. **"Today's data gives exactly 13 problems."** As a test on the live files, it breaks the first time Oskari fills in a draft. **Resolution:** run the 13-problem test on fixture copies (`brand-today.yaml`, `writing/today/`). Test the live files only for loading, timing and `profile:check`. Record this in the diary.
10. **Draft helper.** Review fix 1 says `problems.ts` calls `findDrafts` from `src/lib/brand/drafts.ts`. `LoadedBrandData.drafts` already holds `findDrafts(data)`, so calling it again duplicates work. **Resolution:** filter `brand.drafts` against the used-path list. Still add `drafts` to the P2 value-import allow-list as the review fix says, so U2's rule remains the single source.
11. **The byte compare.** TS-U7-3 compares with `Buffer.equals`; `logical-components.md` compares through `TextEncoder` in the pure `compare.ts`. **Resolution:** `compare.ts` uses `TextEncoder` and a byte loop. `Buffer` is used only in `api.ts` for Base64, which keeps the pure library free of Node globals.
12. **The ambient-env test.** Review fix 4 says tests "never read or change the ambient `process.env`", but also asks for a test run while the ambient env holds different `GITHUB_*` values. Locally those values are absent, so they have to be set. **Resolution:** only that one test uses `vi.stubEnv`, restored with `vi.unstubAllEnvs()` in `afterEach`. Every other test injects its env.
13. **Brand loader messages over several lines.** `loaderMessage` gives one line per issue for a `WritingError`. The brand loader throws one `Error` whose YAML-error message can span several lines. **Resolution:** split it by line and prefix each line with `profile: `, so no printed line starts without fixed text (security-design, workflow-command injection).
14. **Where the token is named in `src/lib/github/`.** `security-design.md` allows `PROFILE_TOKEN` only in `copy.ts`. NFR5.15's list allows all of `src/lib/github/`. **Resolution:** apply the stricter rule (`copy.ts` only) inside `src/lib/github/`, and NFR5.15's list for the rest of the project. The two do not conflict.
15. **The functional spec's module list.** It omits `pieces.ts`, `report.ts` and `scripts/github/sources.ts`, which `logical-components.md` adds (Assumption 2). **Resolution:** build them as `logical-components.md` says. They add no behaviour.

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
