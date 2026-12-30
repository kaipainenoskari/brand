# Integration Test Instructions

Test strategy: Standard. Each Unit's own commands are in its `unit-test-instructions.md`. This file covers what crosses Units.

## Setup

- Framework: Vitest with its built-in coverage (`vitest.config.ts`). `bun install --frozen-lockfile` is the only setup.
- `tests/setup/no-network.ts` replaces `fetch` with one that throws, so no test can reach the network.
- Test data: `tests/fixtures/`, plus the project's real brand data, writing and AI-DLC record. Temporary files go to `tests/.tmp/`, which git ignores.

## How to run

| Boundary | Command |
|---|---|
| Everything, with coverage | `bun run test` |
| Record to receipts export (U3) | `bunx vitest run tests/receipts` |
| Brand data, writing and receipts to pages (U2 to U6) | `bunx vitest run tests/site tests/verify` |
| A whole site build from fixtures | `bunx vitest run tests/site/fixture-build.test.ts` |
| Brand data to the GitHub profile, with a fake GitHub (U7) | `bunx vitest run tests/github tests/setup` |
| Brand data to the LinkedIn checklist (U8) | `bunx vitest run tests/text tests/linkedin` |
| Site, profile and checklist against each other (U9) | `bunx vitest run tests/launch tests/site/shown-numbers-integration.test.ts` |
| The real built site | `bun run build`, then `bun run verify:built` |

## Coverage target

At least 80% of lines, for the whole project and for each folder with its own threshold in `vitest.config.ts`. Only the full run is evidence for it: a command for one Unit with `--coverage` can exit 1 on the project floor while all its tests pass.

## Browser checks

There is no browser test in the project. Repeat these when a page's layout changes, in Chrome, Firefox and Safari where possible, on `/`, `/guides/`, both guides, a note, `/work/`, `/about/` and a missing address:

1. At 320, 375 and 1280 px wide and at 200% zoom, the page does not scroll sideways.
2. Tab shows "Skip to content" first, and Enter moves to the main content. Tab then reaches every link and disclosure, each with a visible outline, in light and dark.
3. At 375 px, header and footer links and the Pause and Replay labels are at least 44 by 44 px.
4. On Home and Work, Pause stops and resumes the replay and Replay restarts it. It ends by itself within 61 seconds.
5. With reduced motion on, nothing moves and Pause and Replay are not shown.
6. The legend under the live graph shows exactly one caption at each of its 8 steps, in both plays, on first load and after Replay.
7. The browser console shows no error.

## Checks that need the Vercel preview

- Lighthouse, mobile, three runs a page, median: performance at least 90 on every page type, accessibility at least 95 on Home and Work with no failing audit named in NFR2.9. Lighthouse 13.9.1 does not score a page that answers 404, so Page not found needs another way to be measured.
- `curl -I https://<preview>/styles/loops-replay.css`: `text/css`, `nosniff` and the site's CSP.
- `curl -I https://<preview>/_astro/missing.css`: 404, and not `immutable`.
