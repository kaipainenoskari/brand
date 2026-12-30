Builds on: `construction/u5-site-pages/functional-design/functional-spec.md` (W4, W5, "Review fixes": the shown-numbers file and its `astro:build:done` hook), `frontend-components.md` (BaseLayout font, Q8 A; CodeBlock; diagram slots), `rules.md` (BR2.4, BR2.5, BR6.1), `performance-requirements.md` and `security-requirements.md` (this folder), `inception/refined-mockups/design-system-mapping.md` ("Type", "Performance budget"), and the stack as built by U1 to U4 (Astro 7 static output, TypeScript strict, Zod 4, `yaml`, Vitest 5 with V8 coverage, Bun 1.4; TS-1 to TS-13 in the earlier Units' `tech-stack-decisions.md`).

# Tech stack decisions: u5-site-pages

U5 adds two packages: the font (a runtime asset) and a small HTML parser (dev only). Everything else uses what the project already has. Versions are pinned exactly (no `^` or `~`) in `package.json`, and the lockfile is committed (NFR5.5).

| ID | Decision | New dependency |
|---|---|---|
| TS-14 | Source Sans 3 from `@fontsource-variable/source-sans-3`, one Latin WOFF2 file, plain `@font-face` | `@fontsource-variable/source-sans-3` 5.3.2 (OFL-1.1), exact |
| TS-15 | Accessibility and budget checks in `verify:built` as a static HTML scan with `ultrahtml` | `ultrahtml` 1.7.0 (MIT), dev, exact |
| TS-16 | Contrast checked by a Vitest test on the token stylesheet, with a local WCAG formula | none |
| TS-17 | The shown-numbers list via a local Astro integration and a process-wide collector | none |
| TS-18 | No client-side framework or CSS framework: Astro components, native HTML, one stylesheet of tokens | none |
| TS-19 | The About photo through Astro's built-in image service (`astro:assets`, Sharp) | none (Sharp ships with Astro) |

## TS-14: The font package and how it is loaded

**Context.** The mockups chose one self-hosted variable sans-serif, Latin subset, WOFF2, at most 60 KB, for weights 400 and 650 (Q8 A picked Source Sans 3). The CSP allows fonts from the site only (`font-src 'self'`) and styles from same-origin files only (`style-src 'self'`). NFR1.4 needs one file, `font-display: swap` and a preload.

**Decision.**
- Add `@fontsource-variable/source-sans-3` at exactly `5.3.2` as a dependency. Its licence is the SIL Open Font License 1.1; the package keeps the licence text, so the font's notice travels with the build source.
- Do not import the package's CSS (it declares every subset). The site stylesheet holds its own `@font-face` for the one file `source-sans-3-latin-wght-normal.woff2`, imported through Vite so it gets a hashed `/_astro/` URL, with `font-weight: 200 900`, `font-display: swap` and the Latin `unicode-range`.
- BaseLayout preloads that same URL (`<link rel="preload" as="font" type="font/woff2" crossorigin>`), taken from the same import so the two can't drift.
- If the file is over 60 KB, `verify:built` fails (NFR1.4); the fix is a smaller subset, not a bigger budget.

**Alternatives rejected.**
- **`@fontsource/source-sans-3` (the static package).** One file per weight, and no 650: two downloads for 400 and 600/700, and the heading weight would not match the mockups.
- **Google Fonts or another font CDN.** A request to another site on every page view, which leaks reader IPs (NFR6) and is blocked by `font-src 'self'`.
- **Astro's Fonts API (`fonts` in the config with the `<Font />` component).** It writes its `@font-face` rules as an inline `<style>`, which `style-src 'self'` blocks on the live site and `verify:built` refuses (NFR10.16).
- **Committing a WOFF2 downloaded from Adobe's release page.** No dependency, but no version or update path, and the licence notice has to be copied by hand.
- **Inter (the other mockup candidate).** Q8 A chose Source Sans 3; switching would reopen an approved answer for no budget or licence gain.

**Consequences.** One runtime package, used only at build time; readers download one font file. A font update is a version bump that `verify:built` measures.

## TS-15: Static accessibility and budget checks with `ultrahtml`

**Context.** BR6.1 and NFR2.3 need about a dozen structural checks on every built page: heading order, landmarks, `aria-current` placement, a `figure` followed by its text version, `svg` without links. NFR1.3 to NFR1.6, NFR6.7, NFR6.10 and NFR8.6 add attribute and size checks. Today `verify:built` uses regular expressions, which are fine for "is there a `<script`" but fragile for "is this `svg` inside a link" or "does an h4 follow an h2". The team's check command must run on Oskari's computer and in GitHub Actions in under 3 minutes (NFR10.13).

**Decision.**
- Parse each built page with `ultrahtml` (`parse`, `walk`, and `querySelectorAll` from `ultrahtml/selector`), pinned exactly at `1.7.0` as a dev dependency. It is about 2 KB, has no dependencies, is MIT-licensed and is already in the tree as one of Astro's own dependencies.
- Each check is a pure function `(page, tree) => problems[]` in `scripts/verify/`, tested with small HTML fixtures (happy path plus at least two failures each, NFR10.14). `verify:built` runs them all and lists every failure with page and item (NFR10.15).
- The existing regex checks for script, style and email stay as they are; they work on the raw text, which is exactly what the CSP sees.
- The checklist items that need a real browser (focus, reflow at 320 and 375 px, touch target size, Lighthouse) are not done here. Build and Test chooses the browser tool for them (NFR1.1, NFR4.1, NFR2.5).

**Alternatives rejected.**
- **axe-core through pa11y or Playwright.** It needs a headless browser in every check run: a large download, slower runs, and a Chrome install in Actions. It also does not know this site's own rules (A13, A21, A22, the one-h1-equals-identity line), so the static checks would be needed anyway. It may still be used once by hand at Build and Test.
- **Keep regular expressions only.** No dependency, but nested structure (an `svg` inside an `a`, a `figure`'s next sibling, heading sequence) is unreliable with regexes and would give false passes.
- **`parse5` or `htmlparser2` with `cheerio`.** Spec-exact or jQuery-like, but larger and with several dependencies; Astro's output is well-formed, so a small parser is enough.
- **Bun's built-in `HTMLRewriter`.** No dependency, but Vitest runs the tests under Node, where it does not exist, so the checks could not be unit-tested.

**Consequences.** One small dev dependency. A check that needs a browser is explicitly out of the push-time check and lives in Build and Test's smoke check.

## TS-16: Contrast as a unit test on the tokens

**Context.** A8, A9 and A25 are "automatic on tokens" (NFR2.4). The tokens live in one CSS file, with light values in `:root` and dark values in a `prefers-color-scheme: dark` block.

**Decision.** A Vitest test reads `src/styles/tokens.css`, takes each `--name: #rrggbb` from the two blocks with a narrow parser, and computes the WCAG 2.1 contrast ratio with a 15-line local function (relative luminance from sRGB). The pairs and their targets are a table in the test, taken from `design-system-mapping.md`. A token that is not a six-digit hex fails the test, so the parser never guesses.

**Alternatives rejected.**
- **A colour library (`culori`, `wcag-contrast`).** A dependency for one formula that fits in a few lines and is easy to verify against known pairs (black on white is 21:1).
- **Contrast through axe in a browser.** Checks only the colours a page happens to render in one mode, not every pair in both modes.
- **Tokens in a TypeScript module that generates the CSS.** A build step for a file Oskari edits by hand; CSS stays the single source.

## TS-17: The shown-numbers list through a local Astro integration

**Context.** The review fixes moved the list to `.astro/shown-numbers.json`, written once from an `astro:build:done` hook, and require a test that fails if the hook does not see the pages' numbers. In Astro's static build the pages run from a bundled copy of the site code, while the integration is loaded from the config: the two get different module instances, so a plain module-level array would be empty in the hook.

**Decision.**
- `src/integrations/shown-numbers.ts` exports a `shownNumbers()` Astro integration, added to `integrations` in `astro.config.ts`.
- The collector lives on `globalThis` under `Symbol.for('brand.shownNumbers')`, which is the same object in every module instance of one process. The site's `shown()` function pushes to it; `astro:build:start` empties it; `astro:build:done` writes `{ builtAt, commit, numbers }` to `.astro/shown-numbers.json` through a temporary file and rename, and fails the build if the write fails (BR2.4).
- A test runs a small fixture build and asserts that the file holds the fixture page's numbers. `verify:built` fails when the file is missing or older than `dist/index.html`.

**Alternatives rejected.**
- **A module-level array imported by both sides.** Empty in the hook, because of the two module instances.
- **Each page writes its own file during render** (`.astro/shown-numbers/<page>.json`). It works without shared state, but puts file writes in page rendering, leaves stale files when a page is removed unless the folder is cleared, and differs from the reviewed design. Kept as the fallback if the fixture-build test shows the shared collector failing.
- **A `shown-numbers.json` endpoint page.** Its render order against the other pages is not guaranteed, and it would publish the file in `dist/`, which the design keeps out.

## TS-18: No client-side framework

**Context.** U5 ships no script (NFR1.6, CSP `script-src 'none'`). The only interaction is the timeline disclosure, which `details` and `summary` do natively, and the skip link.

**Decision.** Astro components only, with no `client:*` directive anywhere, no UI framework integration (React, Preact, Svelte, Vue, Solid, Alpine) and no CSS framework (Tailwind, Bootstrap). Styling is the token stylesheet plus scoped component styles that Astro writes into linked CSS files. Guarded by: `verify:built` fails on any `.js` file or `<script>`; a test fails if a source file under `src/` contains `client:`.

**Alternatives rejected.**
- **A Preact or Svelte island for the timeline.** Adds a script and a framework for what `details` already does with keyboard support built in.
- **Tailwind.** A build plugin and a utility vocabulary for a dozen tokens; its class soup also works against NFR12's own-look intent.

## TS-19: The About photo through Astro's image service

**Context.** NFR1.5 asks for 1x and 2x of 160 px in a modern format with width and height set, served from the site.

**Decision.** Use `<Picture>` from `astro:assets` with `formats={['avif', 'webp']}`, `widths={[160, 320]}`, `sizes="160px"`, and fixed `width` and `height`, without the responsive `layout` option (which adds inline styles, NFR10.16). Astro's default Sharp service makes the files at build time; Sharp already comes with Astro. The original `src/assets/photo.jpg` (metadata-free, U2's NFR6.3) is never copied to `dist/` as is.

**Alternatives rejected.**
- **Hand-made AVIF and WebP files committed next to the original.** No build work, but every photo change needs a manual export step, and the files can drift from the original.
- **An image CDN or Vercel Image Optimization.** A request to another origin or a runtime service; the CSP allows `img-src 'self'` only, and the site has no server.

## Not decided here

- The Markdown plugin that wraps each code block as a labelled region (Code Generation, per `frontend-components.md`).
- The browser tool for Lighthouse and the 375 and 1280 px width check (Build and Test, per the team's Testing Posture).

## Review fixes (iteration 1, READY: 0 Major, 6 Minor)

- **The 44 px header targets (NFR4.2):** a static scan cannot measure height. The automatic check (BR6.1) covers only the link markup and the CSS rule that sets `min-height: 44px` on the header links. The measured height at 375 px stays a by-hand item for Build and Test. This corrects the functional design's review-fix wording.
- **Photo formats (NFR1.5, TS-19):** `<Picture>` uses `formats={['avif','webp']}` and `fallbackFormat="webp"`, so the `<img>` fallback is WebP, not JPEG or PNG. The 40 KB cap applies to every file in every srcset. The 200 KB per-page total counts the largest file of each `<picture>` once.
- **Font (TS-14):** the package is not installed yet. Code Generation installs `@fontsource-variable/source-sans-3` at exactly 5.3.2, or the newest 5.x if 5.3.2 does not exist, and records the version it pinned. It then checks the latin WOFF2 file name and whether the package's `exports` map allows a deep import. If it doesn't, the build copies the file from `node_modules` with a small script. The 60 KB cap still fails the build.
- **Shown-numbers collector (TS-17):** `shown()` creates the collector on `globalThis` the first time it is called if none exists, so the order of first use doesn't matter. The fixture-build test keeps its small two-page fixture, so it adds seconds to the run, not minutes.
- **Tracked-path rule without `.git` (NFR8.6):** the same behaviour as U3's: on Vercel, where there is no `.git`, the rule prints a notice and checks the working tree. In CI, where `.git` exists, an untracked path fails.
- **Lighthouse runs (NFR1.1):** PageSpeed Insights runs against a preview with Vercel's deployment protection off, or against the production domain after launch. If protection blocks it, Lighthouse in a local browser against `astro preview` is the fallback.
- **Work page HTML budget (NFR1.3):** the recorded estimate is 20 to 35 KB gzipped for 234 findings, shown as first sentence plus link, so the 60 KB cap leaves a margin of about 25 KB. Build and Test measures the real size.
- **Highlighting (NFR10.16):** Code Generation adds `markdown: { syntaxHighlight: false }` to `astro.config.ts`.
