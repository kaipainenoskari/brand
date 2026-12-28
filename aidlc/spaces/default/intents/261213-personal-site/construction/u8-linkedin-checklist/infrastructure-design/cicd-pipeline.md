Builds on: `construction/u8-linkedin-checklist/nfr-design/security-design.md` ("Defence layers", "No network and no secrets", "Staleness and the check command", "Durable writes", "Mark published", "Performance", "Accepted residual risks", "Not designed here"), `nfr-design/logical-components.md` ("Package scripts", "Vitest configuration", "Moving the shared helpers", "Failure behaviour" and its "Review fixes", which override earlier text), `functional-design/functional-spec.md` (Scope and "FR8.1 refined", W2 to W5, "Module layout", "Hand-offs", both "Review fixes" sections), `inception/domain-design/components.md` (LinkedInChecklist, ConsistencyCheck), U7's `infrastructure-design/cicd-pipeline.md` (format, "The push workflow and Vercel" and its "Review fixes"), U5's `infrastructure-design/cicd-pipeline.md` (release routine, rollback), and the pipeline as it is: `.github/workflows/check.yml`, `package.json`, `vercel.json`, `.prettierignore`, `.gitignore`.

# CI/CD and release: u8-linkedin-checklist

U8 is a `library` Unit, so it owes this file and `traceability.json` only. It has no server, no page, no AWS resource, no Vercel setting, no secret and no workflow of its own. LinkedIn has no API for personal profiles, so nothing is ever published by a machine: Oskari pastes the checklist into LinkedIn by hand.

Its delivery is one thing: **the check.** `bun run linkedin:check` runs inside the existing `bun run check`, right after `profile:check`, so it runs on Oskari's computer, in `check.yml` on every push, and in every Vercel build. It needs no token, no environment variable, no network and no git.

The two writing commands, `bun run linkedin` and `bun run linkedin:published`, run only by hand on Oskari's computer. Neither runs in CI or on Vercel.

## Decision: no new workflow; U8 rides the existing check

- **Chosen: `linkedin:check` inside `bun run check`, and no file under `.github/workflows/` changes** (TS-U8-6, functional spec Q3 A). The only pipeline change is the `check` script in `package.json`. Every place that already runs the check picks U8 up with no edit.
- **Rejected: a separate `linkedin.yml` workflow or job.** It would run the same offline command on the same push, add a second status to watch, and need its own pins kept in step with `check.yml`. U8 has no secret that would justify isolating it, which was U7's reason for `profile.yml`.
- **Rejected: writing `out/linkedin.md` during the Vercel build** (FR8.1 refined). Vercel cannot commit a file, and the changes list only helps Oskari when the file is committed. The build checks the committed file instead.
- **Rejected: running `linkedin:published` anywhere but by hand.** Only Oskari knows when he has pasted into LinkedIn (BR5.1). A machine-run mark published would record text LinkedIn never received.

## Where U8 runs

| Place | Command | Trigger | Reads | Writes | Secret |
|---|---|---|---|---|---|
| Oskari's computer | `bun run linkedin` | by hand, after a brand data or writing change | `src/data/brand.yaml`, `src/content/`, `out/linkedin-published.json` | `out/linkedin.md` | none |
| Oskari's computer | `bun run linkedin:published` | by hand, after pasting into LinkedIn | the same | `out/linkedin-published.json`, then `out/linkedin.md` | none |
| Oskari's computer | `bun run check` (includes `linkedin:check`) | by hand, before every commit to `main` (team rule) | the same plus `out/linkedin.md` | nothing | none |
| GitHub Actions, `check.yml` | `bun run check` | every push, any branch | the checked-out commit | nothing | none |
| Vercel, preview and production | `bun run check` (`vercel.json` `buildCommand`) | every push Vercel builds | the cloned commit | nothing under `out/` | none |

`check.yml` keeps `permissions: contents: read`, `persist-credentials: false`, its pinned actions, its caches and its 10-minute timeout. It gets no edit.

## What changes in the pipeline

