Builds on: `construction/u6-diagrams/nfr-design/performance-design.md` ("Budgets and their checks", "Size and the fallback", "If the warning fires", "Lighthouse runs", "Build time", "Layout shift", and the assumptions on `--d` and the body-linked stylesheet), `security-design.md` ("Built-page checks added by U6", "Untraceable numbers are not drawn", "Accessibility", "Threats"), `logical-components.md` ("Failure behaviour", "Endpoint", and both "Review fixes" sections, which override earlier text), `functional-design/functional-spec.md` ("Screen and page states", the assumption on restarting animations), `infrastructure-specification.md` (this folder), U5's `infrastructure-design/monitoring-design.md` (format, alerts, release smoke check), `scripts/verify-built.ts` (`notify` prints with `console.warn`), and team.md Deployment.

# Monitoring design: u6-diagrams

U6 adds no script, so nothing can be measured while a reader visits, just as in U5. Problems show up in the same three places:

1. **The check output on every push:** on Oskari's computer, in the GitHub Actions log and in the Vercel build log. All three run the same `bun run check`.
2. **By-hand checks on the preview** at Build and Test, in Chrome, Safari and Firefox, and again before launch.
3. **The release smoke check** after each production publish. U6 adds four items to it.

U6 adds no analytics, uptime service, log drain or dashboard.

## Metrics and KPIs

Build and check signals U6 adds. Each one is printed by every `bun run check`:

| Metric | Source | Threshold | Why it matters |
|---|---|---|---|
| U6 `verify:built` problems | `diagramProblems` lines `<page>: <check>: <message>` (`svg-ref`, `diagram-shape`, `diagram-pairs`, `diagram-controls`, `lit-default`, `replay-link`, `replay-size`, `replay-classes`, `replay-css`, `diagram-elements`, `privacy-css`, `slots-filled`) and the narrowed `css-motion` | any line fails the check, after every problem is listed | CSP-safe drawing, honest numbers, motion only in its one block, page budgets (NFR10.15, NFR10.37) |
| Replay stylesheet size | generator warning `diagrams: replay stylesheet is N KB of 7.5 KB`, printed by the endpoint during `build` | warns at 6,656 bytes; `replay-size` fails over 7,680 | About 4.3 KB today. Rings are the long-run growth, so the warning shows well before the limit (NFR1.9) |
| List highlights dropped | generator warning `diagrams: replay stylesheet would be N KB; list highlights left out` | warns only | The fallback has run. Rings still light, and the list keeps every value and link |
| Work HTML weight | `verify:built` `notify` line `diagrams: work is N KB of 60 KB gzip` | warns at 57,344 bytes gzip; U5's `html-size` fails over 60 KB | Work is the heaviest page. The three slimming steps in `performance-design.md` are the response; raising the limit is Oskari's call |
| Untraceable diagram numbers | the `astro:build:done` block, one `untraceable-number` line per page and source | warns only; U9 fails on it before launch | A number the record does not back is not drawn (FR2.3, NFR13.6) |
| Cut labels | `diagrams:` warning naming the label | warns only | A step or agent name over 22 characters was cut in the drawing; the list shows it in full (BR1.6) |
| Component CSS size | Vitest `tests/diagrams/component-css.test.ts` | over 3,072 bytes fails | The 3 KB budget, measured at source (NFR1.10) |
| Elements added | `diagram-elements` (today); `tests/diagrams/budgets.test.ts` (cap case) | Home 1,400 and Work 2,000 today; 2,200 and 3,000 at the cap | Layout and style cost on a phone (NFR1.13) |
| Linked CSS per page | U5's `css-size` | 20 KB | With the replay file at its limit, a page with a live graph has only about 0.4 to 0.6 KB left |
| `astro build` time | Astro's printed build time, read before and after U6 | U6 adds at most 5 s; build under 60 s | NFR10.33, NFR10.13 |
| Check job time | GitHub Actions job duration | under 3 min; hard timeout 10 min | NFR10.1 |
| Coverage | Vitest thresholds, with the new `src/lib/diagrams/**` line | under 80% fails | NFR10.36 |

Where the U6 warnings appear:

| Warning | Printed during | Prefix |
|---|---|---|
| replay size, highlights dropped, cut label | `build` (the endpoint and the view) | `diagrams:` |
| untraceable number | `build`, at `astro:build:done` | `untraceable-number` |
| Work weight | `verify:built`, through `notify` | `diagrams:` |

