Builds on: `construction/u5-site-pages/nfr-design/performance-design.md` ("Budgets and their checks", "Page speed by hand", "Build and check time"), `security-design.md` ("Built-page scans", "Privacy"), `logical-components.md` ("Failure behaviour"), `nfr-requirements/performance-requirements.md` (NFR1.1, NFR1.2, NFR2.5, NFR4.1, NFR4.2, NFR10.13), `functional-design/functional-spec.md` (W1, W5), team.md "Deployment" (release smoke check), and U3's and U4's `infrastructure-design/cicd-pipeline.md` (where warnings show).

# Monitoring design: u5-site-pages

The site has no script, no server and no analytics, so nothing can be measured while a reader visits. Monitoring therefore happens in three places: the build and check output on every push, by-hand browser checks at Build and Test and after launch, and the smoke check after each release. Everything that would need a script or a third party is left out on purpose.

## Metrics and KPIs

Build-time signals, printed on every `bun run check`, in the terminal, the Actions log and the Vercel build log:

| Metric | Source | Threshold | Why it matters |
|---|---|---|---|
| `verify:built` problems | `verify:built` lines `<page>: <check>: <message>` | any line fails the check | Budgets, CSP-blocked content, accessibility, record links, the shown-numbers list (NFR10.15) |
| Page weight margin | `verify:built` summary line per page: HTML gzip, CSS, total | fail over 60 KB / 20 KB / 200 KB; watch `/work` when its HTML passes 45 KB | The margin shows before it runs out; `/work` is the known risk (performance design) |
| Writing issues | `writing:check` | fatal fails; drafts and AI-DLC terms warn | U4's gate, unchanged |
| Receipts staleness | build line `receipts: ... stale` | warns only | The export no longer matches the record; U9 fails on it before launch |
| Proof and shown-number warnings | `astro:build:done` block, `untraceable-number` and U3's codes | warn only | A number the record does not back is not drawn; U9 fails on it |
| Site warnings | `site:` lines (missing step line, empty Work section) | warn only | Missing hand-written text or data |
| Coverage | Vitest per-folder line thresholds | under 80% fails | NFR10.14 |
| `astro build` time | Astro's printed build time | under 60 s | NFR10.13 |
| Check job time | GitHub Actions job duration | under 3 min; the job's hard timeout is 10 min | NFR10.13 / NFR10.1 |

## Alerts

| Alert | Condition | Severity | Routes to |
|---|---|---|---|
| Check failed on push | `bun run check` exits 1 in Actions | blocks the release | GitHub's failed-workflow email to Oskari (default notification) |
| Production build failed | Vercel build (`bun run check`) fails | blocks the release; the previous version stays live | Vercel's deployment-failure notification to Oskari; Oskari confirms it is on at Build and Test |
| Smoke check failed | any step of the release smoke check below fails | P1 for the site: roll back first | Oskari, by hand; rollback per `cicd-pipeline.md` |
| Warnings in the build log | any `receipts:`, `site:` or proof warning | none now; fails at U9 before launch | Read in the check output |

A warning never pages anyone. It shows in the check output and becomes a failure only at the U9 launch check.

## SLIs and SLOs

The targets below are design targets checked by hand, not live service objectives. With no analytics, the site has nothing that could measure an SLI continuously. Availability and latency objectives for the live domain are set in the Operation phase, when the domain exists.

| SLI | SLO target | Measurement window |
|---|---|---|
| Lighthouse mobile performance, per page type | at least 90, median of 3 runs (NFR1.1) | at Build and Test on the U5 preview; again before launch |
| LCP / CLS / TBT, same runs | at most 2.5 s / 0.1 / 200 ms (NFR1.2) | same runs |
| Sideways scroll at 375 px and 1280 px | `scrollWidth === innerWidth` on every page type (NFR4.1) | same session |
| Header touch targets at 375 px | each of the four links at least 44 px tall (NFR4.2) | same session |
| By-hand accessibility items | A4, A5, A6, A10, A12, A14, A15, A16, A19, A20 keyboard part pass on every page type (NFR2.5) | Build and Test, and again when a page's layout changes |
| Release smoke check | every step passes | after each production release |

The by-hand tool order is PageSpeed Insights on the preview, or Chrome DevTools Lighthouse against `astro preview` if deployment protection blocks it. Results go in Build and Test's results file, one row per page and number.

## Release smoke check

After each production publish, from team.md. It takes a few minutes:

1. The homepage loads on the live address (`*.vercel.app` until the domain exists).
2. Every page in the main menu opens: Guides, Work, About, and the name link back to Home.
3. Each homepage claim shows its receipt, and the receipt link opens its record file on GitHub.
4. An address that does not exist shows the Page not found page.

If a step fails, roll back first and investigate after (`cicd-pipeline.md`, "Rollback").

## Logs and tracing

- **Logs.** The only logs are the build logs: the Actions job log (GitHub keeps it 90 days by default) and the Vercel build log for each deployment. Every warning and failure above appears in both, because both run the same `bun run check`.
- **Tracing.** None. There is no request path to trace.
- **Dashboards.** None. The Actions run list and the Vercel deployments list are the overview.

## Deliberately not monitored

| Not monitored | Why |
|---|---|
| Visitor analytics, Vercel Web Analytics, Speed Insights | They need a script, which the CSP and NFR6.8 forbid |
| Real-user performance (field data) | Same: it needs a script on the page |
| Client-side errors | There is no client-side code |
| Runtime and function logs | No functions run |
| Uptime pings | Vercel's static CDN is the only moving part. Whether to add an outside uptime check is decided with the domain in the Operation phase |
| Lighthouse in CI | Needs headless Chrome, adds minutes, and its scores vary by runner (performance design) |
| A CI assertion on build time | It would fail on a slow runner for reasons unrelated to the code; the time is read from the log |
