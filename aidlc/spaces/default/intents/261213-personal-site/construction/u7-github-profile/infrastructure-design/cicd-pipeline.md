Builds on: `construction/u7-github-profile/nfr-design/security-design.md` ("The token", "Where the token lives", "Masking and printed output", "The publish workflow", "Defence layers", "Accepted residual risks"), `nfr-design/logical-components.md` ("Workflow", "Package scripts", "Failure behaviour" and its "Review fixes", which override earlier text), `nfr-requirements/security-requirements.md` (NFR5.11 to NFR5.24, NFR6.11 to NFR6.14, NFR9.1, NFR10.17 to NFR10.23, NFR11.6 to NFR11.10, both decisions), `nfr-requirements/tech-stack-decisions.md` (TS-U7-5, TS-U7-7, TS-U7-8 and its "Review fixes"), `functional-design/functional-spec.md` (W3 to W5, "Setting up the token", "Messages", "Hand-offs" and both "Review fixes" sections), `functional-design/rules.md` (BR3.3, BR4.1 to BR4.7, BR6.5, BR7.3, BR7.4, BR8.1 to BR8.5), U5's `infrastructure-design/cicd-pipeline.md` (format), and the pipeline as it is: `.github/workflows/check.yml`, `package.json`, `vercel.json`, `.prettierignore`, `src/data/brand.yaml`, and `oven-sh/setup-bun`'s `action.yml` at the pinned SHA.

# CI/CD and publishing: u7-github-profile

U7 is a `library` Unit, so it owes this file and `traceability.json` only. It has no server, no AWS resource and no Vercel setting. Its delivery has two parts:

- **The check.** The profile render and its staleness check run inside the existing `bun run check`, so they run on every push in `check.yml`, on every Vercel build, and on Oskari's computer. They need no token and no network.
- **The publish.** A new workflow, `.github/workflows/profile.yml`, is started by hand from `main`. It runs the same check, then one step that holds the token and writes the GitHub profile.

## Decision: a separate hand-started workflow; `check.yml` stays as it is

- **Chosen: `profile.yml` beside `check.yml`, and `check.yml` unchanged** (TS-U7-7, BR8.1). The token and the write trigger live in one small file that a test can read whole. The push workflow never names the token or the publish script.
- **Rejected: a `workflow_dispatch` job inside `check.yml`.** One file would hold a push trigger and a write trigger, and the "token appears only once" test would have to read around the other job.
- **Rejected: a reusable workflow called from `check.yml`.** Secrets passed to a called workflow are one more place to get wrong, and the call would put publish on the push path.
- **Rejected: publish on push to `main` when `out/github/` changes.** FR7.3 and BR8.1 make the run a choice Oskari makes. A push-time publish would also put the token in a workflow that runs on every commit.

## The profile workflow file

Code Generation writes `.github/workflows/profile.yml` exactly as below. The action SHAs and version comments are copied from `check.yml`; when `check.yml`'s pins change, these change in the same commit, and the workflow test fails until they match (NFR5.17). The file is formatted as Prettier formats YAML, because `bun run lint` runs `prettier --check .` and `.github/` is not ignored.

```yaml
name: profile

on:
  workflow_dispatch:

permissions:
  contents: read

concurrency:
  group: profile
  cancel-in-progress: false

jobs:
  publish:
    runs-on: ubuntu-latest
    environment: profile
    timeout-minutes: 15
    steps:
      - name: Refuse any branch but main
        run: |
          if [ "$GITHUB_REF" != "refs/heads/main" ]; then
            msg="profile: runs only on main (this run is on $GITHUB_REF)"
            echo "$msg" >&2
            echo "$msg" >> "$GITHUB_STEP_SUMMARY"
            exit 1
          fi

      - name: Check out
        uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1
        with:
          persist-credentials: false

      - name: Set up Node (engines.node)
        uses: actions/setup-node@8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce # v7.2.0
        with:
          node-version-file: package.json
          package-manager-cache: false

      - name: Set up Bun (packageManager)
        uses: oven-sh/setup-bun@0c5077e51419868618aeaa5fe8019c62421857d6 # v2.2.0
        with:
          bun-version-file: package.json
          no-cache: true

      - name: Install
        run: bun install --frozen-lockfile

      - name: Check
        run: bun run check

      - name: Publish the GitHub profile
        run: bun run profile:publish
        timeout-minutes: 5
        env:
          PROFILE_TOKEN: ${{ secrets.PROFILE_TOKEN }}
```

