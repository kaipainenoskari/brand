# Performance design: u1-skeleton

Builds on: `construction/u1-skeleton/nfr-requirements/performance-requirements.md` (NFR10.1-NFR10.4), `tech-stack-decisions.md`, `construction/u1-skeleton/functional-design/functional-spec.md` (W1-W3).

The skeleton is a prebuilt static page, so its performance work is keeping the check fast and the page free of scripts. There is no server, cache or database to tune.

## Check command (NFR10.1)

`bun run check` runs these steps in order, failing fast so a broken step costs no later time:

1. `typecheck`: `astro check` and `tsc --noEmit`.
2. `lint`: `eslint .` and `prettier --check .`.
3. `test`: `vitest run --coverage`.
4. `build`: `astro build`.
5. `verify:built`: a small TypeScript script that reads `dist/index.html` (NFR10.2, functional-spec W3 step 5).

In GitHub Actions:
- An `actions/cache` step keeps Bun's install cache, keyed on the lockfile's hash, so repeat installs reuse downloads.
- On Vercel the same `bun run check` is the build command (security-design), so a release also waits for it. Vercel's free build machines are a little slower, but the check is small.
- `astro build` has only one page, so it takes seconds.
- The job's `timeout-minutes: 10` stops a hung run; the 3-minute target is read from the first three runs after the skeleton lands.

## No JavaScript on the page (NFR10.2)

- Pages use only `.astro` components with no `client:*` directives and no `<script>` tags.
- The `verify:built` step fails when `dist/index.html` contains `<script`, or when `dist/` contains a `.js` file.
- No integrations that inject scripts (analytics, view transitions) are installed.

## Receipts command (NFR10.3)

- It reads one file and hashes it once: linear in the record's size, well under a second.
- It prints its own run time with the count, so the 5-second target is read off the output.

## Coverage floor (NFR10.4)

- Vitest config: `coverage.provider: "v8"`, `coverage.include: ["src/**/*.ts", "scripts/**/*.ts"]`, `coverage.exclude: ["**/*.config.ts", "**/*.d.ts", "**/types.ts"]`, `coverage.thresholds.lines: 80`.
- `.astro` files are outside `include`; the build and `verify:built` cover them.
- `scripts/verify-built.ts` is included and has its own unit tests on small HTML fixtures: one with a script tag, one with two h1s, one that passes.
- Below the threshold, `test` fails, which fails `bun run check`.

## Budgets carried to Unit 5

Page weight, the font budget (≤ 60 KB, design-system mapping) and Lighthouse mobile ≥ 90 are designed in Unit 5. Unit 5 also re-measures NFR10.1 with all pages built.

## Revision 2 re-check (2026-12-17)

Nothing changes in U1 now. One design is amended later by U6. Checked against requirements revisions 2 to 5, Domain Design revision 2 (ADR-010) and Units revision 2:
- **No JavaScript on the page (NFR10.2), and verify:built's no-script check:** these hold for U1's output. When U6 adds `/scripts/loops.js` on Home and Work, U6 amends this design and `scripts/verify-built.ts`. The check becomes: allow exactly that one external, self-hosted script on Home and Work, with no inline script, no other `.js` file and no `client:*` directive. U6 adds fixture tests for both the allowed case and the refused cases.
- **Budgets carried to Unit 5:** under revision 2, the Lighthouse mobile gate of at least 90 applies to the site pages (U5) and again to Home and Work with the live graph in place (U6).
- **The security design** (logical-components.md, security-design.md) holds unchanged. "The GitHub token: Unit 6" in security-design.md is now U7.
- Other Unit numbers here predate revision 2; read them with the crosswalk in unit-of-work.md.