Only `package.json` and two test configuration files change. Code Generation writes them as `logical-components.md` sets out:

| File | Change | Effect on the pipeline |
|---|---|---|
| `package.json` `scripts` | adds `linkedin`, `linkedin:check` and `linkedin:published`; `check` becomes `bun run writing:check && bun run profile:check && bun run linkedin:check && bun run typecheck && bun run lint && bun run test && bun run build && bun run verify:built` | `linkedin:check` runs early, after the other two offline content checks and before the minutes of type check, lint, tests and build, so a stale checklist fails in seconds with the one command to run |
| `package.json` `dependencies`, `devDependencies`; `bun.lock` | none (TS-U8-7) | `bun install --frozen-lockfile` in `check.yml` and on Vercel is unaffected; the Bun download cache key (`hashFiles('bun.lock')`) is unchanged |
| `eslint.config.ts` | the U7 G1 pattern widened to `../text/`; three new blocks for `src/lib/text/`, `src/lib/linkedin/`, `scripts/linkedin/` | runs inside `bun run lint`; no new step |
| `vitest.config.ts` | three new 80% line thresholds | runs inside `bun run test`; a folder under 80% fails the check |
| `.github/workflows/check.yml` | none | |
| `vercel.json` | none | |
| `.prettierignore` | none: `out` is already ignored (added for U7) | Prettier never reformats the committed checklist or snapshot, so only the generator decides their bytes |
| `.gitignore` | none: Oskari's file. `out/` is not ignored (checked with `git check-ignore`), so both files can be committed | |

`config.test.ts` pins the `check` order and the three thresholds (NFR10.26, NFR10.30), so a later edit that drops `linkedin:check` or lowers a floor fails the check itself.

## The committed files and how staleness fails CI

| File | Written by | Committed | First appears |
|---|---|---|---|
| `out/linkedin.md` | `bun run linkedin`, and as the second write of `bun run linkedin:published` | yes, always | in U8's own Bolt commit: Code Generation runs `bun run linkedin` and commits the result, otherwise the first `linkedin:check` fails because a missing checklist counts as stale |
| `out/linkedin-published.json` | `bun run linkedin:published` only | yes, after each mark published, in the same commit as the checklist it produced | at the first mark published, which refuses until brand data has no used drafts (BR5.2). Until then it is absent, which is a valid state: the checklist shows `Last marked published: never` and every section `new` (BR3.2) |

How a stale checklist is caught:

1. A commit changes `src/data/brand.yaml`, a featured piece, or the snapshot, but not `out/linkedin.md`.
2. `linkedin:check` loads the sources, reads the snapshot, renders, and compares with the committed `out/linkedin.md` with CRLF turned into LF (NFR10.25). They differ, so it prints the stale message naming `bun run linkedin` and exits 1.
3. `bun run check` stops there. On Oskari's computer the commit should not be made. In `check.yml` the run turns red. On Vercel the build fails, so no deployment is made and the previous site stays live.
4. The fix is always the same: run `bun run linkedin` and commit `out/linkedin.md` with the change that caused it.

This is the same trade-off U7 accepted for `out/github/` (its review fix 2): a stale off-site output holds back a site release. It is intended (BR7.3, Q3 A). The fix takes seconds and the message names it.

Other outcomes of `linkedin:check`:

| State | Exit | Holds back the site |
|---|---|---|
| checklist up to date, brand data still has drafts or an over-limit field | 0, with one warning line per problem | no: drafts and over-limit text are warnings for the checklist, refusals only for mark published (BR2.4) |
| checklist up to date, a CRLF copy from a Windows checkout | 0 | no (NFR10.25) |
| checklist missing or unreadable | 1, stale message | yes |
| snapshot broken (hand edit, bad merge) | 1, broken-snapshot message naming the file and the first reason | yes; fix with `git checkout` of the last good snapshot (W5) |
| brand data or writing fails to load | 1, `linkedin: ` loader lines | yes, and `writing:check` or U2's own checks usually fail first |

