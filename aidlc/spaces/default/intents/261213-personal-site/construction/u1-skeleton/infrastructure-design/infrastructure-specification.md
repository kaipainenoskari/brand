# Infrastructure specification: u1-skeleton

Builds on: `construction/u1-skeleton/nfr-design/security-design.md`, `performance-design.md`, `logical-components.md`, `construction/u1-skeleton/functional-design/functional-spec.md`, `inception/domain-design/components.md`, answers in `infrastructure-design-questions.md` (Q1-Q3 all A), team practices (Deployment).

The site is a static build. Vercel's free tier hosts it, GitHub hosts the code and runs the check, and nothing runs on a server when a reader visits. Infrastructure is configured in two committed files, `vercel.json` and `.github/workflows/check.yml`, plus a few one-time settings in the Vercel and GitHub web consoles, listed below.

## Deployment

| Facet | Choice | Rationale |
|---|---|---|
| Compute model | None at runtime: prebuilt static files served from Vercel's CDN | Static Astro output; no server code (design brief) |
| Build compute | Vercel's build machine runs `bun run check`, which ends in `astro build`; GitHub Actions runs the same command on every push | A failing check never goes live (security-design) |
| Networking | Public HTTPS only, served by Vercel; no inbound ports, no outbound calls from the page | Static site, no scripts in U1 (U6 later allows one self-hosted script, see the revision 2 re-check), no third parties (NFR6) |
| Storage | None at runtime. Data files (`src/data/brand.yaml`, `src/data/receipts.json`) live in git and are baked into the build | ADR-002, ADR-006 |
| Environments | Production: `main`, served on `<project>.vercel.app` until the domain is set up in Operation. Preview: every other branch gets its own preview address (team practice: previews are staging). Local: `bun run preview` | Q1 A |
| Infrastructure as code | `vercel.json` (install, build, output, headers) and `.github/workflows/check.yml`, both committed. The project link and repo settings are one-time console steps, listed below | Small surface; no Terraform needed for one static project |
| Sizing | Vercel Hobby (free) defaults; GitHub Actions standard Linux runner | NFR9 cost |

## Infrastructure services

| Service | Role | Configuration | Notes |
|---|---|---|---|
| Vercel project | cdn / hosting | Framework preset: Astro; `installCommand: bun install --frozen-lockfile`; `buildCommand: bun run check`; `outputDirectory: dist`; production branch `main`; Node major from `engines.node` | Created and linked to the GitHub repository by Oskari in Vercel's console (one time). Needs the repository to be public or Vercel's GitHub app to be granted access |
| Vercel headers | security | In `vercel.json` `headers` for `/(.*)`: see the headers table below | Q2 A |
| Vercel DNS / domain | dns | Not in this Unit: the `*.vercel.app` address only | Domain and registrar are chosen in Operation |
| GitHub repository | source / ci | Public (functional-design Q5 A); secret scanning, push protection and Dependabot security alerts on (NFR5.6) | Console settings by Oskari at the skeleton checkpoint |
| GitHub Actions | ci | `.github/workflows/check.yml` (`cicd-pipeline.md`) | No secrets |

### Response headers (Q2 A)

| Header | Value | Why |
|---|---|---|
| `Content-Security-Policy` | `default-src 'self'; script-src 'none'; style-src 'self'; img-src 'self'; font-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'; upgrade-insecure-requests` | Only the site's own files load and no script runs. Astro inlines small stylesheets by default, which this policy would block on the live site only (local preview ignores `vercel.json` headers). So `astro.config.ts` sets `build.inlineStylesheets: 'never'`, and the built-page check fails on any `<style>` element, `style=` attribute or `<script>` in `dist/` |
| `X-Content-Type-Options` | `nosniff` | No MIME sniffing |
| `Referrer-Policy` | `strict-origin-when-cross-origin` | Sends only the site's origin to the GitHub record link |
| `Permissions-Policy` | `camera=(), microphone=(), geolocation=(), interest-cohort=()` | Browser features off |
| `X-Frame-Options` | `DENY` | No framing, for older browsers |

`Strict-Transport-Security` is set by Vercel on its own addresses. It is reviewed again when the own domain is added in Operation.

## Shared infrastructure

One Vercel project and one workflow serve every Unit. Later Units add pages and scripts but do not change these files, except U6, which amends `vercel.json` (script-src) and `scripts/verify-built.ts` for the graph script, and U7 (Unit 6 before revision 2), which adds a separate manual workflow with its own secret.

| Shared Resource | Owner Unit | Consumer Units | Access Boundary |
|---|---|---|---|
| `vercel.json` | U1 | U2-U8 (their output is built by it) | Changed only in a commit that passes the check |
| `.github/workflows/check.yml` | U1 | U2-U8 | Read-only permissions; no secrets |
| Vercel project | U1 | All | Oskari's Vercel account |

## One-time console steps (skeleton checkpoint)

1. GitHub, first: run the NFR5.9 search, then make the repository public and turn on secret scanning, push protection and Dependabot alerts. This must come before the demo, or the receipt link returns 404.
2. Vercel: import `kaipainenoskari/brand` as a new project and keep the Astro preset. Check that the settings match `vercel.json` (the file wins). Make sure `NODE_ENV` is not set to `production` for the build, so dev dependencies (type checker, linter, Vitest) install. Under Deployment Protection, turn off Vercel Authentication for previews if Oskari wants preview links to open without signing in.
3. **First preview build is a gate:** read its build log and confirm that the Bun version matches `packageManager` in `package.json`, that dev dependencies installed, and that `bun run check` ran and passed. If Bun is missing or a different version, pin it (`bunVersion` setting or an install step) before landing the skeleton.
4. Check that Vercel's and GitHub's failure emails are on for Oskari's account (`monitoring-design.md`).

## Revision 2 re-check (2026-12-17)

Nothing changes in U1 now. Two items are amended later by U6. Checked against requirements revisions 2 to 5, Domain Design revision 2 (ADR-010) and Units revision 2:
- **Content-Security-Policy:** U6 changes `script-src 'none'` to `script-src 'self'`, so that only the self-hosted `/scripts/loops.js` can run. No inline script and no other origin. It also amends the built-page check: on Home and Work only, allow the external `/scripts/loops.js` and the one inline `<script type="application/json">` data block the graph reads (data, never executed: JSON script blocks are not run, so `script-src` does not apply). The check allows `loops.js` as the only `.js` file in `dist/`, and keeps refusing any executable inline script, any other script and any script on other pages.
- **Styles stay as they are** (`style-src 'self'`, no `<style>` element, no `style=` attribute). This constrains U6: the replay's keyframes go in a generated external stylesheet, SVG positions are set with attributes rather than `style=`, and the script changes classes and attributes. Setting a style property from script (for example the hover card's position through `element.style`) is allowed by `style-src 'self'`, because the policy blocks only style attributes in the HTML and inline `<style>` elements. The built-page check, which reads the built HTML, still refuses `style=` attributes. U6's design states which of these it uses.
- **Hosting, the workflow and the secrets stance** hold unchanged. Revision 2 adds no secret and no network call.
- "U2-U8" in the ownership table is now U2-U9 (crosswalk in unit-of-work.md).
