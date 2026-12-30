Builds on: `construction/u7-github-profile/nfr-requirements/security-requirements.md` (NFR5.11 to NFR5.24, NFR6.11 to NFR6.14, NFR7.6, NFR8.7, NFR9.1, NFR10.17 to NFR10.23, NFR11.6 to NFR11.10, "Threats considered", both decisions), `tech-stack-decisions.md` (TS-U7-1 to TS-U7-9 and its "Review fixes", which override earlier text), `functional-design/functional-spec.md` (W2 to W5, "Setting up the token", "Messages", "Module layout", "What is testable without a network", the push check, both "Review fixes" sections), `rules.md` (BR1.7, BR2.2, BR2.3, BR3.3, BR4.1 to BR4.7, BR5.1 to BR5.5, BR6.1 to BR6.6, BR7.1, BR8.1 to BR8.5), `entities.md` (RemoteProfile, PreflightResult, PublishPlan, PublishReport, GitHubClient), U5's `nfr-design/security-design.md` (format), and the code: `src/lib/receipts/commit.ts`, `src/lib/brand/load.ts`, `eslint.config.ts`, `vitest.config.ts`, `.github/workflows/check.yml`, `package.json`.

# Security and privacy design: u7-github-profile

U7 is the only Unit that holds a secret and the only one that calls the network. It writes to exactly two things outside this repository: `README.md` in `kaipainenoskari/kaipainenoskari`, and the account's name, bio and website. The design keeps five things true, and each has a test that fails when it stops being true:

1. **The token can do little, lives in one place, and is never written down.** It reaches only the publish step, then only one closure inside `scripts/github/api.ts`.
2. **Every request goes to GitHub over HTTPS, once, with a time limit.** There are two fixed origins, no redirects, no retries, and 30 seconds per call.
3. **Nothing GitHub sends is trusted until it is checked.** Every answer is checked with Zod, and every error is cut to one safe line.
4. **No write overwrites what it did not compare.** The README is compared first and written with its blob `sha`; the fields are compared and only differing ones are sent.
5. **Nothing private reaches GitHub.** The email appears only in the `(at)` form in the README, commits use the noreply address, and location is never sent.

Code-level placement (which file holds what) is in `logical-components.md`; this document says how each requirement is met and where it is checked.

## Defence layers

Each risk is stopped at the earliest layer that can see it, and a later layer checks it again:

| Layer | When | What it stops |
|---|---|---|
| 1. Lint fences | `bun run lint` | network use or I/O in `src/lib/github/`; `fetch` anywhere in `scripts/github/` except `api.ts`; imports of the site library or of receipts code other than `commit.ts` (BR7.1, NFR8.7, NFR10.18) |
| 2. Unit and workflow tests | `bun run test` | every BR3 to BR8 rule through the fake client; every request shape through the stubbed `fetch`; the workflow rules by parsing `.github/workflows/*` (NFR10.19, NFR10.21) |
| 3. The staleness check | `profile:check` in `bun run check` | a committed `out/github/` that is not the render of the checked commit (BR7.3, BR7.4) |
| 4. GitHub's own controls | at run time | the `profile` Environment's `main`-only deployment rule, secret masking in logs, the token's own permissions and expiry (NFR5.11, NFR5.12) |
| 5. Hand checks in Build and Test | once, before launch | the four real runs of NFR10.23, the token settings page, the repository secrets list |

- **Chosen: the code never depends on layer 4.** No test relies on GitHub masking the token, and publish checks `main` itself even though the Environment already refuses other branches. If a GitHub control is misconfigured by hand, the code still refuses.
- **Rejected: trusting the Environment rule alone for "main only".** It is set by hand in GitHub settings, it cannot be tested from the repository, and it would silently stop applying if the repository were ever made private on the free plan (functional spec, "Setting up the token", step 2).

## The token

### Scope and expiry

The token is a fine-grained personal access token (TS-U7-8) with exactly the scope NFR5.11 lists:

