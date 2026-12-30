# Build Instructions

Builds on each Unit's `code-generation-plan.md`, `code-summary.md` and `unit-test-instructions.md` (U1 to U9).

## Prerequisites

- Node and Bun in the versions `package.json` names (`engines.node`, `packageManager`). Tested with Node 24.22 and Bun 1.4.5 on Windows 10.
- Git. No secret, token or environment variable is needed to build or check the site.

## Install

```
bun install --frozen-lockfile
```

It installs exactly what `bun.lock` names and fails if `package.json` and the lockfile disagree.

## Build and verify

| Step | Command | What it does |
|---|---|---|
| Full check | `bun run check` | Checks the writing, GitHub profile files and LinkedIn checklist, then types, lint and format, tests with coverage, the build and the built pages |
| Build only | `bun run build` | Writes 10 pages to `dist/` |
| Check the built pages | `bun run verify:built` | Links, sizes, accessibility markup, privacy and motion rules on `dist/` |
| Look at the site | `bun run preview` | Serves `dist/` locally, without the headers in `vercel.json` |
| Launch check | `bun run launch` | Runs the full check, then compares site, GitHub profile and LinkedIn checklist. It only reads |

A good run exits 0 and ends with `verify:built: every page in dist/ passed`. Warnings about drafts, a stale export and untracked record links are expected today.

Run one build or full check at a time in a folder: they share `dist/` and `coverage/`.

## Commands that change committed files

Run these only on purpose, and commit the result: `bun run receipts` (`src/data/receipts.json`), `bun run profile` (`out/github/`), `bun run linkedin` (`out/linkedin.md`), `bun run linkedin:published` (`out/linkedin-published.json`).

## Troubleshooting

| What you see | Cause | What to do |
|---|---|---|
| Tests that compare files fail on line ends | The files were checked out before `.gitattributes` existed, so they have CRLF line ends | Clone again. `.gitattributes` gives every text file LF |
| A test fails at about 20 seconds | It passed the limit in `vitest.config.ts`, usually on a very busy computer | Run it again alone |
| `profile:check` or `linkedin:check` says the files are out of date | Brand data or writing changed | Run `bun run profile` or `bun run linkedin` and commit |
| `receipts: export is stale` | The AI-DLC record changed after the last count | A notice, not a failure. Run `bun run receipts` before launch |
| `verify:built` warns that git does not track a record link | The record is not committed yet | Commit it. In GitHub Actions and on Vercel this fails instead of warning |
