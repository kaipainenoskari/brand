# CI/CD and hosting: u4-writing

Builds on:
- `construction/u4-writing/nfr-design/security-design.md` and `logical-components.md`, with their review fixes (the writing check script, the lint scope, the shared paths);
- `inception/domain-design/components.md` (Writing);
- the skeleton's pipeline: `.github/workflows/check.yml` with SHA-pinned actions, `bun install --frozen-lockfile`, then `bun run check`; and `vercel.json` with `buildCommand: bun run check` and the CSP.

## Decision: one script added to the check, no hosting change

- **The check gains one step, first.** `bun run check` becomes: `bun run writing:check`, type check, lint, tests, build, then `verify:built`. It goes first because `astro check` syncs the content collections and would stop on Astro's own schema error before the full list is printed.
  - `writing:check` runs `scripts/writing-check.ts`. It prints every writing issue and exits 1 on a fatal one, before Astro reads the files (NFR10.12).
  - GitHub Actions and Vercel both run `bun run check`, so both get the step with no workflow change.
- **No new dependency.** Content collections ship with Astro (TS-11), so the lockfile and install settings stay as they are.
- **Lint.** `src/lib/writing/**/*.ts` and `scripts/writing-check.ts` join the no-network block, with a lint fixture test (NFR5.10).
- **The content is in the repo.** `src/content/` and `src/data/aidlc-terms.yaml` are committed source like any other. The Actions checkout and the Vercel clone both have them, and nothing reads them at run time: the site stays static.
- **Line endings.** The scanner reads CRLF and LF the same (BR2.7), so Oskari's Windows checkout and the Linux CI agree.
- **Run time.** The writing check reads five small files, a few milliseconds. The pipeline time doesn't change noticeably.

## Release routine (unchanged)

Oskari edits a guide or note and runs `bun run check`. A draft or an AI-DLC term in a general part gives a warning only, so work in progress never blocks a push. The U9 launch check is what fails on them before launch.

A change of how a page looks goes to a Vercel preview link first, as the team's deployment practice says.

## Rollback

The same as the skeleton:
1. Promote the previous Vercel deployment.
2. Revert the squashed commit.

A front-matter schema change ships with the updated starter files and fixtures in the same commit (NFR11.4), so reverting that commit restores a matching pair.

## Review fixes (iteration 1, READY: 0 Major, 5 Minor)

- **Order (minor 1).** `writing:check` runs first, before `astro check`, as above. The NFR design's "after the tests" is corrected to match.
- **Prettier (minor 2).** The starter Markdown and `aidlc-terms.yaml` are written in Prettier's format, so `prettier --check .` stays green. Oskari's later edits are formatted with `bunx prettier --write src/content` before a commit, and the check catches anything left unformatted.
- **Coverage (minor 3).** `scripts/writing-check.ts` is a thin entry: `main()` calls `loadWriting(process.cwd())`, prints, and returns an exit code. A test calls `main()` on the fixture folder, once clean (exit 0) and once with a fatal file (exit 1).
- **Root path (minor 4).** The content root is always `process.cwd()`, the repo root, for the script, the build (`getWriting()`) and the tests, which pass the fixture root explicitly. It is never taken from a module's own path, so bundling doesn't move it. `bun run check` and Vercel both run from the repo root.
- **Where warnings show (minor 5).** Warnings print in the `bun run check` output: once from `writing:check`, and once in the build log from `getWriting()`. They show in the Actions log and the Vercel build log, never on the site. The U9 launch check is where they become failures.
