# Security requirements: u1-skeleton

Builds on: `construction/u1-skeleton/functional-design/functional-spec.md` (Security and privacy), `inception/requirements-analysis/requirements.md` (NFR5, NFR6, NFR10), project rule "NEVER commit the GitHub token or any other secret; keep secrets in repository or host secrets."

The skeleton has no login, no forms, no server and no stored user data. Its security work is about the repository and the build: nothing secret goes in, nothing unexpected runs, and nothing private comes out.

## Requirements

| ID | Requirement | Pass/fail check |
|---|---|---|
| NFR5.1 | No secret is needed to build, check or preview the skeleton | `bun run check` passes in GitHub Actions with no repository secrets defined; the workflow file references no `secrets.` value |
| NFR5.2 | Secret files can't be committed by accident | `.gitignore` covers `.env`, `.env.*` (except `.env.example`) and `.vercel/`; there is no `.env` in the repository |
| NFR5.3 | The GitHub Actions job has the least access it needs | The workflow runs on `push` only (no `pull_request_target`), sets `permissions: contents: read`, checks out with `persist-credentials: false`, and has `timeout-minutes: 10` |
| NFR5.4 | Third-party steps in GitHub Actions can't change under us | Every third-party action is pinned to a full commit SHA, with its version in a comment |
| NFR5.5 | Only exact, reviewed dependency versions are installed | The lockfile is committed; GitHub Actions runs `bun install --frozen-lockfile`, and `vercel.json` sets Vercel's install command to the same, so both fail if the lockfile is out of date (Q3 A). The Bun version is pinned in `package.json` |
| NFR5.6 | GitHub warns about leaked secrets and vulnerable packages | Secret scanning, push protection and Dependabot security alerts are turned on for the repository; checked by Oskari in the repository settings at the skeleton checkpoint |
| NFR5.7 | Bad input stops the build instead of reaching the page | Brand data and the export are checked against Zod schemas at build time (Q1 A); an invalid file fails the build with a named field (functional-spec W2). The YAML parser reads plain data only (no custom tags) |
| NFR5.8 | The receipts command only reads the records | The command opens record files read-only, writes only `src/data/receipts.json` (and its temporary file) and imports no network module. A test checks it writes nothing when the record is invalid; a lint rule bans network modules in its source |
| NFR5.9 | The public records hold nothing private | Before the repository goes public (functional-design Q5 A), Oskari searches the committed `aidlc/` folder for local user paths, email addresses other than the parenthesis form, and tokens; the skeleton checkpoint lists the search and its result (NFR6, NFR8) |

## Threats considered

| Threat | Covered by |
|---|---|
| A token or key committed to the public repository | NFR5.1, NFR5.2, NFR5.6, project rule |
| A compromised dependency or action version | NFR5.4, NFR5.5, NFR5.6 |
| A workflow that can push or change the repository | NFR5.3 |
| Wrong or crafted data shown on the site | NFR5.7 |
| Private details in the published records | NFR5.9 |
| Private information published through the export | The export holds only counts, paths, a digest and a commit id (functional-spec, ADR-002) |
| Content injected into the page | Astro escapes text by default; the skeleton renders no raw HTML from data |

## Privacy (NFR6)

The skeleton adds no analytics, cookies, tracking or third-party requests. The homepage loads nothing from another site.

## Not in this Unit

The GitHub token and its scope (Unit 6), content review against C-01 to C-04 (before launch), and response headers on Vercel (Infrastructure Design).

## Revision 2 re-check (2026-12-17)

One requirement changes later; nothing changes in U1 now. Checked against requirements revisions 2 to 5, Domain Design revision 2 and Units revision 2:
- NFR5.1 to NFR5.9 (no secrets, locked-down Actions, bad input stops the run, public records) still hold. Revision 2 adds no secret and no network call to U1.
- NFR10.1 to NFR10.4 (performance-requirements.md) still hold for the skeleton homepage. The live loop graph, its script and its Lighthouse gate belong to U6 (Units revision 2), as does the one-script exception to the no-JavaScript and content security policy rules. U6 records that change to U1's policy in its own design, so these requirements need no edit now.
- **NFR10.2 changes when U6 lands.** NFR10.2 ("the homepage ships no JavaScript", in performance-requirements.md) holds for U1's own output. Revision 2 adds exactly one script, `/scripts/loops.js`, on Home and Work (FR4.5, ADR-010). U6 amends NFR10.2 and its built-page check to "no script other than `/scripts/loops.js`, and the page works without it". Until then, the check stays as written.
- Privacy (NFR6): the receipts export will carry audit-derived data from U3, but ADR-008 limits it to event type, stage and time, never text. That's a U3 requirement, not a U1 one.
- Unit numbers here predate revision 2; read them with the crosswalk in unit-of-work.md.
