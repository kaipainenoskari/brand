# Environment inventory

Builds on: `operation/deployment-pipeline/cd-config.md`, `operation/deployment-pipeline/deployment-strategy.md`, U1's `infrastructure-design/infrastructure-specification.md`, U7's `functional-design/functional-spec.md`, and the answers in `environment-provisioning-questions.md`. Set up on 2026-12-28.

## Environments

| Environment | Address | Built from | Who can open it today |
|---|---|---|---|
| Local | `bun run preview` | Oskari's working folder | Oskari |
| Preview (staging) | one address per branch, made by Vercel | any branch except `main` | people signed in to Oskari's Vercel account |
| Production | `oskarikaipainen.dev`, `personal-site-wine-mu.vercel.app` and `personal-site-oskaris-projects.vercel.app` | `main` | nobody yet: nothing is published |

## Vercel project

| Item | Value |
|---|---|
| Project | `personal-site`, in "Oskari's projects" (free Hobby plan) |
| Repository | `kaipainenoskari/brand`, production branch `main` |
| Build settings | framework Astro, install `bun install --frozen-lockfile`, build `bun run check`, output `dist`. The same as `vercel.json` |
| Node | 24.x, as in `package.json` |
| Login protection | on for all deployments, the production address included, until launch |
| Environment variables | none |
| Web Analytics, comment toolbar | off |

The older projects `portfolio` (live at `oskari-kaipainen.vercel.app`) and `kesko-ats-demo` were not touched.

## Domain

| Item | Value |
|---|---|
| Domain | `oskarikaipainen.dev`, bought by Oskari at Vercel |
| Paid until | 2027-12-28, renews automatically at 13.00 a year |
| DNS | Vercel's name servers, no conflicts |
| Attached to | `personal-site`, production |
| `www.oskarikaipainen.dev` | not set up |

## GitHub

| Item | Value |
|---|---|
| `kaipainenoskari/brand` | public. Secret scanning, push protection and Dependabot alerts on. `main` cannot be force-pushed or deleted |
| `profile` Environment | exists, limited to the branch `main`, holds no secret |
| Repository secrets | none |
| Vercel's access | through the Vercel GitHub App, which Oskari installed |

## Secrets

| Secret | Where | Status |
|---|---|---|
| `PROFILE_TOKEN` | the `profile` Environment only | not created. Oskari makes it at the first publish, valid for 90 days |

Nothing else needs a secret. No value is stored in this repository.

## Cost

The domain, 9.99 in the first year and 13.00 after. Everything else is on free plans.

## Undoing the setup

| Item | How |
|---|---|
| Vercel project | delete `personal-site` in its settings. This also deletes its deployments and frees the domain for another project |
| Domain | turn off auto-renew. The name then lapses on 2027-12-28 |
| `profile` Environment | delete it in the repository's Environment settings |
| Vercel's access to GitHub | remove `brand` from the Vercel app's repository access on GitHub |