## Alerts

U6 adds no new alert route. Its failures travel the routes U5 set up:

| Alert | Condition | Severity | Routes to |
|---|---|---|---|
| Check failed on push | any U6 check or test fails, so `bun run check` exits 1 in Actions | blocks the release | GitHub's failed-workflow email to Oskari |
| Production build failed | the same failure on Vercel | blocks the release; the previous version stays live | Vercel's deployment-failure notification to Oskari |
| Smoke check failed | any U6 item in the smoke check below fails | P1 for the site: roll back first | Oskari, by hand; rollback per `cicd-pipeline.md` |
| A U6 warning in the build log | any `diagrams:` or `untraceable-number` line | none now; U9 fails on untraceable numbers before launch | Read in the check output |
| Lighthouse or browser check below target | a by-hand result under its SLO below | blocks approval of Build and Test | Oskari, in Build and Test's results |

A warning never pages anyone. When a warning becomes the normal state (for example the replay size warning on every build), that is the signal to act on the fallback steps in `performance-design.md`, not to raise a limit.

## SLIs and SLOs

These are design targets checked by hand. They are not live service objectives, because the site has nothing that could measure them continuously. Availability and latency objectives for the live domain are set in the Operation phase.

| SLI | SLO target | Measurement window |
|---|---|---|
| Lighthouse mobile performance on Home, Work, the Loops guide and the Agent graphs guide | at least 90, median of 3 runs (NFR1.7, U5 NFR1.1) | on the U6 preview at Build and Test; again before launch |
| LCP, CLS and TBT, same runs | at most 2.5 s, 0.1 and 200 ms (NFR1.8) | same runs |
| Lighthouse accessibility, same pages | at least 95, with `color-contrast`, `label`, `aria-hidden-focus`, `image-alt`, `svg-img-alt` and `duplicate-id-aria` noted if they fail (NFR2.9) | same runs |
| Replay behaviour in Chrome, Safari and Firefox | every item in "Browser checks" passes (NFR3.2 to NFR3.4). Exception: if no Apple device is available, Safari is recorded as "not checked" with that reason. Chrome and Firefox must still pass, and the Safari fallbacks in "Browser checks" stay the plan | on the U6 preview at Build and Test; Safari on the preview or on the production URL after release |
| By-hand accessibility items | A5, A6, A10, A14 (reduced motion on and off), A15 and A16 pass on Home, Work and both guides, in light and dark mode (NFR2.10) | Build and Test; again when a diagram's layout changes |
| Width check | no sideways scroll at 375 px and 1280 px on Home, Work and both guides (U5 NFR4.1, NFR4.3) | Build and Test |
| Replay file headers | `curl -I` on `/styles/loops-replay.css`: 200, `text/css`, CSP present, no `immutable`, no long `max-age` | once, on the U6 preview |
| Build time added by U6 | at most 5 s, the difference of the medians of 3 local `astro build` runs before and after U6 (NFR10.33) | Build and Test |
| Replay file size | the measured sizes for today's export, the cap case and 60 rings, printed by `replay-css.test.ts` | recorded in Build and Test's results |

The Lighthouse runs use Chrome's Lighthouse panel in a fresh incognito window: mobile, default throttling, normal motion. If deployment protection blocks a tool on the preview, DevTools Lighthouse against `astro preview` is the fallback (U5).

## Browser checks (Chrome, Safari, Firefox)

These cover the assumptions that only a real browser can confirm. Each is done on the U6 preview with normal motion, and the reduced-motion items with the system setting on:

| Item | Expected | If it fails |
|---|---|---|
| The replay on Home | Dim at first, plays once after 0.8 s, rests lit, at most 60.8 s | A Code Generation bug: fix before merge |
| Pause | Stops every part, the legend included; unchecking resumes | Same |
| Replay | Restarts from the beginning; unchecking restarts again | The functional spec's assumption fails in that browser: Replay is hidden there and nothing else is lost |
| A `startLit` ring | Shows lit, with no animation | The kind rules gain `var(--d,0s)`, and parts with no beat get no `k-*` class (`performance-design.md`) |
| Loading Home with a cold cache | No lit-then-dim flash before the replay starts | The replay link moves to a `head` slot in BaseLayout (`performance-design.md`, "Layout shift") |
| LoopLegend | Plays twice in order, then rests labelled | A Code Generation bug |
| Hover or focus on an "Every loop" item | Its ring glows; without `:has()`, nothing else is lost | Acceptable: the highlight is an enhancement |
| Reduced motion on | Everything still and lit; Pause and Replay absent from the page and the tab order; the legend still | A Code Generation bug: fix before merge |

