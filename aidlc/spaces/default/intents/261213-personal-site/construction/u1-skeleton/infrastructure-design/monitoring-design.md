# Monitoring design: u1-skeleton

Builds on: `infrastructure-specification.md` (this folder), `construction/u1-skeleton/nfr-design/performance-design.md`, `security-design.md`, answer Q3 A in `infrastructure-design-questions.md`, NFR6 (no tracking).

The site has no runtime to watch: it is static files on Vercel's CDN, with no analytics, cookies or uptime service (Q3 A, NFR6). Monitoring therefore means knowing when a build or check fails, and that comes from the two services' own emails.

## Metrics & KPIs

| Metric | Source | Threshold | Why it matters |
|---|---|---|---|
| Check result per push | GitHub Actions run status | Any failure | A failing check means `main` or a branch is broken |
| Check duration | GitHub Actions run time | ≥ 3 minutes on a run (NFR10.1) | The check stays quick enough to run on every push |
| Production deploy result | Vercel deployment status | Any failure | The live site stays on the previous version until fixed |
| Coverage | Vitest output in the check | < 80% lines fails (NFR10.4) | The coverage floor |

## Alerts

| Alert | Condition | Severity | Routes to |
|---|---|---|---|
| Check failed | GitHub Actions run fails on any branch | Medium (High on `main`) | GitHub email to Oskari |
| Deploy failed | Vercel build fails | High for production, Low for a preview | Vercel email to Oskari |
| Leaked secret | Secret scanning finds a token, or push protection blocks a push | High | GitHub email, plus a block at push time (NFR5.6) |
| Vulnerable dependency | Dependabot security alert | Medium | GitHub email |

There is no paging and no on-call: one person, one static site.

## SLIs / SLOs

| SLI | SLO target | Measurement window |
|---|---|---|
| Pushes to `main` whose check passes | 100%: a failure is fixed or reverted the same day (team practice) | Each push |
| Check duration in GitHub Actions | Under 3 minutes for each of the first three runs, then on any run Oskari notices | Each run |

Site availability is Vercel's: there is no own SLO for a free static host, and none is measured, because there is no uptime service (Q3 A).

## Logs & tracing

- Build logs: kept by GitHub Actions and Vercel with their default retention; no log shipping.
- The receipts command prints its count, source path, digest and run time to the terminal (NFR10.3).
- No request logs, tracing or dashboards: there is no server code, and the no-tracking rule (NFR6) rules out reader analytics.