The output is the same on all three machines: no clock, locale, environment variable, network or git is read (NFR10.24, NFR5.26). Vercel's clone has no `.git`, which U8 does not need.

## Vercel

- `vercel.json` stays as it is: `installCommand` `bun install --frozen-lockfile`, `buildCommand` `bun run check`, `outputDirectory` `dist`, headers unchanged.
- The Vercel build therefore runs `linkedin:check` (see above). It is the only way U8 touches Vercel.
- `out/` is not deployed. It is outside `src/` and `public/`, so Astro never copies it into `dist/`, and only `dist/` is served. The checklist is not a page of the site, and `/linkedin.md` and `/linkedin-published.json` are not served. There is no `.vercelignore`, so the committed `out/` files are in Vercel's clone, which `linkedin:check` needs.
- U8 changes no page, so its Bolt commit builds the same `dist/` as the commit before it. A commit that changes only U8 code or `out/linkedin*` still triggers a Vercel build, which publishes the same site again.
- No environment variable or secret is added to Vercel.

## Step and gate map

| Order | Step in `bun run check` | U8 gate | Fails on |
|---|---|---|---|
| 1 | `writing:check` | none (U4) | |
| 2 | `profile:check` | U7, unchanged; also proves the helper move kept U7's output byte for byte (NFR10.32) | stale `out/github/` |
| 3 | `linkedin:check` | NFR10.26, NFR11.14 | stale or missing `out/linkedin.md`, broken snapshot, loader failure |
| 4 | `typecheck` | the new TypeScript compiles in strict mode | type errors |
| 5 | `lint` | the three U8 fences and the widened U7 fence (NFR5.25, NFR5.27, NFR8.8, NFR10.28) | a banned import, global or `process.env` |
| 6 | `test` | every U8 test, the throwing `fetch` from `tests/setup/no-network.ts`, the 80% floors on the three folders (NFR10.30, NFR10.31) | a failing test or a folder under 80% |
| 7, 8 | `build`, `verify:built` | none: U8 adds no page | |

## Run time and cost

| Part | Expected | Limit |
|---|---|---|
| `linkedin:check` | well under 5 s on Oskari's computer; `render()` alone under 1,000 ms (NFR10.27) | 5 s, timed by hand at Build and Test |
| U8 tests inside `bun run test` | a few seconds | |
| Whole `bun run check` in `check.yml` | under 3 minutes, as before | 3 minutes (U5 NFR10.13, U7 NFR10.17); job timeout 10 minutes |

Build and Test records the three command times on Oskari's computer and the run time of the U8 commit's `check.yml` run.

Cost: nothing (NFR9.2).

- No paid service, account, API, token, artifact storage or cache storage. U8 adds no dependency, so the Bun download cache and the lockfile are unchanged.
- GitHub Actions: `linkedin:check` and the new tests add seconds to the existing `check.yml` run. Minutes on standard GitHub-hosted runners are free for public repositories, and `kaipainenoskari/brand` is public (confirmed 2026-12-20 with `gh repo view kaipainenoskari/brand --json visibility`, read only).
- Vercel: no change. U8 commits build inside the free tier like every other push.

## Secrets

None. U8 reads no environment variable (NFR5.26, enforced by lint, source scan and the empty-environment test), holds no token, and adds nothing to repository secrets, GitHub Environments, Vercel or Oskari's computer. The project rule "NEVER commit the GitHub token or any other secret" has nothing to guard here. The committed files are scanned for the email address, which is written in this record only as `oskari.kaipainen(at)hotmail.com` (NFR6.15, NFR6.16).

## Release routine (U5's, plus U8's items)

1. Finish the AI-DLC step.
2. If brand data or writing changed, run `bun run linkedin` (and `bun run profile`, U7), then `bun run receipts` last (U3).
3. Run `bun run check` on Oskari's computer.
4. Commit everything together: code, `out/linkedin.md` (and `out/linkedin-published.json` when it changed), `out/github/`, the export and the record with its audit shard. Do not commit a leftover `out/.linkedin.md.tmp` or `out/.linkedin-published.json.tmp`; see "Accepted residual risks" in `security-design.md`.
5. Push the Bolt branch; squash-merge to `main` (team.md). A Vercel preview is not needed for U8 alone, because no page changes.
6. After Vercel publishes, run the smoke check below.

