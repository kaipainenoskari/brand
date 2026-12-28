# Functional spec: u7-github-profile

Builds on: `functional-design-questions.md` (Q1-Q8, all A), `entities.md` and `rules.md` in this folder, `inception/units-generation/unit-of-work.md` (U7), `inception/requirements-analysis/requirements.md` (FR1.2, FR7.1 rev 2 to FR7.4, NFR5), `inception/domain-design/components.md` (GitHubProfile, run order) and `decisions.md` (ADR-005, ADR-007), `ideation/rough-mockups/wireframes.md` ("GitHub profile"), `inception/refined-mockups/mockups.md` ("Off-site outputs").

## Scope

U7 is a `library` Unit: the GitHubProfile component. It delivers:
- a pure renderer for the profile README and the three profile fields;
- `bun run profile`, the render-only command that writes `out/github/README.md` and `out/github/fields.json` (committed), and `profile:check`, the step of `bun run check` that fails when they are stale;
- the publish run, started by hand from the `profile.yml` workflow on GitHub Actions, which checks the token before any change, compares, writes only what differs, and reports.

It does not set pinned repositories (by hand, listed by U8), does not compare the README with the site (U9), and does not change brand data, the writing or the site. There is no user story file for this project, so this Unit implements requirements, not stories.

## Workflows

### W1. Render (pure)

Input: the loaded brand data (`LoadedBrandData` from U2's loader) and the loaded writing (`LoadedWriting` from U4's loader). Output: a RenderResult.

1. Work out the site base from `profile.links.site` (BR1.8). It is usable only when it is not a draft and is an https origin; otherwise every site link is drawn as plain text (BR1.9).
2. Pick the method guides: the guide with `workAnchor: '#agent-graph'`, then the one with `'#loop'`, each headed by its title from the shared `METHOD_TITLES` (BR1.3, BR1.12).
3. Pick the latest pieces with U4's `latest(guides + notes, 3)`, the call Home makes (BR1.6).
4. Write the README lines in the fixed order of BR1.2, escaping every value (BR1.10), and join them with LF and one trailing newline (BR1.11).
5. Build the fields `{ name, bio, website }` (BR2.1).
6. Collect the problems (BR3.1) in a fixed order: brand data paths in file order, then the writing files in the order the README uses them.

The render reads no file, clock or environment variable, and never the receipts export (BR1.1).

### W2. `bun run profile` (render-only)

1. Load brand data and writing with their own loaders. A loader failure prints `profile: <loader message>`, writes nothing and exits 1 (BR3.4).
2. Render (W1).
3. Print one `profile: <problem>` warning per problem (BR3.2).
4. Write `out/github/README.md` and `out/github/fields.json` (BR7.1, BR7.2), creating the folder when missing.
5. Print `profile: wrote out/github/README.md and out/github/fields.json (<n> warning(s))` and exit 0.

No token, no network (BR7.1).

### W3. `profile:check` (inside `bun run check`)

1. Load and render as in W2 steps 1 and 2.
2. Print the problems as warnings; they do not fail the check (BR7.3).
3. Read each committed file, reading CR LF as LF. If a file is missing or differs from the render, print `profile: out/github/<file> is out of date; run bun run profile and commit it` and exit 1.
4. Otherwise print `profile:check: out/github is up to date (<n> warning(s))` and exit 0.

Because `bun run check` runs on every push in `check.yml` and on Vercel, a brand data or writing change committed without a fresh `bun run profile` fails the check, and the commit that changes the README shows the change in its own diff (Q6 A, FR1.2).

### W4. Publish (the `profile.yml` run)

```mermaid
stateDiagram-v2
  [*] --> Rendering
  Rendering --> Refused: any problem (BR3.3)
  Rendering --> Preflight: no problem
  Preflight --> Stopped: first failed check (BR4.6)
  Preflight --> CompareReadme: all checks pass
  CompareReadme --> WriteReadme: create or update
  CompareReadme --> CompareFields: same
  WriteReadme --> RereadReadme: write fails (BR6.2)
  RereadReadme --> CompareFields: now equals the render
  RereadReadme --> ReadmeFailed: still the compared blob
  RereadReadme --> OutcomeUnknown: anything else, or the re-read fails
  WriteReadme --> CompareFields: written
  CompareFields --> WriteFields: some differ
  CompareFields --> Done: none differ
  WriteFields --> FieldsFailed: update fails or stored values differ (BR6.3, BR2.3)
  WriteFields --> Done: stored
  Refused --> [*]
  Stopped --> [*]
  ReadmeFailed --> [*]
  OutcomeUnknown --> [*]
  FieldsFailed --> [*]
  Done --> [*]
```

