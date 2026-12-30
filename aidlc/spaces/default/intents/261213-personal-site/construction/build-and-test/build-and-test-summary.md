# Build and Test Summary

**Status: Build and Test has not met all its targets.** Every build and test run passes, and the page and checkout failures of the first run are closed. No target is Not Met. 33 are Unverified, because they need a Vercel preview, runs on GitHub or Oskari's own check.

Sources: each Unit's `code-generation-plan.md`, `code-summary.md` and `unit-test-instructions.md` with its Testing Contract, and its NFR requirements and design. Details of every run are in `test-results.md`.

## Prerequisites

`bun install --frozen-lockfile`; see `build-instructions.md`. No secret is needed.

## Test types

| Type | Where | Status |
|---|---|---|
| Unit tests | `tests/` by area, all Units | Pass |
| Integration tests | `integration-test-instructions.md` | Pass |
| Security rules (no secret, no network, pinned actions, content policy) | lint and workflow tests, `verify:built` | Pass, inside the full check |
| Built-page checks | `verify:built` | Pass |
| Real browser checks | Chrome 159, Firefox 130, WebKit 18.0, by script on a local copy | Pass; Tab order over links is not proven in WebKit |
| Performance | Lighthouse 13.9.1 on a local copy | Not the preview the targets name |

No separate performance or security instruction file was needed.

## Coverage

Expected for the project and for each Unit: at least 80% of lines. Actual for the project: **98.09%** (5,106 of 5,205).

| Unit | Its main folders, lines |
|---|---|
| U1, U3 | `src/lib/receipts` 99.29%, `scripts/receipts` 93.55% |
| U2 | `src/lib/brand` 98.75% |
| U4 | `src/lib/writing` 96.36% |
| U5 | `src/lib/site` 98.85%, `scripts/verify` 99.28%, `src/integrations` 100% |
| U6 | `src/lib/diagrams` 99.74% |
| U7 | `src/lib/github` 99.62%, `scripts/github` 96.58% |
| U8 | `src/lib/linkedin` 99.27%, `scripts/linkedin` 97.6% |
| U9 | `src/lib/launch` 99.51%, `scripts/launch` 95.5% |

`scripts/verify-built.ts` alone is at 75.92%. It has no floor of its own, and every full check runs it on the real site.

## Readiness

- **Build-ready:** yes, on this computer, in a fresh Windows checkout with the default git settings, and in one with GitHub's variables set.
- **Test-ready:** yes. All 2,200 tests pass.
- **Deployment-ready:** no. Nothing has run on GitHub or Vercel, and the content is still in draft (launch check: 3 of 8 items pass).

## Known limitations

- Firefox and WebKit were Playwright's test builds. Safari itself was not run. The WebKit test build does not move the focus to links with Tab, so the skip link and focus outlines were checked there by focusing each part by script.
- 200% zoom was emulated as a 640 px wide window at double pixel density.
- The local copy was served over HTTP/1.1 with the rules of `vercel.json`, without `upgrade-insecure-requests`. It is not evidence for Vercel.
- The full check of a fresh checkout with GitHub's variables took 2 min 0 s here (2 min 31 s in the first run), against the 3 minutes allowed on GitHub.
- Three record files hold local user paths (`C:\Users\oskar\...`). They hold no secret. Oskari's review of the public record (NFR5.9) covers them.

## Unverified targets, by who can close them

| Who | When | Targets | Why not yet |
|---|---|---|---|
| Oskari | On the first Vercel preview | NFR1.1, NFR1.2, NFR1.7, NFR1.8, NFR2.9, P-6, P-7 | They name the preview, and none exists. Handed to Deployment Execution, which is the first stage with a deployed site |
| CI Pipeline sets up the runs | On the first pushes to GitHub | NFR5.1, NFR10.1, NFR10.13, NFR10.17, NFR10.27, NFR10.44 | They need a run on GitHub |
| Oskari | In the GitHub and Vercel settings, before launch | NFR5.6, NFR5.11, NFR5.12, NFR6.8 | The settings cannot be seen from the code |
| Oskari | On the first real profile publishes | NFR9.1, NFR10.23 | They need real publish runs |
| Oskari | By hand, before launch | NFR2.5 (A10, A12, A19 and the preview run), NFR2.10 (A10) | They need a person's judgement |
| Oskari | Their own reviews, before launch | NFR5.9, NFR7.2, NFR7.4, NFR7.5, NFR7.6, NFR7.7, NFR7.8, NFR12.1, NFR12.2 | Only they can review the content, the public record and the look |
| Oskari | One test run with the network off, before launch | NFR10.19, NFR10.31 | It needs a change to the computer's network |
| Oskari | On an Apple device, or accept it as not checked | NFR3.4 | Safari was not run |

## Target Verification Matrix

167 Met, 0 Not Met, 33 Unverified, 1 N/A (the CI obligation). Evidence names are relative to the project; `test-results.md` is beside this file. "Its tests pass" means the named tests passed in the full check.

