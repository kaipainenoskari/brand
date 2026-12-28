# Unit test instructions: u5-site-pages

Builds on: `code-generation-plan.md` (this folder), `construction/u5-site-pages/nfr-design/logical-components.md` (component inventory, "Coverage", review fixes), `security-design.md` ("Built-page scans"), and the skeleton's Vitest setup (`vitest.config.ts`: V8 coverage over `src/**/*.ts` and `scripts/**/*.ts`, `thresholds.lines: 80`).

## Runner

Vitest is already set up by U1. U5 installs two packages, `@fontsource-variable/source-sans-3` and `ultrahtml`, both exact devDependencies, and no test tooling.

What the tests import:
- `src/lib/site/*` (except `data.ts`), `src/lib/receipts/*`, `src/integrations/shown-numbers.ts`, `src/components/slots/registry.ts`, `scripts/verify/*` and `scripts/verify-built.ts`;
- never `astro:content`, and never a `.astro` file.

`src/lib/site/data.ts` runs only inside an Astro build. It is kept to about 40 lines of calls.

`vitest.config.ts` adds 80% line floors for:
- `src/lib/site/**`, `scripts/verify/**` and `src/integrations/**`;
- `src/lib/receipts/shown.ts` and `src/lib/receipts/proof.ts`;
- the global total, kept.

The `.astro` files are not in the coverage `include`. The build, `verify:built` and the fixture build cover them.

## Commands

Unit-scoped run, without coverage and without the fixture build, from the workspace root:

```
bunx vitest run tests/site tests/verify tests/lib/shown-source.test.ts tests/lib/proof-sourced.test.ts tests/lib/proof.test.ts tests/lib/state.test.ts tests/verify-built.test.ts tests/lint-no-network.test.ts --exclude tests/site/fixture-build.test.ts
```

The fixture build alone (about 5 to 15 s, child process, 60 s timeout):

```
bunx vitest run tests/site/fixture-build.test.ts
```

Full check, including coverage, the build and `verify:built`:

```
bun run check
```

## Test data

- `tests/fixtures/site/receipts.json` is a small export that passes U3's schema and consistency checks. It holds:
  - two phases plus a Construction unit;
  - an attempt-2 step;
  - every loop exit;
  - an unreviewed step and a reviewed step with 0 findings;
  - quoted and unterminated finding texts;
  - lead, reviewer and developer runs, and every context label.
- `tests/fixtures/site/step-lines.yaml` and its broken variants: bad YAML, unknown key, two-line value, 101-character line.
- `tests/fixtures/site/writing/` holds:
  - ok guides and notes, and a draft;
  - broken guides: worked step not in the export, not reviewed, `no-gate`, `not-checked-again`;
  - an `index.md`.
- A lead-only export variant for the agent-graph case.
- `tests/fixtures/built-site/` holds small HTML and CSS files: one passing page per check, and per item at least two failing ones.
- `tests/fixtures/site-build/` is a two-page Astro project for the shown-numbers integration.
- The real-site, step-lines, font-copy and headers tests read the real `src/data/`, `src/content/`, `src/assets/fonts/`, `node_modules/@fontsource-variable/source-sans-3/` and `vercel.json` as they are.

No mocks:
- loaders take their path or root as a parameter;
- the integration's pure parts take a fake `fs` and a temporary folder under `tests/.tmp/`;
- the verify checks take a parsed page and a context.

## What the tests must show

| Area | Happy path | Failure and edge cases (at least two) |
|---|---|---|
| Font copy | committed WOFF2 equals the package file; licence present | over 60 KB fails; a non-exact pin fails |
| Page id, names, first sentence | `/work/` → `/work`; display names; first sentence ends at ". T" | quoted text; brackets; no sentence end; whitespace runs; attempt 2; unit name from the slug |
| Copy | outcome note equals BR3.5 word for word | no AI-DLC term in general-facing strings; no digit in any string |
| Step lines | valid file; real file loads with no warning | missing file; bad YAML; unknown key; two-line value; 101 characters; unknown step; `TODO:` line |
| Code region | `pre` wrapped with language | no language; `pre` without `code`; no `style=` and no colour `<span>` in rendered Markdown |
| Guide check | approved worked step passes | not in export; not reviewed; `no-gate`; `not-checked-again`; no agent data; slug `index`; several problems in one message |
| Assemble | fixture assembles with the expected warnings | each fatal kind; several fatals; stale export changes nothing |
| Shown sources (U3) | each source kind resolves | unresolvable key per kind; record-folder fallback; `unsettled` computed |
| Proof, sourced (U3) | matching sourced number passes | wrong value; wrong link; unresolvable; sourced number with no export; old receipt messages unchanged |
| Proof, existing (U3) | `tests/lib/proof.test.ts` and `state.test.ts` unchanged | — |
| Collector | number recorded with value, href and key | unresolved source not drawn; no context; two module instances share one collector; `beginPage` clears only its page |
| Integration | file written and sorted | failed write names the path; no half file; warnings for wrong value and unresolved; root from config |
| Views | Home cards, guides list, worked step, agents, loop, timeline, findings, profile over the fixture | summary-only and missing card; latest with fewer than three; no notes; lead-only export; reopened step; waiting step; 0 findings; missing line; draft links as text; no photo |
| Real site | real data assembles, Loops guide's step `approved`, every number resolves | no step-line warning |
| Verify: raw and report | U1's cases unchanged; problems sorted | whitespace-split email; several broken pages all listed |
| Verify: a11y | passing page | per item (A1, A2, A3, A7, A11, A13, A17, A18, A20, A21, A22, A23, viewport, home h1): two failures |
| Verify: links and record links | off-site anchor allowed; existing record link | absolute `src`, `srcset`, preload; `data:`; `target`; `http:`; missing path; `..`; untracked in CI; wrong commit |
| Verify: shown list | pages and list agree | skipped without path; missing file; stale `builtAt`; page-only; list-only; value or href differ |
| Verify: budgets, assets, CSS | under every limit | one byte over each limit; two fonts; preload and `@font-face` differ; JPEG in `_astro`; oversize photo; unhashed asset; each banned CSS property; banned word in a comment allowed |
| Contrast | every pair meets its target in both modes | non-hex token; missing token; black on white is 21:1 |
| Source guard | real `src/` passes | `client:`, `is:inline`, `define:vars`, `set:html`, `<script`, `style=`, `@fontsource` CSS import each fail |
| Headers | CSP and `/_astro/` cache value exact | a changed CSP or a missing header fails |
| Slots | seven names, all `null` | unknown name is a type error |
| Lint | existing cases still pass | receipts importing site code rejected; `fetch` there still rejected |
| Fixture build | both pages' numbers in `.astro/shown-numbers.json` | `builtAt` newer than the page; component-rendered number present |

The expected problems and values for each fixture are written in the tests, not computed by the code under test. No test may pass regardless of the code.

Estimated volume: about 280 new test cases in about 40 files. It is more at run time, because the contrast table and the per-item verify cases use `it.each`.
