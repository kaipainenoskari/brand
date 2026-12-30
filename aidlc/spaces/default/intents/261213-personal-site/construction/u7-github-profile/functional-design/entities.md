# Entities: u7-github-profile

Builds on: `functional-design-questions.md` (Q1-Q8, all A), `inception/domain-design/components.md` (GitHubProfile: ProfileReadme, ProfileFields), `inception/requirements-analysis/requirements.md` (FR1.2, FR7.1 rev 2 to FR7.4, NFR5), `inception/units-generation/unit-of-work.md` (U7), U2's brand data (`src/lib/brand/schema.ts`, `load.ts`, `drafts.ts`) and U4's writing (`src/lib/writing/types.ts`, `order.ts`).

GitHubProfile owns two entities from Domain Design, ProfileReadme and ProfileFields, and the value types the render and publish flows pass between them. It owns no stored data of its own: every value is derived from brand data and the writing at run time (ADR-006), and the only files it writes are the two committed render outputs under `out/github/`.

```yaml
entities:
  - name: ProfileReadme
    description: The profile README of the GitHub profile repository, rendered from brand data and the writing (FR7.1)
    owner: GitHubProfile
    identifier: repository
    source: rendered by the pure README renderer; committed as out/github/README.md; published to README.md at the root of the profile repository
    attributes:
      - { name: repository, type: string, required: true, unique: true, constraints: "always '<handle>/<handle>' from profile.handle, today 'kaipainenoskari/kaipainenoskari'; never configurable" }
      - { name: path, type: string, required: true, default: "README.md", constraints: "the root README only" }
      - { name: content, type: markdown text, required: true, constraints: "UTF-8 without BOM, LF line ends, exactly one trailing newline; holds no date, time, commit or receipt count, so equal inputs give equal bytes (BR1.1)" }
      - { name: renderedFromCommit, type: string, required: false, constraints: "the short build commit (7 hex characters); used only in the publish commit message, never inside content (BR5.4)" }
    constraints:
      - "content is a pure function of the brand data and the writing; it never reads the receipts export (Q3 A)"
      - "the email appears only as stored, in the parenthesis form; the plain address and 'mailto:' never appear (BR1.7)"

  - name: ProfileFields
    description: The three GitHub profile fields this run owns (FR7.2)
    owner: GitHubProfile
    identifier: login
    source: rendered by the pure fields renderer; committed as out/github/fields.json; published through the profile update
    attributes:
      - { name: login, type: string, required: true, constraints: "profile.handle; the token's account must be this login (BR4.3); not written to fields.json" }
      - { name: name, type: string, required: true, constraints: "profile.name" }
      - { name: bio, type: string, required: true, max: 160, constraints: "profile.shortBio; U2's schema already refuses more than 160 characters" }
      - { name: website, type: string, required: true, constraints: "profile.links.site, sent to GitHub as its 'blog' field" }
    constraints:
      - "location is never a field: it is not in this entity, not in fields.json and never in a request (BR2.2)"
      - "no other GitHub profile field (company, twitter, hireable) is read for comparison or sent"

  - name: ProfileProblem
    description: One reason the profile is not ready to publish. Render prints it as a warning; publish refuses on any (Q5 A)
    owner: GitHubProfile
    attributes:
      - { name: kind, type: enum, required: true, allowed: [brand-draft, site-address, piece-draft, missing-guide] }
      - { name: where, type: string, required: true, constraints: "a brand data field path such as 'profile.nowLine' or 'claims.0.statement', or a writing file path such as 'src/content/guides/loops.md'" }
      - { name: message, type: string, required: true, constraints: "one line; printed after 'profile: '" }

  - name: RenderResult
    description: What one render gives; the render-only command, the staleness check and the publish run all use it
    owner: GitHubProfile
    attributes:
      - { name: readme, type: ProfileReadme.content, required: true }
      - { name: fields, type: ProfileFields (name, bio, website), required: true }
      - { name: problems, type: list of ProfileProblem, required: true, constraints: "empty when ready to publish; in a fixed order: brand data field paths in file order, then writing files in README order" }

  - name: RemoteProfile
    description: What the publish run reads back from GitHub before it compares
    owner: GitHubProfile
    source: GitHub API through the GitHubClient port
    attributes:
      - { name: login, type: string, required: true }
      - { name: userId, type: integer, required: true, constraints: "the account's numeric id; builds the noreply commit address (BR5.2)" }
      - { name: name, type: string, required: false, constraints: "GitHub's null is read as empty text for compares; the probe sends only non-null values (BR4.5)" }
      - { name: bio, type: string, required: false, constraints: "null read as empty text" }
      - { name: website, type: string, required: false, constraints: "GitHub's 'blog'; null read as empty text" }
      - { name: defaultBranch, type: string, required: true }
      - { name: readme, type: markdown text, required: false, constraints: "absent when the profile repository has no root README.md" }
      - { name: readmeSha, type: string, required: false, constraints: "the file's blob id, sent with the write so a change in between is refused" }

  - name: PreflightResult
    description: The outcome of the checks that run before any change (Q1 A)
    owner: GitHubProfile
    attributes:
      - { name: status, type: enum, required: true, allowed: [ready, stopped] }
      - { name: failedCheck, type: enum, required: false, allowed: [not-in-actions, not-main, token-missing, token-refused, wrong-account, repo-unreadable, push-denied, profile-write-denied, github-unavailable], constraints: "set only when stopped" }
      - { name: message, type: string, required: false, constraints: "names the missing permission or setting; never holds the token" }
      - { name: remote, type: RemoteProfile, required: false, constraints: "set when ready; the values read during preflight, reused by the compare" }

  - name: PublishPlan
    description: The result of comparing the render with the remote profile (Q2 A)
    owner: GitHubProfile
    attributes:
      - { name: readme, type: enum, required: true, allowed: [create, update, same] }
      - { name: fieldChanges, type: list of field name, required: true, allowed: [name, bio, website], constraints: "only the fields whose rendered value differs from the remote value, in that fixed order" }

  - name: PublishReport
    description: What the publish run says at the end, in the log and in the run's summary page (Q7 A, Q8 A)
    owner: GitHubProfile
    attributes:
      - { name: outcome, type: enum, required: true, allowed: [nothing-changed, updated, refused, stopped, readme-failed, outcome-unknown, fields-failed] }
      - { name: readme, type: enum, required: true, allowed: [changed, unchanged, failed, unknown, not-tried], constraints: "unknown when a failed write could not be confirmed by the re-read (BR6.2)" }
      - { name: fields, type: map of field name to enum, required: true, allowed: [changed, unchanged, failed, not-tried] }
      - { name: lines, type: list of string, required: true, constraints: "the exact report lines of functional-spec 'Messages'" }
      - { name: error, type: string, required: false, constraints: "the failing operation, GitHub's status and its message; never request headers or the token (BR6.6)" }
      - { name: exitCode, type: integer, required: true, allowed: [0, 1], constraints: "0 only for nothing-changed and updated" }

  - name: GitHubClient
    description: The port the publish run talks to GitHub through; the real adapter calls the GitHub API, the test fake records every call and answers from fixtures
    owner: GitHubProfile
    attributes:
      - { name: getUser, type: operation, required: true, constraints: "returns login, user id, name, bio, website" }
      - { name: getRepository, type: operation, required: true, constraints: "takes '<handle>/<handle>'; returns default branch; fails as unreadable when the token cannot see it" }
      - { name: canPush, type: operation, required: true, constraints: "the push advertisement request of BR4.4; yes, no or unavailable; never writes" }
      - { name: getReadme, type: operation, required: true, constraints: "returns text and blob id, or absent; also used for the re-read after a failed write (BR6.2)" }
      - { name: putReadme, type: operation, required: true, constraints: "one commit with a message, on a branch, with the expected blob id when the file exists, and an explicit author and committer (the login and its noreply address, BR5.2)" }
      - { name: updateProfile, type: operation, required: true, constraints: "takes a subset of name, bio, website and returns the stored values; has no way to send location" }

relationships:
  - { from: RenderResult, to: ProfileReadme, cardinality: "1 to 1", direction: "render produces" }
  - { from: RenderResult, to: ProfileFields, cardinality: "1 to 1", direction: "render produces" }
  - { from: RenderResult, to: ProfileProblem, cardinality: "1 to 0..n", direction: "render reports" }
  - { from: PreflightResult, to: RemoteProfile, cardinality: "1 to 0..1", direction: "preflight reads" }
  - { from: PublishPlan, to: RenderResult, cardinality: "n to 1", direction: "compares" }
  - { from: PublishPlan, to: RemoteProfile, cardinality: "n to 1", direction: "compares" }
  - { from: PublishReport, to: PublishPlan, cardinality: "1 to 0..1", direction: "reports on" }
  - { from: ProfileReadme, to: "Profile, Claim (BrandData)", cardinality: "1 to 1", direction: "reads" }
  - { from: ProfileReadme, to: "Guide, Note (Writing)", cardinality: "1 to 2..5", direction: "reads the two guides and the latest three pieces" }
  - { from: ProfileFields, to: "Profile (BrandData)", cardinality: "1 to 1", direction: "reads" }
```