What each part does:

| Part | Value | Why |
|---|---|---|
| `name` | `profile` | the name Oskari picks under Actions, **Run workflow** ("Setting up the token", step 4) |
| Trigger | `workflow_dispatch` with no `inputs` | only a person starts it, and no text typed by the starter reaches the job (BR8.1, NFR5.16, NFR5.18) |
| Permissions | top level `contents: read`, no job-level `permissions` | the job's own `GITHUB_TOKEN` can only read this repository. The Environment's deployment record needs no extra permission (NFR5.16) |
| Concurrency | `group: profile`, `cancel-in-progress: false` | a second start waits, then finds "Nothing changed"; a run is never stopped half-way by another (NFR11.7) |
| Job | one job `publish` on `ubuntu-latest`, `environment: profile`, `timeout-minutes: 15` | GitHub hands the Environment secret only to this job and only on `main`; a hung job ends within 15 minutes (BR8.2, NFR9.1) |
| Step 1, main guard | compares the `GITHUB_REF` environment variable with `refs/heads/main`; on any other ref prints the fixed line to the log and to the run's summary page and exits 1 | a second gate in case the Environment's branch rule is ever missing; it reads the variable, not an expression, so a branch name is never pasted into the script (BR8.2, NFR5.18) |
| Step 2, checkout | `persist-credentials: false` | the `GITHUB_TOKEN` is not left in `.git/config` for later steps (BR8.3) |
| Step 3, Node | `node-version-file: package.json`, `package-manager-cache: false` | Node 24.x from `engines`, as in `check.yml`, with no cache (NFR5.17) |
| Step 4, Bun | `bun-version-file: package.json`, `no-cache: true` | Bun 1.4.5 from `packageManager`, with the action's own cache of the Bun program switched off (see the next section) |
| Step 5, install | `bun install --frozen-lockfile` | only the locked dependency versions run in the job that will hold the token (U1 NFR5.5) |
| Step 6, check | `bun run check` | publish sends the render of a checkout that has just passed the full check, `profile:check` included (BR7.4) |
| Step 7, publish | `bun run profile:publish`, `timeout-minutes: 5`, `PROFILE_TOKEN` in this step's `env` only | the only step with the token, and the last; 5 minutes is above the worst case of eight 30-second calls (BR8.4, NFR5.13, NFR9.1) |

The job summary. The run's summary page shows one of two things. When the guard refuses, it shows the guard's line. Otherwise `scripts/github/publish.ts` appends a section headed `GitHub profile publish` with the same report lines it prints: refused, stopped, nothing changed, updated, or the partial-failure line (BR6.5). The summary file named by `GITHUB_STEP_SUMMARY` is the only file publish writes. If `bun run check` fails, the publish step never runs, so the summary is empty and the log of the `Check` step holds the reason.

## Decision: no cache in the job that holds the token, the Bun setup included

NFR5.17 and TS-U7-7 rule out the `actions/cache` step and `setup-node`'s package-manager cache. Reading `oven-sh/setup-bun`'s `action.yml` at the pinned SHA shows a third cache: by default the action restores the Bun program from the Actions cache and saves it again in a post step. Its `no-cache` input switches this off.

- **Chosen: `no-cache: true` on the Bun step in `profile.yml`.** Nothing restored from another run reaches the job that holds the token, and the run saves nothing for later runs. Without it, a Bun program cached by a `check.yml` run on `main` could be restored into the publish job. The cost is one download of Bun, a few seconds, on a run made a few times a year.
- **Rejected: keep the default.** The cache is scoped to the branch, but it is still data written by other runs, which is exactly what TS-U7-7 keeps out of this job.
- **`check.yml` keeps its caches.** It holds no secret; the Bun cache saves time on every push.

The workflow test gains one rule for this: it fails unless the `oven-sh/setup-bun` step in `profile.yml` has `no-cache: true`, with a passing and a failing fixture under `tests/fixtures/workflows/`. Every other rule is as `security-design.md` "The publish workflow" lists it.

## Step and gate map

