# CI Pipeline questions

Builds on: `construction/build-and-test/build-and-test-summary.md`, `construction/build-and-test/test-results.md`, every Unit's `code-generation/code-summary.md` and `infrastructure-design/cicd-pipeline.md`, `aidlc/spaces/default/memory/team.md`, and the two workflow files in `.github/workflows/`.

## Already settled, so not asked again

| Topic | Decision | Where it was decided |
|---|---|---|
| CI tool | GitHub Actions: `check.yml` on every push, `profile.yml` started by hand | team practices, Testing Posture; U1 and U7 infrastructure design |
| Branch strategy | Trunk-based on `main`, squashed commits, no pull requests | team practices, Way of Working |
| Quality gates | One command, `bun run check`, with at least 80% line coverage on new TypeScript code | team practices, Testing Posture |
| Artifact repository | None. Vercel builds and serves `dist/` itself, and nothing is packaged | U1 infrastructure design |
| Dependency upgrades | By hand, with a committed lockfile. No upgrade pull requests | U1 NFR requirements, Q3 A |

## What GitHub shows today (read on 2026-12-28)

- The repository is public. Secret scanning, push protection and Dependabot alerts are all **off**. U7's design documents say they are already on, which is wrong.
- `main` has no protection: it can be force-pushed over or deleted.
- No workflow has ever run.

## Q1. [Security] GitHub's leak and vulnerability warnings, which must be on before the first big push
A. The assistant turns on secret scanning, push protection and Dependabot alerts now, for `kaipainenoskari/brand` only (recommended)
B. Oskari turns them on by hand in the repository settings before the first push
X. Other (please specify)

[Answer]: A (recommended)

## Q2. [Operations] Protection for `main` on GitHub
A. The assistant adds one rule now that blocks force-pushes to `main` and deleting `main`. Normal pushes work as before (recommended)
B. No protection
C. As A, and commits must also pass the check on another branch before they can reach `main`. This ends pushing straight to `main`
X. Other (please specify)

[Answer]: A (recommended)
