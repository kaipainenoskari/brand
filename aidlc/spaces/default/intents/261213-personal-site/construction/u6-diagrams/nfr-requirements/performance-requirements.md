Builds on: `construction/u6-diagrams/functional-design/functional-spec.md` (W1 to W7, "Screen and page states", both "Review fixes" sections, and Oskari's 2026-12-21 confirmation of R-07), `rules.md` (BR2.2, BR2.3, BR5.1, BR5.4), `frontend-components.md`, `functional-design-questions.md` (Q1 to Q8, all A), `inception/requirements-analysis/requirements.md` (NFR1, NFR2, NFR3, NFR10 and the 2026-12-20 note), `inception/refined-mockups/design-system-mapping.md` ("Performance budget", control-room tokens) and `interaction-spec.md` ("Motion with transform and opacity only"), U5's set (`construction/u5-site-pages/nfr-requirements/performance-requirements.md`, NFR1.1 to NFR1.6, NFR10.13), and the code as it stands: `scripts/verify/budgets.ts` and `report.ts` (`html-size`, `css-size`, `page-total`, `no-js`), `astro.config.ts` (`inlineStylesheets: 'never'`), `vercel.json`, and the current build in `dist/`.

# Performance, motion and page-weight requirements: u6-diagrams

No questions were needed for this step. The functional design fixed the shape (no script, one generated stylesheet on two pages, build-time SVG), the requirements set the score (Lighthouse mobile at least 90), and U5 set the page budgets that U6 must fit inside. This file turns those into numbers with a pass or fail line each.

The site is static: there is no response time, throughput or concurrency to set. Speed here is what a phone downloads, how much it has to lay out, and what the animation asks of it.

**Baseline before U6** (local build of 2026-12-20, `dist/`): Home is 1.6 KB of gzipped HTML with 99 elements; Work is 35.6 KB of gzipped HTML with 4,453 elements; every page links one site stylesheet of 8.8 KB; no page has a script.

U5's NFR1.1 to NFR1.6 still hold on every page. The rows below add what U6 changes. U5's note that U6 would bring a script budget no longer applies: U6 ships no script (Q1 A), so U5's NFR1.6 (0 bytes of JavaScript, no `.js` file in `dist/`) holds unchanged on Home and Work too.

## Requirements

### NFR1: page speed

| ID | Requirement | Pass condition | How checked |
|---|---|---|---|
| NFR1.7 | Home and Work keep a Lighthouse mobile performance score of at least 90 with the diagrams in place | Home and Work each score 90 or more in Lighthouse's default mobile run (simulated slow 4G, mid-tier phone), normal motion, on the Vercel preview of the Bolt that finishes U6; the median of three runs per page counts. The guides that hold a U6 slot (the Loops guide and the Agent graphs guide) are measured the same way and also score 90 or more | By hand at Build and Test and again before launch, as U5's NFR1.1; scores go in Build and Test's results |
| NFR1.8 | The graph neither delays the main content nor moves the page | In the same runs, on Home and Work: Largest Contentful Paint at most 2.5 s, Cumulative Layout Shift at most 0.1, Total Blocking Time at most 200 ms. No element inside a U6 figure, the Pause and Replay controls, or the "Every loop" list appears in Lighthouse's layout-shift list. Each SVG declares its `viewBox` and its size is set before the replay stylesheet loads (by U6's component CSS or `width` and `height` attributes), so it never changes size when the replay file arrives. The replay changes only `transform` and `opacity` (NFR1.12), which do not count as layout shift | Lighthouse runs as NFR1.7. Automatic part: a built-page test fails on an `svg` in a U6 figure without a `viewBox` |
| NFR1.9 | The replay stylesheet stays small | `dist/styles/loops-replay.css` is at most 7.5 KB (7,680 bytes) uncompressed. At 6.5 KB (6,656 bytes) or more the generator prints one warning, "diagrams: replay stylesheet is N KB of 7.5 KB". When the full file would pass 7.5 KB, the generator leaves out the list-highlight rules first and warns; if it is still over, `verify:built` fails, naming the file and its size. Expected sizes from the functional spec: about 4.3 KB with today's record (about 83 beats, 20 rings), about 6.8 KB at the cap case (150 beats, 35 rings) | Automatic: `verify:built` (fatal over 7.5 KB); a unit test of `replayCss` at the cap case asserts at most 7,680 bytes and that the warning fires at 6,656 bytes |
| NFR1.10 | Each page's linked CSS stays within U5's limit, and only two pages load the replay file | U5's `css-size` limit is unchanged: the stylesheets a page links total at most 20 KB (20,480 bytes) uncompressed, on every page. U6's own component CSS (the static diagrams, the control-room panel, the controls, the list, the legend), across all the scoped files Astro writes for it, is at most 3 KB (3,072 bytes). The seven `--cr-*` tokens add about 0.3 KB to the site stylesheet (TS-U6-6). `loops-replay.css` is linked on Home and Work only, once per page. Sums for Home and Work (review fix R-02): today site 8.8 + tokens 0.3 + component 3 + replay 4.3 = about 16.4 KB; at the cap case 8.8 + 0.3 + 3 + 6.8 = about 18.9 KB; worst case, with the replay file at its 7.5 KB limit, 8.8 + 0.3 + 3 + 7.5 = about 19.6 KB, which leaves about 0.9 KB under the 20 KB limit. That margin is thin: any later growth of the site stylesheet must be weighed against it | Automatic: `verify:built` `css-size` (unchanged check) and BR5.1's link check (fatal). The 3 KB component budget is checked by a built-page test that sums the CSS files the U6 components add, compared with a page without a slot |
| NFR1.11 | The diagram markup keeps every page inside U5's HTML budget, with an early warning on Work | U5's limits are unchanged: every page's HTML at most 60 KB gzip-compressed and each page's total at most 200 KB. With today's export, U6's markup (its figures, controls, counter, numbers, legend and "Every loop" list) adds at most 15 KB gzip on Home and at most 20 KB gzip on Work, so Work stays at or under about 56 KB of its 60 KB. **Cap-case estimate (review fix R-03):** at 35 rings and 150 beats, scaling the live graph and its list by ring count, U6's markup on Work is about 22 KB gzip, so Work is about 57.6 KB with today's non-diagram content, about 2.4 KB under the limit, and less as the rest of Work grows with the record. **Early warning:** when Work's gzipped HTML passes 56 KB (57,344 bytes), `verify:built` prints one non-fatal line, "diagrams: work is N KB of 60 KB gzip"; that warning is the trigger for NFR Design's markup measures (shared `<symbol>` with `<use>` for repeated ring parts, fewer duplicated `data-*` attributes), before the fatal limit is reached | Automatic: `verify:built` `html-size` and `page-total` (fatal, unchanged checks; the summary line prints each page's size) and the new 56 KB warning on Work (a test feeds a page over 57,344 bytes gzip and asserts the warning and a pass). The per-Unit addition is read from the summary line against the baseline above at Build and Test |
| NFR1.12 | The animation asks only for compositor work | Every `@keyframes` block in `loops-replay.css` sets only `transform` and `opacity`. No `filter`, `offset-path`, `stroke-dashoffset`, colour, size or position property is animated. The control-room glow (`--cr-glow`) is a static, pre-drawn copy of the lit part; only its `opacity` animates. No `animation` is set outside the replay file (NFR3.5) | Automatic: a unit test of `replayCss`, and the same check on the built file, read each `@keyframes` block with the block reader that `scripts/verify/css.ts` gains (TS-U6-4: it returns each `@media` and `@keyframes` block with its name and body, by counting brace depth; `cssRules` flattens nesting and cannot say which block a declaration is in, review fix R-01) and fail on any property other than `transform` and `opacity` |
| NFR1.13 | The page DOM stays light enough to lay out on a phone | With today's export, U6's markup (as in NFR1.11) adds at most 1,400 elements on Home and at most 2,000 elements on Work, counting both viewBoxes. At the cap case (35 rings, 150 beats) the limits are at most 2,200 elements added on Home (the hero) and at most 3,000 on Work, which holds the full live graph (about the hero's 2,200 with the list open) plus the agent graph and the loop chart (review fix R-03: the cap-case hero no longer exceeds Work's limit, because Work has its own cap-case limit) | Automatic: a built-page test counts the elements inside U6's figures, controls, counter, numbers, legend and list on Home and Work and fails over today's limits, naming the page and the count. The cap-case limits are checked by a unit test that counts the parts the layout functions return for a 35-ring model, for the hero and for Work's three diagrams together |

### NFR2: accessibility score

| ID | Requirement | Pass condition | How checked |
|---|---|---|---|
| NFR2.9 | Home and Work pass Lighthouse's accessibility audit with the diagrams in place | In the same mobile runs as NFR1.7, Home and Work each score at least 95 for accessibility, with no failing audit in "color-contrast", "label", "aria-hidden-focus", "image-alt", "svg-img-alt" or "duplicate-id-aria". The detailed accessibility rules are in `security-requirements.md` (NFR2.6 to NFR2.8, NFR2.10) | By hand, with NFR1.7's runs; the score and any failing audit go in Build and Test's results |

### NFR3: motion timing

| ID | Requirement | Pass condition | How checked |
|---|---|---|---|
| NFR3.2 | The replay is short, paced and finite | The replay starts 0.8 s after the page draws. Each beat lasts between 0.4 s and 0.8 s, in steps of 0.05 s (beat = min(0.8, 60 / beats) rounded down, floored at 0.4). The beats together last at most 60 s, counted from the first beat; when the floor would pass 60 s, only the most recent 150 beats play and earlier rings start lit (BR2.2). The replay plays once and rests lit. LoopLegend's 8 s sequence plays twice (16 s) and rests. No `animation-iteration-count: infinite` anywhere | Automatic: unit tests of `replayTimeline` at 77 beats (0.75 s, 57.75 s), 83 beats (0.70 s), 150 beats (0.40 s, 60 s) and 151 beats (window of 150, earlier rings `startLit`); a unit test of `replayCss` fails on `infinite` and on any iteration count above 2; the same checks run on the built file in the stylesheet test |

### NFR10: the check command

| ID | Requirement | Pass condition | How checked |
|---|---|---|---|
| NFR10.33 | Drawing the diagrams keeps the build fast | The diagrams and the replay stylesheet add at most 5 s to `astro build` with today's export. U5's targets are unchanged: `astro build` under 60 s and `bun run check` under 3 minutes in Actions (NFR10.13). The ring model and `replayTimeline` run once per build for the stylesheet and once per live graph, never once per ring | Local measurement on one machine (review fix R-06): the median of three `astro build` runs, using the build time Astro prints, on the commit before U6 and on U6's Bolt, with the same export; the difference must be at most 5 s and goes in Build and Test's results. The Actions job time is kept only as a sanity check against the 60 s and 3 min limits, not for the 5 s target |

## Budget summary

| Item | Limit | Warn | Enforced by |
|---|---|---|---|
| `loops-replay.css` | 7.5 KB uncompressed | 6.5 KB (generator warning) | `verify:built` (fatal) and `replayCss` unit test |
| Linked CSS per page | 20 KB uncompressed (U5, unchanged); worst case on Home and Work about 19.6 KB | none | `verify:built` `css-size` |
| U6 component CSS | 3 KB in total | none | built-page test |
| HTML per page, gzip | 60 KB (U5, unchanged) | Work at 56 KB (non-fatal line) | `verify:built` `html-size` and the Work warning |
| U6 markup added, gzip, today's export | Home 15 KB, Work 20 KB | none | summary line, read at Build and Test |
| U6 elements added, today's export | Home 1,400, Work 2,000 | none | built-page test |
| U6 elements added, cap case | Home 2,200, Work 3,000 | none | layout unit test |
| JavaScript | 0 bytes (U5, unchanged) | none | `verify:built` `no-js` |
| Animated properties | `transform`, `opacity` only | none | `replayCss` unit test |
| Replay | start 0.8 s, beat 0.4 to 0.8 s, at most 60 s, once | none | `replayTimeline` and `replayCss` tests |
| Lighthouse mobile, Home and Work | performance at least 90, accessibility at least 95 | none | by hand on the preview |
| LCP / CLS / TBT, Home and Work | 2.5 s / 0.1 / 200 ms, no U6 element shifting | none | by hand, same runs |
| `astro build` added by U6 | 5 s | none | local before/after, median of three |

## Not set here

- Caching of `/styles/loops-replay.css`. Its path has no content hash, so it must not get the `immutable` header that `/_astro/` files get; `vercel.json` already limits that header to `/_astro/`, so nothing changes. Infrastructure Design confirms the host's default revalidation.
- Which browser tool runs Lighthouse and the width check (Build and Test, per the team's Testing Posture).
- The exact markup form that keeps NFR1.11 and NFR1.13 (shared symbols, the phone viewBox drawn from the same parts): NFR Design.

## Sources

- `functional-spec.md` W3, W5 step 4 (the size table: about 4.3 KB today, about 6.8 KB at the cap; its per-page sums are corrected here, review fix R-02), W7, "Screen and page states", review fixes R-08, R-10 and R-11.
- `rules.md` BR2.2 (beat and 60 s), BR2.3 (once, no infinite), BR5.1 (7.5 KB, 6.5 KB warning, Home and Work only), BR5.4.
- `requirements.md` NFR1 (Lighthouse mobile at least 90), NFR2, NFR3 (pause for motion over 5 s), NFR10, and the 2026-12-20 note (no script).
- U5 `performance-requirements.md`: NFR1.1 to NFR1.6 (60 KB HTML gzip, 20 KB CSS, 200 KB total, 0 bytes of JavaScript), NFR10.13 (60 s build, 3 min check).
- `design-system-mapping.md` "Performance budget" and control-room tokens (`--cr-glow` as a drop-shadow on active nodes); `interaction-spec.md` "Motion with transform and opacity only (M2, M3)".
- Code: `scripts/verify/budgets.ts` (`HTML_GZIP_LIMIT`, `CSS_LIMIT`, `PAGE_TOTAL_LIMIT`, `noJsProblems`), `scripts/verify/report.ts` (`pageCssBytes` sums every linked stylesheet, so a link in the body counts), `scripts/verify/css.ts` (`cssRules`), `vercel.json` (`immutable` only on `/_astro/`).
- Measured: `dist/index.html` 1,645 bytes gzip, 99 elements; `dist/work/index.html` 35,562 bytes gzip, 4,453 elements; `dist/_astro/BaseLayout.DIibiC_S.css` 8,840 bytes (local build, 2026-12-20).
- Memory: `team.md` Testing Posture (test-after, 80% line floor, one check command) and Deployment (Vercel preview as staging).

## Assumptions & Open Questions

- [assumption] Work's margin under its 60 KB HTML limit is about 4 KB once U6 lands and about 2.4 KB at the cap case, and the record still grows until launch. The 56 KB warning (NFR1.11) starts NFR Design's markup measures early (shared symbols, fewer duplicated `data-*` attributes); raising Work's limit is Oskari's call and is not assumed here.
- [assumption] Lighthouse treats the hero's SVG shapes as non-candidates for Largest Contentful Paint, so the h1 stays the LCP element on Home; Build and Test's runs confirm it.
