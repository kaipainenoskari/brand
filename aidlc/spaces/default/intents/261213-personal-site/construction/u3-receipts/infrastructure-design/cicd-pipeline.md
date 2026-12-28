# CI/CD and hosting: u3-receipts

Builds on:
- `construction/u3-receipts/nfr-design/security-design.md` (patterns and review fixes) and `logical-components.md`;
- the skeleton's pipeline: `.github/workflows/check.yml` with SHA-pinned actions, `bun install --frozen-lockfile`, then `bun run check`, and `vercel.json` with `buildCommand: bun run check`.

## Decision: no pipeline or hosting change

The receipts Unit adds code, tests and a regenerated export, and nothing to the pipeline:
- **The same check:** GitHub Actions and Vercel both still run `bun run check`. The new tests, the widened lint block and the `/tree/` link check all run inside it (NFR5.10, NFR10.8, C-06.1).
- **No new dependency,** so the lockfile, the install settings and the audit stay as they are (NFR5.9, NFR10.1).
- **The receipts command stays manual** and never runs in CI or on Vercel (NFR5.8), as the skeleton decided. CI only reads the committed export.
- **The build needs the record files.** The checkout already has the whole repository, and Vercel builds from the git clone, so `readDigestSet` finds the record in both. The record is never in `.vercelignore` (no such file exists).
- **Shallow clones:** the commit value in links comes from the build's own commit, as in the skeleton (`VERCEL_GIT_COMMIT_SHA`, or `GITHUB_SHA` in Actions, else `git rev-parse`). No history is read, so a depth-1 clone is enough.
- **Line endings:** CI runs on Linux with LF and Oskari's machine may check files out with CRLF. The parsers normalise both (NFR10.9), so the counts match on both.

## Release routine (unchanged, restated for this Unit)

1. Run `bun run receipts` on Oskari's machine.
2. Run `bun run check`.
3. Commit the export together with the record files it counts (C-06.1).

If the export is stale, the check still passes and the build prints a notice (NFR10.7). The launch check in U8 is what fails on it.

## Rollback

The same as the skeleton:
1. Promote the previous Vercel deployment.
2. Revert the squashed commit.

The format change ships its loader and export in one commit (NFR11.2), so reverting that commit restores a matching v1 pair.

## Review fixes (iteration 1)

- **Lint config change (High).** "No pipeline change" was wrong for lint. `eslint.config.ts` changes in this Unit:
  - The no-network block widens to `src/lib/receipts/**`.
  - `src/lib/receipts/commit.ts` joins `scripts/receipts/git.ts` in the second block. That block bans network modules and globals but allows `node:child_process`, because the file runs `git rev-parse HEAD`.
  - The lint fixture test adds two cases: a `fetch` in `src/lib/receipts/x.ts` is rejected, and the import in `commit.ts` passes.
  - NFR5.10 is met by this change.
- **The record must be committed (Medium).** Today `aidlc/` is untracked. Vercel and Actions see only committed files. The release routine's step 3 therefore commits the record files together with the export, and the first commit of this work must include `aidlc/spaces/default/intents/261213-personal-site/`. The engine folders inside it stay ignored (`.aidlc-*`, per the shipped `.gitignore`); none of them is in the digest set.
- **Links to untracked files (Medium).** `verify:built` checks each record link against `git ls-files` (the tracked set), not only against the working tree:
  - In CI (`GITHUB_SHA` or `VERCEL` set), a link to an untracked path fails the check.
  - On Oskari's machine it prints one warning that lists the untracked linked paths and passes, so work before the first commit is not blocked.

  A 404 on GitHub is therefore caught before anything is published.
- **Rollback order (Low).** To undo several releases:
  1. Revert their squashed commits newest first.
  2. Run `bun run receipts` and `bun run check`.

  Bolt preview links are not part of the site and may go stale when a branch is deleted.