| Target ID | Source | Expected | Actual | Evidence | Owning Stage | Verdict |
|---|---|---|---|---|---|---|
| NFR5.1 | u1-skeleton nfr-requirements | No secret is needed to build, check or preview the skeleton | Passes locally in a fresh LF checkout with GitHub's variables set and no secret; no GitHub run yet | test-results.md "Fresh checkout" | ci-pipeline (sets up the runs); measured on the first pushes | Unverified |
| NFR5.2 | u1-skeleton nfr-requirements | Secret files can't be committed by accident | `git check-ignore` confirms `.env`, `.env.local` and `.vercel/` | `.gitignore` | build-and-test | Met |
| NFR5.3 | u1-skeleton nfr-requirements | The GitHub Actions job has the least access it needs | `push` only, `contents: read`, `persist-credentials: false` | `.github/workflows/check.yml`; tests/github/workflows.test.ts | build-and-test | Met |
| NFR5.4 | u1-skeleton nfr-requirements | Third-party steps in GitHub Actions can't change under us | Every action in both workflows is pinned to a 40-character commit | `.github/workflows/`; tests/github/workflows.test.ts | build-and-test | Met |
| NFR5.5 | u1-skeleton nfr-requirements | Only exact, reviewed dependency versions are installed | `bun install --frozen-lockfile` installs exactly what `bun.lock` names, in two fresh checkouts and in `check.yml` | test-results.md "Fresh checkout" | build-and-test | Met |
| NFR5.6 | u1-skeleton nfr-requirements | GitHub warns about leaked secrets and vulnerable packages | GitHub settings; not visible from here | none | Oskari, by hand, before launch | Unverified |
| NFR5.7 | u1-skeleton nfr-requirements | Bad input stops the build instead of reaching the page | Schema and loader tests pass | tests/lib/schemas.test.ts; tests/lib/loaders.test.ts | build-and-test | Met |
| NFR5.8 | u1-skeleton nfr-requirements | The receipts command only reads the records | Its tests pass | tests/lint-no-network.test.ts | build-and-test | Met |
| NFR5.9 | u1-skeleton nfr-requirements | The public records hold nothing private | Oskari's search is not recorded. A search here found no token, but hits he must judge: his plain email in 2 record files and local user paths in 3 | test-results.md "Failures" | Oskari, by hand, before launch | Unverified |
| NFR10.1 | u1-skeleton nfr-requirements | The full check is quick enough to run on every push | Fresh LF checkout with GitHub's variables: install 6 s and check 2 min 0 s on this computer; no GitHub run yet | test-results.md "Fresh checkout" | ci-pipeline (sets up the runs); measured on the first pushes | Unverified |
| NFR10.2 | u1-skeleton nfr-requirements | The homepage ships no JavaScript (rev 2: U6 amends this to allow only `/scripts/loops.js`; see the revision 2 re-check in security-requirements.md) | No script on any page | `verify:built` | build-and-test | Met |
| NFR10.3 | u1-skeleton nfr-requirements | The receipts command is quick to rerun | 3.43 s, printed by the command (scratch copy) | test-results.md "Timings" | build-and-test | Met |
| NFR10.4 | u1-skeleton nfr-requirements | The coverage floor is enforced by the check | 98.09% lines pass; in the first run a unit-scoped coverage run at 23.04% exited 1, so the floor is enforced | full check; test-results.md "First run" | build-and-test | Met |
| NFR2.1 | u2-brand-data nfr-requirements | The photo has non-empty alt text in the brand data | Its tests pass | tests/lib/schemas.test.ts | build-and-test | Met |
| NFR6.1 | u2-brand-data nfr-requirements | No location appears anywhere in the brand data or the photo | Its tests pass | tests/lib/schemas.test.ts | build-and-test | Met |
| NFR6.2 | u2-brand-data nfr-requirements | The email is never in plain form anywhere in the public repo or the built site | A search of every file git would publish, and of `dist/`, finds no plain form. The three copies in the record were masked on 2026-12-28 | test-results.md "Failures" | build-and-test | Met |
| NFR6.3 | u2-brand-data nfr-requirements | The committed photo carries no EXIF, XMP, IPTC, GPS or comment metadata | Its tests pass | tests/lib/photo-metadata.test.ts | build-and-test | Met |
| NFR7.1 | u2-brand-data nfr-requirements | Unfinished text cannot go live silently | Each `TODO:` value prints a warning; launch item 7 fails on them | tests/lib/warnings.test.ts; the launch run | build-and-test | Met |
| NFR7.2 | u2-brand-data nfr-requirements | Content rules C-03 and C-04 are kept for the Smartly and Software Project 3 text | Oskari's review is not done | none | Oskari, by hand, before launch | Unverified |
| NFR8.1 | u2-brand-data nfr-requirements | The brand data holds no private repository content | Its tests pass | tests/lib/schemas.test.ts | build-and-test | Met |
| NFR10.5 | u2-brand-data nfr-requirements | The new code keeps the 80% line floor | 98.09% lines; `src/lib/brand` 98.75% | full check | build-and-test | Met |
| NFR11.1 | u2-brand-data nfr-requirements | The format change keeps existing data readable | Its tests pass | tests/lib/loaders.test.ts | build-and-test | Met |
| C-06.1 | u3-receipts nfr-requirements | No number without proof | Its tests pass | tests/verify-built.test.ts | build-and-test | Met |
| C-06.2 | u3-receipts nfr-requirements | No approval or cause is claimed without its record | Every approval points at Oskari's own event | tests/receipts/real-record.test.ts | build-and-test | Met |
| C-06.3 | u3-receipts nfr-requirements | Every agent shown is named in the file it links to (FR2.8) | Every agent name is found in its linked file | tests/receipts/real-record.test.ts | build-and-test | Met |
| NFR5.10 | u3-receipts nfr-requirements | The new parsers in `scripts/receipts/` stay read-only and make no network call (skeleton NFR5.8, extended to the new files) | Its tests pass | tests/lint-no-network.test.ts | build-and-test | Met |
| NFR6.4 | u3-receipts nfr-requirements | No plain email address reaches the export from record text (decisions, notes, finding text) | Its tests pass | tests/receipts/scrub.test.ts | build-and-test | Met |
| NFR6.5 | u3-receipts nfr-requirements | No audit or diary text reaches the export | Its tests pass | tests/receipts/diary.test.ts; tests/receipts/events.test.ts and 2 more | build-and-test | Met |
| NFR8.2 | u3-receipts nfr-requirements | The export holds only text from this repo's own committed record: question titles, chosen option texts, and finding text | Its tests pass | tests/lib/schemas.test.ts | build-and-test | Met |
| NFR8.3 | u3-receipts nfr-requirements | Agents and context hold only names and repo paths, never file contents | Its tests pass | tests/lib/schemas.test.ts | build-and-test | Met |
| NFR8.4 | u3-receipts nfr-requirements | Identifier fields carry identifiers only | Its tests pass | tests/lib/schemas.test.ts; tests/receipts/events.test.ts and 1 more | build-and-test | Met |
| NFR10.6 | u3-receipts nfr-requirements | `bun run receipts` stays under 5 seconds on the real record, now including the audit shard (about 21,000 lines today) | 3.43 s on the real record (scratch copy); the time grows with the record | test-results.md "Timings" | build-and-test | Met |
| NFR10.7 | u3-receipts nfr-requirements | A stale export never fails `bun run check` | Its tests pass | tests/receipts/real-record.test.ts | build-and-test | Met |
| NFR10.8 | u3-receipts nfr-requirements | Coverage stays at or above 80% of lines | 98.09% lines; `src/lib/receipts` 99.29%, `scripts/receipts` 93.55% | full check | build-and-test | Met |
| NFR10.9 | u3-receipts nfr-requirements | Windows line endings do not change any count | Its tests pass | tests/receipts/events.test.ts | build-and-test | Met |
| NFR10.10 | u3-receipts nfr-requirements | A format change in the audit log or a review file fails loudly, never silently | Its tests pass | tests/receipts/events.test.ts | build-and-test | Met |
| NFR11.2 | u3-receipts nfr-requirements | The export's format change keeps data readable | Its tests pass | tests/receipts/real-record.test.ts | build-and-test | Met |
| NFR11.3 | u3-receipts nfr-requirements | The counting rule is versioned | Its tests pass | tests/lib/schemas.test.ts | build-and-test | Met |
| NFR2.2 | u4-writing nfr-requirements | Guide and note pages keep the accessibility basics | Its tests pass; `verify:built` passes on every guide and note | tests/writing; `verify:built` | build-and-test | Met |
| NFR6.6 | u4-writing nfr-requirements | No piece holds a plain email address, a location or a tracking link | Its tests pass | tests/writing | build-and-test | Met |
| NFR7.3 | u4-writing nfr-requirements | Unfinished writing can't go live silently | Drafts print a warning; launch item 7 fails on them | tests/writing; the launch run | build-and-test | Met |
| NFR7.4 | u4-writing nfr-requirements | The content rules C-01 (public thesis parts only) and C-02 (credit the lint-rules talk) are kept | Oskari's review is not done | none | Oskari, by hand, before launch | Unverified |
| NFR8.5 | u4-writing nfr-requirements | Writing holds no private repository content | Its tests pass | tests/writing | build-and-test | Met |
| NFR10.11 | u4-writing nfr-requirements | The new code keeps the 80% line floor | 98.09% lines; `src/lib/writing` 96.36% | full check | build-and-test | Met |
| NFR10.12 | u4-writing nfr-requirements | A writing error is reported with its place, and all at once | Its tests pass | tests/writing/load.test.ts | build-and-test | Met |
| NFR11.4 | u4-writing nfr-requirements | The writing format stays readable as it changes | Its tests pass | tests/writing | build-and-test | Met |
| NFR13.1 | u4-writing nfr-requirements | A guide's general part uses no AI-DLC term | Its tests pass; the check prints 9 writing warnings, none fatal | tests/writing | build-and-test | Met |
| NFR13.2 | u4-writing nfr-requirements | Every number in "In this build" comes from the record | Its tests pass; launch item 5 passes | tests/writing; the launch run | build-and-test | Met |
| NFR1.1 | u5-site-pages nfr-requirements | Every page type scores at least 90 for performance in Lighthouse's mobile test | No preview exists. Local copy, Chrome 159, mobile medians: Home 100 (5 runs), Work 98 (5 runs, 90 to 100). First run: Guides, Loops guide, note and About 100; Work 88 on a loaded computer, then 99. Page not found cannot be scored: Lighthouse refuses a 404 answer | test-results.md "Lighthouse" | Oskari, on the first Vercel preview; no later stage names this check | Unverified |
| NFR1.2 | u5-site-pages nfr-requirements | The page draws its main content quickly and does not jump | No preview exists. Local medians: LCP at most 1.22 s, CLS 0, TBT 8 ms on Home and 154 ms on Work (19 to 404 ms) | test-results.md "Lighthouse" | Oskari, on the first Vercel preview; no later stage names this check | Unverified |
| NFR1.3 | u5-site-pages nfr-requirements | Each page stays inside a fixed weight budget | Largest page (Work): HTML 43.0 KB gzip, CSS 15.1 KB, total 86.3 KB | `verify:built` in the full check | build-and-test | Met |
| NFR1.4 | u5-site-pages nfr-requirements | The text font costs one small file and never blocks text | One font file; `verify:built` passed | `verify:built`; tests/verify | build-and-test | Met |
| NFR1.5 | u5-site-pages nfr-requirements | The About photo is light and reserves its space | Its tests pass | scripts/verify/assets.ts, run by the full check | build-and-test | Met |
| NFR1.6 | u5-site-pages nfr-requirements | Pages ship no render-blocking third-party or script work | Its tests pass | scripts/verify/budgets.ts, run by the full check | build-and-test | Met |
| NFR2.3 | u5-site-pages nfr-requirements | Every built page passes the automatic checklist items | Its tests pass | scripts/verify/a11y.ts, run by the full check | build-and-test | Met |
| NFR2.4 | u5-site-pages nfr-requirements | Colour pairs meet WCAG 2.1 AA in both modes | Its tests pass | tests/site/contrast.test.ts | build-and-test | Met |
| NFR2.5 | u5-site-pages nfr-requirements | The by-hand checklist items pass before launch | A15 and A16 now pass in three real engines, and A4, A5, A6 and A14 in Chrome and Firefox, on all 10 page addresses. A10, A12, A19 and the run on the preview need a person | test-results.md "Browser checks" | Oskari, by hand, before launch | Unverified |
| NFR3.1 | u5-site-pages nfr-requirements | U5's pages have no motion at all | Stylesheet scan passes. Chrome 159, Firefox 130 and WebKit 18.0: no animation with reduced motion on 10 page addresses | `verify:built`; test-results.md "Browser checks" | build-and-test | Met |
| NFR4.1 | u5-site-pages nfr-requirements | No page scrolls sideways at 375 px or 1280 px | All 10 page addresses fit at 375 px and 1280 px, and at 320 px and 200% zoom, in Chrome, Firefox and WebKit | test-results.md "Browser checks"; tests/site/styles.test.ts | build-and-test | Met |
| NFR4.2 | u5-site-pages nfr-requirements | The header links are usable on a phone | Four header links visible at 375 px, each at least 44 by 44 px, on all 10 page addresses in three engines (local copy) | test-results.md "Browser checks"; tests/verify/css.test.ts | build-and-test | Met |
| NFR6.7 | u5-site-pages nfr-requirements | No page makes a request to another site | Its tests pass | scripts/verify/css.ts, run by the full check | build-and-test | Met |
| NFR6.8 | u5-site-pages nfr-requirements | No analytics, cookies or stored state | No script on any page and no cookie header in `vercel.json`; the two Vercel toggles are not confirmed | `verify:built` | Oskari, in Vercel | Unverified |
| NFR6.9 | u5-site-pages nfr-requirements | The email appears only in the parenthesis form and is never a link (BR1.6) | `verify:built` passes on every page | `verify:built`; tests/lib/brand-email.test.ts | build-and-test | Met |
| NFR6.10 | u5-site-pages nfr-requirements | Links to other sites open in the same tab and pass only the origin | Its tests pass | scripts/verify/links.ts, run by the full check | build-and-test | Met |
| NFR7.5 | u5-site-pages nfr-requirements | U5's own hand-written words pass the content review | Oskari's review is not done | none | Oskari, by hand, before launch | Unverified |
| NFR8.6 | u5-site-pages nfr-requirements | Every record link points at a tracked file in this public repo, at the build commit | With everything committed and `GITHUB_SHA` set, `verify:built` passes with no untracked record link. In today's uncommitted project it warns on four pages | test-results.md "Fresh checkout" | build-and-test | Met |
| NFR10.13 | u5-site-pages nfr-requirements | The check stays fast with every page built | Site build 2.3 to 3.7 s today (limit 60 s). The three GitHub runs do not exist | full check; test-results.md "Fresh checkout" | ci-pipeline (sets up the runs); measured on the first pushes | Unverified |
| NFR10.14 | u5-site-pages nfr-requirements | U5's new code keeps the 80% line floor | Its tests pass | tests/site/headers.test.ts | build-and-test | Met |
| NFR10.15 | u5-site-pages nfr-requirements | A failed built-page check says where and what | Its tests pass | scripts/verify/report.ts, run by the full check | build-and-test | Met |
| NFR10.16 | u5-site-pages nfr-requirements | Nothing on a page needs an inline style or script to work | Its tests pass | tests/site/source-guard.test.ts | build-and-test | Met |
| NFR11.5 | u5-site-pages nfr-requirements | The export format and its file stay readable | Its tests pass | tests/lib/proof.test.ts; tests/lib/shown-source.test.ts | build-and-test | Met |
| NFR12.1 | u5-site-pages nfr-requirements | The pages keep the approved look, with no template patterns | The stylesheet scan passes; Oskari's comparison with the mockups is not done | `verify:built` | Oskari, by hand, before launch | Unverified |
| NFR13.3 | u5-site-pages nfr-requirements | A guide never shows build numbers the record does not back | Its tests pass | scripts/verify/shown.ts, run by the full check | build-and-test | Met |
| NFR1.7 | u6-diagrams nfr-requirements | Home and Work keep a Lighthouse mobile performance score of at least 90 with the diagrams in place | No preview exists. Local medians: Home 100, Work 98 (90 to 100); both guides 100 in the first run | test-results.md "Lighthouse" | Oskari, on the first Vercel preview; no later stage names this check | Unverified |
| NFR1.8 | u6-diagrams nfr-requirements | The graph neither delays the main content nor moves the page | No preview exists. Local medians: LCP at most 1.22 s and CLS 0 on both; TBT 8 ms on Home, 154 ms on Work, where one run of five took 404 ms (limit 200 ms) | test-results.md "Lighthouse" | Oskari, on the first Vercel preview; no later stage names this check | Unverified |
| NFR1.9 | u6-diagrams nfr-requirements | The replay stylesheet stays small | Its tests pass | tests/diagrams/replay-css.test.ts; tests/site/diagrams-real.test.ts and 1 more | build-and-test | Met |
| NFR1.10 | u6-diagrams nfr-requirements | Each page's linked CSS stays within U5's limit, and only two pages load the replay file | Its tests pass | tests/diagrams/component-css.test.ts | build-and-test | Met |
| NFR1.11 | u6-diagrams nfr-requirements | The diagram markup keeps every page inside U5's HTML budget, with an early warning on Work | Home 7.8 KB and Work 43.0 KB gzip in all; no size warning; added-markup tests pass | `verify:built`; tests/site/diagrams-real.test.ts | build-and-test | Met |
| NFR1.12 | u6-diagrams nfr-requirements | The animation asks only for compositor work | Its tests pass | tests/diagrams/replay-css.test.ts | build-and-test | Met |
| NFR1.13 | u6-diagrams nfr-requirements | The page DOM stays light enough to lay out on a phone | Its tests pass | tests/diagrams/layout-loop-chart.test.ts; tests/diagrams/layout-rings.test.ts and 1 more | build-and-test | Met |
| NFR2.6 | u6-diagrams nfr-requirements | Every diagram has a text version and its drawing is hidden from assistive technology | Its tests pass | tests/verify/diagrams.test.ts | build-and-test | Met |
| NFR2.7 | u6-diagrams nfr-requirements | The control-room panel and the static diagrams meet WCAG 2.1 AA contrast | Its tests pass | tests/site/contrast.test.ts | build-and-test | Met |
| NFR2.8 | u6-diagrams nfr-requirements | Pause and Replay are real, labelled, keyboard-reachable controls | Chrome 159, Firefox 130, WebKit 18.0: Pause then Replay by Tab, Space toggles. Both labels are at least 44 px high and wide. Visible focus outline in all three, light and dark | test-results.md "Browser checks"; tests/diagrams | build-and-test | Met |
| NFR2.9 | u6-diagrams nfr-requirements | Home and Work pass Lighthouse's accessibility audit with the diagrams in place | Local copy: accessibility 100 and no failing audit in all 16 runs on Home and Work (first run: `color-contrast` failed in 3 of 17). The target names the preview | test-results.md "Lighthouse" | Oskari, on the first Vercel preview; no later stage names this check | Unverified |
| NFR2.10 | u6-diagrams nfr-requirements | The by-hand checklist items pass on the pages with diagrams | A5, A6, A14, A15 and A16 pass on Home, Work and the two guides in light and dark. A10 (not by colour alone) needs a person | test-results.md "Browser checks" | Oskari, by hand, before launch | Unverified |
| NFR3.2 | u6-diagrams nfr-requirements | The replay is short, paced and finite | Longest part ends at 58.9 s (limit 60.8 s); in all three engines every animation had finished 62.5 s later | tests/diagrams; test-results.md "Browser checks" | build-and-test | Met |
| NFR3.3 | u6-diagrams nfr-requirements | With reduced motion asked for, nothing moves and the final lit state shows | Three engines: no animation and no control with reduced motion; the drawing shown at rest has the same computed opacity and transform | tests/diagrams; test-results.md "Browser checks" | build-and-test | Met |
| NFR3.4 | u6-diagrams nfr-requirements | Any motion over 5 seconds has a visible pause, and Replay restarts it | Pause stops and resumes, Replay and un-Replay restart, on Home and Work in Chrome 159, Firefox 130 and WebKit 18.0 (Playwright builds for the last two). Safari itself was not run; the design allows "not checked" without an Apple device | test-results.md "Browser checks" | Oskari, on an Apple device | Unverified |
| NFR3.5 | u6-diagrams nfr-requirements | Motion is allowed in exactly one stylesheet, and only inside the no-preference block | Its tests pass | tests/verify/css.test.ts | build-and-test | Met |
| NFR4.3 | u6-diagrams nfr-requirements | The diagrams fit 375 px and 1280 px with no sideways scroll | Home and Work fit at 375 px and 1280 px in three engines; one drawing of each pair shows | test-results.md "Browser checks"; tests/diagrams | build-and-test | Met |
| NFR5.28 | u6-diagrams nfr-requirements | U6 adds no secret and makes no network call, at build time or on the page | Its tests pass | tests/diagrams/lint.test.ts | build-and-test | Met |
| NFR6.18 | u6-diagrams nfr-requirements | The policy is unchanged and every diagram works under it; nothing is fetched from another site | Its tests pass | tests/verify/diagrams.test.ts | build-and-test | Met |
| NFR6.19 | u6-diagrams nfr-requirements | The diagrams carry no personal data beyond what the pages already show | Its tests pass | tests/verify/diagrams.test.ts | build-and-test | Met |
| NFR7.8 | u6-diagrams nfr-requirements | U6's hand-written words pass the content review | Oskari's review is not done | none | Oskari, by hand, before launch | Unverified |
| NFR8.9 | u6-diagrams nfr-requirements | Every link the diagrams add points at a tracked file in this public repo, at the build commit | As NFR8.6 | test-results.md "Fresh checkout" | build-and-test | Met |
| NFR10.33 | u6-diagrams nfr-requirements | Drawing the diagrams keeps the build fast | U6 recorded a median of 2.44 s against 2.83 s before; today's build took 2.34 s | `u6-diagrams/code-generation/code-summary.md`; full check | build-and-test | Met |
| NFR10.34 | u6-diagrams nfr-requirements | No script, no inline style and no `<style>` element anywhere, SVG included | Its tests pass | tests/verify/diagrams.test.ts; tests/verify/raw.test.ts | build-and-test | Met |
| NFR10.35 | u6-diagrams nfr-requirements | Record text never reaches the generated CSS or raw HTML | Its tests pass | tests/diagrams/lint.test.ts; tests/diagrams/replay-css.test.ts and 1 more | build-and-test | Met |
| NFR10.36 | u6-diagrams nfr-requirements | U6's logic is pure, tested and holds the 80% floor | `src/lib/diagrams` 99.74% | full check | build-and-test | Met |
| NFR10.37 | u6-diagrams nfr-requirements | Built-page tests check the real output and say where and what | Its tests pass | tests/verify/diagrams.test.ts | build-and-test | Met |
| NFR11.19 | u6-diagrams nfr-requirements | The receipts export format does not change | Export format unchanged; the export test passes | tests/receipts/real-record.test.ts | build-and-test | Met |
| NFR12.2 | u6-diagrams nfr-requirements | The control-room panel keeps the approved look without template effects | The scans pass; Oskari's look review is not done | `verify:built`; tests/diagrams | Oskari, by hand, before launch | Unverified |
| NFR13.6 | u6-diagrams nfr-requirements | Every drawn number is a traced, linked receipt | Its tests pass | tests/site/diagrams-real.test.ts; tests/site/views/diagrams.test.ts and 1 more | build-and-test | Met |
| NFR13.7 | u6-diagrams nfr-requirements | Nothing lights, and nothing is gold, without its record file | Its tests pass | tests/diagrams/loop-model.test.ts; tests/site/diagrams-real.test.ts and 1 more | build-and-test | Met |
| NFR5.11 | u7-github-profile nfr-requirements | The token is fine-grained and has only what publish needs | The token does not exist yet | none | Oskari, in GitHub | Unverified |
| NFR5.12 | u7-github-profile nfr-requirements | The token is a secret of the `profile` Environment only, and that Environment only runs on `main` (BR8.2, BR8.4) | The workflow test passes; the Environment settings and the run from another branch are not checked | tests/github/workflows.test.ts | Oskari, in GitHub | Unverified |
| NFR5.13 | u7-github-profile nfr-requirements | Only the publish step receives the token (BR8.4) | Its tests pass | tests/github/workflows.test.ts (rules in tests/github/workflow-rules.ts) | build-and-test | Met |
| NFR5.14 | u7-github-profile nfr-requirements | The token is never printed, put in an error, or written to any file (BR6.6, BR8.5) | Its tests pass | tests/github/api.test.ts; tests/github/publish-script.test.ts | build-and-test | Met |
| NFR5.15 | u7-github-profile nfr-requirements | The token is never on Oskari's computer | Its tests pass | tests/github/publish-script.test.ts; tests/github/token-names.test.ts | build-and-test | Met |
| NFR5.16 | u7-github-profile nfr-requirements | `profile.yml` starts only by hand and has the least access (BR8.1, BR8.4) | Its tests pass | tests/github/workflows.test.ts | build-and-test | Met |
| NFR5.17 | u7-github-profile nfr-requirements | The steps are the reviewed ones and cannot change under us (U1 NFR5.4) | Its tests pass | tests/github/workflows.test.ts | build-and-test | Met |
| NFR5.18 | u7-github-profile nfr-requirements | Nothing in the job can be steered by untrusted text | Its tests pass | tests/github/workflows.test.ts | build-and-test | Met |
| NFR5.19 | u7-github-profile nfr-requirements | The adapter talks only to GitHub, over HTTPS. REST calls go to the constant origin `https://api.github.com`; the push check alone goes to `https://github.com` | Its tests pass | tests/github/api.test.ts | build-and-test | Met |
| NFR5.20 | u7-github-profile nfr-requirements | Every request identifies itself the same way | Its tests pass | tests/github/api.test.ts | build-and-test | Met |
| NFR5.21 | u7-github-profile nfr-requirements | Every call has a time limit of 30 seconds (BR4.7) | Its tests pass | tests/github/api.test.ts | build-and-test | Met |
| NFR5.22 | u7-github-profile nfr-requirements | Nothing retries, so nothing can be written twice (BR4.7) | Its tests pass | tests/github/publish.test.ts | build-and-test | Met |
| NFR5.23 | u7-github-profile nfr-requirements | Error text holds only the operation, GitHub's status and GitHub's message (BR6.6) | Its tests pass | tests/github/client.test.ts | build-and-test | Met |
| NFR5.24 | u7-github-profile nfr-requirements | Answers are checked before they are used (construction rule: validate input at system boundaries) | Its tests pass | tests/github/api.test.ts | build-and-test | Met |
| NFR6.11 | u7-github-profile nfr-requirements | The email appears only in the parenthesis form, only in the README's contact line, and is never a link (BR1.7) | Its tests pass | tests/github/publish.test.ts | build-and-test | Met |
| NFR6.12 | u7-github-profile nfr-requirements | The README commit is authored by the account's GitHub noreply address (BR5.2): author and committer are the login as name and `<id>+<login>` at ... | Its tests pass | tests/github/publish.test.ts | build-and-test | Met |
| NFR6.13 | u7-github-profile nfr-requirements | Location is never read for comparison, written or sent (BR2.2) | Its tests pass | tests/github | build-and-test | Met |
| NFR6.14 | u7-github-profile nfr-requirements | The README carries no tracking | Its tests pass | tests/github/readme.test.ts | build-and-test | Met |
| NFR7.6 | u7-github-profile nfr-requirements | The README's own fixed text is reviewed with the rest | Oskari's review is not done | none | Oskari, by hand, before launch | Unverified |
| NFR8.7 | u7-github-profile nfr-requirements | The README is built only from public brand data and writing | Its tests pass | tests/github/lint.test.ts | build-and-test | Met |
| NFR9.1 | u7-github-profile nfr-requirements | Publishing costs nothing and is bounded in time | The workflow test passes; there is no real run to time | tests/github/workflows.test.ts | Oskari, first publish | Unverified |
| NFR10.17 | u7-github-profile nfr-requirements | The render is fast and keeps the check fast | Render test passes; `profile` 0.40 s, `profile:check` 0.35 s. The GitHub run does not exist | test-results.md "Timings" | ci-pipeline (sets up the runs); measured on the first pushes | Unverified |
| NFR10.18 | u7-github-profile nfr-requirements | The render and the publish logic are pure | Its tests pass | tests/github/lint.test.ts | build-and-test | Met |
| NFR10.19 | u7-github-profile nfr-requirements | No test reaches the network | The throwing `fetch` test passes; the run with the network off was not made, since it needs a change to the computer's network | tests/setup | Oskari, by hand, before launch | Unverified |
| NFR10.20 | u7-github-profile nfr-requirements | The new code keeps the 80% line floor on its own | `src/lib/github` 99.62%, `scripts/github` 96.58% | full check | build-and-test | Met |
| NFR10.21 | u7-github-profile nfr-requirements | The workflow rules are tested, not just reviewed | Its tests pass | tests/github/workflows.test.ts | build-and-test | Met |
| NFR10.22 | u7-github-profile nfr-requirements | A stale profile fails the one check command (BR7.3) | `profile:check` is a step of the check; up to date | tests/github; full check | build-and-test | Met |
| NFR10.23 | u7-github-profile nfr-requirements | The behaviour against GitHub itself is confirmed by hand | Needs four real GitHub runs | none | Oskari, on the launch checklist | Unverified |
| NFR11.6 | u7-github-profile nfr-requirements | The committed profile files stay readable | Its tests pass; `profile:check` up to date | tests/github | build-and-test | Met |
| NFR11.7 | u7-github-profile nfr-requirements | Every write is preceded by a compare, so running again is always safe (BR5.1, BR5.3, BR5.5, FR7.4) | Its tests pass | tests/github/publish.test.ts | build-and-test | Met |
| NFR11.8 | u7-github-profile nfr-requirements | The README write never overwrites what it did not compare (BR5.2) | Its tests pass | tests/github | build-and-test | Met |
| NFR11.9 | u7-github-profile nfr-requirements | A partial failure says exactly what changed (BR6.1 to BR6.3) | Its tests pass | tests/github | build-and-test | Met |
| NFR11.10 | u7-github-profile nfr-requirements | The compare is byte-exact and never assumes equal | Its tests pass | tests/github/compare.test.ts | build-and-test | Met |
| NFR13.4 | u7-github-profile nfr-requirements | The README shows no numbers (BR1.4), so it can never state a count the record does not back | Its tests pass | tests/github | build-and-test | Met |
| NFR5.25 | u8-linkedin-checklist nfr-requirements | U8 makes no network call (ADR-005, BR7.1) | Its tests pass | tests/linkedin/lint.test.ts; tests/linkedin/source-scan.test.ts | build-and-test | Met |
| NFR5.26 | u8-linkedin-checklist nfr-requirements | U8 reads no secret and no environment variable | Its tests pass | tests/linkedin/env.test.ts; tests/linkedin/source-scan.test.ts | build-and-test | Met |
| NFR5.27 | u8-linkedin-checklist nfr-requirements | U8 never depends on the GitHub profile code (ADR-005) | Its tests pass | tests/linkedin/lint.test.ts | build-and-test | Met |
| NFR6.15 | u8-linkedin-checklist nfr-requirements | Neither committed file holds an email address, a location or a phone number (BR6.3, FR6.3) | Its tests pass | tests/linkedin/privacy.test.ts | build-and-test | Met |
| NFR6.16 | u8-linkedin-checklist nfr-requirements | The email rule holds by never writing the email | Its tests pass | tests/linkedin/markdown.test.ts; tests/linkedin/source-scan.test.ts | build-and-test | Met |
| NFR6.17 | u8-linkedin-checklist nfr-requirements | The checklist links only to the site itself | Its tests pass | tests/linkedin/render.test.ts | build-and-test | Met |
| NFR7.7 | u8-linkedin-checklist nfr-requirements | U8's own fixed text is reviewed with the rest | The `copy.ts` test passes; Oskari's review is not done | tests/linkedin | Oskari, by hand, before launch | Unverified |
| NFR8.8 | u8-linkedin-checklist nfr-requirements | The checklist is built only from public brand data and the writing | Its tests pass | tests/linkedin/sources.test.ts | build-and-test | Met |
| NFR9.2 | u8-linkedin-checklist nfr-requirements | U8 costs nothing to run | No service, account or token; `linkedin:check` took 0.41 s at most | test-results.md "Timings" | build-and-test | Met |
| NFR10.24 | u8-linkedin-checklist nfr-requirements | The same inputs always give byte-identical output, on any machine, at any time (BR1.7, BR3.4) | Its tests pass | tests/linkedin/lint.test.ts; tests/linkedin/render.test.ts and 1 more | build-and-test | Met |
| NFR10.25 | u8-linkedin-checklist nfr-requirements | Windows line endings never make the check fail or the files churn | U8's own three tests pass, and the full check passes in a fresh Windows checkout | tests/linkedin; test-results.md "Fresh checkout" | build-and-test | Met |
| NFR10.26 | u8-linkedin-checklist nfr-requirements | A stale checklist fails the one check command (BR7.3, FR8.1 as refined by Q3 A) | Its tests pass | tests/linkedin/config.test.ts | build-and-test | Met |
| NFR10.27 | u8-linkedin-checklist nfr-requirements | The render is fast and keeps the check fast | Slowest of three runs each: `linkedin` 0.49 s, `linkedin:check` 0.41 s, `linkedin:published` 0.43 s (refusing). The GitHub run does not exist | test-results.md "Timings" | ci-pipeline (sets up the runs); measured on the first pushes | Unverified |
| NFR10.28 | u8-linkedin-checklist nfr-requirements | The core is pure; all I/O is in the entry scripts | Its tests pass | tests/linkedin/render-script.test.ts | build-and-test | Met |
| NFR10.29 | u8-linkedin-checklist nfr-requirements | `markedAt` comes from the injected clock only (BR5.1) | Its tests pass | tests/linkedin/published-script.test.ts; tests/linkedin/source-scan.test.ts | build-and-test | Met |
| NFR10.30 | u8-linkedin-checklist nfr-requirements | The new code keeps the 80% line floor on its own | Its tests pass | tests/linkedin/config.test.ts | build-and-test | Met |
| NFR10.31 | u8-linkedin-checklist nfr-requirements | No test reaches the network, a real profile or Oskari's real files | As NFR10.19 | tests/linkedin | Oskari, by hand, before launch | Unverified |
| NFR10.32 | u8-linkedin-checklist nfr-requirements | Moving the shared helpers changes nothing for U7. `siteBase`, `oneLine` and `escapeText` move to `src/lib/text/markdown.ts` and are re-exported from ... | Its tests pass | tests/text/markdown.test.ts | build-and-test | Met |
| NFR11.11 | u8-linkedin-checklist nfr-requirements | Mark published refuses rather than record a problem, and a refusal writes nothing | The real command refused with 19 problems, exit 1; `out/` unchanged by hash and time | test-results.md "Hand-offs"; tests/linkedin | build-and-test | Met |
| NFR11.12 | u8-linkedin-checklist nfr-requirements | The snapshot is written first and the checklist second, and a failure says which file was written (BR5.4) | Its tests pass | tests/linkedin/published-script.test.ts | build-and-test | Met |
| NFR11.13 | u8-linkedin-checklist nfr-requirements | When nothing changed, mark published writes nothing (BR5.3) | Its tests pass | tests/linkedin/published-script.test.ts | build-and-test | Met |
| NFR11.14 | u8-linkedin-checklist nfr-requirements | The snapshot format is versioned and checked on every read (BR3.1, BR3.3) | Its tests pass | tests/linkedin/broken-snapshot.test.ts; tests/linkedin/snapshot.test.ts | build-and-test | Met |
| NFR11.15 | u8-linkedin-checklist nfr-requirements | A git diff of the snapshot is readable (BR3.4) | Its tests pass | tests/linkedin/snapshot.test.ts | build-and-test | Met |
| NFR11.16 | u8-linkedin-checklist nfr-requirements | No field is ever dropped silently (NFR11, BR3.5, BR4.3) | Its tests pass | tests/linkedin/published-script.test.ts | build-and-test | Met |
| NFR11.17 | u8-linkedin-checklist nfr-requirements | Rule for the next format change, not a check that runs now: a format change converts the committed snapshot in the same commit | A rule for the next format change; the format is still version 1, so nothing had to be converted | `src/lib/linkedin/snapshot.ts` | build-and-test | Met |
| NFR11.18 | u8-linkedin-checklist nfr-requirements | A failed write or rename never leaves a half-written file (TS-U8-3) | Its tests pass | tests/linkedin/disk-files.test.ts | build-and-test | Met |
| NFR13.5 | u8-linkedin-checklist nfr-requirements | The only numbers U8 writes are lengths, limits and dates | Its tests pass | tests/linkedin | build-and-test | Met |
| NFR2.11 | u9-consistency-check nfr-requirements | The report reads the same without colour | Its tests pass | tests/launch/copy.test.ts; tests/launch/report.test.ts | build-and-test | Met |
| NFR5.29 | u9-consistency-check nfr-requirements | Launch's own code makes no network call (BR1.7, BR5.3) | Its tests pass | tests/launch/lint.test.ts; tests/launch/source-scan.test.ts | build-and-test | Met |
| NFR5.30 | u9-consistency-check nfr-requirements | Launch reads no secret and no environment variable, and prints none (BR10.4) | Its tests pass | tests/launch/env.test.ts; tests/launch/source-scan.test.ts | build-and-test | Met |
| NFR5.31 | u9-consistency-check nfr-requirements | Launch can't reach code that writes, publishes, starts git or reads the environment | Its tests pass | tests/launch/lint.test.ts | build-and-test | Met |
| NFR6.20 | u9-consistency-check nfr-requirements | No line launch prints holds an email address with `@` (BR10.4) | Its tests pass | tests/launch/safe-output.test.ts; tests/launch/text.test.ts | build-and-test | Met |
| NFR6.21 | u9-consistency-check nfr-requirements | Error text is safe to print and to paste elsewhere | Its tests pass | tests/launch/safe-output.test.ts; tests/launch/text.test.ts | build-and-test | Met |
| NFR7.9 | u9-consistency-check nfr-requirements | The content review list names every file or folder known to hold hand-written public text, and stays right | Its tests pass | tests/launch/by-hand.test.ts; tests/launch/copy.test.ts | build-and-test | Met |
| NFR8.10 | u9-consistency-check nfr-requirements | Launch reads only files inside this repository, and its report goes to the terminal only | Its tests pass | tests/launch/recorded-run.test.ts | build-and-test | Met |
| NFR9.3 | u9-consistency-check nfr-requirements | U9 costs nothing to run | U9 records no change to dependencies or `bun.lock` | `u9-consistency-check/code-generation/code-summary.md` | build-and-test | Met |
| NFR10.38 | u9-consistency-check nfr-requirements | Launch stays out of everything that runs on a push (BR1.1) | Its tests pass | tests/launch/config.test.ts | build-and-test | Met |
| NFR10.39 | u9-consistency-check nfr-requirements | The exit code tells the truth (BR1.4, BR1.6) | Real launch exits 1 on today's data. After Ctrl+C both forms print `Launch check interrupted` and exit 130 | test-results.md "Launch"; tests/launch | build-and-test | Met |
| NFR10.40 | u9-consistency-check nfr-requirements | The check runs as one plain child process | After Ctrl+C no child process was left 5 s later, in both forms | test-results.md "Launch"; tests/launch | build-and-test | Met |
| NFR10.41 | u9-consistency-check nfr-requirements | A missing or malformed input fails the items that need it and nothing else (BR1.5) | Its tests pass | tests/launch/inputs.test.ts; tests/launch/items/index.test.ts and 1 more | build-and-test | Met |
| NFR10.42 | u9-consistency-check nfr-requirements | An error while taking the staleness never stops launch | Its tests pass | tests/launch/main.test.ts; tests/launch/sources.test.ts | build-and-test | Met |
| NFR10.43 | u9-consistency-check nfr-requirements | Windows and Linux give the same result | Its tests pass | tests/launch/line-ends.test.ts | build-and-test | Met |
| NFR10.44 | u9-consistency-check nfr-requirements | Launch adds under 5 seconds to `bun run check` on Oskari's computer, everything included: staleness, loading, the eight items and the report | Launch part passes: 0.82, 0.44 and 0.52 s, item 5 on this build's numbers. The GitHub run does not exist | test-results.md "Launch" | ci-pipeline (sets up the runs); measured on the first pushes | Unverified |
| NFR10.45 | u9-consistency-check nfr-requirements | Comparing is pure; reading, starting the check and printing are ports | Its tests pass | tests/launch/lint.test.ts; tests/launch/main.test.ts | build-and-test | Met |
| NFR10.46 | u9-consistency-check nfr-requirements | Every item has a passing fixture and a failing fixture for each rule it checks | Its tests pass | tests/launch/main.test.ts | build-and-test | Met |
| NFR10.47 | u9-consistency-check nfr-requirements | The new code holds the 80% line floor on its own | Its tests pass | tests/launch/config.test.ts | build-and-test | Met |
| NFR10.48 | u9-consistency-check nfr-requirements | No test starts the real check or the real launch | Its tests pass | tests/launch/source-scan.test.ts | build-and-test | Met |
| NFR11.20 | u9-consistency-check nfr-requirements | Launch writes nothing of its own and changes nothing in git (BR1.7, BR11.2) | Full launch from a clean scratch copy: `git status` empty, HEAD, tags, `out/` and `src/data/` unchanged | test-results.md "Launch" | build-and-test | Met |
| NFR11.21 | u9-consistency-check nfr-requirements | Adding `unresolved` to `.astro/shown-numbers.json` breaks nothing that reads it | Every reader's tests pass | tests/site; tests/launch | build-and-test | Met |
| NFR11.22 | u9-consistency-check nfr-requirements | The About markers change nothing a reader or a screen reader gets | U9 recorded About as identical before and after, apart from the markers | `u9-consistency-check/code-generation/code-summary.md`; tests/launch/about-markers.test.ts | build-and-test | Met |
| NFR13.8 | u9-consistency-check nfr-requirements | Item 5 fails on every number the build could not trace or could not draw (BR6.1, BR6.2, ADR-003) | Its tests pass | tests/launch/items/numbers.test.ts | build-and-test | Met |
| NFR13.9 | u9-consistency-check nfr-requirements | PASS always means the comparison was made | Its tests pass | tests/launch/items/index.test.ts | build-and-test | Met |
| NFR13.10 | u9-consistency-check nfr-requirements | Text is compared as a reader sees it | Its tests pass | tests/launch/items/identity.test.ts; tests/launch/pages.test.ts and 1 more | build-and-test | Met |
| NFR13.11 | u9-consistency-check nfr-requirements | What launch can't see is never shown as passed | Its tests pass | tests/launch/report.test.ts | build-and-test | Met |
| P-1 | Testing Contract (every Unit) and team.md, coverage | At least 80% line coverage on new TypeScript | 98.09% lines (5106 of 5205) | `bun run check`; test-results.md | build-and-test | Met |
| P-2 | NFR10, team.md, one check command | Type check, lint, tests and build pass in one command on Oskari's computer | Exit 0 in 2 min 1.6 s; 2,200 tests in 160 files | `bun run check`; test-results.md | build-and-test | Met |
| P-3 | NFR10 and construction rule "tests must be runnable without manual setup" | The same command passes in a fresh checkout on Oskari's computer | Exit 0 with the default git settings (`core.autocrlf=true`) and `.gitattributes`: 2,200 tests passed | test-results.md "Fresh checkout" | build-and-test | Met |
| P-4 | Testing Contract, existing suite stays green | No failing or skipped test | 2,200 passed, 0 failed, 0 skipped | `bun run check` | build-and-test | Met |
| P-5 | org.md, CI execution before merge | Run the selected tests in CI before merge | CI Pipeline, later in this plan, sets up CI to run these tests before merge | `.github/workflows/check.yml` exists, never run | ci-pipeline | N/A |
| P-6 | U6 infrastructure design, headers probe | `curl -I` on the preview: `styles/loops-replay.css` is `text/css` with `nosniff` and the CSP | No preview exists. A local server using the rules of `vercel.json` sent `nosniff` and the CSP on this file | `vercel.json`; tests/site/headers.test.ts | Oskari, on the first Vercel preview; no later stage names this check | Unverified |
| P-7 | U5 infrastructure design, headers probe | A missing `/_astro/` file on the preview is not `immutable` | No preview exists | none | Oskari, on the first Vercel preview; no later stage names this check | Unverified |
| P-8 | U8 smoke items 3 and 4 | `linkedin:check` passes on a fresh checkout; `dist/` holds no LinkedIn file | Both hold | test-results.md "Fresh checkout" | build-and-test | Met |
| P-9 | U9 hand-off, item 8 | Launch item 8 agrees with the build's staleness line | Both say the export is stale | test-results.md "Launch" | build-and-test | Met |
