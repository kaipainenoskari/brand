# Quality gates

Builds on: `construction/build-and-test/build-and-test-summary.md`, `construction/build-and-test/test-results.md`, each Unit's `code-generation/code-summary.md`, team practices, and `ci-config.md`.

## Automatic gates

Every gate below is part of `bun run check`. It runs on Oskari's computer before work lands on `main`, in GitHub Actions on every push, and in every Vercel build. Any failure stops the run.

| Gate | Command | Fails when | Last result (Build and Test, 2026-12-28) |
|---|---|---|---|
| Install | `bun install --frozen-lockfile` | `bun.lock` and `package.json` disagree | pass |
| Content files | `writing:check`, `profile:check`, `linkedin:check` | a text breaks its rules, or a generated file is out of date | pass |
| Types | `typecheck` | any type error | pass |
| Lint and format | `lint` | any ESLint or Prettier error | pass |
| Tests | `test` | any test fails | 2,200 passed, 0 failed |
| Coverage | `test` | under 80% line coverage, overall or in a listed folder | 98.09% |
| Build | `build` | the brand data or the receipts export is not valid | 10 pages |
| Built pages | `verify:built` | broken links, too much page weight, accessibility markup faults, plain email, or motion rules broken | pass |

## Where each gate stops a change

| Place | What a failure does |
|---|---|
| Oskari's computer | The work does not land on `main` (team practice; nothing enforces it) |
| GitHub Actions | The commit is marked failed and GitHub emails Oskari. It does not undo the push |
| Vercel | The build fails, and the live site stays on its last good version |

Oskari chose not to make a passing check a requirement for `main` (Q2 A), because that would end pushing straight to `main`. Vercel's own check is therefore what protects the live site.

## Security gates

| Gate | Where | Effect |
|---|---|---|
| Push protection | GitHub, at push time | blocks a push that holds a known kind of token |
| Secret scanning | GitHub, after a push | alert |
| Dependabot alerts | GitHub | alert; Oskari upgrades by hand |
| Workflow rules | `tests/github/workflows.test.ts`, in `test` | fails if the token or publish command appears in another workflow |

A plain email address or a local folder path is not a token, so GitHub's scanning does not catch it. The built site is checked for the email by `verify:built`. The record under `aidlc/` is not checked automatically, and Oskari's review of it (NFR5.9) stays by hand.

## Gates that need a person

- **Look on a Vercel preview**, before a change that alters how a page looks goes live (team practice).
- **`bun run launch`**, before the site is announced. It is never run by CI.
- **Smoke check after each release:** the homepage loads, every menu page opens, and each homepage claim shows its receipt with a working link.

## Targets this stage affects

| Target | Status after this stage |
|---|---|
| NFR5.6, GitHub warns about leaks and vulnerable packages | **Met.** The three settings are on, read back from GitHub on 2026-12-28 |
| NFR5.1, NFR10.1, NFR10.13, NFR10.17, NFR10.27, NFR10.44 | Still Unverified. The workflow is ready, and they are measured on the first runs (`ci-config.md`, "First runs") |

That leaves 32 Unverified targets of the 33 that Build and Test handed on.