Oskari's computer runs Windows, so Safari is checked on an iPhone (iOS Safari uses the same WebKit engine as Safari on a Mac), against the preview link. If Vercel's deployment protection is on for previews, the iPhone needs a Vercel login to open the preview. If that is not practical, Safari is checked on the production URL right after the U6 release, together with the smoke check. Any failure there is handled like a smoke-check failure: roll back first. If no Apple device is at hand, Safari is recorded as not checked, which is the SLO exception in "SLIs and SLOs", and the fallbacks in the table above stay the plan.

## Release smoke check

U5's four steps stay (homepage loads, every menu page opens, each homepage claim shows its receipt with a working record link, an unknown address shows Page not found). U6 adds four, which take a minute or two:

5. **Home's live graph** shows its rings lit, with the six numbers beside it. With normal motion, Pause and Replay are visible and Replay restarts the animation.
6. **The replay file loads.** `/styles/loops-replay.css` opens on the live address as CSS, not as the Page not found page.
7. **Work** shows the agent graph, the loop chart and the full live graph. One link in its "Every loop" list opens its review file on GitHub.
8. **A guide with a diagram** (the Loops guide) shows its general diagram.

If a step fails, roll back first and investigate after (`cicd-pipeline.md`, "Rollback").

## Logs and tracing

- **Logs.** The only logs are the build logs: the Actions job log and the Vercel build log for each deployment. Every U6 warning and failure appears in both, and on Oskari's computer, because all three run the same `bun run check`.
- **Tracing.** None. There is no request path to trace.
- **Dashboards.** None. The Actions run list and the Vercel deployments list are the overview, as in U5.

## Deliberately not monitored

| Not monitored | Why |
|---|---|
| Whether readers watch, pause or replay the animation | It needs a script, which the CSP and U5 NFR6.8 forbid |
| Real-user frame rate or animation performance | Same; the design animates only `transform` and `opacity` instead (NFR1.12) |
| Requests for `/styles/loops-replay.css` | A static file on the CDN; the smoke check confirms it is served |
| Lighthouse or a headless browser in CI | It adds minutes, and scores vary by runner (U5) |
| A CI assertion on build time | It would fail on a slow runner for reasons unrelated to the code. The time is read from the log |
| Visual regression screenshots | Oskari judges the look on the preview (functional spec decision 8); a screenshot tool would be a new dependency |

## Sources

- `nfr-design/performance-design.md`: budgets table, replay size table and fallback order, the Work warning and its three steps, "Component stylesheet", "Element counts", "Layout shift" (body link, reserved corner), "Lighthouse runs", "Build time", and its assumptions on `--d` and the body-linked stylesheet.
- `nfr-design/security-design.md`: the U6 check table, "Untraceable numbers are not drawn", the accessibility table (A-items, reduced motion), threats (Replay restart risk).
- `nfr-design/logical-components.md`: "Failure behaviour", "Endpoint" (`console.warn('diagrams: …')`), "Test configuration", review fixes R-02 and R-06 (iteration 1) and R-02 (iteration 2).
- `functional-design/functional-spec.md`: decision 8 (look judged by Oskari), "Screen and page states", the assumption on restarting animations in three browsers.
- `infrastructure-specification.md` (this folder): the replay file's headers and the `curl -I` probe.
- U5 `infrastructure-design/monitoring-design.md`: alert routes, the SLO table form, the smoke check steps 1 to 4, "Deliberately not monitored".
- Code: `scripts/verify-built.ts` (`notify` prints with `console.warn`; `ci` is true on Actions and Vercel).
- Memory: `team.md` Deployment (smoke check, previews as staging, rollback first) and Testing Posture (one check command).

## Assumptions & Open Questions

- [assumption] Oskari can check Safari on an iPhone against the preview link. If not, Safari is recorded as not checked, and the fallbacks in "Browser checks" apply if a Safari reader reports a problem.
- [assumption] GitHub's failed-workflow email and Vercel's deployment-failure notification are on for Oskari's accounts, as U5 assumed. Build and Test confirms this once, and U6 changes neither.
