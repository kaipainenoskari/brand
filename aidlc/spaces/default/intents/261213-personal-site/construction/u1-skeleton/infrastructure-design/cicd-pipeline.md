# CI/CD pipeline: u1-skeleton

Builds on: `infrastructure-specification.md`, `monitoring-design.md` (this folder), `construction/u1-skeleton/nfr-design/security-design.md` and `performance-design.md`, team practices (Way of Working, Deployment).

Two pipelines run on every push and both run the same check: GitHub Actions to report on the commit, and Vercel to build and publish. Nothing reaches the live site without passing `bun run check`.

## Flow

1. Oskari builds a Bolt on a short-lived branch and runs `bun run check` locally (team practice).
2. Pushing the branch starts both pipelines:
   - GitHub Actions `check.yml` runs the check and marks the commit passed or failed.
   - Vercel builds a **preview** with `bun run check` as its build command and gives a preview address (staging).
3. Oskari squash-merges the Bolt into `main` and pushes.
4. On `main`, the same two pipelines run; Vercel's build is a **production** deploy to `<project>.vercel.app` (the own domain comes in Operation).
5. Release check (team practice): the check passed, Vercel's production build succeeded, and a quick smoke check on the live address works. For the skeleton, that means the homepage loads and the receipt link opens.

## GitHub Actions: `.github/workflows/check.yml`

Ordered steps (settings from security-design):

1. Trigger `push` (all branches); `permissions: contents: read`; `timeout-minutes: 10`; runner `ubuntu-latest`.
2. `actions/checkout` (pinned SHA, `persist-credentials: false`). The default depth-1 checkout is enough: the build commit comes from `GITHUB_SHA`, and the receipts command never runs in CI.
3. `actions/setup-node` (pinned SHA, `node-version-file: package.json`, which reads `engines.node`).
4. `oven-sh/setup-bun` (pinned SHA, `bun-version-file: package.json`, which reads the `packageManager` field, e.g. `bun@1.x.y`).
5. `actions/cache` (pinned SHA) for `~/.bun/install/cache`, keyed on the lockfile's hash.
6. `bun install --frozen-lockfile`.
7. `bun run check`.

## Stage → gate mapping

| Stage | Command | Gate |
|---|---|---|
| Install | `bun install --frozen-lockfile` | Lockfile out of date fails |
| Type check | `astro check` + `tsc --noEmit` | Any type error fails |
| Lint | `eslint .` + `prettier --check .` | Any error fails; includes the no-network rule (NFR5.8) |
| Tests | `vitest run --coverage` | A failing test or < 80% lines fails; includes the real-record test (functional-spec W3) |
| Build | `astro build` | Invalid brand data or export fails (NFR5.7) |
| Built-page check | `scripts/verify-built.ts` | A script tag, `.js` file, inline `<style>` or `style=` attribute, or a wrong h1 fails; U6 amends this for the graph script, see the revision 2 re-check in infrastructure-specification.md (NFR10.2, CSP) |
| Publish | Vercel | Only after every stage above passed in Vercel's own build |

## Deployment strategy and rollback

- **Strategy:** atomic static deploys. Vercel switches the address to a new build only when that build succeeds; a failed build changes nothing. No canary is needed for a static personal site.
- **Rollback** (team practice):
  1. In Vercel, use Instant Rollback to the previous production deployment. It is live in seconds. On the free plan, only the one previous deployment can be rolled back to.
  2. Revert the squashed commit on `main` and push. The check runs again and Vercel builds the revert.
  3. Instant Rollback turns off automatic promotion of new production builds, so in Vercel promote the revert's deployment to production (or undo the rollback). That turns automatic promotion back on, and later pushes go live normally again.
- **Pausing:** Oskari can pause production deploys in Vercel's project settings.

## Environment promotion

Branch push → preview (staging) → squash-merge to `main` → production. Changes that alter how a page looks are checked on the preview address before merging (team practice).

## Secrets in CI/CD

None. The check, the build and both pipelines need no secrets (NFR5.1). Vercel's own variables (`VERCEL_GIT_COMMIT_SHA`) and GitHub's (`GITHUB_SHA`) are public commit ids, read by the link builder. U7 (Unit 6 before revision 2) later adds a separate, manually triggered workflow that reads the GitHub token from a repository secret; it does not touch this pipeline.

## The receipts export in the flow

The receipts command is not run by either pipeline (ADR-002, ADR-007). Oskari runs it by hand after the records change and commits the export together with the records. If he forgets, the real-record test fails the check, locally, in GitHub Actions and on Vercel, so a stale count cannot go live.

Expect this often. The build record changes at every AI-DLC approval, so a commit with records but without `bun run receipts` gives a red build. The live site stays on its last good version. The test's failure message says to run `bun run receipts` and commit the export. Before every commit that includes `aidlc/` files, the routine is: `bun run receipts`, then `bun run check`, then commit. Unit 3 moves this freshness test out of the every-push check into its own staleness test, as planned in Units Generation, which ends the red builds.
