# Test Results

Second run, after loop-back 1, on 2026-12-28 on Oskari's computer (Windows 10, Node 24.22, Bun 1.4.5). Commit `fcd497b` with U1 to U9 and the repairs not yet committed. Commands and coverage rules come from each Unit's `unit-test-instructions.md`; earlier figures from `code-summary.md` and `code-generation-plan.md`. Results kept from the first run say so.

## Full check

`bun run check`: **exit 0**, 2 min 1.6 s.

| Part | Result |
|---|---|
| Writing, profile and LinkedIn checks | Pass, with 9, 13 and 19 draft warnings |
| Types, ESLint, Prettier | Pass |
| Tests | 160 files; 2,200 passed, 0 failed, 0 skipped |
| Coverage | Lines 98.09% (5,106 of 5,205), statements 97.96%, branches 90.8%, functions 97.83% |
| Build | 10 pages in 2.34 s |
| `verify:built` | Pass; warns on four pages about record links git does not track yet |

## Failures

No failure is still open. The last one was not in the code:

- **F-5:** Oskari's email stood in plain form in record files that would become public: `audit/laptop-pdjns8dq-b8231299fed8.md` lines 4384 and 4385, and `requirements-analysis-questions.md` line 65. They hold Oskari's answers word for word. **Closed on 2026-12-28:** Oskari changed the sign to (at) in the audit file, and the questions file was changed to match. A search of every file git would publish, and of `dist/`, finds no plain form left. Three record files also hold local user paths.

Small findings, not failures of a target:

- Browsers ask for `/favicon.ico` and get a 404. Lighthouse counts it as a console error, so best practices is 96.
- Chrome warns that `interest-cohort` in `vercel.json` is not a known feature.

## Unit-scoped commands

Rerun for the two repaired Units, plus the tests that read `vitest.config.ts`. All tests passed. Browser checks ran at the same time, so the times are not a speed measurement. For the other Units this run relies on the full check, which runs the same test files.

| Unit | Command | Exit | Passed | Time |
|---|---|---|---|---|
| u5-site-pages | `bunx vitest run tests/site tests/verify tests/lib/shown-source.test.ts tests/lib/proof-sourced.test.ts tests/lib/proof.test.ts tests/lib/state.test.ts tests/verify-built.test.ts tests/lint-no-network.test.ts --exclude tests/site/fixture-build.test.ts` | 0 | 49 passed (49); tests 619 passed (619) | 32.2 s |
| u5-site-pages | `bunx vitest run tests/site/fixture-build.test.ts` | 0 | 1 passed (1); tests 4 passed (4) | 36.1 s |
| u6-diagrams | `bunx vitest run tests/diagrams tests/site/views/diagrams.test.ts tests/site/diagrams-real.test.ts tests/site/shown.test.ts tests/site/slots.test.ts tests/site/contrast.test.ts tests/site/headers.test.ts tests/site/source-guard.test.ts tests/site/copy.test.ts tests/verify` | 0 | 35 passed (35); tests 478 passed (478) | 22.6 s |
| u6-diagrams | `bunx vitest run tests/lib tests/receipts tests/site tests/verify tests/verify-built.test.ts tests/lint-no-network.test.ts tests/linkedin/lint.test.ts tests/github/lint.test.ts` | 0 | 74 passed (74); tests 1025 passed (1025) | 70.5 s |
| u6-diagrams | `bunx vitest run tests/diagrams tests/site/views/diagrams.test.ts tests/site/diagrams-real.test.ts --coverage '--coverage.include=src/lib/diagrams/**'` | 0 | 14 passed (14); tests 147 passed (147) | 15.1 s |
| u6-diagrams | `bunx vitest run tests/diagrams/replay-css.test.ts` | 0 | 1 passed (1); tests 24 passed (24) | 3.0 s |
| u6-diagrams | `bunx vitest run tests/verify/diagrams.test.ts` | 0 | 1 passed (1); tests 47 passed (47) | 2.9 s |
| u6-diagrams | `bunx vitest run tests/diagrams/lint.test.ts` | 0 | 1 passed (1); tests 19 passed (19) | 6.4 s |
| config tests | `bunx vitest run tests/launch/config.test.ts tests/linkedin/config.test.ts tests/github/lint.test.ts` | 0 | 3 passed (3); tests 47 passed (47) | 7.4 s |

- `bun run build` and `bun run verify:built` (U6) ran inside the full check.
- `bun run receipts` was not run in the project, because it would change `src/data/receipts.json`.
- Two Unit instruction files name test files that no longer exist: `tests/setup.test.ts` (U1, a runner check from before any test existed) and `tests/lib/match.test.ts` (U2).

