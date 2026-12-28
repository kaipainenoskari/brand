**Reviewer:** aidlc-architecture-reviewer-agent
**Verdict:** READY
**Iteration:** 1
**Date:** 2026-12-15
**Verdict Dictated:** No, the brief asked for a verdict and listed what to check, and did not say what to conclude.

### Prior Findings

None.

### New Findings

| # | Severity | Artifact | Finding | Suggested fix |
|---|---|---|---|---|
| 1 | High | infrastructure-specification.md, Response headers (CSP) | The CSP says `style-src 'self'`. Astro inlines small stylesheets into the page by default (`build.inlineStylesheets: 'auto'`, under about 4 kB), and the skeleton has little CSS. The browser would then block the inline style and the live page would show unstyled. `bun run preview` and the local build do not apply `vercel.json` headers, so neither the check nor the local demo would catch it. Only the live site fails. The spec defers this to a "deviation recorded in Code Generation". | Decide it now. Set `build.inlineStylesheets: 'never'` in `astro.config.ts` and keep `style-src 'self'`. Also make `scripts/verify-built.ts` fail on any inline `<style>`, `style=` attribute or inline `<script>` in `dist`, so the CSP and the output cannot drift apart. Add a live header and styling check to the smoke check. |
| 2 | Medium | cicd-pipeline.md, Deployment strategy and rollback | Rollback step 2 says the revert push "deploys to match `main`". On Vercel, after an Instant Rollback, production auto-assignment is switched off until Oskari promotes a deployment by hand. The reverting push will build but will not go live by itself. Hobby plans can also roll back only to the previous production deployment. | Add a step: after the revert build succeeds, promote that deployment in Vercel (or re-enable auto-assign). Note that Instant Rollback goes back one deployment on the free tier. |
| 3 | Medium | cicd-pipeline.md, Stage-to-gate mapping; functional-spec.md W3 step 3 | The real-record test compares the committed build record's stage count with `receipts.json`. The record changes on every AI-DLC stage approval. Any commit that touches the record without rerunning `bun run receipts` fails the check on `main` and on Vercel. The live site stays safe, but it makes frequent red builds and failure emails. The pipeline only mentions forgetting to run the command. | Document this as expected in the flow. Tell Oskari to run `bun run receipts` before every commit that includes record changes. Optionally add receipts to the local pre-land routine. |
| 4 | Medium | infrastructure-specification.md, Infrastructure services (Vercel project) | Bun on Vercel is assumed but not confirmed. With a custom `installCommand`, Bun's availability and its version are Vercel's choice and are not pinned by `package.json`. GitHub Actions' Bun version comes from `package.json`, so the two can differ. `bun.lock` also needs a Bun version that reads it. The devDependencies the check needs (Vitest, ESLint, Astro check) are installed only if `NODE_ENV=production` is not set in Vercel. | Add a first-run console verification: the Vercel build log shows the Bun version and installs dev dependencies. Pin Bun explicitly (`packageManager` or Vercel's Bun setting) and state that no `NODE_ENV` or `--production` override may be set. Treat the first preview build as a gate for the skeleton checkpoint. |
| 5 | Low | cicd-pipeline.md, GitHub Actions step 4 | `oven-sh/setup-bun` is said to take its version from `package.json`. The step does not name the input (`bun-version-file`), and `package.json` must carry a field that action can read. The separate cache step may also duplicate the action's own caching. | Name the input and the `package.json` field exactly. State that the Bun version is the same one used on Vercel. |
| 6 | Low | cicd-pipeline.md, GitHub Actions steps 1-2 | The git history requirement is satisfied: the build reads `VERCEL_GIT_COMMIT_SHA` then `GITHUB_SHA`, and `git rev-parse HEAD` works on a depth-1 checkout. That is unstated. Receipts still stops when no git repo exists, which is irrelevant to Vercel because the pipelines do not run it. | One sentence confirming that depth-1 checkout is enough, so nobody adds `fetch-depth: 0`. |
| 7 | Low | infrastructure-specification.md, One-time console steps | Order: Vercel is imported (step 1) before the repo is made public (step 2). Until it is public, the receipt link on the live page returns 404 for visitors, which breaks the skeleton demo and the smoke check "receipt link opens". Vercel Hobby also protects preview URLs by default, so a preview link may need Oskari to be logged in. | Do the NFR5.9 search and make the repo public first, then import into Vercel. Note the preview protection setting. |
| 8 | Low | traceability.json | Mapping is accurate for the entries I checked (NFR5.1 to 5.9, NFR10.1 to 10.4). NFR10.2 and NFR5.7 cite the CSP and the build gate. The CSP style point from finding 1 is not traced, and the NFR10.1 mapping cites a check.yml cache step but not Vercel build time. | After finding 1, add the verify-built inline-style assertion to the NFR10.2 and NFR5.7 targets. |

Checked and fine: the Vercel build command, install command and output directory match, and a failed build leaves the previous version live. The GitHub Actions permissions, timeout and pinned actions are sound. The team rollback practice (Vercel first, then revert on `main`) is matched in order. Secrets: none are needed.

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| - | - | - | No findings | No action required | Resolved |