**Updating LinkedIn** is separate from a release and never runs in CI:

1. On `main`, with `bun run check` green, open `out/linkedin.md` (in an editor or on GitHub) and paste each `new` or `changed` section into LinkedIn's profile editor by hand, and do the "By hand" items.
2. Run `bun run linkedin:published`. It refuses, writing nothing, while any problem remains (BR5.2), and says "nothing changed" if there is nothing to record (BR5.3).
3. Run `bun run check`, then commit `out/linkedin-published.json` and `out/linkedin.md` together, as the command's last line says, and push.

## Smoke check

After the U8 Bolt reaches `main`, and after any later release that touched `out/linkedin*`:

| # | Check | Pass |
|---|---|---|
| 1 | The `check.yml` run of the `main` commit | green, with the `linkedin:check` passed line in the `Check` step's log |
| 2 | Vercel's production deployment of that commit | succeeded; the team's release smoke check passes (homepage on the own domain, every main-menu page opens, each homepage claim shows its receipt with a working link) |
| 3 | On Oskari's computer, on a fresh pull of `main`: `bun run linkedin:check` | exits 0 and prints the passed line with the warning count (today, the used drafts) |
| 4 | `dist/` after `bun run build`, and the production site | no `linkedin.md` or `linkedin-published.json` in `dist/`; `/linkedin.md` on the site answers 404 |
| 5 | `out/linkedin.md` on GitHub | opens; holds no `@`, `(at)` or `mailto:` (also tested by `privacy.test.ts`) |
| 6 | If item 1 or 2 is red because the checklist is stale | the log shows the stale message from `linkedin:check`; run `bun run linkedin`, commit `out/linkedin.md`, push, and repeat items 1 to 3 |

Items 3 and 4 are recorded once in U8's Build and Test record. Item 4 confirms the "not deployed" statement above rather than relying on it.

## Rollback and recovery

Nothing U8 does leaves this repository, so every undo is a git operation. LinkedIn itself is changed only by Oskari's hands, and is undone the same way.

| Problem | Undo |
|---|---|
| U8's code release is wrong | The team's Deployment rule: revert the squashed U8 commit on `main`. It removes the scripts, the `check` entry and `out/linkedin.md` together, and restores the helpers to `src/lib/github/markdown.ts`, so `profile:check` still passes. Run `bun run check`, then push. A Vercel rollback is not needed for the site, because U8 changes no page; promote the previous deployment only if a Vercel build failed and a site change is waiting |
| A later commit refreshed `out/linkedin.md` or added the snapshot, so the U8 revert conflicts | Revert those commits too, newest first, or keep `out/linkedin-published.json` in place: with the code reverted nothing reads it, and keeping it keeps the record of what LinkedIn shows (team.md: committed exports never silently drop a record) |
| The check fails because the checklist is stale | Run `bun run linkedin` and commit `out/linkedin.md`. Not a rollback |
| The snapshot is broken | `git checkout <last good commit> -- out/linkedin-published.json`, run `bun run linkedin`, commit both (W5) |
| Mark published was run before the text was actually pasted | Before committing: `git checkout -- out/linkedin-published.json out/linkedin.md`. After committing: revert that commit. Then paste, and run mark published again |
| Mark published wrote the snapshot but not the checklist (BR5.4) | Run `bun run linkedin`, then commit both files. `linkedin:check` fails until then, so the half state cannot reach `main` |
| Wrong text was pasted into LinkedIn | Edit LinkedIn by hand. The text that was there before is in `out/linkedin.md` of the commit that last marked published, and in its snapshot |
| A leftover `out/.<name>.tmp` after a crash | Delete it, or let the next write overwrite it. No command reads it |

## Hand-offs