Text version of the diagram: render; refuse on any problem; otherwise run the preflight checks in order and stop at the first failure; otherwise compare and write the README, then compare and write the fields; end as nothing changed, updated, or one of the failure states. Refused and Stopped change nothing. A failed README write is followed by one re-read: ReadmeFailed means the re-read shows nothing changed, and OutcomeUnknown means GitHub could not confirm the file, so Oskari checks it by hand. FieldsFailed may leave the README changed and says so.

Steps:
1. **Render.** Load and render as in W2 steps 1 and 2, in memory only. Any problem: refuse (BR3.3). The token is not read yet.
2. **Preflight, in this order (BR4.6).** Each failure prints `Stopped before any change: <message>`, writes the summary, exits 1.
   1. Running in GitHub Actions on `refs/heads/main` (BR4.1).
   2. `PROFILE_TOKEN` present (BR4.2).
   3. Read the authenticated user. 401, or a login other than `profile.handle`: stop (BR4.3). Keep the user id and the current name, bio and website.
   4. Read the repository `<handle>/<handle>`, built from `profile.handle`. Keep its default branch. Not found or not readable: stop (BR4.4).
   5. The push check (BR4.4): `GET https://github.com/<handle>/<handle>.git/info/refs?service=git-receive-pack` with HTTP Basic authentication, user name `x-access-token`, password the token. 200: may push. 401, 403 or 404: stop as push denied. Anything else: stop as "GitHub did not answer".
   6. Send back the kept values that are not null, unchanged, in one profile update; when all three are null, send name as empty text (BR4.5). Refused: stop.
   Any network error, timeout or 5xx: stop as "GitHub did not answer" (BR4.7).
3. **Compare the README (BR5.1).** Read `README.md` from the default branch, keep its blob id. Absent: create. Different bytes: update. Equal: same.
4. **Write the README (BR5.2).** Only on create or update: one commit on the default branch, message `Update profile from brand@<short commit>` (BR5.4), sending the kept blob id when the file existed, with author and committer set to the login and its GitHub noreply address. Failure: read the README again (BR6.2). If it now equals the render, the write landed and the run goes on. If it is still the compared blob, report nothing changed. Otherwise, or if the re-read fails, report "Outcome unknown". In both failure cases the fields are not tried and the run exits 1.
5. **Compare the fields (BR5.3).** Compare the rendered name, bio and website with the values kept in step 2.3.
6. **Write the fields.** Only the differing ones, in one update. Then compare what GitHub returns with what was sent (BR2.3). Failure: report which part succeeded, exit 1 (BR6.3).
7. **Report.** Print the report lines and append them to the summary page (BR6.4, BR6.5). Exit 0 for nothing changed and updated, 1 otherwise.

Running it again is always safe: every write is preceded by a compare, so a second run after a success reports "Nothing changed", and a second run after a field failure skips the README and finishes the fields (FR7.4).

### W5. The `profile.yml` workflow

A separate workflow, never part of `check.yml` (Q7 A, BR8.1 to BR8.4):
1. Trigger: `workflow_dispatch` only, no inputs.
2. Workflow permissions: `contents: read`. Concurrency group `profile`, never cancelling a run in progress. One job, `publish`, on `ubuntu-latest`, timeout 15 minutes, with `environment: profile`.
3. Steps: main guard (fails unless `github.ref` is `refs/heads/main`); checkout with `persist-credentials: false`; set up Node and Bun from `package.json`, as in `check.yml`, with the same pinned action versions; `bun install --frozen-lockfile`; `bun run check`; publish.
4. `PROFILE_TOKEN` is a secret of the `profile` Environment, not a repository secret. GitHub hands it only to jobs that use that Environment, and the Environment's deployment branches are limited to `main`, so a run on any other branch is refused by GitHub before the job starts (BR8.2). Inside the job, only the publish step has it in its environment (BR8.4).

Illustrative shape of the publish step only (the full file is written in Code Generation):

```yaml
      - name: Publish the GitHub profile
        run: bun run profile:publish
        env:
          PROFILE_TOKEN: ${{ secrets.PROFILE_TOKEN }}
```

### Setting up the token (Q1 A; done by Oskari by hand in GitHub settings)

No code creates the token, the Environment or the secret. Oskari does it once, before the first publish:

