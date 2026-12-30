# Tech stack decisions: u1-skeleton

Builds on: team practices (Code Style, Testing Posture, Deployment), `construction/u1-skeleton/functional-design/functional-spec.md`, answers Q1-Q4 in `nfr-requirements-questions.md` (all A).

The skeleton sets up the stack every later Unit uses. Items marked "team practice" were already affirmed; the rest were chosen here. Exact versions are fixed by the committed lockfile at Code Generation.

| Area | Choice | Source |
|---|---|---|
| Site framework | Astro, static output, no client JavaScript (rev 2: U6 adds exactly one script, `/scripts/loops.js`, on Home and Work) | Team practice, design brief |
| Language | TypeScript, strict mode; `.astro`, `.yaml`, `.mdx` allowed; no plain JavaScript source files | Team practice |
| Package manager and script runner | Bun locally, in GitHub Actions and on Vercel; one Bun version pinned in `package.json` (`packageManager`) and used by all three | Q2 A |
| JavaScript runtime for Astro and Vitest | Node (an LTS major Vercel supports, pinned in `engines.node`). `bun run` starts these tools through their own Node entry points; `--bun` is not used | TS-2 |
| Schema checks | Zod, a direct dependency | Q1 A |
| YAML reading | The `yaml` library, safe by default (plain data only, no custom tags or code), behind the brand loader | Functional spec (brand.yaml) |
| Tests and coverage | Vitest (`vitest run --coverage`, never Bun's own `bun test`) with V8 coverage; 80% line floor enforced as a Vitest threshold | Team practice |
| Formatting | Prettier with the Astro plugin | Team practice |
| Linting | ESLint with TypeScript and Astro plugins | Team practice |
| Type check | `astro check` plus `tsc --noEmit` | Team practice (strict TypeScript) |
| CI | GitHub Actions, one job running `bun run check` on every push | Team practice, NFR10 |
| Hosting | Vercel free tier | Team practice |
| Dependency versions | Committed lockfile, frozen install everywhere, upgrades on purpose | Q3 A |

## Decisions

### TS-1: Zod for build-time checks (Q1 A)

- **Context:** brand data and the export must fail the build with a named field (functional-spec W2), and later Units grow both shapes.
- **Decision:** one Zod schema per file gives the check and the TypeScript type.
- **Consequences:** shapes are written once, and error messages name the path to the field. It adds one dependency, which Astro already brings in.
- **Alternatives rejected:**
  - Hand-written checks: more code to keep in step with the types.
  - Valibot or ArkType: smaller, but a second schema style next to Astro's Zod.
- **Security:** it validates all input at the build boundary (NFR5.7).

### TS-2: Bun everywhere (Q2 A)

- **Context:** the check command is `bun run check`, and one tool everywhere avoids "works locally" differences.
- **Decision:** Bun installs dependencies and runs every script (`bun run check`, `bun run receipts`) locally, in GitHub Actions (official setup action, pinned) and on Vercel (`vercel.json` sets the install command to `bun install --frozen-lockfile`). Astro and Vitest themselves run on Node, because Vitest's V8 coverage needs Node; the receipts command is plain TypeScript and runs on Bun.
- **Consequences:** there is one lockfile format and one command to remember. Node is a second runtime to keep installed, which GitHub Actions and Vercel both provide.
- **Alternatives rejected:**
  - Node and npm in CI and on Vercel: two package managers and two lockfiles.
  - pnpm everywhere: the check command was already set as `bun run check`.
- **Security:** a frozen install from the committed lockfile (NFR5.5).

### TS-3: Committed lockfile, no automatic upgrades (Q3 A)

- **Context:** a team of one, with a public site that should not change unless it is meant to.
- **Decision:** commit the lockfile and install frozen everywhere. Upgrades are their own small commits.
- **Consequences:** builds are repeatable. Upgrades depend on Oskari remembering to do them; Dependabot security alerts (not upgrade pull requests) are turned on so known vulnerabilities still notify (NFR5.6).
- **Alternatives rejected:**
  - Dependabot weekly pull requests: noise against a no-pull-request way of working.
  - No lockfile: builds that change by themselves.
- **Security:** reduces supply-chain drift (NFR5.5).
