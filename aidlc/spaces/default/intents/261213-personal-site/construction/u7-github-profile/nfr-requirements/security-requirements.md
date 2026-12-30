Builds on: `construction/u7-github-profile/functional-design/functional-spec.md` (W2 to W5, "Setting up the token", "Module layout", "What is testable without a network", and both "Review fixes" sections, which override earlier text), `rules.md` (BR1.1, BR1.4, BR1.7, BR2.2, BR2.3, BR4.1 to BR4.7, BR5.1 to BR5.5, BR6.1 to BR6.6, BR7.1 to BR7.4, BR8.1 to BR8.5), `entities.md` (RemoteProfile, PublishPlan, PublishReport), `functional-design-questions.md` (Q1 to Q8, all A), `inception/requirements-analysis/requirements.md` (NFR5, NFR6, NFR9, NFR10, NFR11), the earlier Units' NFR sets, which still apply unchanged (U1 NFR5.1 to NFR5.9 and NFR10.1 to NFR10.4; U3 NFR5.10; U5 NFR10.13), and the tooling as it stands: `package.json`, `bun.lock`, `vitest.config.ts`, `eslint.config.ts`, `.github/workflows/check.yml`.

# Security, privacy and reliability requirements: u7-github-profile

No questions file was needed for this step: Q1 to Q8 of Functional Design and the two review rounds settle the behaviour. The one choice left to Oskari, the token's expiry, is settled: 90 days (Open question 1, answer A, message cc2c5b0a).

U7 is the only Unit that holds a secret and the only one that talks to the network. It writes to two places outside this repository: the README of `kaipainenoskari/kaipainenoskari` and the account's name, bio and website. Its risks are a token that can do more than it needs to, a token that leaks into a log, a file or a fork's workflow, a run that writes twice or overwrites something it did not compare, a run that stops halfway and leaves Oskari unsure what changed, and the brand data email or a location reaching GitHub.

The detailed requirements carry the inception NFR they refine. Requirements on safe, repeatable writes sit under NFR11 because NFR11 is the inception requirement that a change never silently drops data; the published profile is a copy of brand data. Run-time limits of the publish job sit under NFR9 (cost: free Actions minutes) and the render and check times under NFR10 (the one check command).

## The token (NFR5)