## Timings

From the first run, alone in a scratch copy. The repairs do not touch these commands.

| Command | Time | Limit |
|---|---|---|
| `bun run linkedin` | 0.49, 0.42, 0.40 s | 5 s |
| `bun run linkedin:check` | 0.41, 0.37, 0.38 s | 5 s |
| `bun run linkedin:published` (refuses) | 0.36, 0.40, 0.43 s | 5 s |
| `bun run profile` | 0.40 s | 5 s |
| `bun run profile:check` | 0.35 s | 5 s |
| `bun run receipts` | 3.80 s, 3.43 s by its own count | 5 s |

## Hand-offs

- **Mark published** (first run): `bun run linkedin:published`, once in the project: exit 1, 19 problems, "Nothing written." Every file in `out/` had the same hash and time as before.
- **Network off:** not run. It needs a change to the computer's network settings.

## Launch

From the first run. In this run, launch's tests passed in the full check; its timings were not repeated.

| Check | Result |
|---|---|
| Launch's own time on the real files, with a "passed" check | 0.82, 0.44 and 0.52 s (limit 5 s). Item 5 used that build's numbers each time |
| Full `bun run launch` from a clean scratch copy | Exit 1, as expected with drafts; 201 s; items 2, 5 and 6 pass, 1, 3, 4, 7 and 8 fail |
| Writes nothing | `git status` empty, HEAD, tags, `out/` and `src/data/` unchanged |
| Item 8 | Fails with "export is stale", the same as the build's line |
| Ctrl+C on `bun scripts/launch/run.ts` and on `bun run launch` | Prints `Launch check interrupted`, exit 130, no process left after 5 s |

## Fresh checkout

Two clones of a scratch commit that holds everything git would track, each with `bun install --frozen-lockfile` (exit 0, 6 to 7 s).

| Clone | `bun run check` |
|---|---|
| This computer's default git settings (`core.autocrlf=true`), with `.gitattributes` | **Exit 0**: 2,200 passed, coverage 98.09%, `verify:built` passed; 2 min 6.5 s. Every text file has LF line ends |
| `core.autocrlf=false`, with `CI`, `GITHUB_ACTIONS`, `GITHUB_REF` and `GITHUB_SHA` set as on GitHub | **Exit 0**: 2,200 passed, coverage 98.05%, `verify:built` passed with no untracked link; 2 min 0.2 s |

GitHub's own runner has not run yet.

## Browser checks

Real engines, driven by a script on a local copy of `dist/` served with the rules of `vercel.json`: Chrome 159.0.8154.113 (installed), Firefox 130.0 and WebKit 18.0 (Playwright builds, not Safari). Ten addresses: Home, Guides, two guides, three notes, Work, About, Page not found.

| Check | Chrome | Firefox | WebKit |
|---|---|---|---|
| No sideways scroll at 320, 375 and 1280 px and at 200% zoom, all addresses | Pass | Pass | Pass |
| Header and footer links at least 44 by 44 px, all addresses | Pass | Pass | Pass |
| Pause and Replay labels at least 44 by 44 px | Pass | Pass | Pass |
| Skip link shows on focus, and Enter moves to the main content, light and dark | Pass | Pass | Pass, focused by script |
| Tab reaches every link and disclosure | Pass | Pass | Not proven, see below |
| Visible focus outline, light and dark | Pass | Pass | Pass, focused by script |
| Disclosures with Enter and Space | Pass | Pass | Pass |
| Reduced motion: nothing moves, no controls | Pass | Pass | Pass |
| Pause, resume, Replay, un-Replay on Home and Work | Pass | Pass | Pass |
| Replay ends and rests like the reduced-motion drawing | Pass | Pass | Pass |
| The legend shows one caption at each of the 8 steps, in both plays, on first load and after Replay | Pass | Pass | Pass |
| No counter line is ever half faded | Pass | Pass | Pass |
| Console errors, blocked or off-site requests | None; one `interest-cohort` warning | None | None |

- **WebKit and Tab:** in this test build neither Tab nor Alt+Tab moves the focus to a link, so Tab order over links is not proven there. All 1,836 focusable parts, counted over ten addresses in light and dark, took focus by script and showed an outline.
- **Legend:** read at every drawn frame for 17.6 seconds, then at 48 set times (20 ms after the start, the middle and 20 ms before the end of each step). From the first step on, every frame showed exactly one caption; before it, for the first 0.8 seconds, none shows yet.
- The disclosure lines (27 px tall) and the links in the counter lines (17 px tall) are smaller than 44 px. The target covers header and footer links only.