1. **Create the token.** On GitHub: profile picture, **Settings**, **Developer settings**, **Personal access tokens**, **Fine-grained tokens**, **Generate new token**.
   - Token name: `brand profile publish`. Expiration: a date, for example 90 days.
   - Resource owner: `kaipainenoskari`.
   - Repository access: **Only select repositories**, then `kaipainenoskari/kaipainenoskari`.
   - Repository permissions: **Contents: Read and write** (Metadata: Read-only is added by GitHub).
   - Account permissions: **Profile: Read and write**. Nothing else.
   - Generate, and copy the token once. Do not save it anywhere else.
2. **Create the Environment.** In the `kaipainenoskari/brand` repository: **Settings**, **Environments**, **New environment**, name `profile`, **Configure environment**. Deployment-branch limits on Environments work on the free plan because this repository is public; if it is ever made private, the limit needs a paid plan and the main-only step guard (BR8.2) is then the only gate.
   - Deployment branches and tags: **Selected branches and tags**, **Add deployment branch or tag rule**, branch pattern `main`.
   - No required reviewers are needed: the run is already started by hand.
3. **Add the secret.** On the same Environment page: **Environment secrets**, **Add environment secret**, name `PROFILE_TOKEN`, paste the token, **Add secret**. Do not add it as a repository secret.
4. **Check.** Start the workflow from `main` (Actions, `profile`, **Run workflow**). The first run with today's drafts is refused by BR3.3, which shows the workflow runs and needs no token yet.

When the token expires, the run stops with BR4.3's message; the fix is a new token pasted over the same Environment secret.

Profile write is the narrowest permission GitHub offers for the profile fields. It would also allow location and other fields; the code never sends them (BR2.2). The token is never on Oskari's computer: publish refuses to run outside GitHub Actions (BR4.1), and the render-only command needs no token.

## The README

### Template

Placeholders are in angle brackets; `<site>` is the site origin from BR1.8. Every value is escaped by BR1.10.

```markdown
<!-- Generated from brand data by bun run profile in kaipainenoskari/brand. Edits here are overwritten. -->

# <profile.name>

<profile.identityLine>

## The method

- **Agent graph**: [<agent-graph guide title>](<site>/guides/<slug>/) · <gist>
- **Loop**: [<loop guide title>](<site>/guides/<slug>/) · <gist>

## The proof

- **<claim label>**: <claim statement> [<claim link text>](<site><claim link href>)
  (one line for each of the four claims, in brand data order)

## Now

<profile.currentRole>

<profile.nowLine>

## Latest guides and notes

- [<title>](<site>/guides/<slug>/): <gist>
  (the same three pieces as Home, in Home's order)

## Contact

<profile.email as stored> · [LinkedIn](<links.linkedin>) · [Site](<site>)
```

The two indented lines in brackets are notes on the template, not output.

### Example rendered from today's brand data

Today `links.site` and `links.linkedin` are drafts, so every link is drawn as plain text (BR1.9). The latest three are the two guides and "Agent workflows I tried": all five pieces have the same date, so guides come first, then notes by title (U4 BR3.1).

```markdown
<!-- Generated from brand data by bun run profile in kaipainenoskari/brand. Edits here are overwritten. -->

# Oskari Kaipainen

TODO: Applied-AI engineer who takes ownership and builds trust, on his way to scaling that to team level.

## The method

- **Agent graph**: Agent graphs · TODO: one line on how an orchestrator directs specialist subagents that share saved context.
- **Loop**: Loops · TODO: one line on drafting and reviewing at every step, with a person deciding at the gates they keep.

## The proof

- **Ownership**: TODO: claim statement See the record
- **Trust**: TODO: claim statement See the record
- **Applied AI**: TODO: claim statement See the notes
- **Scaling to team**: TODO: claim statement See 'At Smartly'

## Now

TODO: current role

TODO: the "now" line for the GitHub README

## Latest guides and notes

- Agent graphs: TODO: one line on how an orchestrator directs specialist subagents that share saved context.
- Loops: TODO: one line on drafting and reviewing at every step, with a person deciding at the gates they keep.
- Agent workflows I tried: TODO: one line on the agent workflows tried and what failed.

## Contact

oskari.kaipainen(at)hotmail.com · LinkedIn · Site
```

Once the site address is set, for example to `https://example.test`, the Ownership line becomes `- **Ownership**: <statement> [See the record](https://example.test/work#timeline)`, and the Loop method line becomes `- **Loop**: [Loops](https://example.test/guides/loops/) · <gist>`.

