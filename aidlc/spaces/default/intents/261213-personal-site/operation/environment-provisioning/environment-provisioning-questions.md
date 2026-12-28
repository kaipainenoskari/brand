# Environment Provisioning questions

Builds on: `operation/deployment-pipeline/cd-config.md`, `operation/deployment-pipeline/deployment-strategy.md`, U1's `infrastructure-design/infrastructure-specification.md`, U7's `functional-design/functional-spec.md` ("Setting up the token"), and `aidlc/spaces/default/memory/team.md`.

## The stage's standard topics that do not apply

The site is static files on Vercel. There is no AWS account, private network, server, database or secret store, so there is nothing to ask about them. The one secret is the GitHub token for the profile. Oskari creates it at the first publish (decided in U7).

## What exists today (read on 2026-12-28, nothing changed)

- **Vercel:** the free Hobby account "Oskari's projects", with no domain. The older project `portfolio` is live at `oskari-kaipainen.vercel.app`, so the new site cannot use that address while `portfolio` holds it.
- **Vercel and GitHub:** the tool found no GitHub account connected to Vercel, so Oskari may have to connect it first.
- **GitHub:** `kaipainenoskari/brand` has no `profile` Environment yet.

## Q1. [Product] The site's own domain
A. `oskarikaipainen.com`: the full name on the best-known ending (recommended, if it is free)
B. `oskarikaipainen.dev`: signals software, and browsers always use HTTPS for `.dev`
C. No own domain for now: launch on a free `vercel.app` address and move later
X. Other (please specify), for example a domain Oskari already owns

[Answer]: X. "A or B or similar depending on price". Prices follow in Q5

## Q2. [Operations] Where the domain is registered. Oskari buys it, since it needs payment and contact details
A. At Vercel: the domain and the site are in one account, and the connection is set up automatically (recommended)
B. At another registrar: independent of Vercel, and Oskari adds the DNS records Vercel names
X. Other (please specify)

[Answer]: A (recommended)

## Q3. [Operations] Who creates the Vercel project
A. The assistant creates one new project, `personal-site`, linked to `kaipainenoskari/brand`, requires a Vercel login for the whole site, and only then deploys today's `main` (recommended)
B. Oskari creates it in Vercel's console from a step list
X. Other (please specify)

[Answer]: A (recommended)

## Q4. [Security] The `profile` Environment on GitHub, where the token will be stored later
A. The assistant creates it now, empty, and limits it to the `main` branch (recommended)
B. Oskari creates it together with the token at the first publish
X. Other (please specify)

[Answer]: A (recommended)

## Q5. [Product] Which domain, now that the prices are known
Read from Vercel on 2026-12-28, for one year each. All four are free to register.

| Domain | First year | Each year after |
|---|---|---|
| `oskarikaipainen.com` | 11.90 | 11.90 |
| `oskarikaipainen.dev` | 9.99 | 13.00 |
| `kaipainen.dev` | 9.99 | 13.00 |
| `oskarikaipainen.net` | 13.50 | 13.50 |

A. `oskarikaipainen.com`: the cheapest from the second year on (recommended)
B. `oskarikaipainen.dev`
X. Other (please specify)

[Answer]: B. Oskari bought `oskarikaipainen.dev` on 2026-12-28