| Setting | Value |
|---|---|
| Resource owner | `kaipainenoskari` |
| Repository access | Only select repositories: `kaipainenoskari/kaipainenoskari` |
| Repository permissions | Contents: Read and write (Metadata: Read-only, added by GitHub) |
| Account permissions | Profile: Read and write |
| Expiry | 90 days from creation (Oskari's answer A, message cc2c5b0a), never "No expiration" |

The code cannot read the token's settings, so this is checked by hand: at Build and Test, Oskari compares the token settings page with this table and records the date and the expiry in the Build and Test record. The code makes a wrong scope fail safely instead:

- **Too little.** A token without Contents write stops at the push check, and one without Profile write stops at the probe. Both stop before any change (BR4.4, BR4.5), and NFR10.23 confirms both against real GitHub.
- **Expired.** An expired token gets 401 on the first call and stops with the "Token refused" message (BR4.3). Renewing it means pasting a new token over the same Environment secret. No file or code changes.
- **Too much.** A broader token is not detected by the code. The hand check of the settings page is the control, and the narrow request set below limits what the code could do with it.

### Where the token lives

- **Storage.** `PROFILE_TOKEN` is a secret of the GitHub Environment `profile`. Its deployment branch rule is exactly `main`. It is never a repository or organisation secret (NFR5.12, BR8.2).
- **Hand-out.** GitHub gives Environment secrets only to a job that names the Environment, and only on an allowed branch. The `publish` job is the only job that names it (`environment: profile`).
- **Inside the job.** The token is mapped into the `env` of the last step only (NFR5.13, BR8.4). The guard, checkout, setup, install and `bun run check` steps never have it, so a dependency running during the check cannot read it from the environment.
- **Never on a laptop.** `bun run profile` and `profile:check` never read it (BR7.1). Publish stops with "Not in Actions" unless `GITHUB_ACTIONS` is `true`, and with "Not main" unless `GITHUB_REF` is `refs/heads/main` (BR4.1). Both checks run before the token is read. No tracked file explains how to set it locally, and `.env` stays ignored (U1 NFR5.2, NFR5.15).

The workflow test (`tests/github/workflows.test.ts`) checks each placement rule. It parses every file in `.github/workflows/` and fails if:

- any file has an extension other than `.yml` or `.yaml`;
- `profile.yml`'s `publish` job does not name `environment: profile`;
- the text `PROFILE_TOKEN` or `secrets.` appears anywhere in any workflow file except the one line `PROFILE_TOKEN: ${{ secrets.PROFILE_TOKEN }}` in the `env` of the publish step. That rules out workflow-level env, job-level env, other steps, comments and `check.yml`.

At Build and Test Oskari confirms by hand that "Repository secrets" lists no `PROFILE_TOKEN`, that the Environment's branch rule is exactly `main`, and that a run started from another branch never reaches the publish step.

### The token closure in the adapter

The token enters the process once, as the publish step's `PROFILE_TOKEN` variable. It is read in one module and kept in one closure (NFR5.14):

1. `scripts/github/publish.ts` (the entry script) builds a `PublishEnv` holding only `GITHUB_ACTIONS`, `GITHUB_REF`, `GITHUB_REPOSITORY`, `GITHUB_SHA` and `VERCEL_GIT_COMMIT_SHA`, picked by name from `process.env`. The pure `publish()` in `src/lib/github/publish.ts` gets this object, so the token never enters the pure library.
2. The entry script also passes `publish()` a `connect` callback. It wraps `connectFromEnv(process.env)` from `api.ts`. `publish()` calls it only after the render has no problems (BR3.3) and the Actions and `main` checks have passed (BR4.1). So a refused or wrongly placed run never reads the token.
3. `connectFromEnv` reads `PROFILE_TOKEN` and trims it. It deletes the key from the object it was given, so any child process started later in the run cannot inherit it. The only possible one is `git rev-parse HEAD` in `commit.ts`, which runs only when `GITHUB_SHA` is unset. It then returns `createGitHubClient(token)`, or `undefined` when the value was missing or blank. On `undefined`, `publish()` stops with the "No token" message (BR4.2).
4. `createGitHubClient(token)` computes the Basic credential for the push check once. It keeps the token and the credential as two local constants, and returns an object of six methods that close over them. Neither value is a property of the returned object, an argument of any exported function other than `createGitHubClient`, or part of any `GitHubError`.

Tests:

- `tests/github/api.test.ts` checks that after `connectFromEnv(env)`, `env` no longer has `PROFILE_TOKEN`, and that a blank value gives `undefined`.
- The same file checks that `JSON.stringify(client)`, `Object.keys(client)` and `String(client)` hold neither the fake token nor the credential.
- A grep test (`tests/github/token-names.test.ts`) fails if any file in `src/lib/github/` other than `copy.ts` contains `PROFILE_TOKEN`. `copy.ts` is allowed because the messages name the secret.

### Masking and printed output

The code never prints the token, so masking is a second layer, not the control:

- **Layer 1, the code.** No log line, report line, summary line or file holds the token or the Basic credential. Report lines come only from the fixed messages in `copy.ts`, filled with brand data paths, logins, branch names, file names, statuses and shaped GitHub messages (see "Error text"). `api.ts` also replaces any occurrence of the token or the Basic credential with `***` in every message it puts into a `GitHubError`. This covers the case where GitHub's answer echoes part of the request.
- **Layer 2, GitHub.** Actions masks the value of every secret in the job log. That covers the raw token if it were ever printed by mistake. No test relies on it (Assumption 4 of the requirements).
- **The derived credential.** GitHub does not mask the Base64 `x-access-token:<token>` value, because it is not the secret's literal text. Layer 1 covers it: the value exists only in the push check's `Authorization` header, and the redaction above covers it too.
- **Rejected: printing `::add-mask::<credential>`** to make GitHub mask the derived value. It would write the credential to standard output to protect it, and layer 1 already keeps it out of every printed line.
- **No workflow-command injection.** Every printed line starts with fixed text (`profile:`, `Stopped before any change:`, `Nothing changed:`, `Profile updated:` and the other lines in the "Messages" table). Every value inside a line is cut to one line with control characters removed. So no text from GitHub or brand data can start a new line with `::` and be read by the runner as a workflow command (`::set-env`, `::add-mask::` and similar).
- **The only file publish writes** is the one `GITHUB_STEP_SUMMARY` names (BR6.5). Publish never names `GITHUB_ENV` or `GITHUB_OUTPUT`.

Tests (NFR5.14, BR6.6, BR8.5):

- A fake client throws a `GitHubError` whose message holds the fake token, and an `Error` whose extra `headers` property holds the token. The test fails if the token text appears in any printed line or in the summary text.
- A stubbed `fetch` answers with a body whose `message` includes the fake token and the fake credential. The resulting error message must show `***` instead of either.
- The rendered files of every fixture must hold neither the fake token nor `github_pat_` or `ghp_`.
- A test drives the publish entry `main()` with an injected file writer and fails on any write to a path other than the summary file.
- `tests/github/token-names.test.ts` fails if any file in `scripts/github/` or `src/lib/github/` contains `GITHUB_ENV` or `GITHUB_OUTPUT`. It also lists tracked files with `git ls-files`, skipping `aidlc/` and `.claude/`, and fails if `PROFILE_TOKEN` appears anywhere except `.github/workflows/profile.yml`, `scripts/github/`, `src/lib/github/` and `tests/` (NFR5.15).

## The publish workflow

`.github/workflows/profile.yml` is written in Code Generation to this shape (TS-U7-7, BR8.1 to BR8.4, NFR5.16 to NFR5.18):

| Part | Value | Why |
|---|---|---|
| Trigger | `on: workflow_dispatch:` with no `inputs` | only a person starts it, and no text from the starter reaches the job |
| Permissions | top-level `permissions: contents: read`, no job-level `permissions` key | the workflow's own `GITHUB_TOKEN` can only read this repository |
| Concurrency | `group: profile`, `cancel-in-progress: false` | a second run queues and then finds nothing changed; a run is never killed half-way |
| Job | one job `publish`, `runs-on: ubuntu-latest`, `environment: profile`, `timeout-minutes: 15` | the Environment hands over the secret on `main` only; a hung job ends within 15 minutes |
| Step 1, main guard | `run:` compares `$GITHUB_REF` (the environment variable, not an expression) with `refs/heads/main` and exits 1 with `profile: runs only on main (this run is on $GITHUB_REF)` | a second gate in the job, in addition to the Environment and the check inside publish |
| Step 2, checkout | `actions/checkout` at `check.yml`'s SHA, `persist-credentials: false` | the `GITHUB_TOKEN` is not left in `.git/config` for later steps |
| Steps 3 and 4, set up | `actions/setup-node` with `node-version-file: package.json` and `package-manager-cache: false`; `oven-sh/setup-bun` with `bun-version-file: package.json`; both at `check.yml`'s SHAs | the same reviewed versions; no hidden cache |
| Step 5, install | `bun install --frozen-lockfile` | only the locked dependency versions run in the job that will hold the token |
| Step 6, check | `bun run check` | publish sends the render of a checkout that has just passed the full check, `profile:check` included (BR7.4) |
| Step 7, publish | `run: bun run profile:publish`, `timeout-minutes: 5`, `env: PROFILE_TOKEN: ${{ secrets.PROFILE_TOKEN }}` | the only step with the token; its own limit of 5 minutes is above the worst case of eight 30-second calls (NFR9.1) |

There is no `actions/cache` step, unlike `check.yml`. Nothing restored from another run can reach the job that will hold the token. The cost is a slower install, perhaps half a minute, on a run made a few times a year (TS-U7-7).

The workflow test checks every row. It fails on:

- any trigger but `workflow_dispatch`, or any `inputs`;
- any permission beyond `contents: read`, or a job-level `permissions` key;
- a missing concurrency group, or one that cancels;
- a second job, a missing `environment: profile`, a missing timeout, or a job timeout over 15 or a publish step timeout over 5;
- a `uses:` value that is not a 40-character SHA or differs from the same action's SHA in `check.yml`, any action other than the three, or any `actions/cache` step;
- a `setup-node` `with` without `package-manager-cache: false`;
- `persist-credentials` other than `false`, or an install without `--frozen-lockfile`;
- `${{` anywhere inside a `run:` value;
- any other step order;
- any other workflow mentioning `profile:publish`, `scripts/github/publish` or `PROFILE_TOKEN` (BR8.1).

It has one passing fixture and one failing fixture per rule under `tests/fixtures/workflows/`.

Run time and cost (NFR9.1): the job runs only by hand, on a free GitHub-hosted runner in a public repository, with no schedule and no paid service. Build and Test records the real run's job and publish-step times. The item fails at 15 minutes for the job or 5 minutes for the publish step.

## The adapter's requests

### One request function with an origin key and a path

`api.ts` has one private function that makes every request. It takes an origin key, a path, the method, the kind of authentication and an optional JSON body. Nothing else in the module calls `fetch` (NFR5.19, TS-U7-1):

```text
ORIGINS = { api: "https://api.github.com", git: "https://github.com" }
request(origin: "api" | "git", path: string, method, auth: "bearer" | "basic", body?) -> Response
  refuse unless path starts with "/" and not "//"
  url = ORIGINS[origin] + path ; refuse unless new URL(url).origin == ORIGINS[origin]
  fetch(url, { method, headers, body, redirect: "manual", signal: AbortSignal.timeout(30_000) })
  a 3xx answer -> GitHubError(operation, status, "redirect not followed")
```

- **Fixed paths.** Every path is built from fixed text plus `encodeURIComponent` of the repository owner and name, both `profile.handle`, never typed (BR4.4). The README path also adds the default branch, encoded, as `?ref=`. No path comes from GitHub's answers.
- **Fixed endpoints.** `api` serves `GET /user`, `PATCH /user`, `GET /repos/<handle>/<handle>`, `GET /repos/<handle>/<handle>/contents/README.md?ref=<branch>` and `PUT /repos/<handle>/<handle>/contents/README.md`. `git` serves only `GET /<handle>/<handle>.git/info/refs?service=git-receive-pack`, the push check.
- **No redirects.** With `redirect: 'manual'`, a 3xx comes back as an answer instead of being followed, so the token is never sent to a third host. The request function turns every 3xx into a failure of that operation. In preflight that is "GitHub did not answer" (see "Preflight error mapping" below); later it is the README or field failure.
- **A bad path is refused before `fetch`.** It throws a `GitHubError` with status `null`. That would be a bug in this module, and the test for it keeps the guard honest.

Tests (stubbed `fetch`, `tests/github/api.test.ts`):

- Every recorded request across a full publish starts with one of the two origins.
- The push check's URL is exactly `https://github.com/<handle>/<handle>.git/info/refs?service=git-receive-pack`.
- Every request carries `redirect: 'manual'` and an `AbortSignal`.
- A 301 answer to the user read stops the run after exactly that one request.
- A handle of `some-one` gives `some-one/some-one` in every repository path.

### Headers

| Header | REST calls (`api`) | Push check (`git`) |
|---|---|---|
| `User-Agent` | `brand-profile-publish` | `brand-profile-publish` |
| `Accept` | `application/vnd.github+json` | not sent |
| `X-GitHub-Api-Version` | `2022-11-28`, the exported constant `API_VERSION` | not sent |
| `Authorization` | `Bearer <token>` | `Basic <base64("x-access-token:" + token)>` |
| `Content-Type` | `application/json` on `PATCH` and `PUT` only | not sent; the push check has no body |

The constants (`ORIGINS`, `USER_AGENT`, `API_VERSION`, `TIMEOUT_MS`) are exported and named in `api.ts`, so a change is a reviewed one-line edit and the tests assert their values. The stubbed-`fetch` test asserts these headers on each recorded request. It checks that `API_VERSION` is `2022-11-28`, and that the Basic header appears on the push check only and the Bearer header on REST calls only. It compares against the fake token and never prints it (NFR5.20).

### Time limits

- **Every call.** `AbortSignal.timeout(30_000)` covers the whole call, reading the answer body included, because the same signal is passed to `fetch` and is still active while the body is read (NFR5.21, BR4.7). A `TimeoutError` or `AbortError` becomes `GitHubError(operation, null, "timed out after 30 s")`.
- **The step and the job.** The publish step stops at 5 minutes and the job at 15 (NFR9.1). The worst case of the step is eight calls of 30 seconds, about 4 minutes. The eight calls are the user read, the repository read, the push check, the probe, the README read, the README write, the README re-read and the field update.

Tests: one fails unless every request has a signal. Another makes `fetch` reject with a `TimeoutError` on the user read; it fails unless preflight stops with the "GitHub down" message. A third times out the README write; it fails unless exactly one README re-read follows and no field update.

## No retries

Every call is made once (NFR5.22, BR4.7, "Decision: no automatic retry" in the requirements):

- `api.ts` has no loop around `fetch`, and the project adds no retrying library (TS-U7-1 adds no dependency at all).
- In one run there is at most one README write and at most one field update after the probe.
- The only repeated request is BR6.2's single README re-read after a failed write, which is a read.
- A failed run is safe to start again, because every write is compared first (see "Safe writes").

Tests:

- Fake-client tests count writes in every outcome: success, README failure, field failure and outcome unknown. Each fails on a second README write or a second field update.
- A stubbed-`fetch` test answering 500 to the user read fails unless exactly one request was made.

## Checked answers

`api.ts` checks every answer it reads with one small Zod schema per answer. Each schema lists only the fields used, and other keys are ignored. Parsing happens before any value leaves the adapter (NFR5.24, TS-U7-4):

| Answer | Fields checked | Mapped to |
|---|---|---|
| `GET /user`, and the `PATCH /user` answer | `login`: non-empty string; `id`: positive integer; `name`, `bio`, `blog`: string or null | `RemoteUser` / `StoredFields`, with `blog` mapped to `website` |
| `GET /repos/...` | `default_branch`: non-empty string | the default branch |
| `GET .../contents/README.md` | `type`: `"file"`; `sha`: 40 hexadecimal characters; `content`: optional string; `encoding`: optional string | `{ sha, bytes }`. `bytes` is the decoded content when `encoding` is `"base64"` and `content` is a string; otherwise it is absent, which compares as different (NFR11.10) |
| `PUT .../contents/README.md` | `commit.sha`: non-empty string | success |
| Push check | status only; the body is never read and is cancelled | yes or no |
| Any error answer | `message`: optional string | the error text, shaped (see "Error text") |

- **Parsing.** The body is read as text and parsed with `JSON.parse` inside a `try`. A body that is not JSON, or one that fails its schema, becomes a `GitHubError` for that operation with status set to the HTTP status and message "unexpected answer". It is never guessed at or defaulted.
- **A missing README.** A 404 on the README read means absent (plan create). Any other non-2xx answer is a failure.
- **Nothing reaches the pure code unchecked.** Only typed, checked values leave `api.ts`, so the pure `publish()` never sees raw JSON.

Tests: stubbed-`fetch` tests feed a user without `login`, a user with `id` as text, a repository without `default_branch`, a README without `sha`, a README with `type: "dir"` and a body that is not JSON. Each must stop or fail with the operation named, and record no write after it.

## Error text

`GitHubError` has exactly three fields: `operation`, `status` (the HTTP status, or `null` when there was no answer) and `message`. It sets no `cause` and keeps nothing from the request (NFR5.23, BR6.6). `api.ts` builds the message from the answer only:

1. **The source.** GitHub's `message` from the body when it is a string; otherwise the HTTP status text; otherwise, for no answer, one of the fixed texts "timed out after 30 s", "network error" or "redirect not followed".
2. **Shaping.** `shapeMessage` in `src/lib/github/client.ts` (pure) replaces every control character, line breaks included, with a space. It collapses runs of spaces, trims, and cuts the result to 200 characters.
3. **Redaction.** `api.ts` replaces the token and the Basic credential with `***` (see "Masking and printed output").

What a message never holds: request headers, the request URL or its query, the request body, the answer body beyond `message`, and the original exception's text or stack. A network error from `fetch` is reported as the fixed text "network error", without the runtime's own message, which can carry the URL and lower-level detail.

When the report prints an error, it uses the fixed format from `copy.ts`: `<operation>: GitHub answered <status> <message>`, or `<operation>: no answer from GitHub (<message>)` when `status` is `null`. The operation names are fixed text in `copy.ts`: `user read`, `repository read`, `push check`, `profile probe`, `README read`, `README write`, `README re-read`, `profile update`.

Tests:

- An answer whose `message` is 1,000 characters over several lines, with a tab and a NUL in it, fails unless the error message is one line of at most 200 characters with no control character.
- An answer without a body fails unless the message is the status text.
- A `fetch` that rejects with an error whose message holds the URL fails unless the error message is exactly "network error".
- `tests/github/client.test.ts` covers `shapeMessage` on its own: an empty input, a value of exactly 200 characters, 201 characters, and CR LF.

### Preflight error mapping

`publish()` turns a `GitHubError` in preflight into the stop messages of the functional spec ("Messages"). Each check classifies only the statuses its rule names; everything else uses the generic error line:

| Check | Answer | Stop message |
|---|---|---|
| any check | `status` null, any 3xx, any 5xx, or 429 | "GitHub down": `GitHub did not answer (<status or message>); run the workflow again` (BR4.7) |
| user read | 401 | "Token refused" (BR4.3) |
| user read | 200 with another login, compared case-insensitively | "Wrong account" (BR4.3) |
| repository read | 403 or 404 | "Repository unreadable" (BR4.4) |
| push check | answered no (401, 403, 404) | "Push denied" (BR4.4) |
| profile probe | 403 or 404 | "Profile denied" (BR4.5) |
| profile probe | stored values differ from those sent; null and empty text count as equal | "Probe changed a value" (BR4.5) |
| any check | any other failure, "unexpected answer" included | `Stopped before any change: <operation>: GitHub answered <status> <message>` |

A rate-limit 403 on the user read falls into the last row: the stop names the operation and shows GitHub's own message. That matches the functional spec's edge case, "stopped as 'did not answer' or with GitHub's message".

## Safe writes

Every write is preceded by a compare, made once, and tied to what was compared (NFR11.6 to NFR11.10, BR5, BR6):

- **Byte-exact compare.** `api.ts` decodes GitHub's line-wrapped Base64 with `Buffer.from(content, 'base64')`. The pure `planReadme` in `compare.ts` compares those bytes with `new TextEncoder().encode(render.readme)`. The plan is "same" only when the bytes are equal. An answer without usable bytes plans "update" with the `sha`, so it is never skipped (TS-U7-3, NFR11.10).
- **Guarded write.** The README `PUT` sends the compared blob `sha` when the file existed, and no `sha` when it was absent. GitHub then refuses the write if the file changed, or appeared, after the compare. There is no forced write and no second attempt (NFR11.8, BR5.2).
- **README first, then fields.** A README failure triggers one re-read. Then:
  - the re-read equals the render: the write landed, the README counts as changed, and the fields go on;
  - the re-read shows the compared blob `sha`, or still no file after a create: "Nothing changed";
  - anything else, or a failed re-read: "Outcome unknown".

  In both failure cases the fields are not tried. A field failure names whether the README changed. Every failure exits 1 and is written to the summary page (NFR11.9, BR6.1 to BR6.3, BR6.5).
- **Only differing fields, verified.** `planFields` returns only the differing fields, in the fixed order name, bio, website, with GitHub's null read as empty text. One update sends exactly those. The values GitHub returns are compared with those sent, and any difference fails that field with "GitHub stored a different `<field>`" (BR5.3, BR2.3).
- **The committed files stay readable.** `fields.json` keeps BR7.2's format, and `profile:check` fails when `out/github/` is not the fresh render. A change to the template or to the format therefore updates the committed files in the same commit (NFR11.6, BR7.3).

Tests: the fake client keeps what was written. Publishing twice gives "Nothing changed" on the second run, with no write. A run after a field failure skips the README and finishes the fields. The four BR6.2 re-read cases each give their outcome. An equal README with 60-character Base64 lines plans "same". A README that differs only by a trailing CR LF plans "update". `encoding: "none"` plans "update" and sends the `sha` (NFR11.7, NFR11.10).

## Privacy

- **Email only in the `(at)` form (NFR6.11, BR1.7).** The README renderer takes the email from `LoadedBrandData.displayEmail`, the stored `name(at)domain` form, and writes it as plain text in the Contact line only. It never reads `plainEmail`. `fields.json`, the commit message and every request body except the README content are built without the email.
  - Tests: one fails if the rendered README or `fields.json` holds the loader's `plainEmail`, an `@` in the Contact block, or `mailto:`. One records every request of a full publish through the fake client and fails if the email appears in either form anywhere but the README content.
- **Noreply author (NFR6.12, BR5.2).** Author and committer of the README commit are built in `publish()` from the user read in preflight: name `<login>`, email `<id>+<login>@users.noreply.github.com`. The brand data email is never used. That address is GitHub's documented noreply form, and the `@` in it is a GitHub address, not Oskari's.
  - Test: a fake-client test fails unless the recorded write has exactly that author and committer.
- **No location (NFR6.13, BR2.2).** `GitHubClient.updateProfile` accepts only `{ name?, bio?, website? }`. `api.ts` builds the `PATCH` body key by key, copying `name`, `bio` and `website`, the last sent as `blog`; it never spreads an object. `RemoteUser` has no location field, and the user schema does not read `location`, so it cannot even be compared.
  - Test: a fake-client test records every profile update body, the probe included, and fails on any key but `name`, `bio` and `blog`. A stubbed-`fetch` test checks the same on the real `PATCH` body.
- **No tracking (NFR6.14).** The README holds only text and links. The renderer has no image or HTML output path, and BR1.10's escaping turns `<` and `[` from brand data into literal text.
  - Test: a render test fails if any fixture's README contains `![`, `<img`, `<picture` or `<iframe`.

## Content and purity

- **Only public sources (NFR8.7, BR7.1).** `src/lib/github/` may import only its own files, `src/lib/brand/`, `src/lib/writing/` and `src/lib/receipts/commit.ts`. The lint allow-list in `logical-components.md` ("Dependency direction and lint fences") fails on anything else, the site library and every other receipts module included. The README therefore cannot read the receipts export, the AI-DLC record or the site's data.
- **No numbers (NFR13.4, BR1.4).** The README holds no number, so it can never state a count the record does not back. The BR1.4 test reads the visible text only, with every link target removed.
- **Fixed text reviewed (NFR7.6).** The README's headings and its first-line comment live in `src/lib/github/copy.ts` and nowhere else. The U9 launch checklist lists `copy.ts` with C-01 to C-04 for the pre-launch content review. Every other word comes from brand data and the writing, which are reviewed already.
- **Pure code (NFR10.18).** The render, compare, plan and report code reads no file, environment variable, clock or network. The lint bans the globals and syntax that would let it, `globalThis` and dynamic `import()` included. The one allowed transitive process start is `resolveBuildCommit` in `commit.ts`, which runs `git rev-parse HEAD` only when neither `VERCEL_GIT_COMMIT_SHA` nor `GITHUB_SHA` is set. Every publish test sets `GITHUB_SHA`, and in the workflow GitHub always sets it.

## Threats and mitigations

| Threat | Mitigation | Checked by |
|---|---|---|
| A leaked token changes other repositories or account settings | One repository, Contents and Profile only, 90-day expiry (NFR5.11) | hand check of the settings page; NFR10.23's under-scoped runs |
| A workflow on another branch, a fork or another workflow reads the token | Environment secret limited to `main`; one job names it; only the publish step's `env` maps it; no `pull_request` trigger (NFR5.12, NFR5.13, BR8.1) | workflow test; hand checks at Build and Test |
| The token appears in a log, an error, the summary page or a committed file | Closure in `api.ts`; picked `PublishEnv`; redaction and one-line shaping; fixed-text reports; only the summary file is written (NFR5.14, NFR5.23, BR8.5) | the token tests in "Masking and printed output" |
| A later child process inherits the token | `connectFromEnv` deletes `PROFILE_TOKEN` from the env object after reading it | `api.test.ts` |
| The token sits on a laptop | Publish refuses outside Actions and off `main` before reading it; the render commands never read it (NFR5.15) | publish tests; `git ls-files` name test |
| Shell injection through a branch name or other text | No `inputs`; no `${{ }}` in any `run:`; the guard reads `$GITHUB_REF` from the environment (NFR5.18) | workflow test |
| Workflow-command injection through GitHub's error text or brand data | Every printed line starts with fixed text; every value is cut to one line with control characters removed | `shapeMessage` and report tests |
| A compromised or moved action, or a poisoned cache, runs in the token job | Same pinned SHAs as `check.yml`; no cache step; `package-manager-cache: false` (NFR5.17) | workflow test |
| The token is sent to another host by a redirect or a crafted URL | Two constant origins; origin key plus path; origin re-checked on the built URL; `redirect: 'manual'` (NFR5.19) | stubbed-`fetch` tests |
| A hung call keeps the token in use | 30 seconds per call; 5-minute step; 15-minute job (NFR5.21, NFR9.1) | timeout tests; workflow test |
| A retry writes twice, or a write overwrites a hand edit made after the compare | No retries; compare before every write; blob `sha` guard; one re-read only (NFR5.22, NFR11.7, NFR11.8) | fake-client write-count tests |
| A malformed or unexpected answer is treated as success | Zod schemas per answer; unusable README content counts as different; stored field values verified (NFR5.24, NFR11.10, BR2.3) | stubbed-`fetch` and fake-client tests |
| A run stops half-way and Oskari cannot tell what changed | README first; one re-read; the "Outcome unknown" report; exact partial-failure lines on the log and the summary (NFR11.9) | BR6.2, BR6.3 and BR6.5 tests |
| The email or a location reaches GitHub; the profile tracks visitors | `(at)` form only; noreply author; key-by-key `PATCH` body; no image or HTML output (NFR6.11 to NFR6.14) | privacy tests |
| A test reaches the real GitHub, or a test token leaks into CI logs | The throwing `fetch` in `setupFiles`; the fake client; fake tokens only (NFR10.19) | the setup self-test; Oskari's offline run at Build and Test |

### Accepted residual risks

- **A compromised dependency runs during `bun run check` in the publish job.** It runs before the publish step and cannot read the token from its environment, but it could change files that publish then runs.
  - Reduced by: the frozen lockfile (U1 NFR5.5), Dependabot alerts (U1 NFR5.6), Bun not running dependency install scripts unless they are trusted, no cache, and the token's narrow scope and 90-day expiry.
  - Accepted because: U7 adds no dependency (TS-U7-1), and splitting check and publish into two jobs would break BR7.4's "the render of the checked checkout".
- **Anyone who can push to `main` controls what the publish step runs.** Oskari is the only person with push access. The token's scope and expiry limit what a takeover could do, and `check.yml` runs on every push.
- **GitHub's own controls are taken on trust.** The code cannot test that GitHub masks secrets, refuses the Environment on other branches, or authorises the push advertisement by the token's Contents permission. NFR10.23's four real runs and the hand checks confirm them once. The code does not depend on any of them for safety: publish checks `main` itself, and a refused README write changes nothing.
- **The token is in the publish process's memory and the step's process environment for the length of the step.** That is the least any client can do. The step ends within 5 minutes.

## Not designed here

- Pinned repositories (by hand, U8's checklist) and the README-against-site comparison (U9).
- The domain and the live site (Operation). Until `links.site` stops being a draft, publish refuses by design (BR3.3).
- Secret scanning, push protection and Dependabot for the repository (U1 NFR5.6, already on).
- Creating the token, the Environment and its secret. Oskari does this by hand, following the functional spec's "Setting up the token".

## Sources

- `construction/u7-github-profile/nfr-requirements/security-requirements.md`: NFR5.11 to NFR5.24, NFR6.11 to NFR6.14, NFR7.6, NFR8.7, NFR9.1, NFR10.17 to NFR10.23, NFR11.6 to NFR11.10, "Threats considered", "Decision: no automatic retry", "Decision: Environment secret", Assumptions 1 to 4.
- `construction/u7-github-profile/nfr-requirements/tech-stack-decisions.md`: TS-U7-1 to TS-U7-9 and its "Review fixes" (iteration 1).
- `construction/u7-github-profile/functional-design/functional-spec.md`: W2 to W5, "Setting up the token", "Messages", "Module layout", "What is testable without a network", the push check, edge cases, and the review fixes of iterations 1 and 2.
- `construction/u7-github-profile/functional-design/rules.md`: BR1.4, BR1.7, BR1.10, BR2.2, BR2.3, BR3.3, BR4.1 to BR4.7, BR5.1 to BR5.5, BR6.1 to BR6.6, BR7.1 to BR7.4, BR8.1 to BR8.5.
- `construction/u7-github-profile/functional-design/entities.md`: RemoteProfile, PreflightResult, PublishPlan, PublishReport, GitHubClient.
- `construction/u5-site-pages/nfr-design/security-design.md` (format: defence layers, threats table); U1 `security-requirements.md` (NFR5.1, NFR5.2, NFR5.4 to NFR5.6).
- Code: `src/lib/receipts/commit.ts` (`resolveBuildCommit`, `readGitHead`), `src/lib/brand/load.ts` (`displayEmail`, `plainEmail`), `.github/workflows/check.yml` (pinned SHAs, `persist-credentials: false`, `package-manager-cache: false`, `contents: read`), `eslint.config.ts`, `vitest.config.ts`, `package.json`.
- Memory: `project.md` Forbidden (never commit the GitHub token or any other secret); `team.md` Testing Posture and Deployment; construction phase rules (error handling at integration boundaries, validate input at system boundaries, no hardcoded secrets).

## Assumptions & Open Questions

1. **Interpretation: preflight failures not named by a rule.** BR4 names the statuses each check classifies. For any other preflight failure, for example a rate-limit 403 on the user read or an "unexpected answer", this design stops with `Stopped before any change: <operation>: GitHub answered <status> <message>`. That joins the stop prefix and the error format, both already in "Messages". 429 is grouped with 5xx as "GitHub did not answer", because it also means "run the workflow again".
2. **Interpretation: a fetch rejection is reported as the fixed text "network error"**, not with the runtime's own message. That message can carry the URL and lower-level detail, and NFR5.23 allows only the operation, the status and GitHub's message.
3. **Interpretation: `connectFromEnv` deletes `PROFILE_TOKEN` from the env object it reads.** This adds to BR4.2: the token cannot reach a child process started later in the run. It changes no message and no behaviour that a rule tests.
4. **Assumption, carried from the requirements:** GitHub masks secrets in logs, keeps the `profile` Environment's secret from jobs on other branches, and authorises the push advertisement by the token's Contents permission. NFR10.23's runs confirm all three once. The design does not depend on any of them for safety.