| Order | Step | Gate | When it fails | Token present |
|---|---|---|---|---|
| 0 | GitHub, before the job | the `profile` Environment's deployment branch rule `main` | the job never starts on another branch; GitHub shows the protection-rule refusal | no |
| 1 | Main guard | `GITHUB_REF` is `refs/heads/main` | exit 1, line in log and summary | no |
| 2 to 5 | Checkout, Node, Bun, install | pinned SHAs, frozen lockfile | the job stops; nothing was sent to the profile | no |
| 6 | `bun run check` | `writing:check`, `profile:check`, type check, lint, tests with the 80% floors, build, `verify:built` | the job stops; publish never runs | no |
| 7a | Publish: render problems | BR3.3 | `profile: refusing to publish`, exit 1, zero GitHub calls, token not read | in the environment, not read |
| 7b | Publish: preflight | BR4.1 to BR4.7, in order | `Stopped before any change: <message>`, exit 1 | read once into the adapter |
| 7c | Publish: README, then fields | BR5, BR6 | the matching report line, exit 1 on any failure | in the adapter only |

## The push workflow and Vercel

`check.yml` gets no edit. What changes for it comes through `package.json`:

- `check` becomes `bun run writing:check && bun run profile:check && bun run typecheck && bun run lint && bun run test && bun run build && bun run verify:built` (`logical-components.md`, "Package scripts"). `profile:check` reads the committed `out/github/README.md` and `out/github/fields.json` and compares them with a fresh render. It needs no token and no network, so it runs unchanged in `check.yml`, on Vercel and on Oskari's computer (NFR10.22).
- The U7 tests, the workflow test and the two new 80% folder floors run inside `bun run test`. The workflow test reads `check.yml` too: it fails if `check.yml` ever names `PROFILE_TOKEN`, `secrets.`, `profile:publish` or `scripts/github/publish` (BR8.1, NFR5.13).
- `check.yml` keeps its 10-minute timeout. `profile:check` adds under 5 seconds and the new tests a few seconds; the check stays under U5's 3-minute target (NFR10.17).
- No secret is added to `check.yml`, to repository secrets, or to Vercel.

What Vercel does with `out/`: nothing beyond checking it.

- `vercel.json` is unchanged: `installCommand` `bun install --frozen-lockfile`, `buildCommand` `bun run check`, `outputDirectory` `dist`.
- `out/github/` is committed, but it is not under `src/` or `public/`, so Astro never copies it into `dist/` and Vercel never serves it. The profile README is not a page of the site.
- Vercel's build runs `profile:check` as part of `bun run check`. A brand data or writing change committed without a fresh `bun run profile` therefore fails both the Actions check and the Vercel build, and the previous site stays live. This is BR7.3 working as designed: the fix is to run `bun run profile` and commit the two files.
- A commit that changes only U7 code or `out/github/` still triggers a Vercel build. It publishes the same site again; nothing on the site changes.
- `PROFILE_TOKEN` is never a Vercel environment variable. The build would not use it, and it must not leave the `profile` Environment.

Code Generation also adds `out/github/` to `.prettierignore`, so the generator alone decides the files' format (TS-U7-6). Until then `prettier --check .` would reformat the committed files' Markdown and JSON and fail the lint.

## Run time and cost

| Part | Expected time | Limit |
|---|---|---|
| Waiting for the job to start | seconds | none; a queued second run waits for the first (concurrency) |
| Guard, checkout, Node, Bun | about 10 to 20 s | job: 15 minutes |
| Install, no cache | about 20 to 60 s | job: 15 minutes |
| `bun run check` | under 3 minutes, as on push | job: 15 minutes |
| Publish | well under a minute when GitHub is healthy; at most about 4 minutes (eight calls of 30 seconds) | step: 5 minutes |
| Whole job | about 3 to 5 minutes | 15 minutes |

Build and Test records the real run's job and publish-step times and fails the item at 15 minutes for the job or 5 minutes for the publish step (NFR9.1).

Cost: nothing.

- GitHub Actions minutes on standard GitHub-hosted runners are free for public repositories, and `kaipainenoskari/brand` is public. The workflow runs only when started, a few times a year, with no schedule.
- Environments with deployment branch rules are free on public repositories. If the repository were ever made private on the free plan, the rule would stop applying and the guard and BR4.1 would be the only gates ("Setting up the token", step 2).
- Fine-grained personal access tokens are free. No paid service, artifact storage or cache storage is used: the job uploads nothing and saves no cache.
- Vercel: no change. Its builds of U7 commits fall inside the free tier like every other push.

## Setting up GitHub by hand

No code creates these, and no agent changes GitHub or Vercel settings. Oskari does it once, before the first publish, following "Setting up the token" in the functional spec:

1. **Create the `profile` Environment first.** In `kaipainenoskari/brand`: **Settings**, **Environments**, **New environment**, name `profile`. Under **Deployment branches and tags** choose **Selected branches and tags** and add the branch rule `main`. No required reviewers.
   - Do this before the workflow first runs. When a job names an Environment that does not exist, GitHub creates it with no protection rules. The guard would still refuse other branches, but the Environment would hand its secret to any branch once one is added.
2. **Create the token.** Profile picture, **Settings**, **Developer settings**, **Personal access tokens**, **Fine-grained tokens**, **Generate new token**:

   | Setting | Value |
   |---|---|
   | Token name | `brand profile publish` |
   | Expiration | 90 days (Oskari's answer A, message cc2c5b0a); never "No expiration" |
   | Resource owner | `kaipainenoskari` |
   | Repository access | **Only select repositories**: `kaipainenoskari/kaipainenoskari` |
   | Repository permissions | **Contents: Read and write** (Metadata: Read-only is added by GitHub) |
   | Account permissions | **Profile: Read and write**; nothing else |

   Copy the token once and paste it straight into step 3. It is never saved on the computer or in any file (project rule: never commit the GitHub token or any other secret).
3. **Add the secret.** On the `profile` Environment page: **Environment secrets**, **Add environment secret**, name `PROFILE_TOKEN`, paste, **Add secret**. Not under **Repository secrets**.
4. **Check the setup.** Confirm **Settings**, **Secrets and variables**, **Actions**, **Repository secrets** lists no `PROFILE_TOKEN`, and the Environment shows the one branch rule `main`. Record the token's creation date and expiry date in the Build and Test record (NFR5.11).
5. **First run.** Actions, `profile`, **Run workflow** from `main`. While brand data still has drafts it is refused by BR3.3 with zero GitHub calls, which shows the workflow, the Environment and the check work.

## Token rotation

The token expires 90 days after it was made. An expired token is harmless: the next publish stops at the first call with "PROFILE_TOKEN was refused by GitHub (401): it is wrong or has expired", and nothing changes (BR4.3).

- **Chosen: renew when a publish needs it.** Before a publish, or when GitHub's expiry reminder email arrives and a publish is planned within the next few weeks, Oskari renews the token. Between publishes an expired token in the secret can do nothing, which is safer than a live one.
- **Rejected: renew on a fixed calendar every 90 days.** It keeps a live write token in the secret all year for a run made a few times a year, and adds a chore that changes nothing on the profile.

The routine, about two minutes:

1. **Developer settings**, **Fine-grained tokens**, open `brand profile publish`, **Regenerate token**, expiry 90 days. Regenerating keeps the repository and permissions and makes the old value stop working at once. Compare the page with the table in "Setting up GitHub by hand"; it must still show exactly one repository and the two permissions.
2. Paste the new value over the `profile` Environment's `PROFILE_TOKEN` (**Update secret**). No file or code changes.
3. Run the workflow from `main`. "Nothing changed" or "Profile updated" confirms the new token. "Stopped before any change" names what is wrong.
4. Note the new expiry date where Oskari keeps reminders. Never in this repository.

If the token may have leaked (seen in a log, pasted in the wrong place): delete it at once in **Developer settings** (this is the kill switch, and it works even while a run is going), delete the Environment secret, look at the recent commits of `kaipainenoskari/kaipainenoskari` and the profile fields for changes Oskari did not make, then make a new token with the steps above.

## Rollback and stopping

A publish changes at most two things outside this repository: the `README.md` commit in `kaipainenoskari/kaipainenoskari` and the name, bio and website fields. Every write was compared first, so running the workflow again is always safe.

| Problem | Undo |
|---|---|
| The published README or fields are wrong because the brand data or writing was wrong | The team's Deployment rule: revert the squashed commit on `main` (its `out/github/` files revert with it, so `profile:check` passes), push, let `check.yml` and Vercel pass, then run `profile` from `main`. It compares and writes back the earlier README and fields |
| The README must be fixed before a new run is possible | In `kaipainenoskari/kaipainenoskari`, revert the `Update profile from brand@<short commit>` commit (GitHub web editor or `git revert`). The next publish compares against what is there, so it never needs to know about the revert |
| A field must be fixed before a new run is possible | Edit name, bio or website in GitHub's profile settings. GitHub keeps no history of these fields; the earlier values are in `out/github/fields.json` of the earlier `main` commit |
| A run stopped with "Outcome unknown" | Look at `README.md` in `kaipainenoskari/kaipainenoskari` by hand, then run the workflow again (BR6.2) |
| A run stopped part-way ("README updated, fields not updated") | Run the workflow again; it skips the README and finishes the fields (NFR11.7) |
| `profile.yml` itself is wrong | Revert the commit that changed it. Until then, stop all runs with Actions, `profile`, **Disable workflow** |
| The token must stop working now | Delete it in Developer settings (see "Token rotation") |

The job's own timeouts are not a rollback. A run stopped at 15 or 5 minutes has made only compared writes, and its log names the last finished step.

## Runs against real GitHub in Build and Test

The code is tested without a network (NFR10.19). Its behaviour against GitHub itself is confirmed by hand from `main` (NFR10.23, NFR5.11, NFR5.12). Each run is recorded in the Build and Test record with its message and, for every failing run, the evidence that nothing changed: the latest commit of `kaipainenoskari/kaipainenoskari` and the three field values, before and after.

| # | Run | Set up | Must show |
|---|---|---|---|
| 1 | Start from another branch | start `profile` with a Bolt branch selected | the job does not start (Environment rule), or at worst stops at the guard; the publish step never runs |
| 2 | Missing token | no `PROFILE_TOKEN` in the Environment | `Stopped before any change: PROFILE_TOKEN is not set...`, zero GitHub calls (BR4.2) |
| 3 | Expired or revoked token | a throwaway token with the correct settings and a 1-day expiry, put in the secret, then deleted in Developer settings | `Stopped before any change: PROFILE_TOKEN was refused by GitHub (401)...` (BR4.3). A deleted and an expired token get the same 401, so this stands in for waiting 90 days |
| 4 | Contents read only | a throwaway token: Contents Read-only, Profile Read and write | stops at the push check: `...cannot push to kaipainenoskari/kaipainenoskari...` (BR4.4). This also settles the functional spec's open question on the push check |
| 5 | No Profile write | a throwaway token: Contents Read and write, no Profile permission | stops at the probe: `...cannot update the profile...` (BR4.5) |
| 6 | The real token | the `brand profile publish` token in the secret | "Profile updated" with the README commit line, then a second start shows "Nothing changed" (NFR11.7); job and publish-step times recorded (NFR9.1) |

Order and clean-up: run 2 before the secret is first added, runs 3 to 5 with throwaway tokens, run 6 last. Delete each throwaway token after its run, and end with the real token in the secret. Oskari also confirms by hand that the token settings page matches the setup table and that no repository secret named `PROFILE_TOKEN` exists.

These runs can only reach GitHub once brand data has no drafts that the profile uses. Today `profile.links.site`, `profile.links.linkedin` and the claims are still drafts, so every run stops at BR3.3 before the token is read. See Open question 1.

## Secrets

| Secret | Where it lives | Who gets it | Expiry |
|---|---|---|---|
| `PROFILE_TOKEN` | the `profile` Environment of `kaipainenoskari/brand` | the `publish` job of `profile.yml`, on `main` only, and inside it the publish step only | 90 days; renewed as in "Token rotation" |

There is no other secret. `check.yml`, Vercel and Oskari's computer hold none, and the job's `GITHUB_TOKEN` can only read this repository and is not kept after checkout.

## Sources

- `construction/u7-github-profile/nfr-design/security-design.md`: "The token", "Where the token lives", "The token closure in the adapter", "Masking and printed output", "The publish workflow", "Defence layers".
- `construction/u7-github-profile/nfr-design/logical-components.md`: "Workflow", "Package scripts", "Data flow", "Failure behaviour", "Coverage", and "Review fixes" (iteration 1).
- `construction/u7-github-profile/nfr-requirements/security-requirements.md`: NFR5.11 to NFR5.24, NFR6.11 to NFR6.14, NFR7.6, NFR8.7, NFR9.1, NFR10.17 to NFR10.23, NFR11.6 to NFR11.10, NFR13.4, "Threats considered", both decisions; and the earlier Units' NFR5.1, NFR5.2, NFR5.4 to NFR5.6 it carries.
- `construction/u7-github-profile/nfr-requirements/tech-stack-decisions.md`: "Versions relied on" (the three action SHAs), TS-U7-5 to TS-U7-8, "Review fixes".
- `construction/u7-github-profile/functional-design/functional-spec.md`: W3, W4, W5, "Setting up the token", "Messages", "Hand-offs", both "Review fixes" sections; `rules.md`: BR3.3, BR4.1 to BR4.7, BR5.2, BR6.2, BR6.5, BR7.3, BR7.4, BR8.1 to BR8.5.
- `construction/u5-site-pages/infrastructure-design/cicd-pipeline.md` (format, the release routine and rollback this extends).
- Code and config: `.github/workflows/check.yml`, `package.json` (`scripts`, `packageManager`, `engines`), `vercel.json`, `.prettierignore`, `src/data/brand.yaml` (`links.site`, `links.linkedin` and claims still drafts), `git remote` (`kaipainenoskari/brand`).
- `oven-sh/setup-bun` `action.yml` at `0c5077e51419868618aeaa5fe8019c62421857d6`: the `no-cache` input (default `false`) and the post step that saves the Bun program to the Actions cache.
- Memory: `team.md` Deployment (static build on Vercel, check before live, "For the GitHub profile, revert and let the Action publish again") and Testing Posture (one check command locally and in Actions); `project.md` Forbidden (never commit the GitHub token or any other secret); operation phase rules (rollback steps, security implications of every change).

## Assumptions & Open Questions

1. **Settled (Oskari chose A, message 47140562, 2026-12-20): when the real-GitHub runs happen.** NFR10.23 puts the six runs above in U7's Build and Test, but publish refuses before reading the token while the profile uses any draft (BR3.3), and `links.site`, `links.linkedin` and the claims are still drafts until content is finished and the domain is chosen in Operation. Options:
   - **A. Defer runs 2 to 6 to the first publish after the drafts are cleared (recommended).** U7's Build and Test does run 1 and one start from `main` that BR3.3 refuses. Together they prove the trigger, the Environment, the guard and the check in the job. Runs 2 to 6 are recorded as `Deferred` with a named item on the U9 launch checklist, done before the profile is announced. Nothing is published with drafts, and no code changes.
   - **B. Clear the drafts now with temporary values** (for example the `*.vercel.app` production address as `links.site`) so all six runs happen at U7's Build and Test. The profile goes public before launch, shows a temporary address, and is published again when the domain arrives.
   - **C. Add a preflight-only mode** that runs the BR4 checks even when the render has problems and stops before any write. It tests the token paths early, but it changes Functional Design (BR3.3 reads no token while there are problems) and adds a code path used only for testing.
2. **Interpretation: `no-cache: true` on the Bun step is required by NFR5.17's "no hidden cache"**, which named only `setup-node`'s cache because the Bun action's cache was not known then. It adds one workflow-test rule and changes no behaviour.
3. **Interpretation: the guard also writes its line to the summary page**, so a refused run explains itself on the page Oskari looks at. It writes no other file, and publish's own rule (only the summary file) is unchanged.
4. **Assumption: `kaipainenoskari/brand` stays public.** The free Actions minutes and the Environment branch rule depend on it ("Setting up the token", step 2). If it ever goes private, this file's cost and gate sections must be revisited.

## Review fixes (iteration 1, READY: 0 Major, 3 Minor)

These override the text above where they differ.

| # | Severity | Finding | Fix |
|---|---|---|---|
| 1 | Minor | Run 2 (missing token) was placed before the secret is first added, which does not fit the setup order | Run 2 is done at the first publish by deleting the `PROFILE_TOKEN` Environment secret for that one run, starting the workflow, confirming it stops with BR4.2's message and nothing changed, then adding the secret back. The setup order (create token, Environment, secret, first run) is unchanged. |
| 2 | Minor | A stale `out/github/` also fails the Vercel build and holds back site releases | Accepted (BR7.3). When the Vercel build or `bun run check` says the profile files are out of date, run `bun run profile` and commit `out/github/` with the change that caused it. `profile:check` needs no git, so Vercel's clone is fine. |
| 3 | Minor | NFR10.23 and Open question 1 must match Oskari's answer | Oskari chose A (message 47140562). U7's Build and Test does run 1 (start from another branch) and one start from `main` that BR3.3 refuses. Runs 2 to 6 are a named item on the U9 launch checklist, done at the first publish after the drafts are cleared and before the profile is announced. Hand-off to U9: its launch checklist must list runs 2 to 6 by name. `traceability.json` keeps NFR10.23 as `Deferred` with this target. |
