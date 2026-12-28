# CD configuration

Builds on: `construction/ci-pipeline/ci-config.md`, `construction/ci-pipeline/quality-gates.md`, U1's `infrastructure-design/infrastructure-specification.md`, the `infrastructure-design/cicd-pipeline.md` of U1, U5, U7 and U9, team practices, and the answers in `deployment-pipeline-questions.md`.

**Result: no new file or service.** Vercel's own Git connection is the delivery pipeline, and `vercel.json` already configures it. What is missing is the Vercel project itself, which Environment Provisioning sets up.

## The pipeline

| Trigger | GitHub Actions | Vercel | Result |
|---|---|---|---|
| Push to any branch except `main` | `check.yml` | installs, runs `bun run check`, builds a preview | a preview link, for people signed in to Oskari's Vercel account |
| Push to `main` | `check.yml` | the same, as a production build | the live site changes if the build passes |
| Started by hand on `main` | `profile.yml` | nothing | the GitHub profile is published |

GitHub Actions and Vercel run the check separately, and Vercel does not wait for GitHub. The live site is safe because Vercel's own build runs the same check. A failed build publishes nothing.

## Settings in `vercel.json`

| Setting | Value |
|---|---|
| Framework | `astro` |
| Install | `bun install --frozen-lockfile` |
| Build | `bun run check` |
| Output | `dist` |
| Headers | security headers on every page, and a one-year cache on `/_astro/` files, whose names change with their content |

## Settings the Vercel project needs

For Environment Provisioning to set and read back:

| Setting | Value | Why |
|---|---|---|
| Project | a new one, linked to `kaipainenoskari/brand` | the two existing projects, `portfolio` and `kesko-ats-demo`, are not touched |
| Production branch | `main` | team practice |
| Access before launch | Vercel login required for **All Deployments**, the production address included. Free on this plan | keeps drafts off the public site if something is published early |
| Access from launch on | Standard Protection: previews need the login, the live site is public | Q2 A |
| Node version | the major version in `engines.node` | same tools everywhere |
| Environment variables | none. `NODE_ENV` must not be set | the build needs no secret, and it needs the development packages |
| Web analytics and other add-ons | off | the site has no script and no tracking |

**The first deployment is always production.** Vercel's documentation says this holds even when it comes from another branch, and that a failed first deployment counts too. So the project must be linked, and must have made its first deployment from `main`, **before** the release branch is pushed. `main` holds only the AI-DLC shell and the design brief, which are already public on GitHub. That first deployment either fails or shows those files, and both are harmless. If the release branch went first, the drafts would go to the production address.

## Feature flags

None. The site is static pages without a server, and a change is released by publishing it. Unfinished writing is marked `draft` in its own file. That asks search engines not to list the page, but it does not hide the page.

## Security implications

- **No deploy secret exists.** Vercel reads the repository through its GitHub connection, so no Vercel token is stored in GitHub. Give that connection access to this repository only.
- **The preview login hides the preview, not the content.** The repository is public, so anyone can read a pushed branch on GitHub, drafts included.
- **Whoever can push to `main` can publish.** That is Oskari alone. Two-factor login on both accounts protects it.