| ID | Requirement | Pass condition |
|---|---|---|
| NFR5.11 | **The token is fine-grained and has only what publish needs.** Resource owner `kaipainenoskari`; repository access "Only select repositories" with exactly `kaipainenoskari/kaipainenoskari`; repository permission Contents Read and write (Metadata Read-only is added by GitHub); account permission Profile Read and write; nothing else. It has an expiry date of 90 days from creation (Oskari's answer A to Open question 1, message cc2c5b0a), never "No expiration" | Oskari compares the token's settings page with this list at Build and Test and records the date and the expiry in the Build and Test record. The two required under-scoped runs (Contents read only: stops at the push check; no Profile write: stops at the probe) each change nothing (BR4.4, BR4.5). When the token has expired the run stops with BR4.3's 401 message, changing nothing |
| NFR5.12 | **The token is a secret of the `profile` Environment only, and that Environment only runs on `main`** (BR8.2, BR8.4). It is never a repository or organisation secret | The workflow test fails unless the `publish` job names `environment: profile`. At Build and Test Oskari confirms that the repository's "Repository secrets" list has no `PROFILE_TOKEN`, that the Environment's deployment branch rule is exactly `main`, and starts the workflow from another branch: the run must not reach the publish step |
| NFR5.13 | **Only the publish step receives the token** (BR8.4) | The workflow test fails if `PROFILE_TOKEN` or `secrets.` appears anywhere in any file under `.github/workflows/` other than the `env` of the publish step in `profile.yml`: not at workflow or job level, not on the check or install step, not in `check.yml` |
| NFR5.14 | **The token is never printed, put in an error, or written to any file** (BR6.6, BR8.5). It lives only in a closure inside the `scripts/github/api.ts` adapter. The same holds for the Basic credential built from it for the push check. Publish writes only to the file named by `GITHUB_STEP_SUMMARY`; it never writes `GITHUB_ENV`, `GITHUB_OUTPUT` or any other file | BR6.6's test: a fake error carrying the fake token in its headers, and the token text must not appear in any printed line or the summary file. BR8.5's test: the rendered files of every fixture hold neither the fake token nor a token-shaped string (`github_pat_`, `ghp_`). A test fails if any file in `scripts/github/` or `src/lib/github/` names `GITHUB_ENV` or `GITHUB_OUTPUT`. A publish test records every file write and fails on any path but the summary file. GitHub's own log masking of secrets is a second layer and no test relies on it |
| NFR5.15 | **The token is never on Oskari's computer.** The render-only commands never read it (BR7.1), publish refuses to run outside GitHub Actions on `main` (BR4.1), and no file in the repository explains how to set it locally. `.env` stays ignored (U1 NFR5.2) | A test runs `bun run profile` and `profile:check` with `PROFILE_TOKEN` unset and both succeed. A publish test with `PROFILE_TOKEN` set but `GITHUB_ACTIONS` unset stops with the "Not in Actions" message and records no client call. A test with `GITHUB_REF` set to another branch stops with the "Not main" message. A test lists the tracked files (`git ls-files`) outside `aidlc/` and `.claude/` and fails if any names `PROFILE_TOKEN` other than `.github/workflows/profile.yml`, files under `scripts/github/` and `src/lib/github/` (the messages name the secret), and files under `tests/` |

## The workflow (NFR5)

| ID | Requirement | Pass condition |
|---|---|---|
| NFR5.16 | **`profile.yml` starts only by hand and has the least access** (BR8.1, BR8.4). Its only trigger is `workflow_dispatch` with no inputs. Workflow `permissions` are `contents: read` and nothing else, with no job-level widening. Concurrency group `profile` with `cancel-in-progress: false`. One job, `publish`, on `ubuntu-latest`, `timeout-minutes: 15`; the publish step has its own `timeout-minutes: 5` (NFR9.1) | The workflow test fails on any other trigger, any input, any permission beyond `contents: read`, a job-level `permissions` key, a missing concurrency group or one that cancels, a second job, or a missing or larger timeout |
| NFR5.17 | **The steps are the reviewed ones and cannot change under us** (U1 NFR5.4). `profile.yml` uses only `actions/checkout`, `actions/setup-node` and `oven-sh/setup-bun`, each pinned to the same full commit SHA as in `check.yml`, with the version in a comment. It has no cache step, and its `actions/setup-node` step sets `package-manager-cache: false` as `check.yml` does, so no hidden cache either: nothing restored from another run can reach the job that holds the token (TS-U7-7) | The workflow test fails if a `uses:` value in `profile.yml` is not a 40-character SHA, differs from the same action's SHA in `check.yml`, or names any other action, if any step uses `actions/cache`, or if the `setup-node` step's `with` lacks `package-manager-cache: false` |
| NFR5.18 | **Nothing in the job can be steered by untrusted text.** Checkout uses `persist-credentials: false` (BR8.3); install is `bun install --frozen-lockfile` (U1 NFR5.5); no `run:` script contains a `${{ }}` expression, so the main guard reads `$GITHUB_REF` from the environment rather than pasting `github.ref` into the shell; the steps are in BR8.3's order with publish last | The workflow test fails on `persist-credentials` other than `false`, on an install without `--frozen-lockfile`, on any `${{` inside a `run:` value, or on any other step order |

## The API client (NFR5)

| ID | Requirement | Pass condition |
|---|---|---|
| NFR5.19 | **The adapter talks only to GitHub, over HTTPS.** REST calls go to the constant origin `https://api.github.com`; the push check alone goes to `https://github.com`. The adapter's one private request function takes an origin key (`api` or `git`, mapped to those two constants) and a path, never a full URL, so the two-origin rule is enforced and tested in one place; the repository path is always built from `profile.handle` (BR4.4). Redirects are not followed: any 3xx answer counts as "GitHub did not answer" in preflight and as a failure of that operation afterwards, so the token is never sent to a third host | The stubbed-`fetch` test records every request across a full publish and fails if any URL does not start with one of the two origins, if the push check goes anywhere but `https://github.com/<handle>/<handle>.git/info/refs?service=git-receive-pack`, or if a request lacks `redirect: 'manual'`. A test answering 301 fails unless the run stops after that one request |
| NFR5.20 | **Every request identifies itself the same way.** Header `User-Agent: brand-profile-publish` on every request, the push check included. REST calls also send `Accept: application/vnd.github+json` and `X-GitHub-Api-Version: 2022-11-28`, a named constant in `api.ts` whose change is a reviewed edit, and authenticate as `Authorization: Bearer <token>`. The push check uses HTTP Basic with user name `x-access-token` and the token as password, and sends no body | The stubbed-`fetch` test asserts these headers on each recorded request, the API version value `2022-11-28` included, and that the Basic header appears on the push check only (the test compares against the fake token; it never prints it) |
| NFR5.21 | **Every call has a time limit of 30 seconds** (BR4.7). A call that hits it counts as "GitHub did not answer" in preflight and as a failure of that operation afterwards (a README write timeout goes to BR6.2's re-read) | The stubbed-`fetch` test fails unless every request carries an abort signal. A test whose `fetch` rejects with a timeout error fails unless preflight stops with the "GitHub down" message, and unless a README write timeout leads to exactly one re-read |
| NFR5.22 | **Nothing retries, so nothing can be written twice** (BR4.7). There is no retry loop and no retrying library. In one run there is at most one README write and at most one profile update after the probe. The only repeated request is BR6.2's single re-read of the README, which is a read | Fake-client tests count writes in every outcome and fail on a second README write or a second field update. A stubbed-`fetch` test answering 500 to the user read fails unless exactly one request was made |
| NFR5.23 | **Error text holds only the operation, GitHub's status and GitHub's message** (BR6.6). `GitHubError` has exactly those three fields. The message is GitHub's `message` from the answer body, kept to one line with control characters removed and cut to 200 characters; when the body has none, it is the HTTP status text. Request headers, the URL query, request and answer bodies are never part of it | A stubbed-`fetch` test with an answer whose `message` is 1,000 characters across several lines fails unless the error message is one line of at most 200 characters. BR6.6's token test (NFR5.14) passes |
| NFR5.24 | **Answers are checked before they are used** (construction rule: validate input at system boundaries). The adapter checks the fields it reads (login and id of the user; default branch of the repository; `sha`, `content` and `encoding` of the README; name, bio and blog as text or null) with Zod schemas. An answer that does not match is a failure of that operation, named as such, and is never guessed at | Stubbed-`fetch` tests feed a user without `login`, a repository without `default_branch` and a README without `sha`; each must stop or fail with the operation named and record no write after it |

## Privacy (NFR6)

| ID | Requirement | Pass condition |
|---|---|---|
| NFR6.11 | **The email appears only in the parenthesis form, only in the README's contact line, and is never a link** (BR1.7). It is not in `fields.json`, a commit, or any request body | BR1.7's test on the rendered README. BR5.2's test scans every recorded request of a full publish and fails if it holds the brand data email in either form outside the README content |
| NFR6.12 | **The README commit is authored by the account's GitHub noreply address** (BR5.2): author and committer are the login as name and `<id>+<login>` at `users.noreply.github.com`, from the user read in preflight | BR5.2's fake-client test |
| NFR6.13 | **Location is never read for comparison, written or sent** (BR2.2). Every profile update body, the probe included, has only the keys `name`, `bio` and `blog` | BR2.2's fake-client test records every profile update body and fails on any other key |
| NFR6.14 | **The README carries no tracking.** It holds no image, badge, visitor counter or other link that loads from another site when the profile is viewed | A render test fails if the rendered README of any fixture contains `![`, `<img`, `<picture` or `<iframe` |

## Content (NFR7, NFR8, NFR13)

| ID | Requirement | Pass condition |
|---|---|---|
| NFR7.6 | **The README's own fixed text is reviewed with the rest.** Its headings and first-line comment in `src/lib/github/copy.ts` go on the pre-launch content review list (C-01 to C-04) with the brand data and the writing; every other word comes from those already-reviewed sources | Not machine-checked; the U9 launch checklist lists `copy.ts` |
| NFR8.7 | **The README is built only from public brand data and writing.** It never reads the receipts export, the AI-DLC record or any private repository (BR1.1) | The import lint (BR7.1) fails if `src/lib/github/` imports any receipts module except `src/lib/receipts/commit.ts`, or any site module |
| NFR13.4 | **The README shows no numbers** (BR1.4), so it can never state a count the record does not back | BR1.4's test on the visible text, link targets removed |

## Cost and run time (NFR9)

| ID | Requirement | Pass condition |
|---|---|---|
| NFR9.1 | **Publishing costs nothing and is bounded in time.** It runs only by hand, on a GitHub-hosted runner in a public repository (free minutes), with no schedule and no paid service. The worst case of the publish step is eight calls of at most 30 seconds (about 4 minutes), inside its 5-minute step limit; the whole job is limited to 15 minutes | The workflow test covers the trigger and the limits (NFR5.16). Build and Test records the real run's job and publish step times and fails the item if the job exceeds 15 minutes or the publish step 5 minutes. Expected, not required: the publish step takes well under a minute when GitHub is healthy |

## Tests and the check command (NFR10)

| ID | Requirement | Pass condition |
|---|---|---|
| NFR10.17 | **The render is fast and keeps the check fast.** `render()` finishes in under 1 second on the real brand data and writing; `bun run profile` and `profile:check` each finish in under 5 seconds on Oskari's computer; with `profile:check` added, `bun run check` stays under 3 minutes in GitHub Actions (U5 NFR10.13) | A test times `render()` on the real files and fails over 1,000 ms. Build and Test times both commands on Oskari's computer and the `check.yml` run, and fails the item if either command takes 5 seconds or more or the `check.yml` run takes 3 minutes or more |
| NFR10.18 | **The render and the publish logic are pure.** `src/lib/github/` reads no file, environment variable, clock or network; publish gets the client, the environment and the summary writer as arguments. The one allowed transitive process start is `src/lib/receipts/commit.ts`, whose `resolveBuildCommit` runs `git rev-parse HEAD` only when neither `VERCEL_GIT_COMMIT_SHA` nor `GITHUB_SHA` is set | The lint for `src/lib/github/**` fails on `fetch`, `WebSocket`, `XMLHttpRequest`, the `process`, `Bun`, `Date` and `performance` globals, `import.meta.env`, network modules, `node:fs` and `child_process`, and on imports outside `src/lib/brand`, `src/lib/writing` and `src/lib/receipts/commit.ts` (BR7.1). The lint for `scripts/github/**` allows `fetch` in `api.ts` only. Every publish test passes an environment with `GITHUB_SHA` set, so the git reader in `commit.ts` is never reached in tests |
| NFR10.19 | **No test reaches the network.** Publish is tested through a fake `GitHubClient` that answers from fixtures and records each call (operation and arguments, never the token); `api.ts` is tested against a stubbed `fetch`. A Vitest `setupFiles` entry in `vitest.config.ts` replaces the global `fetch` for every test file with one that throws; a test that needs answers overrides it and the setup restores the throwing one after each test | A test that calls the global `fetch` without overriding it fails with the throwing stub's error, which proves the setup is loaded. `bun run test` passes with the network switched off; Oskari runs it once that way at Build and Test, and the item fails if it does not pass |
| NFR10.20 | **The new code keeps the 80% line floor on its own.** `vitest.config.ts` gains glob thresholds of 80% lines for `src/lib/github/**` and `scripts/github/**`; each folder must itself hold 80% (Vitest measures files that match a glob threshold by that glob, apart from the global figure). The entry scripts `scripts/github/render.ts` and `publish.ts` keep `main()` thin and export it, running it only when the file is the entry point, so tests can import and drive it without it running at load. Each module has tests for the happy path and at least two failure cases; every BR4, BR5 and BR6 rule has its own test | `bun run check` fails below the floor; Build and Test may not lower it |
| NFR10.21 | **The workflow rules are tested, not just reviewed.** One test parses every workflow file, `.github/workflows/*.yml` and `*.yaml`, fails if a file there has any other extension, and checks BR8.1 to BR8.4 and NFR5.13, NFR5.16 to NFR5.18 | The test fails on each broken rule; a fixture per rule shows it |
| NFR10.22 | **A stale profile fails the one check command** (BR7.3). `profile:check` is a step of `bun run check`, after `writing:check`, and reads CR LF as LF | BR7.3's tests (stale README, missing `fields.json`, matching files with drafts) |
| NFR10.23 | **The behaviour against GitHub itself is confirmed by hand.** Build and Test runs, from `main`: one publish with the real token; one with a token whose Contents permission is read only (must stop at the push check); one with a token without Profile write (must stop at the probe); and one start from another branch (must not reach the publish step). Each failing run must change nothing | The Build and Test record lists the four runs, their messages, and the profile and README unchanged after the three failing ones |

## Safe, repeatable writes (NFR11)

| ID | Requirement | Pass condition |
|---|---|---|
| NFR11.6 | **The committed profile files stay readable.** `fields.json` keeps BR7.2's format; a change to it or to the README template updates `out/github/` in the same commit, which `profile:check` enforces | BR7.2's golden test; BR7.3's check |
| NFR11.7 | **Every write is preceded by a compare, so running again is always safe** (BR5.1, BR5.3, BR5.5, FR7.4) | A fake-client test runs publish twice against a fake that keeps what was written: the second run reports "Nothing changed" and records no write. A test after a field failure shows the second run skips the README and finishes the fields |
| NFR11.8 | **The README write never overwrites what it did not compare** (BR5.2). It sends the compared blob `sha` when the file existed and no `sha` when it was absent, so GitHub refuses the write if the file changed or appeared in between; there is no forced write | BR5.2's fake-client test checks the `sha`. A test where the write is refused leads to BR6.2's re-read and an "Outcome unknown" or "Nothing changed" report, never a second write |
| NFR11.9 | **A partial failure says exactly what changed** (BR6.1 to BR6.3). The README goes first; a README failure leaves the fields untried; a field failure says whether the README changed; every failure exits 1 and lands on the summary page | BR6.2's four fake-client tests, BR6.3's two tests, BR6.5's summary test |
| NFR11.10 | **The compare is byte-exact and never assumes equal.** GitHub's Base64 content is decoded to bytes and compared with the UTF-8 bytes of the render (TS-U7-3). An answer without usable content (no `content`, or an `encoding` other than `base64`) counts as different, so the file is written with its `sha` guard, never skipped | Fake-client tests: an equal README with GitHub's line-wrapped Base64 plans "same"; a README differing only by a trailing CR LF plans "update"; a README answer with `encoding: none` plans "update" with the `sha` sent |

## Threats considered

| Threat | Handled by |
|---|---|
| The token can change other repositories or account settings if it leaks | NFR5.11 (one repository, two permissions, expiry) |
| A workflow on another branch, a fork or another workflow reads the token | NFR5.12 (Environment secret limited to `main`), NFR5.13 (one step), BR8.1 (no `pull_request` trigger) |
| The token appears in a log, an error, the summary page or a committed file | NFR5.14, NFR5.23, BR8.5; the project rule "NEVER commit the GitHub token or any other secret" |
| The token sits on a laptop and is copied with it | NFR5.15 |
| A branch name or other text injects shell commands into the job | NFR5.18 (no `${{ }}` in `run:`; no inputs) |
| A compromised or moved action version, or a poisoned cache, runs in the job that holds the token | NFR5.17 (same SHAs as `check.yml`, no cache step), U1 NFR5.4 to NFR5.6 |
| A compromised dependency changes the publish code during `bun run check`, before the publish step gets the token | Accepted residual risk, reduced by the frozen lockfile (U1 NFR5.5), Dependabot alerts (U1 NFR5.6), Bun not running dependency install scripts unless trusted, and the token's narrow scope and expiry (NFR5.11) |
| The token is sent to another host by a redirect or a crafted URL | NFR5.19 |
| A retry writes the README twice, or a run overwrites a hand edit made after the compare | NFR5.22, NFR11.7, NFR11.8 |
| A run stops halfway and Oskari cannot tell what changed | NFR11.9, BR6.2's "Outcome unknown" |
| A malformed or unexpected answer is treated as success | NFR5.24, NFR11.10, BR2.3 |
| The email or a location reaches GitHub; the profile tracks its visitors | NFR6.11 to NFR6.14 |
| Anyone who can push to `main` controls what the publish step runs, and can then start it | Accepted residual risk for a team of one: Oskari is the only person with push access; the token's scope (NFR5.11) and 90-day expiry limit what a takeover could do; `bun run check` runs on every push (`check.yml`) and again in the job before publish |
| A hung GitHub call keeps the token in use for hours | NFR5.21, NFR9.1 (30 seconds per call, 5-minute step, 15-minute job) |

## Decision: no automatic retry (NFR5.22)

- **Chosen:** one attempt per call; any failure stops or is reported, and Oskari starts the workflow again. Re-running is safe because every write is compared first (NFR11.7).
- **Rejected: retry with backoff on 5xx and timeouts** (the usual pattern for transient failures). A timed-out write may have landed; retrying it is exactly the double write or the overwrite this Unit must not do, and the run is started by hand, so a person is already there to start it again.
- **Rejected: retry reads only.** Safe, but it adds a code path and timing tests for a run that happens a few times a year; a stopped preflight changes nothing and costs one click.

## Decision: Environment secret, not repository secret (NFR5.12)

- **Chosen:** `PROFILE_TOKEN` is a secret of the `profile` Environment whose deployment branches are `main` only. GitHub hands it only to jobs that name the Environment, and refuses such a job on any other branch.
- **Rejected: a repository secret, as NFR5's inception wording says.** Any workflow on any branch with write access could read it; main-only would then rest on a step guard alone. The Environment is stricter and meets NFR5's intent (secret outside the repo, limited to the profile); the review of Functional Design (iteration 1, finding 8) already moved to it.
- **Rejected: required reviewers on the Environment.** The run is already started by hand by the only person who could approve it.

## Not in this Unit

- Pinned repositories (by hand, U8's checklist) and the README-against-site comparison (U9).
- Response headers, the domain and the live site (Infrastructure Design and Operation); until `links.site` stops being a draft, publish refuses by design.
- Secret scanning, push protection and Dependabot for the repository (U1 NFR5.6, already on).

## Sources

- `construction/u7-github-profile/functional-design/functional-spec.md`: W2 to W5, "Setting up the token", "Module layout", "What is testable without a network", the push check, "Hand-offs" (the 30-second limit, the 15-minute job timeout and the token's expiry are taken up here), and the review fixes of iterations 1 and 2.
- `construction/u7-github-profile/functional-design/rules.md`: BR1.1, BR1.4, BR1.7, BR2.2, BR2.3, BR4.1 to BR4.7, BR5.1 to BR5.5, BR6.1 to BR6.6, BR7.1 to BR7.4, BR8.1 to BR8.5.
- `construction/u7-github-profile/functional-design/entities.md`: RemoteProfile, PublishPlan, PublishReport.
- `construction/u7-github-profile/functional-design/functional-design-questions.md`: Q1 to Q8, all "A (recommended)".
- `inception/requirements-analysis/requirements.md`: NFR5 to NFR11, NFR13.
- Earlier Units: U1 `security-requirements.md` (NFR5.1 to NFR5.9), U3 (NFR5.10), U5 `performance-requirements.md` (NFR10.13) and `security-requirements.md` (format).
- Code: `.github/workflows/check.yml` (pinned SHAs, `persist-credentials: false`, `contents: read`), `package.json`, `vitest.config.ts` (global and per-folder 80% thresholds), `eslint.config.ts` (network bans for the receipts and writing code).
- Memory: `team.md` Testing Posture (test-after, 80% lines on new TypeScript, one check command) and Deployment (GitHub profile undo); `project.md` Forbidden (never commit the GitHub token or any other secret); construction phase rules (error handling at integration boundaries, validate input at system boundaries, no hardcoded secrets).

## Assumptions & Open Questions

1. **Settled: the token's expiry (NFR5.11).** Oskari chose A, 90 days (message cc2c5b0a). The options were:
   - A. 90 days (recommended). A leaked token is useless within a quarter; publishing happens a few times a year, so most publishes start with pasting a fresh token over the same Environment secret, which takes two minutes, and an expired token fails safely with BR4.3's message.
   - B. 366 days, the longest GitHub allows. One token per year, but a leak stays usable for up to a year.
   - C. 7 to 30 days, made fresh just before each publish. The smallest exposure, but every publish needs the token steps first.
   - X. Other (please specify)
   NFR5.11 uses A.
2. **Assumption: the requirements wording of NFR5 ("a repository secret") is met by the stricter Environment secret.** Functional Design's review moved the token there; this document treats that as a refinement of NFR5, not a change to it (see "Decision: Environment secret").
3. **Settled by review: the API version is pinned to `2022-11-28` now (NFR5.20)**, as a named constant tested by value. If GitHub announces its deprecation, that goes to Oskari as a Build and Test note, and a change is a reviewed edit.
4. **Assumption: GitHub masks secrets in logs** and keeps a job without the `profile` Environment from reading its secrets; both are GitHub's documented behaviour and are confirmed by NFR10.23's runs, but no automated test can check them.
