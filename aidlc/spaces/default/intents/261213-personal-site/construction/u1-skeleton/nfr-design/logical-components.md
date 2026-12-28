# Logical components: u1-skeleton

Builds on: `performance-design.md`, `security-design.md` (this folder), `inception/domain-design/components.md` (BrandData, Receipts, Site), `construction/u1-skeleton/functional-design/functional-spec.md`.

This view shows where the quality patterns apply and how far a failure in one piece can reach. Everything runs at build or check time; nothing runs when a reader visits the site.

| Logical component | Runs where | Inputs | Outputs | NFR patterns applied | Failure reach |
|---|---|---|---|---|---|
| Receipts command (`scripts/receipts/`) | Oskari's computer, by hand | Build record file | `src/data/receipts.json` | Read-only input, atomic write, no network (NFR5.8); prints run time (NFR10.3) | Its own output only; on failure the old export stays |
| Brand loader (`src/lib/brand/`) | Build | `src/data/brand.yaml` | Typed brand data | Safe YAML and strict Zod (NFR5.7) | Stops the build; nothing is published |
| Export loader (`src/lib/receipts/`) | Build | `src/data/receipts.json` | Typed receipts | Strict Zod, `formatVersion` check (NFR5.7) | Stops the build |
| Link builder (`src/lib/receipts/`) | Build | Build commit, `sourcePath` | Record URL | Commit and path checks (NFR5.7) | Stops the build |
| Homepage (`src/pages/index.astro`) | Build | Loaded data | `dist/index.html` | No client JavaScript (NFR10.2); escaped output | Stops the build |
| Built-page check (`scripts/verify-built.ts`) | Check | `dist/` | Pass or fail | No-script and h1 checks (NFR10.2) | Fails the check only |
| Check workflow (`.github/workflows/check.yml`) | GitHub Actions | The pushed commit | Pass or fail | Least permissions, pinned actions, frozen install, timeout (NFR5.3-NFR5.5, NFR10.1) | Marks the commit failed; it cannot write to the repo |
| Vercel build | Vercel | The pushed commit | Static site | Frozen install; `bun run check` as the build command, so a failing check never goes live (NFR5.5) | A failed build keeps the previous version live |
| Repository settings | GitHub | — | Alerts | Secret scanning, push protection, Dependabot alerts (NFR5.6) | Notifies only |

## Failure domains

- **Data domain** (brand file, export): a bad file fails the build, and Vercel keeps serving the last good version, so readers never see a broken page.
- **Tooling domain** (dependencies, actions): pinned and frozen, so a change only happens through a commit.
- **Records domain** (AI-DLC records): read only by the receipts command, by hand, and never during the build (ADR-002).

Shared resources: the lockfile and `package.json` scripts are shared by every component; a change there runs through the full check.