## Summary

- **ProfileReadme** and **ProfileFields** are the two Domain Design entities. Both are pure renders, committed under `out/github/` and compared against GitHub before any write.
- **ProfileProblem** and **RenderResult** carry the draft handling: one list of problems, shown as warnings by the render-only command and as reasons to refuse by the publish run.
- **RemoteProfile**, **PreflightResult**, **PublishPlan** and **PublishReport** are the publish run's working values: what GitHub holds now, whether the token may change it, what differs, and what happened.
- **GitHubClient** is the port that keeps every network call behind one interface, so every rule above it can be tested with a fake and no network.

Where the source data comes from:

| Value | Brand data or writing source |
|---|---|
| h1 | `profile.name` |
| Identity line | `profile.identityLine` |
| Method lines | the method title from `METHOD_TITLES` (shared with Home), then the guide with `workAnchor: '#agent-graph'`, then the guide with `'#loop'`: `title`, `slug`, `gist` |
| Claim lines | `claims[]` in file order: `label`, `statement`, `link.text`, `link.href` |
| Now | `profile.currentRole`, then `profile.nowLine` |
| Latest | U4's `latest(guides + notes, 3)`, the same call Home makes: `title`, `slug`, `gist` |
| Contact | `profile.email` (as stored), `profile.links.linkedin`, `profile.links.site` |
| Link base | `profile.links.site` |
| Fields | `profile.name`, `profile.shortBio`, `profile.links.site` |

Domain Design listed Receipts as a dependency of GitHubProfile for counts. Q3 A puts no numbers in the README, so this Unit reads nothing from the receipts export. The only Receipts code it uses is `resolveBuildCommit` (`src/lib/receipts/commit.ts`), for the commit message, and the import lint allows exactly that one module (BR7.1). This correction is recorded in `inception/domain-design/components.md` (review finding 10).