- **U9 (consistency check):**
  - Runs `linkedin:check` as part of its fresh build (functional spec "Hand-offs"), and calls `render()` from `src/lib/linkedin/render.ts` to print each Fields section and by-hand item as "confirm by hand". Never a U8 script.
  - Its launch checklist lists: confirming the four limits and the emoji count in LinkedIn's editor and updating `src/lib/linkedin/limits.ts` (BR2.1); `src/lib/linkedin/copy.ts` and `limits.ts` on the content review list (NFR7.7); `profile.currentRole` as a bare title equal to the ongoing entry's role.
  - It adds one launch item: the first LinkedIn update and mark published (the routine above), after the drafts are cleared and before the profile is announced, with the snapshot commit pushed and `check.yml` green.
- **Build and Test (U8):** the three command timings, the `check.yml` run time, the offline test run, the one refusal of `linkedin:published` on the real brand data (NFR10.27, NFR10.31, NFR11.11), and smoke items 3 and 4.
- **Operation:** nothing new. The domain choice changes `links.site`, which changes the Featured section; the next `bun run linkedin` shows it as `changed`.

## Sources

- `construction/u8-linkedin-checklist/nfr-design/security-design.md`: "Defence layers" (layer 4 on Vercel), "Privacy", "No network and no secrets", "Staleness and the check command", "Durable writes", "Mark published", "Performance", "Threats and mitigations", "Accepted residual risks", "Not designed here".
- `construction/u8-linkedin-checklist/nfr-design/logical-components.md`: "Package scripts", "Vitest configuration", "Changes to `eslint.config.ts`", "Moving the shared helpers", "Failure behaviour", "Review fixes".
- `construction/u8-linkedin-checklist/functional-design/functional-spec.md`: Scope and "FR8.1 refined", W2 to W5, "The snapshot file", "Module layout", "Hand-offs", both "Review fixes" sections.
- `construction/u8-linkedin-checklist/nfr-requirements/security-requirements.md` and `tech-stack-decisions.md` (TS-U8-6, TS-U8-7), through the two NFR design files.
- `inception/domain-design/components.md`: LinkedInChecklist ("no network, owns the publish snapshot"), ConsistencyCheck.
- `construction/u7-github-profile/infrastructure-design/cicd-pipeline.md`: format, "The push workflow and Vercel", review fix 2 (stale off-site output holds back the site).
- `construction/u5-site-pages/infrastructure-design/cicd-pipeline.md`: "Preview and production", "Release routine", "Rollback"; Vercel's clone has no `.git`.
- Code and config: `.github/workflows/check.yml` (push trigger, `contents: read`, `persist-credentials: false`, Bun cache key on `bun.lock`, 10-minute timeout), `package.json` (`check` chain, no LinkedIn scripts yet), `vercel.json` (`buildCommand` `bun run check`, `outputDirectory` `dist`), `.prettierignore` (`out`), `.gitignore` (`out/` not ignored; `git check-ignore` returns nothing for `out/linkedin.md`), no `.vercelignore` in the repository.
- Memory: `team.md` Deployment (Vercel free tier, every push to `main` that passes the check goes live, release smoke check, revert the squashed commit, committed exports stay readable) and Way of Working (one squashed commit per Bolt); `project.md` Forbidden (never commit a secret); operation phase rules (rollback steps for every change, a smoke check for every release).

## Assumptions & Open Questions

None.

## Review fixes (iteration 1, READY: 3 Minor)

| # | Finding | Fix |
|---|---|---|
| 1 | NFR6.17 traced to "not deployed" instead of its own test | `traceability.json` now points NFR6.17 at step 6 of the step and gate map (`render.test.ts`: same-origin links only, no image or HTML output), with "not deployed" kept as a second target. |
| 2 | Smoke check named no path for a stale checklist | Smoke check item 6 added: read the stale message, run `bun run linkedin`, commit, push, repeat items 1 to 3. |
| 3 | "The repository is public" was unconfirmed | Confirmed read only on 2026-12-20 with `gh repo view kaipainenoskari/brand --json visibility` (PUBLIC); the cost line now says so. |
