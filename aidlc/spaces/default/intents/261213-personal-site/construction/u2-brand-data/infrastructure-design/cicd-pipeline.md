# CI/CD pipeline: u2-brand-data

Builds on: `construction/u2-brand-data/nfr-design/security-design.md` and `logical-components.md`, `construction/u2-brand-data/functional-design/functional-spec.md`, `inception/domain-design/components.md` (BrandData), and the skeleton's pipeline: one `bun run check` in GitHub Actions on every push, and the same command as Vercel's build command, so a failing check never goes live.

No questions were needed. This Unit adds no service, host, secret or pipeline step. Everything it adds runs inside the existing `bun run check`.

## What runs where

| Check | Runs in | Stage of `bun run check` | Gate |
|---|---|---|---|
| Strict brand schema, email form, photo path (fatal) | Astro build (homepage frontmatter) and the loader tests | `build`, `test` | A failure stops the build. Vercel publishes nothing |
| Photo metadata test | Vitest | `test` | Fails the check |
| Plain email in the repo (tracked `src/`, `scripts/`, `tests/`, root configs) | Vitest | `test` | Fails the check |
| Plain email or `mailto:` in any built page | `verify:built` over every `dist/**/*.html` | `verify:built` | Fails the check |
| No script, no inline style in any page (skeleton NFR10.2, now on every page) | `verify:built` | `verify:built` | Fails the check |
| Drafts, photo missing, claims not yet counted | build warnings (`console.warn`) | `build` | Warning only. Shown in the Actions log and the Vercel build log |
| 80% line coverage | Vitest V8 | `test` | Fails the check |

## Pipeline file changes

None. The `.github/workflows/check.yml` and `vercel.json` from the skeleton are unchanged.

The repo email test walks the file system rather than calling git, so it behaves the same in Actions, in the Vercel build (where a `.git` folder is not guaranteed) and locally. It fails closed: a missing folder is a failure. It never calls the network, and it runs in `tests/`, outside the no-network lint scope (`scripts/receipts/**`) (review finding 1).

## Content workflow (Oskari)

1. Edit `src/data/brand.yaml`. Replace a `TODO:` draft with the real text, keeping C-03, C-04 and C-05 in mind (see the header comment).
2. Run `bun run check` locally. The build log lists the drafts still left.
3. Commit and push. Actions and Vercel run the same check, and the preview link shows the change.
4. **To replace the photo:** re-encode it without metadata, as the committed photo was (crop, resize, save as JPEG with no EXIF). The photo test refuses one that still carries metadata.

## One-time step (added to the skeleton's console steps)

The skeleton's step 1 searches the records before the repo goes public (NFR5.9). That search now also looks for the plain email address in git history, `docs/` and `aidlc/` included. The design brief `docs/superpowers/specs/2026-12-13-personal-site-design.md` holds it today. It is Oskari's file, and he decides whether to change it before going public.

Editing the file today does not remove the address from earlier commits, so Oskari chooses one of these before making the repo public (review finding 3):

- rewrite history to remove it, for example with `git filter-repo`;
- accept that it stays in history;
- publish a fresh history, a single squashed commit, as the public repo.

## Where warnings show (review finding 2)

The build prints every brand warning with the fixed prefix `brand data:`, so a search of the Actions or Vercel log finds them all. A passing run does not draw attention to them. The real backstop is the launch check (U9 since revision 2; U8 before), which fails on any draft left.

## Rollback

As for the skeleton: Vercel Instant Rollback, then revert the squashed commit on `main`. A bad brand edit cannot go live, because the build stops on invalid data.

## Revision 2 re-check (2026-12-17)

Nothing changes in U2's pipeline now. One row is amended later by U6. Checked against U1's re-checked infrastructure design, U2's re-checked designs and Units revision 2:
- **The no-script row** ("No script, no inline style in any page", skeleton NFR10.2) holds for U2. When U6 adds the graph, it amends `verify:built` to allow `/scripts/loops.js` and the graph's JSON data block on Home and Work only (U1 infrastructure re-check). Inline styles stay refused on every page.
- **The draft identity line** builds with a warning, shown where the warnings section says. It doesn't fail the check. The launch check (U9) is the gate.
- The plain-email test, the content workflow, the one-time step and rollback hold unchanged. Revision 2 adds no secret and no new pipeline file to U2.
- Unit numbers here predate revision 2; read them with the crosswalk in unit-of-work.md.