- **Traceability (Low).**
  - NFR10.3 and NFR10.6 are covered here: the command stays manual and off CI, so its run time never slows the pipeline.
  - C-06.1 is covered by the untracked-link check above.
  - C-06.2 and NFR10.4 have no pipeline effect.

## Revision 2 (2026-12-17): the loop and agent data

Builds on: `nfr-design/` revision 2 and its review fixes (the fact readers in `src/lib/receipts/facts/`, `timeline.ts`, the extended digest, and the link-shape and existence pattern), and `nfr-requirements/` revision 2 (TS-10).

**Still no pipeline or hosting change.** Revision 2 adds code, tests and new export fields, but no workflow step, secret or dependency:
- **Lint.** The new modules sit under `src/lib/receipts/`, which the widened no-network block already covers. No new ESLint block is needed.
- **The build now reads more record files.** These are the audit shards (`audit/*.md`), the step diaries and the code summaries. It reads them to recompute the extended digest (R-38a), and the build doesn't call `git`. All three sit in the committed record, so the Actions checkout and the Vercel clone both have them. The "record must be committed" rule above now covers `audit/` too. That folder is committed by the AI-DLC setup (the `.gitignore` only excludes the per-clone cursors and `.aidlc-*` engine folders).
- **The untracked-link check** in `verify:built` (`git ls-files`) also covers the new links: review files, diaries, code summaries and the questions files behind plan approvals.
- **Run time.** The build gains one pass over the audit shard. Build and Test measures the total build time and the command's run time (NFR10.6); no pipeline timeout is near.
- **Release routine:** unchanged. Run `bun run receipts`, then `bun run check`, then commit the export with the record, including the audit shard. The launch check is U9 (U8 before revision 2).
- **Rollback:** unchanged. The revision 2 fields ship with their loader in the same commit as the regenerated export.

**Open point, carried to the Operation phase (not decided here).** The audit shard holds Oskari's chat replies word for word, and it is committed to the repo, so a public repo publishes them. The export never copies that text (NFR6.5). If Oskari later chooses to keep `audit/` out of the public repo, the build can't recompute the digest. U3's code then has to treat a missing `audit/` folder like a stale export: it prints a notice, the check still passes, and the U9 launch check fails, unless that check runs where the audit is present. U3's code builds this fallback now, as a missing-folder case with its own test. That keeps the choice open without a later design change.

### Revision 2 review fixes (iteration 1, READY: 2 Major, 2 Minor)

- **The missing-audit fallback is now a rule (Major 1).** It is R-39 in `functional-design/rules.md`, with a matching row in `nfr-design/security-design.md`. In short: with no `audit/` folder, the receipts command stops, because it can't build an honest export. The build and `bun run check` print a notice and pass. The real-record test skips its event assertions with a printed reason. U9 fails. A present folder with a malformed kept event is still fatal (R-26).
- **Release routine, with ordering (Major 2).** The digest covers the kept audit facts, so any later gate, review or Unit event makes the export stale. The routine becomes:
  1. Finish the AI-DLC step (its gate or checkpoint is recorded).
  2. Run `bun run receipts` as the last thing before the commit.
  3. Run `bun run check`.
  4. Commit the export, the record and the audit shard together, in one commit.

  A stale export between steps is expected and only prints a notice. Before launch, step 2 runs after the final gate, so U9 sees a fresh export.
- **Who commits the record (minor 1).** Today the whole `intents/` folder is untracked. Oskari commits it, audit shard included, with the first commit of this work (the existing "record must be committed" fix). AI-DLC itself commits nothing.
- **`git ls-files` where there is no `.git` (minor 2).** Vercel builds don't guarantee a `.git` folder. When `git ls-files` fails, `verify:built` falls back to checking that each linked path exists in the working tree. It prints one notice and passes. GitHub Actions always has `.git` (actions/checkout), so the strict tracked-file check runs on every push before Vercel publishes.