**Work's shaded bands**, looked at in Chrome at 375 and 1280 px, light and dark: the first and third phases have a soft band, the second has none. At 375 px the band runs from edge to edge of the screen, and at 1280 px it stands 16 px outside the text on both sides. Phase names, rows and rules line up with the page title at both widths. The band is quiet but visible in both themes, and no text touches its edge.

## Lighthouse

Lighthouse 13.9.1, headless Chrome 159, local copy, nothing else running, error reporting off. Medians, with the lowest and highest run in brackets.

| Page | Runs | Performance | Accessibility | Best practices | LCP | CLS | TBT |
|---|---|---|---|---|---|---|---|
| Home, mobile | 5 | 100 (100 to 100) | 100 | 96 | 0.91 s | 0 | 8 ms (0 to 46) |
| Work, mobile | 5 | 98 (90 to 100) | 100 | 96 | 1.22 s | 0 | 154 ms (19 to 404) |
| Home, desktop | 3 | 100 (100 to 100) | 100 | 96 | 0.26 s | 0 | 0 ms |
| Work, desktop | 3 | 100 (100 to 100) | 100 | 96 | 0.34 s | 0 | 0 ms |

- `color-contrast` failed in **0 of 16 runs**. No accessibility audit failed.
- Work on mobile has the smallest margin: one run of five took 404 ms of blocking time and scored 90. The page has about 5,500 elements. The preview run should watch it.
- The other pages were measured only in the first run: Guides, both guides, a note and About scored 100 on mobile. Page not found cannot be scored, because it answers 404.

## First run

What failed on 2026-12-28 before loop-back 1, and where it stands now. That full check had passed too, with 2,172 tests.

| # | What failed | Now |
|---|---|---|
| F-1 | Work scrolled 8 px sideways at 320 and 375 px and at 200% zoom, in all three engines. Cause: `.phase` in `src/styles/site.css` had wider side margins than the page padding | Closed: no sideways scroll in any engine |
| F-2 | The footer GitHub link was 24 px tall. In WebKit the header Work link was 42.9 px wide | Closed: 44 by 44 px or more in all three engines |
| F-3 | Lighthouse's `color-contrast` audit failed in 3 of 17 runs on Home and Work, because counter lines were measured while they faded in | Closed: 0 of 16 runs, and no half-faded line in any frame |
| F-4 | In a fresh Windows checkout 3 tests failed on CRLF line ends: `tests/site/font-copy.test.ts`, `tests/verify/diagrams.test.ts`, `tests/writing/load.test.ts` | Closed: the same checkout passes |
| F-5 | Plain email in two record files | Closed, see Failures |
| F-6 | 5 launch tests passed the 5-second test limit in a slow run after a fresh install | Closed: the limit is 20 seconds, and both fresh checkouts passed |

- **Work, mobile performance:** the first run's median was **88** (94, 88, 84; TBT 489 ms), below the target of 90. Lighthouse's speed index for the computer was 692 in that slow run. Five reruns alone gave a median of 99 (96 to 100), with an index of 1,261 to 2,085. In this run the index was 1,610 to 1,714 on Work.
- All Unit commands passed their tests in the first run. One U1 command with `--coverage` exited 1 only on the project-wide floor (23.04% of all lines), so it counted as passed.

## In-Stage Fixes

- **F-4, attempt 1:** added `.gitattributes` (LF for text files, images and fonts marked binary). To be proven by a fresh Windows checkout in the next run.
- **F-6, attempt 1:** set `testTimeout` to 20 seconds in `vitest.config.ts`. The five affected test files pass (75 tests). No quality target changed: the 5-second limits on the commands themselves are measured separately, under Timings.

## Loop-Back Log

### Loop-back 1 — 2026-12-28T14:02:37Z

- **Diagnosis:** F-1, F-2 and F-3 above. The side margin of `.phase` is wider than the page padding, footer links have no minimum height and no link has a minimum width, and counter lines fade in, so their contrast is low for a moment.
- **Root-cause stage:** code-generation, Units u5-site-pages (F-1, F-2) and u6-diagrams (F-3).
- **Planned fix:** u5-site-pages: use `--space-3` for the side margin and padding of `.phase`; give header and footer links a 44 px minimum height and width; widen the `touch-target` check and add style tests. u6-diagrams: show each counter line at once instead of fading it, and update the replay tests.
- **Estimated impact:** effort 6 to 10 min of agent work plus one full check of about 2 min 12 s and a review for each Unit; financial cost none beyond model use; risk low, limited to two stylesheets, one generator and one check.
