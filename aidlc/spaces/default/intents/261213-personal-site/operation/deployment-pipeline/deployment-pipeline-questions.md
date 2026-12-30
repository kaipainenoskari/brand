# Deployment Pipeline questions

Builds on: `construction/ci-pipeline/ci-config.md`, `construction/ci-pipeline/quality-gates.md`, U1's `infrastructure-design/infrastructure-specification.md`, U1's, U5's and U9's `infrastructure-design/cicd-pipeline.md`, `vercel.json`, and `aidlc/spaces/default/memory/team.md`.

## Already settled, so not asked again

| Topic | Decision | Where it was decided |
|---|---|---|
| Deployment strategy | Vercel swaps the whole site at once when a build passes. No canary or blue/green | U1 infrastructure design |
| Path to production | branch push, then a Vercel preview (our staging), then a squash to `main`, then production | team practices, Way of Working and Deployment |
| Approval for production | No separate approval. A push to `main` that passes the check goes live | team practices, Deployment |
| Rollback | Switch back in Vercel first, then revert the commit on `main` | team practices, Deployment |
| Feature flags | None. The site is static pages with no server, so a change is released by publishing it | follows from the design |

## What exists today (read on 2026-12-28)

- Vercel: a free Hobby account with two older projects, `portfolio` and `kesko-ats-demo`. Neither is named after this repository. No domains.
- `src/data/brand.yaml` still holds draft values, and both guides and three notes are drafts. The check passes with drafts, so a push to `main` would publish them.

## Q1. [Operations] How the first release goes out
A. Branch first: push everything to a branch, check it on a Vercel preview, and put it on `main` only when the drafts are replaced and `bun run launch` passes (recommended)
B. Straight to `main`: the site is public on its `vercel.app` address at once, drafts included, and is improved from there
X. Other (please specify)

[Answer]: A (recommended)

## Q2. [Security] Who can open preview links
A. Only people signed in to Oskari's Vercel account. Drafts stay private, and Lighthouse runs from a signed-in browser (recommended)
B. Anyone with the link, so PageSpeed Insights and other people can open previews without signing in
X. Other (please specify)

[Answer]: A (recommended)
