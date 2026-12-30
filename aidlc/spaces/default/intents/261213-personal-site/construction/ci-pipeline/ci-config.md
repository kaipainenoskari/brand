# CI configuration

Builds on: `construction/build-and-test/build-and-test-summary.md`, `construction/build-and-test/test-results.md`, `construction/build-and-test/build-instructions.md`, each Unit's `code-generation/code-summary.md`, U1's, U7's and U9's `infrastructure-design/cicd-pipeline.md`, team practices, and the answers in `ci-pipeline-questions.md`.

**Result: the two workflow files stay as they are.** They were built in Code Generation (U1 and U7) and already do what the team practices ask. This stage checked them and set up the GitHub repository around them.

## Workflows

| File | Starts on | Runs | Permissions and secrets | Time limit |
|---|---|---|---|---|
| `.github/workflows/check.yml` | every push, any branch or tag | install from the lockfile, then `bun run check` | reads the code; no secret | 10 min |
| `.github/workflows/profile.yml` | Oskari, by hand, from `main` only | the same install and check, then `bun run profile:publish` | reads the code; `PROFILE_TOKEN` from the `profile` Environment, in the publish step only | 15 min, and 5 min for the publish step |

`bun run check` runs these in order and stops at the first failure: `writing:check`, `profile:check`, `linkedin:check`, `typecheck`, `lint`, `test`, `build`, `verify:built`.

- **Versions.** Node and Bun come from `package.json`. The four actions are pinned to full commit ids. On 2026-12-28 each pin matched its official release: checkout v7.0.1, setup-node v7.2.0, setup-bun v2.2.0 and cache v6.1.0.
- **Cache.** `check.yml` caches Bun's downloads, keyed on `bun.lock`. `profile.yml` uses no cache, because its job later holds the token.
- **Tests on the workflows.** `tests/github/workflows.test.ts` fails if the pins differ between the files, or if another workflow names the token or the publish command. It passed again on 2026-12-28 (27 tests).

## Artifact repository

None. The site is static files that Vercel builds and serves itself, with the same `bun run check`. GitHub Actions keeps no build output, and nothing is packaged or published to a registry.

## GitHub repository settings

Set for `kaipainenoskari/brand` on 2026-12-28 with Oskari's approval (Q1 A, Q2 A), and read back afterwards:

| Setting | Before | Now |
|---|---|---|
| Secret scanning | off | on |
| Push protection (blocks a push that holds a known kind of token) | off | on |
| Dependabot alerts | off | on |
| Dependabot upgrade pull requests | off | off, as decided in U1 (Q3 A) |
| Force-push to `main`, and deleting `main` | allowed | blocked, with no exceptions |

- **Two rules do the same job.** Oskari's own rule, "force push block", was added seconds before this stage's "Protect main". Both cover `main` and block the same two things. One can be deleted without losing protection.
- **Effect on the emergency routine.** U1's `security-design.md` says a secret found in the history is removed by rewriting the history. That needs a force-push, so both rules must be switched off for that moment and on again after. A leaked token is always revoked first.
- **To undo a setting:** repository Settings, then Advanced Security for the three alerts, or Rules for the `main` rules.

## First runs

No workflow has run yet. The first push of the project starts `check.yml`. After it:

1. Open the run and confirm it is green. This closes NFR5.1, because the workflow has no secret.
2. Note how long the job took. It must be under 3 minutes (NFR10.1). On Oskari's computer, a fresh copy with GitHub's variables took 6 s to install and 2 min to check, and 2 min 31 s in an earlier run.
3. After three runs, note the build and check times for NFR10.13, NFR10.17, NFR10.27 and NFR10.44.

If a run takes over 3 minutes, the target is missed and is fixed as a defect. The target is not raised.

**Before the first push:** commit `aidlc/`, `bun.lock` and `out/` together with the code. GitHub and Vercel see only committed files.

## If a run fails

GitHub emails Oskari. The failing step names the command, and the same command gives the same result locally. Vercel runs the check too, so a failed commit never replaces the live site.
