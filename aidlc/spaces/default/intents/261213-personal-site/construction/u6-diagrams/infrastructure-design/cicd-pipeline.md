Builds on: `construction/u6-diagrams/nfr-design/` (`performance-design.md` "Build time" and "Size and the fallback"; `security-design.md` "Defence layers", the U6 check table and "Pure library, no network, no secret"; `logical-components.md` "Lint configuration", "Test configuration", "Test files and fixtures", "Failure behaviour" and both "Review fixes" sections, which override earlier text), `functional-design/functional-spec.md` (W1, W7, decision 8, "Hand-offs"), `inception/domain-design/components.md` (Site), `infrastructure-specification.md` and `monitoring-design.md` (this folder), U5's and U8's `infrastructure-design/cicd-pipeline.md` (order table, release routine, rollback), and the pipeline as it is: `package.json` (`check`), `.github/workflows/check.yml` (SHA-pinned actions, `bun install --frozen-lockfile`, `bun run check`, 10-minute timeout, `contents: read`, `persist-credentials: false`), `vercel.json` (`installCommand`, `buildCommand: bun run check`).

# CI/CD pipeline: u6-diagrams

## Decision: no new pipeline step; U6's checks ride the existing ones

GitHub Actions and Vercel both still run `bun install --frozen-lockfile`, then `bun run check`. U6 changes no workflow, no script in `package.json`, no dependency and no secret. Everything it adds runs inside steps that already exist.

- **Chosen: U6's built-page checks inside `verify:built`, and its unit and fixture tests inside `test`.** `bun run check` runs `test` before `build`, so only `verify:built` sees the fresh `dist/`. The fixture tests prove each check fails on its bad case (security design, NFR10.37).
- **Rejected: a separate `diagrams:check` script or workflow job.** It would rebuild or re-read the same output, add a second status to watch, and need its own pins. U6 has no secret that would justify isolating it.
- **Rejected: an Astro fixture build inside Vitest for U6.** It would add 30 to 60 s to every test run to build what `bun run check` builds a minute later (security design).

## Order and what U6 adds

| Order | Step | What U6 adds | Fails on |
|---|---|---|---|
| 1 | `writing:check` | nothing | U4's fatal writing issues |
| 2 | `profile:check` | nothing | a stale GitHub profile README (U7) |
| 3 | `linkedin:check` | nothing | a stale LinkedIn checklist (U8) |
| 4 | `typecheck` (`astro check && tsc --noEmit`) | `src/lib/diagrams/`, the view, the endpoint, about 17 new `.astro` files, `scripts/verify/diagrams.ts`, the new tests | type errors |
| 5 | `lint` (`eslint . && prettier --check .`) | block D1 (the pure diagram library) and block D2 (no `set:html` in U6 markup) | lint or format errors |
| 6 | `test` (`vitest run --coverage`) | the `tests/diagrams/` suite (models, timing, replay CSS, layouts, labels, cap-case budgets, component CSS, lint fences), the view and real-data tests, the extended `shown`, `slots`, `contrast`, `css`, `raw` and `verify-built-problems` tests, `tests/verify/diagrams.test.ts` with its fixtures; the new `src/lib/diagrams/**` 80% threshold | a failing test or a floor missed |
| 7 | `build` (`astro build`) | the diagrams in every page with a slot; `dist/styles/loops-replay.css` from the endpoint; `diagrams:` and `untraceable-number` warnings | a fatal `SiteError` or loader error, as before. U6 adds no fatal build error: its problems are warnings here and failures in step 8 |
| 8 | `verify:built` | `diagramProblems` (12 checks), the narrowed `css-motion`, the `work-size` notice; U5's checks now also read SVG content and the replay file | any problem, all listed as `<page>: <check>: <message>` before exit 1 |

`verify:built` keeps U1's interface. The `work-size` line goes to `notify`, so it prints in every log and never fails the check.

## Failure modes

