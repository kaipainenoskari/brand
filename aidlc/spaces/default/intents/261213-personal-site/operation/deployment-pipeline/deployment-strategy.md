# Deployment strategy

Builds on: `cd-config.md`, `construction/ci-pipeline/ci-config.md`, `construction/ci-pipeline/quality-gates.md`, U1's `infrastructure-design/infrastructure-specification.md`, U5's and U9's `infrastructure-design/cicd-pipeline.md`, and team practices.

## Strategy

**Whole-site swap.** Vercel builds the new version beside the live one, then points the address at it once the build passes. Readers get either the old site or the new one.

| Alternative | Why not |
|---|---|
| Canary or gradual rollout | needs enough visitors and measurements to compare versions. This site has neither, and collects nothing |
| Hold each production build until Oskari promotes it | adds a step to every small change. The team practice is that a passing push to `main` goes live |

## Promotion

| From | To | Gate |
|---|---|---|
| Oskari's computer | a branch on GitHub | `bun run check` passes locally |
| Branch | Vercel preview | Vercel's build passes |
| Preview | `main` | the preview looks right, when the change alters how a page looks. For the first release: also the list below |
| `main` | live site | Vercel's production build passes |
| Live site | released | the smoke check passes |

## First release (Q1 A)

The repository has never been built on GitHub or Vercel, so the first release tests the whole chain. It goes through a branch.

0. **Before any push:** the Vercel project is linked, its first deployment has been made from `main`, and All Deployments need a login (`cd-config.md`). Environment Provisioning does this.
1. **Decide about the drafts.** They become readable on GitHub with the first push, on any branch. Replace them first if they should not be seen.
2. **Commit everything to a branch**, `aidlc/`, `bun.lock` and `out/` included. Run `bun run receipts` and `bun run check` just before.
3. **Push the branch.** `check.yml` and the Vercel preview run for the first time. Confirm that Vercel lists the build as a **preview**, not production. Read its build log: the Bun version matches `package.json`, the development packages were installed, and the check ran.
4. **Measure on the preview:** NFR1.1, NFR1.2, NFR1.7, NFR1.8 and NFR2.9 with Lighthouse, and the response headers (P-6, P-7). PageSpeed Insights cannot open a preview behind the login, so use Lighthouse in Chrome while signed in to Vercel. If the measuring tool cannot get in, ask Oskari before opening access.
5. **Look at every page on the preview**, on a computer and a phone.
6. **Set the site address** in `src/data/brand.yaml`, replace the remaining drafts, then run `bun run profile` and `bun run linkedin`. Commit.
7. **Run `bun run launch`** on a clean working folder until it exits 0.
8. **Squash the branch into `main` and push.** Vercel builds it as production, still behind the login.
9. **Open the site to everyone** by changing the access setting to Standard Protection. This is the moment the site goes public, so Oskari decides it.
10. **Run the smoke check** below, signed out of Vercel.

### Order with AI-DLC

U9's design puts the last AI-DLC approval before the push. That cannot hold for the first release, because Deployment Execution is itself an AI-DLC stage that needs the live site before it can be approved. So:

- The first release shows the record as it stands that day, with the last stage still open.
- After the last approval, run `bun run receipts`, commit the export with the record, check, and push once more. The live site then shows the finished record.
- Every AI-DLC action makes the export out of date. Run `bun run receipts` and `bun run launch` with no AI-DLC work in between.

## Later releases

1. Commit on a short-lived branch, or on `main` for a small change that does not alter how a page looks.
2. If `aidlc/` changed, run `bun run receipts` last. Then run `bun run check`.
3. Push the branch and look at the preview, when the look changed.
4. Squash to `main` and push.
5. Run the smoke check.

## Smoke check

On the live address, after every production release:

1. The homepage loads.
2. Every page in the main menu opens.
3. Each homepage claim shows its receipt, and its link opens the record on GitHub.

A release counts as done when all three pass. If one fails, follow `rollback-runbook.md`. Before the own domain is set up, the check runs on the `vercel.app` address and is repeated on the domain later.