`out/github/fields.json` for today's data:

```json
{
  "name": "Oskari Kaipainen",
  "bio": "TODO: short bio, at most 160 characters",
  "website": "TODO: site URL once the domain is chosen"
}
```

Problems printed for today's data (render warns, publish refuses):

```
profile: brand data profile.identityLine is a draft
profile: brand data profile.currentRole is a draft
profile: brand data profile.nowLine is a draft
profile: brand data profile.shortBio is a draft
profile: brand data profile.links.linkedin is a draft
profile: brand data profile.links.site is a draft
profile: brand data claims.0.statement is a draft
profile: brand data claims.1.statement is a draft
profile: brand data claims.2.statement is a draft
profile: brand data claims.3.statement is a draft
profile: src/content/guides/agent-graphs.md is a draft
profile: src/content/guides/loops.md is a draft
profile: src/content/notes/agent-workflows-tried.md is a draft
```

## Messages

Every message the Unit prints. `<…>` is filled in; everything else is fixed text (it goes into one fixed-text module, as U5's `copy.ts` does for the site).

| When | Message |
|---|---|
| Problem: used draft | `brand data <path> is a draft` |
| Problem: site address | `brand data profile.links.site must be the site's address only, like https://example.test (found <value>)` |
| Problem: missing guide | `no guide has workAnchor '<anchor>', so the README has no <agent graphs \| loops> line` |
| Problem: draft piece | `<file> is a draft` |
| Render done | `profile: wrote out/github/README.md and out/github/fields.json (<n> warning(s))` |
| Check stale | `profile: out/github/<file> is out of date; run bun run profile and commit it` |
| Check passed | `profile:check: out/github is up to date (<n> warning(s))` |
| Loader failure | `profile: <loader message>` |
| Refused | `profile: refusing to publish: <n> problem(s)`, the problem lines, then `Nothing changed.` |
| Not in Actions | `Stopped before any change: publish runs only in the profile workflow on GitHub Actions; use bun run profile to preview` |
| Not main | `Stopped before any change: publish runs only on main (this run is on <ref>)` |
| No token | `Stopped before any change: PROFILE_TOKEN is not set. Add it as a secret of the 'profile' environment in <GITHUB_REPOSITORY>'s settings` |
| Token refused | `Stopped before any change: PROFILE_TOKEN was refused by GitHub (401): it is wrong or has expired` |
| Wrong account | `Stopped before any change: PROFILE_TOKEN belongs to <login>, not <handle>` |
| Repository unreadable | `Stopped before any change: PROFILE_TOKEN cannot read <handle>/<handle>: give it access to that repository with Contents set to Read and write` |
| Push denied | `Stopped before any change: PROFILE_TOKEN cannot push to <handle>/<handle>: set its Contents permission to Read and write` |
| Profile denied | `Stopped before any change: PROFILE_TOKEN cannot update the profile: set its account permission Profile to Read and write` |
| Probe changed a value | `Stopped before any change: the profile probe changed a value; check the profile by hand` |
| GitHub down | `Stopped before any change: GitHub did not answer (<status or error>); run the workflow again` |
| Nothing changed | `Nothing changed: README unchanged, name unchanged, bio unchanged, website unchanged` |
| Updated | `Profile updated: README <changed\|unchanged>, name <…>, bio <…>, website <…>` and, when the README changed, `README commit: Update profile from brand@<short commit>` |
| README failed | `Nothing changed: README update failed: <error>. Fields not tried.` |
| README outcome unknown | `Outcome unknown: README update failed: <error>, and GitHub did not confirm the file. Check README.md in <handle>/<handle> by hand, then run the workflow again. Fields not tried.` |
| Fields failed, README changed | `README updated, fields not updated: <error>. Run the workflow again to finish.` |
| Fields failed, README unchanged | `Nothing changed: README unchanged, fields not updated: <error>` |
| Stored value differs | `<field>: GitHub stored a different <field>` (as the `<error>` of the line above) |
| Error format | `<operation>: GitHub answered <status> <message>` |

The summary page section starts with the heading `GitHub profile publish` and holds the same lines (BR6.5). The probe's message is a defence: sending the values GitHub just returned should never change one, but if it does, the run stops rather than going on with a profile it did not expect. The profile repository's own README is the one place the profile lives, so the report carries no link to the site.

## Module layout (proposal for Code Generation)

| Module | Holds | Pure | Network |
|---|---|---|---|
| `src/lib/github/markdown.ts` | escaping (BR1.10), link or plain label (BR1.9), site base (BR1.8) | yes | no |
| `src/lib/github/readme.ts` | `renderReadme(brand, writing)` (BR1.1 to BR1.11) | yes | no |
| `src/lib/github/fields.ts` | `renderFields(brand)`, `fieldsJson(fields)` (BR2.1, BR7.2) | yes | no |
| `src/lib/github/problems.ts` | `findProblems(brand, writing)` (BR3.1) | yes | no |
| `src/lib/github/render.ts` | `render(brand, writing): RenderResult` | yes | no |
| `src/lib/github/copy.ts` | every fixed message above | yes | no |
| `src/lib/github/client.ts` | the `GitHubClient` interface and `GitHubError` (status, message, operation) | types only | no |
| `src/lib/github/compare.ts` | `planPublish(render, remote): PublishPlan` (BR5.1, BR5.3) | yes | no |
| `src/lib/github/publish.ts` | `preflight` and `publish(render, client, env, summary)`: the order, the reports, the exit code (BR3.3, BR4, BR5, BR6) | yes, given the client and env | only through the client |
| `scripts/github/api.ts` | the real GitHubClient: GitHub REST calls with a 30-second limit each, the push check, the token held in a closure | no | yes, the only module that may |
| `scripts/github/render.ts` | `bun run profile` and `bun run profile:check` (`--check`) | no (files) | no |
| `scripts/github/publish.ts` | `bun run profile:publish`: reads env, builds the adapter, appends the summary, sets the exit code | no | through api.ts |
| `.github/workflows/profile.yml` | W5 | | |

`package.json` gains `profile`, `profile:check` and `profile:publish`, and `check` gains `bun run profile:check` after `writing:check`.

The link path of a piece (`/guides/<slug>/`) is Home's `pieceHref`, today in `src/lib/site/views/home.ts`, and the method titles are Home's `METHOD_TITLES`, today in `src/lib/site/copy.ts`. Proposal: move `pieceHref` to `src/lib/writing/paths.ts` and `METHOD_TITLES` next to `WORK_ANCHORS` in the writing library, with Home importing both from there (BR1.12). Then `src/lib/github` reads only `src/lib/brand`, `src/lib/writing` and `src/lib/receipts/commit.ts`, never the site library, and the README and Home can never build different piece links or method titles. The import lint for `src/lib/github` allows exactly that one receipts module, `commit.ts` (BR7.1).

### What is testable without a network

Everything except `scripts/github/api.ts`. The publish tests drive `publish()` with a fake GitHubClient that answers from fixtures and records every call in order (operation, arguments, never a token), and with a fake environment and summary file. That covers every BR4, BR5 and BR6 rule, including "nothing was written" and "the fields were not tried", by asserting on the recorded calls. The render tests use small brand and writing fixtures plus golden files. The workflow rules BR8.1 to BR8.4 are checked by a test that parses `.github/workflows/*.yml`. `api.ts` is kept thin (request building and status mapping) and unit-tested against a stubbed `fetch`; its real behaviour against GitHub is checked by hand in Build and Test. Three runs there are required, not optional: one with the real token, one with a token whose Contents permission is read only (must stop at the push check), and one with a token without Profile write (must stop at the probe). Each failing run must change nothing.

The push check (BR4.4): GitHub's repository read reports the account's role on the repository, which is admin for Oskari's own repository whatever the token allows, so it cannot show a read-only token. The adapter therefore asks GitHub's git service for the push advertisement of the profile repository, the first request `git push` makes before it sends anything:
- Request: `GET https://github.com/<handle>/<handle>.git/info/refs?service=git-receive-pack`, no body.
- Authentication: HTTP Basic, user name `x-access-token`, password the token (the form GitHub accepts for tokens over git HTTPS).
- Answer: 200 means the token may push; 401, 403 or 404 means it may not (push-denied); any other status, a network error or the 30-second limit means GitHub did not answer (BR4.7).
It sends no objects and changes nothing. Safety does not depend on this check alone: the README is written first and a refused README write leaves nothing changed (BR6.2); the check makes the message name the permission before anything is tried.

## Entity relationships (derived from `entities.md`)

```mermaid
erDiagram
  RenderResult ||--|| ProfileReadme : produces
  RenderResult ||--|| ProfileFields : produces
  RenderResult ||--o{ ProfileProblem : reports
  PreflightResult ||--o| RemoteProfile : reads
  PublishPlan }o--|| RenderResult : compares
  PublishPlan }o--|| RemoteProfile : compares
  PublishReport ||--o| PublishPlan : "reports on"
```

Text version: one render gives one README, one set of fields and any number of problems. Preflight reads the remote profile. The plan compares the render with the remote profile, and the report says what happened to the plan.

## Rules summary (derived from `rules.md`)

| Group | Rules | What they settle |
|---|---|---|
| README content | BR1.1 to BR1.12 | pure render; block order and Home headings; method lines from the guides with Home's method titles; claims without numbers; current role and now line; Home's latest three; email in the (at) form; absolute links from an origin; draft links as text; escaping; file format |
| Fields | BR2.1 to BR2.3 | name, bio, website from brand data; never location; stored values must match |
| Drafts | BR3.1 to BR3.4 | which drafts count; render warns; publish refuses before the token; loader failures stop |
| Preflight | BR4.1 to BR4.7 | Actions on main; token present; right account; read and push; same-values probe; fixed order; no retry |
| Compare and write | BR5.1 to BR5.5 | byte compare; one commit with the fixed message; only differing fields; short commit; "Nothing changed" |
| Order and reports | BR6.1 to BR6.6 | README first; partial-failure reports; success report; summary page; safe error text |
| Render-only and staleness | BR7.1 to BR7.4 | two committed files with no token or network; fields.json format; check fails when stale; publish sends the checked render |
| Workflow and secret | BR8.1 to BR8.5 | workflow_dispatch only; main only; step order; only the publish step has the token; no secret logged or committed |

## Edge cases

| Case | Behaviour |
|---|---|
| The profile repository has no README yet | Plan create; one commit adds it (BR5.1). |
| The profile repository does not exist | Stopped at the repository read (BR4.4). Oskari creates `kaipainenoskari/kaipainenoskari` by hand. |
| The README was edited by hand on GitHub | It differs, so the next publish overwrites it in one commit; the first-line comment says edits are overwritten. |
| The README changes between compare and write | GitHub refuses the write because the blob id no longer matches; the re-read shows a third text, so the run reports "Outcome unknown" and does not try the fields (BR5.2, BR6.2). Oskari looks at the file; re-running then overwrites it. |
| The README write times out but did land | The re-read finds the rendered text, so the README counts as changed and the fields go ahead (BR6.2). |
| GitHub has no name, bio or website at all | The probe sends name as empty text, which leaves the profile as it was (BR4.5). |
| Two runs started together | The concurrency group queues the second; it finds nothing changed (BR8.4, BR5.5). |
| GitHub normalises a field value (for example trims spaces) | The stored value differs, so the field is reported failed (BR2.3). The fix is in brand data. |
| GitHub returns null for an empty field | Read as empty text for the compare and the probe (entities RemoteProfile). |
| `links.site` written with a trailing slash | Accepted as the origin; links never get a double slash (BR1.8). |
| `links.site` has a path, query or fragment | A site-address problem: render warns and draws plain text, publish refuses (BR1.8, BR3.1). |
| Fewer than three guides and notes | The block lists those there are; none gives "No guides or notes yet." (BR1.6). |
| A method guide is missing | Its line is left out and a problem raised; publish refuses (BR1.3, BR3.1). |
| A value holds Markdown characters or a line break | Escaped, kept on one line (BR1.10). |
| Windows checkout with CR LF line ends | `profile:check` reads CR LF as LF, so it does not fail on line ends alone (BR7.3). |
| Prettier and the generated files | `prettier --check .` in `bun run check` would reformat `out/github/`; Code Generation adds `out` to `.prettierignore` so the generator alone decides their format. |
| The token has expired | Stopped with the 401 message (BR4.3). |
| The token is for another account | Stopped, naming both logins (BR4.3). |
| GitHub is down or rate-limits the run | Preflight: stopped as "did not answer" or with GitHub's message (BR4.7, BR6.6). Later: reported as the README or field failure. Nothing retries; re-running is safe. |
| Publish started from a branch other than main | GitHub refuses the `profile` Environment for that branch, so the job does not get the secret; the first step fails too, and publish itself checks again (BR8.2, BR4.1). |
| Someone runs `bun run profile:publish` on a laptop | Stopped: not in GitHub Actions (BR4.1). There is no token there anyway. |
| A push to `main` changes brand data | `check.yml` runs; the profile is not touched (BR8.1, FR7.3). |

## Requirement coverage

| Requirement | Covered by | How |
|---|---|---|
| FR1.2 (README side) | BR1.1, BR1.5, BR3.1, BR7.3, BR7.4 | The README shows the current role at the top of "Now", and BR1.5's test changes the role once and sees the README change (FR1.2's own pass example). The check fails until the committed render is refreshed, and publish sends the render of the checked commit. |
| FR7.1 (rev 2) | BR1.1 to BR1.12, BR3.1, BR3.2 | Identity line, agent graphs and loops lines from the guides, four claims linking to the site, current role and now line, Home's latest three, contact; drafts shown as warnings. |
| FR7.2 | BR2.1, BR2.2, BR2.3, BR5.3, BR7.2 | name, bio, website from brand data; location never sent; stored values verified. |
| FR7.3 | BR4.1, BR8.1, BR8.2, BR8.3, BR7.4 | Manual GitHub Actions run (the design's choice), main only; a push alone never changes the profile. |
| FR7.4 | BR3.3, BR3.4, BR4.2 to BR4.7, BR5.1 to BR5.5, BR6.1 to BR6.6, BR2.3 | Token problems stop before any change and name the permission; partial failures say which part succeeded; re-runs change nothing that is already right. |
| NFR5 | BR4.1, BR4.2, BR6.6, BR7.1, BR8.2, BR8.4, BR8.5 | The token lives only in the `profile` Environment's secret, limited to main, reaches only the publish step, never leaves memory, and is never needed locally. |
| NFR6 (constraint) | BR1.7, BR2.2, BR5.2 | Email only in the (at) form; the commit author is the GitHub noreply address, never the brand data email; never location. |

## Hand-offs

- **U9 consistency check:** calls `render()` (never publish) after its fresh build and compares the README with the site's claims, method lines and latest list (ADR-007).
- **U8 LinkedIn checklist:** may reuse `src/lib/github/markdown.ts` escaping if it needs the same, as ADR-005 expects; U7 does not depend on U8.
- **NFR Requirements for U7:** the 30-second call limit, the 15-minute job timeout and the token's expiry are taken up there.
- **Build and Test (required):** three manual publish runs from `main` - the real token; a token with Contents read only (must stop at the push check); a token without Profile write (must stop at the probe) - plus one start from another branch, which must not reach the publish step. These confirm BR4.4, BR4.5 and BR8.2 against GitHub itself.
- **Oskari, by hand in GitHub settings:** the token, the `profile` Environment limited to `main`, and its `PROFILE_TOKEN` secret ("Setting up the token").
- **Operation:** when the domain is chosen, `links.site` stops being a draft; until then publish refuses by design.

## Sources

- `functional-design-questions.md` in this folder: Q1 to Q8, all answered "A (recommended)" by Oskari.
- `inception/units-generation/unit-of-work.md`, U7 section, and `unit-of-work-story-map.md` rows FR1.2 and FR7.1 to FR7.4.
- `inception/requirements-analysis/requirements.md`: FR1.2, FR7.1 (rev 2) to FR7.4, NFR5, NFR6.
- `inception/domain-design/components.md`: GitHubProfile, ProfileReadme, ProfileFields, run order; `decisions.md`: ADR-005, ADR-006, ADR-007.
- `ideation/rough-mockups/wireframes.md` "GitHub profile"; `inception/refined-mockups/mockups.md` "Off-site outputs".
- Code: `src/lib/brand/schema.ts`, `load.ts`, `drafts.ts`; `src/lib/writing/order.ts`, `types.ts`, `schema.ts`; `src/lib/site/views/home.ts`, `profile.ts`; `src/lib/receipts/commit.ts`; `src/data/brand.yaml`; `src/content/guides/`, `src/content/notes/`; `.github/workflows/check.yml`; `package.json`; `vercel.json`; `.prettierignore`.
- Memory: `team.md` (Testing Posture, Deployment: "For the GitHub profile, revert and let the Action publish again"), `project.md` Forbidden (never commit the GitHub token or any other secret).

## Assumptions & Open Questions

- **Settled, the current role.** Oskari chose to show the current role at the top of "Now" (review finding 1, option A), so FR1.2's own pass example holds (BR1.5, BR3.1).
- **Open question, the push check is confirmed against GitHub in Build and Test.** BR4.4 relies on GitHub refusing the push advertisement to a token without Contents write; the required under-scoped run in Build and Test confirms it. If GitHub answers it differently, the fallback is safe: the README write is the first change, and a refused write leaves nothing changed (BR6.2).
- **Assumption on drafts in the latest list.** Q5 A's "never a draft" is read as: the README lists the same three pieces as Home (so U9 can compare them), and a draft among them stops publish. The alternative, skipping drafts to pick other pieces, would make the README and Home disagree and was Q5 B's direction.

## Review fixes (iteration 1, NOT-READY: 1 Major, 9 Minor)

| # | Severity | Finding | Fix |
|---|---|---|---|
| 1 | Major | FR1.2's pass example (changing the current role updates the README) failed by design but was marked covered | Oskari chose option A (message caba9b63): the current role is the first paragraph of "Now". BR1.5 now renders `currentRole` then `nowLine` and carries FR1.2's own test; BR3.1 counts `profile.currentRole` as used, so a draft role is a problem. Template, example, problem list, coverage and traceability updated. |
| 2 | Minor | A failed README write could have landed, so "Nothing changed" could be wrong | BR6.2: after a failed write the run reads README.md again; equal to the render means it landed and the fields go on, the compared blob means nothing changed, anything else or a failed re-read reports "Outcome unknown". New outcome `outcome-unknown` in entities and the state diagram. |
| 3 | Minor | The probe would send null values, and the all-null case was undefined | BR4.5: the probe sends only the non-null keys with the values read; when all three are null it sends name as empty text, which leaves the profile as it was. Null and empty text count as equal. |
| 4 | Minor | The push check was not specified precisely, and the real-GitHub run was optional | BR4.4 and the module section give the URL, Basic authentication with `x-access-token`, and the mapping 200 yes, 401/403/404 no, anything else did-not-answer. The under-scoped-token runs in Build and Test are now required. |
| 5 | Minor | The Contents API commit author was left to GitHub's default | BR5.2: author and committer are set to the login and its GitHub noreply address (`<id>+<login>` at `users.noreply.github.com`); the brand data email is never sent to GitHub. RemoteProfile gains `userId`. |
| 6 | Minor | Escaping missed line-start Markdown, `&`, `~` and bare URLs | BR1.10 now escapes `&`, `~` and the pipe character too, line-start `#`, `-`, `+`, `>` and `1.`/`1)`, and stops bare URLs becoming autolinks; its test covers each. |
| 7 | Minor | The digit test would fail on digits in an href or domain; the repository name was typed | BR1.4's test reads only the visible text, with link targets removed. BR4.4 builds the repository as `<handle>/<handle>` from brand data, messages use `<handle>/<handle>`, and a test with another handle checks it. |
| 8 | Minor | A repository secret is readable by any workflow; main-only rested on a step | `PROFILE_TOKEN` is now a secret of the GitHub Environment `profile`, whose deployment branches are limited to `main` (BR8.2, BR8.4, W5). "Setting up the token" gives the exact steps Oskari takes by hand in GitHub settings. |
| 9 | Minor | Method line titles could drift from Home's method cards | New BR1.12: the lines start with the method title from one `METHOD_TITLES` constant, moved to the writing library and shared with Home, so U9 can compare. |
| 10 | Minor | The dropped Receipts dependency was not recorded upstream | A note is appended to `inception/domain-design/components.md`: GitHubProfile uses only `resolveBuildCommit` from Receipts. BR7.1 says the import lint allows exactly `src/lib/receipts/commit.ts`. |

## Review fixes (iteration 2, READY: 0 Major, 4 Minor)

| # | Severity | Finding | Fix |
|---|---|---|---|
| 1 | Minor | The diary's open question about the current role was stale | `memory.md` now records Oskari's choice A (message caba9b63). |
| 2 | Minor | Environment deployment-branch rules on a private repository need a paid GitHub plan | Added to "Setting up the token", step 2: this works on the free plan because `kaipainenoskari/brand` is public; if the repository is ever made private, the `main` limit needs a paid plan or the main-only step guard (BR8.2) becomes the only gate. |
| 3 | Minor | Home's "Now" block does not show `currentRole`, but the README does | Hand-off to U9: the consistency check compares the README's now line with Home's now line, and checks the README's role line against `profile.currentRole` in brand data (not against Home). Home may add the role later without changing this rule. |
| 4 | Minor | The push check calls a git endpoint that may reject unknown clients | The API adapter sends a fixed `User-Agent: brand-profile-publish` on every request, including the push check, and the stubbed-fetch test asserts it. The required real-token run in Build and Test confirms GitHub accepts it. |