| Failure | Step | What Oskari sees | Response |
|---|---|---|---|
| The diagram library imports the network, the clock or site data | 5 | an ESLint error from block D1 | Move the I/O into the view function |
| `set:html` in a diagram component | 5 | `astro/no-set-html-directive` | Use `{…}` interpolation |
| Component CSS over 3 KB | 6 | `component-css.test.ts` fails | Trim `diagrams.css`; a budget raise is Oskari's call |
| A cap-case budget passed, or a layout part outside its viewBox | 6 | `budgets.test.ts` or a `layout-*.test.ts` fails | Adjust the layout; never the limit |
| Coverage under 80% in `src/lib/diagrams/` | 6 | Vitest threshold failure | Add tests |
| Replay file at 6.5 KB or more, or the highlights dropped | 7 | a `diagrams:` warning; the check passes | Watch it. Ring growth is the cause (`performance-design.md`) |
| An unresolved diagram number | 7 | an `untraceable-number` warning; the number is not drawn | Fix the record or the source before U9's launch check |
| Replay file over 7.5 KB | 8 | `dist/styles/loops-replay.css: replay-size: …` | The generator's fallback did not fit: a design change is needed |
| Motion outside the no-preference block, `transition`, or unbalanced braces in the replay file | 8 | `css-motion` names the file and what it found | A generator bug; fix `replayCss` |
| A number drawn with no matching `data-shown`, or a lit part with no link | 8 | `diagram-pairs` | A view or component bug |
| The replay link on a page other than Home and Work, or a `b<n>` class with no rule | 8 | `replay-link`, `replay-classes` | Same |
| A slot left empty | 8 | `slots-filled` | Fill the registry in `filled.ts` |
| Work at 56 KB gzip or more | 8 | a `diagrams: work is N KB of 60 KB gzip` notice; the check passes | The three slimming steps in `performance-design.md` |

A failure in any step stops the check, and Vercel then publishes nothing: the previous production version stays live. Every failure happens before merge.

## Run time against the 3-minute limit

| Part | Added by U6 | Note |
|---|---|---|
| Install | nothing | No dependency, so the cache key is unchanged |
| `astro check` and `tsc` | about 5 to 10 s | About 17 small `.astro` files and the new TypeScript |
| Lint | about 1 to 2 s | Two blocks, a few dozen files |
| Unit and fixture tests | a few seconds | Pure functions over small fixtures and generated strings; no Astro build inside Vitest |
| `astro build` | at most 5 s (NFR10.33) | Each model is built once; the endpoint runs once per build |
| `verify:built` | under 1 s | The same parsed pages, plus one CSS file |

The check stays well under 3 minutes. Build and Test records the build-time difference from three local runs before and after U6. The Actions job time is a sanity check only.

## Parity between GitHub Actions and Vercel

U5's parity holds unchanged: the same install from the same `bun.lock`, the same Bun and Node versions, Linux x64 on both, and the same `bun run check`. U6 introduces no new difference:

- **No git needed.** U6's checks read only `dist/` and the export, so they behave the same with and without `.git`. U5's tracked-link rule is still the only `.git`-dependent check.
- **No network.** The diagram library is fenced from the network, and the tests run with `tests/setup/no-network.ts`.
- **The same replay file.** The endpoint reads only the committed export, so Actions, Vercel and Oskari's computer write byte-identical `loops-replay.css` from the same commit.

## Preview and production

| Push to | Actions | Vercel | Who looks |
|---|---|---|---|
| The U6 Bolt branch | runs the check | builds a preview link if the check passes | Oskari. U6 changes how Home, Work and the guides look, so team.md requires a preview review. The Lighthouse runs, the browser checks, the by-hand A-items and the `curl -I` probe in `monitoring-design.md` all run on this preview |
| `main` (the squashed U6 Bolt) | runs the check | publishes to production if the check passes | The release smoke check, with U6's items 5 to 8 |

The look itself is tuned in local previews during Code Generation (functional spec decision 8). The Vercel preview is where the result is checked under the live CSP and headers, which `astro preview` does not apply. If deployment protection blocks a tool on the preview, DevTools Lighthouse against `astro preview` is the fallback (U5).

## Release routine (U5's, plus U6's items)

