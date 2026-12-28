# Rollback runbook

Builds on: `cd-config.md`, `deployment-strategy.md`, `construction/ci-pipeline/quality-gates.md`, U1's and U5's `infrastructure-design/cicd-pipeline.md`, U1's `infrastructure-design/infrastructure-specification.md`, U1's `security-design.md`, and team practices.

**Who acts:** Oskari, who is the only owner of the site and both accounts. For a fault at Vercel or GitHub, see vercel-status.com and githubstatus.com.

## When to roll back

| What you see | Do |
|---|---|
| A smoke check step fails on the live site | Roll back |
| Wrong or private information is live | Roll back at once, then see "If something private was published" |
| A Vercel build failed | Nothing to roll back. The last good version is still live. Fix the fault and push again |
| Only `check.yml` failed | Compare with Vercel's build of the same commit. If that passed, the site changed: run the smoke check, then fix the difference |
| A small text or style fault | Usually a new commit is simpler |

## Steps

1. **Switch back in Vercel.** Open the project, choose Instant Rollback, and pick the previous production deployment. It takes seconds and needs no build.
2. **Check the live site** with the smoke check.
3. **Revert the commit.** Run `git revert <commit>` on `main`. If the commit touched `aidlc/`, check the revert before going on: the record's decision log must not lose entries. Then run `bun run receipts` and `bun run check`, and push.
4. **Promote the revert in Vercel.** After a rollback, Vercel stops putting new builds live by itself. Promote the revert's deployment once, and later pushes go live again.
5. **Check the live site again.**

**Limits on the free plan**
- Only the one version before the current one can be switched back to. For anything older, revert on `main` instead.
- The first release has no earlier version of the site to go back to. If it fails, require a login for All Deployments again, which takes the site out of public view, and fix it with a new commit. Pausing the project in its Vercel settings also works: visitors then get an error page.

## If something private was published

1. **A token or password:** revoke it first, where it was issued. Assume it was copied.
2. Roll back as above, so the live site stops showing it.
3. Remove it in a new commit.
4. It is still in the Git history, and earlier Vercel deployments may still serve it. Delete those deployments in Vercel.
5. To clean the history itself, `main` must be force-pushed, and the GitHub rules on `main` block that. Switch them off for that push only, and on again straight after. GitHub can keep old commits reachable for a while, so this never replaces step 1.

## The GitHub profile

Revert the change on `main`, wait for a green check, then start the `profile` workflow again. It publishes the older version.

## After a rollback

Write down what failed, why the checks missed it, and add a test for it when possible. No data can be lost in a rollback, because the site stores none.

## Tested?

Not yet. There is no Vercel project for this site, and a rollback needs two production deployments. Try steps 1, 2 and 4 once after the second production release, when nothing is wrong.
