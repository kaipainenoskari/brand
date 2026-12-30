# NFR Requirements questions: u1-skeleton

Builds on: `construction/u1-skeleton/functional-design/functional-spec.md`, `inception/requirements-analysis/requirements.md` (NFR5 secrets, NFR10 one check command), team practices (Astro, TypeScript strict, Prettier, ESLint, Vitest with 80% coverage, Vercel free tier, GitHub Actions).

Most of the stack is already settled by the team practices. These are the open choices for the skeleton's setup, which every later Unit inherits.

## Q1. [Trade] How brand data and the export are checked at build time
A. Zod schemas: one schema gives both the check and the TypeScript type, and Astro already uses Zod (recommended)
B. Hand-written checks
C. Another schema library (Valibot, ArkType)
X. Other (please specify)

[Answer]: A (recommended)

## Q2. [Trade] What runs the scripts, tests and build in GitHub Actions and on Vercel
A. Bun everywhere: same tool locally, in GitHub Actions and on Vercel (recommended; the check command is already `bun run check`)
B. Bun locally, Node and npm in GitHub Actions and on Vercel
X. Other (please specify)

[Answer]: A (recommended)

## Q3. [Trade] Dependency versions
A. Committed lockfile; GitHub Actions and Vercel install exactly from it and fail if it is out of date; upgrades are done on purpose (recommended)
B. As A, plus automatic weekly upgrade pull requests (Dependabot)
C. No lockfile
X. Other (please specify)

[Answer]: A (recommended)

## Q4. [Trade] Speed and weight targets for the skeleton
A. `bun run check` finishes in under 3 minutes in GitHub Actions; the homepage ships no JavaScript; the full Lighthouse target (mobile ≥ 90) waits for the site pages in Unit 5 (recommended)
B. Measure Lighthouse already in the skeleton
X. Other (please specify)

[Answer]: A (recommended)