1. Finish the AI-DLC step.
2. Run `bun run receipts` as the last thing before the commit (U3). U6 reads the export and never writes it.
3. Run `bun run check` on Oskari's computer. Read the `diagrams:` and `untraceable-number` lines, not only the exit code.
4. Commit everything together: code, tests, fixtures, the export, and the record with its audit shard. There is no `package.json` or `bun.lock` change to include.
5. Push the Bolt branch. Review the preview: the look, the browser checks and the Lighthouse runs. Then squash-merge to `main`.
6. After Vercel publishes, run the release smoke check, items 1 to 8 (`monitoring-design.md`).

## Rollback

The same as U5 and team.md:

1. **In Vercel, promote the previous production deployment** (instant rollback). Readers get the old version on their next load. The HTML and `/styles/loops-replay.css` both revalidate (`infrastructure-specification.md`), so no reader is left with a new page and an old replay file, or the other way round. The old deployment's hashed `/_astro/` files are still in it.
2. **Revert the squashed U6 commit on `main`**, then run `bun run receipts` and `bun run check` before pushing the revert (U3).
3. **Promote the revert's deployment in Vercel.** Vercel's Instant Rollback turns off automatic promotion of new production deployments, so the revert push builds but does not go live on its own. Once its check passes, Oskari promotes that deployment, which turns automatic promotion back on (as U1 documents).

What the revert takes with it, and why that is safe:

- U3's `shown.ts` change is additive (two new source kinds; NFR11.19). The export and its schema are not rewritten, so the revert needs no export change.
- U5's `css-motion` narrowing and the replay file leave together. The reverted check then refuses motion everywhere again, and no file has any.
- `index.astro` returns to building `heroData` for an empty slot, as before U6.
- `vercel.json` did not change, so there is no header to revert.

## Secrets

None. U6 adds no secret, token or environment variable. The build makes no network call. `check.yml` keeps `permissions: contents: read` and `persist-credentials: false`. `profile.yml` and its `PROFILE_TOKEN` are untouched, and U6 code never reads `process.env` (block D1).

## Sources

- `nfr-design/performance-design.md`: "Build time" (models built once, at most 5 s added), "Size and the fallback" (warning, fallback, `replay-size`).
- `nfr-design/security-design.md`: "Defence layers" (chosen and rejected placement of the built-page checks), the U6 check table, "The block-aware CSS reader", "Pure library, no network, no secret".
- `nfr-design/logical-components.md`: "Lint configuration" (D1, D2), "Test configuration", "Test files and fixtures", "Failure behaviour", "U5 changes" (`verify-built.ts`, `index.astro`), review fixes R-01 and R-05 (iteration 1).
- `functional-design/functional-spec.md`: W1, W7, decision 8 (look tuned in local previews), "Hand-offs".
- `inception/domain-design/components.md`: Site.
- `infrastructure-specification.md`, `monitoring-design.md` (this folder).
- U5 `infrastructure-design/cicd-pipeline.md`: order table, parity, release routine, rollback. U8 `infrastructure-design/cicd-pipeline.md`: the current `check` order with `profile:check` and `linkedin:check`.
- Files: `package.json` (`check` script), `.github/workflows/check.yml`, `.github/workflows/profile.yml`, `vercel.json`.
- Memory: `team.md` Way of Working (one squashed commit per Bolt, previews without pull requests), Testing Posture (one check command, 80% floor), Deployment (publish on `main`, preview for look changes, smoke check, rollback order); `project.md` Forbidden (no secrets).

## Assumptions & Open Questions

None.

## Review fixes (iteration 1, READY: 3 Minor)

- **Rollback promotion.** Step 3 was added to "Rollback": Instant Rollback turns off automatic promotion, so Oskari promotes the revert's deployment once its check passes (as U1 documents).
- **Pinning option A.** `infrastructure-specification.md` option A now includes a planned assertion in `tests/site/headers.test.ts` that `vercel.json` has no `Cache-Control` rule matching `/styles/`. The probed default then stays pinned with no `vercel.json` edit. The A/B choice is still pending Oskari's answer.
- **Safari access.** `monitoring-design.md` now notes that preview deployment protection may need a Vercel login on the iPhone, or that Safari can be checked on the production URL after release. The browser-check SLO row states the exception when Safari is recorded as not checked.
