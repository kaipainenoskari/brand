Builds on: `construction/u5-site-pages/nfr-design/` (`performance-design.md` "Build and check time"; `security-design.md` "Defence layers"; `logical-components.md` "Built-page check", "Coverage" and "Review fixes": the kept `verify-built.ts` interface, exact pins, `bun.lock`), `infrastructure-specification.md` and `monitoring-design.md` (this folder), U3's and U4's `infrastructure-design/cicd-pipeline.md` (release routine, rollback, the `git ls-files` fallback), and the pipeline as it is: `.github/workflows/check.yml` (SHA-pinned actions, `bun install --frozen-lockfile`, `bun run check`, 10-minute timeout) and `vercel.json` (`installCommand`, `buildCommand: bun run check`).

# CI/CD and hosting: u5-site-pages

## Decision: no new pipeline step; U5's checks run inside the existing ones

GitHub Actions and Vercel both still run `bun install --frozen-lockfile`, then `bun run check`. U5 adds no workflow step, no script in `package.json` and no secret. Its checks run inside the existing steps:

| Order | Step | What U5 adds | Fails on |
|---|---|---|---|
| 1 | `writing:check` | nothing | U4's fatal writing issues |
| 2 | `typecheck` (`astro check && tsc --noEmit`) | the new pages, components, views and `scripts/verify/` | type errors |
| 3 | `lint` (`eslint . && prettier --check .`) | the `src/lib/receipts/**` rule against importing site code, with its lint fixture test | lint or format errors |
| 4 | `test` (`vitest run --coverage`) | the view, check, guide-check, step-lines, shown-numbers and proof tests; `source-guard`, `headers`, `contrast` and `real-site` guards; the font bytes test; the fixture-build test; per-folder 80% line floors | a failing test or a floor missed |
| 5 | `build` (`astro build`) | every page, the guide and slug checks, the step-lines schema, the shown-numbers list | a fatal `SiteError` or loader error, or a failed list write |
| 6 | `verify:built` | every page instead of the homepage only: budgets, font, photo, CSS scans, off-site loads, links, accessibility items, `shown-list`, `404` | any problem, all listed before exit 1 |

`verify:built` keeps U1's interface and its untracked-link rule: strict in Actions (which always has `.git`), a notice on Vercel (no `.git`), a warning on Oskari's machine.

## Run time against the 3-minute limit

| Part | Expected cost | Note |
|---|---|---|
| Install (cache hit) | about 10 s | Bun cache keyed on `bun.lock`; two small new packages |
| `astro check` and `tsc` | grows with the new `.astro` files, about 20 to 40 s | The largest fixed cost in the check |
| Unit tests | a few seconds | pure functions over small fixtures |
| Fixture-build test | about 5 to 15 s | One `astro build` of a two-page fixture in a child process. It is the most expensive single test, kept small on purpose (TS-17 review fix) |
| `astro build` | target under 60 s | About a dozen pages from one memoised data load; four Sharp images |
| `verify:built` | under 1 s | Each page parsed once with `ultrahtml` |

That totals well under 3 minutes. The job's 10-minute timeout stays as a backstop, not a target. Build and Test reads the job time on the first three pushes after U5 lands (NFR10.13). If the fixture-build test turns out to be the reason the check nears 3 minutes, the lever is a smaller fixture, never skipping the test.

## Parity between GitHub Actions and Vercel

The two run the same commands, so a push that passes in Actions builds the same site on Vercel:

- **Same install.** Both run `bun install --frozen-lockfile`. It fails when `bun.lock` does not match `package.json`. Therefore **`bun.lock` must be committed in the same commit as the `package.json` change** that adds the two packages. Today the whole site, `bun.lock` included, is still uncommitted, so the first commit of this work must include it.
- **Same versions.** The two new packages are pinned exactly. The rest are pinned by the lockfile. Bun comes from `packageManager` (Actions reads it with `bun-version-file`) and Node from `engines` (24.x on both).
- **Same platform family.** Both build on Linux x64. `bun.lock` carries Sharp's Linux x64 binary, so the photo files are made the same way on both. Oskari's Windows machine uses Sharp's Windows binary. The files' bytes may differ slightly, but the 40 KB cap is checked wherever the build runs.
- **Same check.** Vercel's `buildCommand` is `bun run check`, so Vercel never publishes a build that skipped a test or `verify:built`.
- **One difference, by design.** Vercel has no `.git`, so the tracked-link rule only prints a notice there. Actions runs the strict version on the same commit before the result matters.

## Preview and production

| Push to | Actions | Vercel | Who looks |
|---|---|---|---|
| A Bolt branch | runs the check | builds a preview link if the check passes | Oskari, when the change affects how a page looks (team.md); the by-hand checks in `monitoring-design.md` run on the preview of the Bolt that finishes U5 |
| `main` (squashed Bolt) | runs the check | publishes to production if the check passes | the release smoke check |

A failed check on Vercel means no deployment, so the previous production version stays live. Deployment protection on previews can block PageSpeed Insights. The fallback is DevTools Lighthouse against `astro preview` (performance design).

## Release routine (U3 and U4's, plus U5's items)

1. Finish the AI-DLC step.
2. Run `bun run receipts` as the last thing before the commit (U3).
3. Run `bun run check` on Oskari's machine.
4. Commit everything together: code, `package.json` with `bun.lock`, the committed font file and its licence, the export, and the record with its audit shard.
5. Push the Bolt branch, look at the preview when the look changed, then squash-merge to `main`.
6. After Vercel publishes, run the smoke check (`monitoring-design.md`).

## Rollback

The same as the skeleton (team.md):

1. In Vercel, promote the previous production deployment. Readers get the old version on their next load: HTML is not cached long, and the old version's hashed `/_astro/` files are still in that deployment.
2. Revert the squashed commit on `main`, then run `bun run receipts` and `bun run check` before pushing the revert (U3).

U5 changes U3's proof code only additively (NFR11.5), and `src/data/receipts.json` is not rewritten. Reverting U5's commit therefore needs no change to the export. A `vercel.json` change, such as the new cache block, is reverted with its pin test in the same commit.

## Secrets

None. U5 adds no secret, token or environment variable. The build makes no network call, and the workflow keeps `permissions: contents: read` and `persist-credentials: false`.
