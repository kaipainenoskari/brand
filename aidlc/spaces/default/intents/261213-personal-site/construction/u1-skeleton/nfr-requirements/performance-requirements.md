# Performance requirements: u1-skeleton

Builds on: `construction/u1-skeleton/functional-design/functional-spec.md` (W2 build, W3 check), `inception/requirements-analysis/requirements.md` (NFR1, NFR10), answer Q4 A in `nfr-requirements-questions.md`.

The skeleton is a static page built ahead of time, so there is no server response time to set. What matters now is that the check stays fast enough to run on every push, and that the page starts with no JavaScript. The page-speed target of NFR1 (Lighthouse mobile ≥ 90 on every page) is set and measured in Unit 5, when the real pages and the font exist.

| ID | Requirement | Target | How it is checked |
|---|---|---|---|
| NFR10.1 | The full check is quick enough to run on every push | `bun run check` finishes in under 3 minutes in GitHub Actions on a standard runner, including installing from the lockfile | The job's run time on each of the first three pushes after the skeleton lands, all under 3 minutes; `timeout-minutes: 10` stops a hung job |
| NFR10.2 | The homepage ships no JavaScript (rev 2: U6 amends this to allow only `/scripts/loops.js`; see the revision 2 re-check in security-requirements.md) | The built `index.html` contains no `<script>` element and the build output contains no `.js` file for the page | Built-page check in W3 step 5 |
| NFR10.3 | The receipts command is quick to rerun | `bun run receipts` finishes in under 5 seconds on Oskari's computer for this site's record | The command prints its own run time; read at the demo |
| NFR10.4 | The coverage floor is enforced by the check | Vitest's coverage threshold is 80% lines over `src/**/*.ts` and `scripts/**/*.ts`; excluded are config files, `.astro` pages and type-only files (covered by the build and the built-page check) | `bun run check` fails below the threshold |

Not set here: page weight, font size and Lighthouse scores (Unit 5); build time with all pages (Unit 5 re-measures NFR10.1).
