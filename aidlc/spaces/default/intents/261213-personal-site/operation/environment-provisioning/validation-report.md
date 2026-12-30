# Validation report

Builds on: `environment-inventory.md`, `operation/deployment-pipeline/cd-config.md`, and U1's `infrastructure-design/infrastructure-specification.md`. Checked on 2026-12-28, by reading each setting back and by opening the addresses signed out.

**Verdict: the environment is ready for the release branch.** Three things can only be checked with a real build, and are listed below.

## Results

| Check | Result | Evidence |
|---|---|---|
| Project linked to the right repository and branch | pass | the first build cloned `kaipainenoskari/brand`, `main`, commit `fcd497b` |
| Build settings match `vercel.json` | pass | the build ran `bun install --frozen-lockfile` |
| Login set for all deployments | pass | the setting reads `all`. The deployment's own address sends a signed-out visitor to Vercel's login |
| The first production slot is used by `main`, not by drafts | pass | that deployment is marked production |
| Nothing is published | pass | the domain and the project address answer 404 |
| Domain resolves to Vercel with a valid certificate | pass | HTTPS answers without a certificate error, and Vercel reports no DNS conflict |
| HTTP moves to HTTPS | pass | status 308 to `https://oskarikaipainen.dev/`, with `Strict-Transport-Security` for two years |
| No environment variables | pass | the project's list is empty, so `NODE_ENV` is not set |
| Web Analytics off | pass | the project shows it was never enabled |
| `profile` Environment limited to `main`, without a secret | pass | read back from GitHub: one branch rule, `main`; 0 secrets |

## The first deployment failed on purpose

`main` on GitHub holds no site code yet, so the build stopped with "Bun could not find a package.json file". Vercel counts a failed first deployment as the first one, so the release branch will now be built as a preview. Vercel may have sent Oskari an email about it, and the commit on GitHub shows a failed Vercel status. Both are expected.

## Not checked yet

| What | When |
|---|---|
| The login on `oskarikaipainen.dev` itself. It answers 404 because nothing is live, so the login page has not been seen there | after the first production build, before the site is opened |
| Bun's version on Vercel matches `package.json` (1.4.5), and the full check passes on Vercel's machine (2 cores, 8 GB) | the first preview build |
| The response headers in `vercel.json` | the first preview build |

## Targets

| Target | Status |
|---|---|
| NFR6.8, no analytics, cookies or stored state | Web Analytics is confirmed off. The tool does not report Speed Insights, so Oskari looks at that one toggle in the project |
| NFR5.12, the token lives only in the `profile` Environment, on `main` only | the Environment is confirmed. The token and the refused run from another branch are checked at the first publish |
| NFR5.11, the token's narrow access | open until Oskari creates it |

## Security review of the changes

- **Vercel can read `brand` and set commit statuses through its GitHub App.** The repository is public, so this exposes no code. The app's access to other repositories was not visible from here.
- **The domain points at a project behind a login**, so nothing can appear on it by accident before launch.
- **No existing protection was lowered.** Opening the site to everyone is a separate step that Oskari decides.
- **`.dev` addresses work only over HTTPS** in browsers, which fits the site.
