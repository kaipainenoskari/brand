# Security design: u1-skeleton

Builds on: `construction/u1-skeleton/nfr-requirements/security-requirements.md` (NFR5.1-NFR5.9), `tech-stack-decisions.md`, `construction/u1-skeleton/functional-design/functional-spec.md`, project rule "NEVER commit the GitHub token or any other secret".

The skeleton has no login, no user input at runtime and no server. Its attack surface is the public repository, the GitHub Actions workflow, the dependencies, and the data files the build reads. Defence is layered: prevent secrets from entering, limit what automation can do, pin what runs, and validate every input at the build boundary.

## Secrets (NFR5.1, NFR5.2, NFR5.6)

- **No secrets in the skeleton.** The workflow file has no `secrets.` references and no `env` values from secrets. `bun run check` needs no environment variables, apart from the optional `VERCEL_GIT_COMMIT_SHA` and `GITHUB_SHA`, which are public commit ids.
- **`.gitignore`** lists `.env`, `.env.*`, `!.env.example`, `.vercel/`, `node_modules/`, `dist/`, `coverage/` and `.astro/`.
- **Repository settings** (Oskari, at the skeleton checkpoint):
  - turn on secret scanning;
  - turn on push protection;
  - turn on Dependabot security alerts.

  These are recorded as done in the checkpoint notes.

## GitHub Actions workflow (NFR5.3, NFR5.4, NFR5.5)

One workflow file, `.github/workflows/check.yml`:

| Setting | Value |
|---|---|
| Trigger | `push` (all branches); no `pull_request_target`, no `workflow_run` |
| `permissions` | `contents: read` at workflow level; nothing else |
| Checkout | `actions/checkout` pinned to a full SHA, `persist-credentials: false` |
| Bun | `oven-sh/setup-bun` pinned to a full SHA; Bun version read from `package.json` |
| Node | `actions/setup-node` pinned to a full SHA; `node-version-file: package.json` (reads `engines.node`) |
| Cache | `actions/cache` pinned to a full SHA, caching `~/.bun/install/cache` keyed on the lockfile's hash |
| Install | `bun install --frozen-lockfile` |
| Run | `bun run check` |
| `timeout-minutes` | 10 |

Each pinned action has a comment with its tag, so upgrades are a readable diff.

## Dependencies and hosting (NFR5.5)

- The lockfile is committed. `vercel.json` sets `installCommand` to `bun install --frozen-lockfile`, so Vercel also refuses a lockfile that is out of date.
- **Nothing goes live unless the check passes.** Vercel publishes every push by itself, independently of GitHub Actions. So `vercel.json` sets `buildCommand` to `bun run check` (which ends with `astro build`) and `outputDirectory` to `dist`. A failing type check, lint, test or built-page check fails the Vercel build, and the previous version stays live. This keeps the team practice that only a push passing the check goes live. GitHub Actions runs the same command, so a failure also shows on the commit.
- **Node version:** `engines.node` in `package.json` is the one place the Node major is set; Vercel and `actions/setup-node` (`node-version-file: package.json`) both read it. It names a Node LTS major that Vercel supports. There is no `.nvmrc`.
- Zod and the `yaml` library are direct dependencies with their versions in the lockfile.

## Input validation at the build boundary (NFR5.7)

- **Brand data:** `yaml`'s `parseDocument` reads `src/data/brand.yaml` with the default core schema: plain maps, lists, strings and numbers, no custom tags and no code. Any parse error or warning stops the build. A `z.strictObject` schema then refuses unknown keys and names the path of any bad field.
- **Export:** `src/data/receipts.json` is parsed with `JSON.parse` and checked with a `z.strictObject` schema, which includes `formatVersion: z.literal(1)`.
- **Output escaping:** Astro escapes interpolated text, and the skeleton uses no `set:html`, so data never becomes markup.
- **Links:** the link builder reads the build commit from `VERCEL_GIT_COMMIT_SHA`, then `GITHUB_SHA`, then `git rev-parse HEAD` (functional-spec W2 step 4). It builds the record link from fixed parts: the repo URL constant, a commit id that must match 40 lowercase hex characters, and a `sourcePath`. The `sourcePath` must match `^[A-Za-z0-9._-]+(/[A-Za-z0-9._-]+)*$`. That pattern allows no leading `/`, no backslash, no drive letter, no `?`, `#` or `%`, and no `..` segment (checked separately). Anything else stops the build, and tests cover each refused form.

## Receipts command boundaries (NFR5.8)

- It opens the record file read-only and writes only `src/data/receipts.json` through a temporary file in the same folder.
- ESLint rules scoped to `scripts/receipts/**` make a network call fail lint:
  - `no-restricted-imports` bans `http`, `https`, `net`, `tls`, `dns`, `dgram`, `http2`, `child_process` and `undici`, with and without the `node:` prefix;
  - `no-restricted-globals` bans `fetch`, `WebSocket` and `XMLHttpRequest`;
  - `no-restricted-syntax` bans member access on `Bun` other than `Bun.file` and `Bun.write`.
- A lint fixture test feeds a file with a `fetch` call and one with an `http` import to ESLint and expects errors, so the rule can't silently stop working.
- Tests check that an invalid record leaves the existing export byte-for-byte unchanged.

## Public records review (NFR5.9)

Before the repository is made public, Oskari runs one search over the whole repository, including its git history (`git grep` over `git rev-list --all`), for:
- local user paths (for example `C:\Users\`);
- full email addresses written with an `@` (the site shows only the `(at)` form; any `name@domain` is a hit);
- token-like strings (`ghp_`, `github_pat_`, `-----BEGIN`, long base64 runs).

A hit in the current files is fixed in a commit. A hit that exists only in history means the history is rewritten before publishing; that is safe because nothing has been pushed publicly yet and there is one author. Token hits are also revoked. The search command and its result go in the skeleton checkpoint notes. The automatic secret scanning from NFR5.6 then guards later commits.

## What is not here

- Response security headers on Vercel: Infrastructure Design.
- The GitHub token: Unit 6.
- Content review: before launch.
