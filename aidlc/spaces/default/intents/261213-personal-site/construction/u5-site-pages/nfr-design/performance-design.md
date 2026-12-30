Builds on: `construction/u5-site-pages/nfr-requirements/performance-requirements.md` (NFR1.1 to NFR1.6, NFR2.3 to NFR2.5, NFR3.1, NFR4.1, NFR4.2, NFR10.13 to NFR10.15, NFR12.1, budget summary), `tech-stack-decisions.md` (TS-14 to TS-19 and its "Review fixes"), `functional-design/functional-spec.md` (W1, W5, "Derived views", "Review fixes"), `frontend-components.md` (BaseLayout, CodeBlock, AboutPage, "Diagram slots"), `rules.md` (BR4.4, BR6.1), `inception/refined-mockups/design-system-mapping.md` ("Performance budget", colour roles), and the code: `astro.config.ts`, `vercel.json`, `package.json`, `vitest.config.ts`, `scripts/verify-built.ts`, `src/layouts/BaseLayout.astro`.

# Performance design: u5-site-pages

The site is static, so performance means what a phone downloads and draws. There is no server, cache tier or connection pool to design. Each budget in the NFR requirements gets one way it is met and one named check that fails `bun run check` when it is broken. The four numbers that need a real browser (NFR1.1, NFR1.2, the width part of NFR4.1, the touch height in NFR4.2) are measured by hand at Build and Test. This file says how.

Every `verify:built` check below is a module in `scripts/verify/` (see `logical-components.md`). Its failure line is `<page>: <check>: <message>`. Each line names the page, the check and the number against its limit, and all failures are listed before the exit (NFR10.15).

## Budgets and their checks

| Budget (NFR) | Limit | How it is met | `verify:built` check | Module |
|---|---|---|---|---|
| HTML per page (NFR1.3) | 60 KB gzip, level 9 | Lean markup and no repeated wrappers (see "Page weight and the Work page") | `html-size` | `scripts/verify/budgets.ts` |
| CSS per page (NFR1.3) | 20 KB uncompressed, summed over every stylesheet the page links | One site stylesheet plus scoped component CSS (see "Stylesheets") | `css-size` | `budgets.ts` |
| JavaScript (NFR1.6) | 0 bytes: no `<script>`, no `.js` or `.mjs` in `dist/` | No `client:` directive, no framework (TS-18) | `no-js` (dist-wide) and `script` (per page) | `budgets.ts`, `raw.ts` |
| Total per page (NFR1.3) | 200 KB: gzip HTML + linked CSS (raw) + the font + the largest file of each `<picture>` | Follows from the rows above and below | `page-total` | `budgets.ts` |
| Font (NFR1.4) | Exactly one `.woff2` in `dist/`, at most 60 KB; preload on every page; no `.woff`, `.ttf`, `.otf` or `.eot` | See "Font loading" | `font` | `scripts/verify/assets.ts` |
| Photo (NFR1.5) | Each AVIF and WebP file at most 40 KB; About's `img` has `width="160"` and `height="160"` | See "Photo pipeline" | `photo` | `assets.ts` |
| No motion (NFR3.1) | No `@keyframes`, `animation`, `transition` or `scroll-behavior: smooth` in any `.css` in `dist/` | Not written; the timeline uses native `details` | `css-motion` | `scripts/verify/css.ts` |
| Own look (NFR12.1) | No `linear-gradient`, `radial-gradient`, `conic-gradient` or `backdrop-filter` | Tokens only (TS-18) | `css-look` | `css.ts` |
| Viewport (NFR4.1) | `<meta name="viewport" content="width=device-width, initial-scale=1">` on every page | BaseLayout, the only layout | `viewport` | `scripts/verify/a11y.ts` |
| Header touch targets (NFR4.2, static part) | The header link rule declares `min-height: 44px` | One global rule on `.site-nav a` | `touch-target` | `css.ts` |
| Contrast (NFR2.4) | The pairs and targets in `design-system-mapping.md`, both modes | Token values chosen in the mockups | Vitest test, not `verify:built` | `tests/site/contrast.test.ts` with `scripts/verify/contrast.ts` |

Sizes are measured from the files in `dist/` before the host compresses anything, with `node:zlib` `gzipSync(level 9)` for HTML. The budgets then hold whatever Vercel does (performance requirements, "Not set here"). Each successful run prints one summary line per page (HTML gzip, CSS and total), so the margin is visible before it runs out.

**Chosen: a budget is a failing check in the push-time command.** Rejected: Lighthouse CI on every push. It needs a headless Chrome in Actions, adds minutes to a check that must stay under 3, and its scores vary by runner. Lighthouse stays a by-hand measurement (see "Page speed by hand").

## Font loading

How NFR1.4 and TS-14 are met:

1. `src/styles/site.css` holds one `@font-face` for `Source Sans 3`: `font-weight: 200 900`, `font-style: normal`, `font-display: swap`, the Latin `unicode-range`, and `src: url(<the latin wght WOFF2>) format('woff2')`. Vite resolves the URL and emits the file once under `/_astro/` with a content hash.
2. `BaseLayout.astro` imports the same file with Vite's `?url` suffix and renders `<link rel="preload" href={fontUrl} as="font" type="font/woff2" crossorigin>` before the stylesheet link. Both references go to one file, so Vite emits one asset with one hashed name.
3. The mono text uses the system stack (`ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`), so no second font is downloaded.
4. The package's own CSS is never imported, because it declares every subset (TS-14). A source-guard test fails on any `@fontsource` CSS import under `src/`.

The `font` check confirms all of this on the built output: one `.woff2`, at most 60 KB; every page has exactly one font preload; the preload `href` equals the `url()` in the `@font-face` of the stylesheet that page links. That last comparison is the guard against the two references drifting apart. If the package's `exports` map blocks the deep import (TS-14 review fix), Code Generation copies the file to `src/assets/fonts/` with a small script and both references point there. The check stays the same.

Layout shift from the font swap (NFR1.2, CLS at most 0.1) is kept small by the preload, which usually lands the font before first paint on a repeat or fast load. If the by-hand run shows CLS over 0.1 on a page, the lever is a fallback `@font-face` on a local system sans with `size-adjust` and `ascent-override` tuned to Source Sans 3. That is a CSS-only change inside the same stylesheet. It is not built up front, because it adds tuning work that may not be needed.

- **Chosen: preload plus `font-display: swap`.** Text shows at once in the fallback face, and the preload starts the one download early.
- **Rejected: `font-display: optional`.** No shift at all, but on a slow first visit the page never shows the chosen face, which the mockups require.
- **Rejected: no preload.** One fewer tag, but the font is found only after the CSS is parsed, which makes a late swap and a visible shift more likely on slow 4G.

## Stylesheets

How NFR1.3's CSS budget and the CSP's `style-src 'self'` are met:

- **`src/styles/tokens.css`**: the colour roles in `:root` (light), then the same names in `@media (prefers-color-scheme: dark) { :root { ... } }`, plus spacing and type scale tokens. Every colour is a six-digit hex, so the contrast test can read them (TS-16).
- **`src/styles/site.css`**: imports `tokens.css`, then the `@font-face`, base element styles, the page grid, the header, footer and skip link, and the shared table, code block and list styles. BaseLayout imports it once, and Astro emits it as one linked `/_astro/*.css` file shared by every page (`inlineStylesheets: 'never'`, already set).
- **Scoped component styles**: a component that needs its own rules (ReceiptCard grid, TimelineStep, FindingRow) uses a plain `<style>` block. Astro compiles these into linked CSS chunks, never inline. `is:inline` and `define:vars` are refused by the source-guard test, because both write inline style that the CSP blocks.
- **Selectors stay short**: element selectors inside a component scope, or one class per block. There are no utility classes on every element, which keeps both the CSS and the HTML small.

Expected size: tokens about 2 KB, base and layout about 6 KB, scoped component CSS about 6 KB on the heaviest page (Work). That is about 14 KB against the 20 KB budget. The `css-size` check sums every `<link rel="stylesheet">` the page has, so a component that adds CSS is counted on exactly the pages that use it.

- **Chosen: one global stylesheet plus Astro's scoped styles.** Shared rules download once and are cached across pages. Component rules live beside their markup and reach only the pages that use them.
- **Rejected: everything in one global file.** The simplest budget, but every page pays for the Work page's timeline and table rules, and rules drift away from the components they style.
- **Rejected: CSS Modules or a CSS-in-TS tool.** A second styling system for about 14 KB of CSS, with no gain over Astro's built-in scoping.

## Photo pipeline

How NFR1.5 and TS-19 are met:

- `src/assets/photo.jpg` (metadata already stripped, U2 NFR6.3) is imported in `about.astro` and rendered with `<Picture src={photo} formats={['avif','webp']} fallbackFormat="webp" widths={[160, 320]} sizes="160px" width={160} height={160} alt={photo.alt} loading="eager" decoding="async" />`.
- No responsive `layout` option is used, because it adds inline styles (NFR10.16).
- `loading="eager"`: the photo is above the fold on About and may be the page's LCP element. Lazy loading would delay it.
- Astro's default Sharp service writes four files at build time (two formats at two widths). The original JPEG is never copied to `dist/` as it is: the `photo` check fails on any `.jpg`, `.jpeg` or `.png` under `dist/_astro/`.
- If a file goes over 40 KB, the fix is Picture's `quality` prop (for example 60), not a larger budget.

The `photo` check reads each `<picture>` on every page. Each `srcset` file must exist in `dist/` and be at most 40 KB. The `img` must carry `width` and `height`, both `160` on About. For `page-total`, the largest file of each `<picture>` counts once (tech-stack review fix).

- **Chosen: Astro's build-time image service.** One source file, with derived files that cannot drift from it.
- **Rejected: hand-exported AVIF and WebP files committed to the repo.** No build work, but each photo change needs a manual export, and the files can drift from the original.

## Page weight and the Work page

The Work page is the heaviest page: 234 findings, a timeline of every step, an agent table and a loop table. The recorded estimate is 20 to 35 KB gzip against the 60 KB budget (tech-stack review fix). The design keeps it there as follows:

- **First sentence only.** FindingRow shows the first sentence (BR4.4) and links to the review file for the rest. The full finding text is never on the page.
- **Rows without wrapper elements.** The findings list is one `ol`. Each row is an `li` with the ID in `code`, the step name, the outcome word, the severity and the sentence, plus one link. There are no per-cell `div`s or classes on every row.
- **Record links compress well.** Every record link shares the `https://github.com/kaipainenoskari/brand/blob/<commit>/aidlc/spaces/default/intents/261213-personal-site/` prefix, which gzip reduces to a few bytes after its first use.
- **Each open step's findings** are drawn inside its `details`, as `frontend-components.md` specifies. This repeats rows that also appear in `#findings`. That repetition compresses well, and it is the largest single risk to the budget.

If `html-size` fails on `/work`, the check line gives the size. The fix, in order of preference:

1. Trim markup: drop the repeated step name from rows inside their own step.
2. Inside an open step, link each finding to its row in `#findings` (`#finding-<id>`) instead of repeating it. This changes what the open step shows, so it goes to Oskari first.

The budget itself is not raised in U5. U6 raises Home's and Work's HTML budgets in its own NFR step if its inline SVG needs it.

Every other page is far below the limit. Home has four cards and three list items. Guides and notes are prose. About and Page not found are short.

## No script and no motion

- **No script.** No component uses a `client:*` directive and no UI framework is installed (TS-18). The source-guard test fails on `client:` and on a `<script` tag in any `.astro` file under `src/`. `verify:built` fails on any `<script>` (`script`) and on any `.js` or `.mjs` file in `dist/` (`no-js`).
- **No motion.** The timeline disclosure is native `details`, which opens instantly. The skip link appears through `:focus` with no transition. Focus styles use `outline`, never an animation. The `css-motion` check scans every `.css` file in `dist/`, the site stylesheet and the scoped chunks alike. U6 later adds its motion and changes this check in its own design.

## Page speed by hand

NFR1.1, NFR1.2, the width part of NFR4.1 and the touch height in NFR4.2 need a real browser. Build and Test runs them on the Vercel preview of the Bolt that finishes U5, and again before launch:

- Lighthouse mobile, default throttling, three runs per page type: Home, Guides, the Loops guide, one note, Work, About, Page not found. The median counts. Performance score, LCP, CLS and TBT are recorded per page.
- The tool order is PageSpeed Insights on the preview with deployment protection off, or Chrome DevTools Lighthouse against `astro preview` if protection blocks it (tech-stack review fix).
- At 375 px and 1280 px: `document.documentElement.scrollWidth === innerWidth` on every page type; at 375 px, each header link is at least 44 px tall.
- The results go in Build and Test's results file, as one row per page and number.

Why each page is expected to pass: no script means TBT near 0. The LCP element is the h1 text (Home, Guides, Work, guides) or the eager photo (About), and both arrive in the first HTML or the first image request. The font is preloaded. The CSS is one small cached file plus small chunks.

## Build and check time

NFR10.13 asks for `astro build` under 60 s and `bun run check` under 3 minutes in GitHub Actions. The design keeps the build linear in the size of the export:

- **Load once.** `getSiteData()` memoises brand data, writing, the export, step lines and the guide check for the build process, like U4's `getWriting()`. Every page reuses that one result (BR1.1).
- **Index once.** `getSiteData()` builds maps once: step by key, loop by step key, findings by step key, agents by step key. The views look rows up in these maps instead of filtering the arrays for each step, so the Work page is O(steps + findings), not O(steps × findings).
- **Parse once in the check.** `verify:built` parses each page with `ultrahtml` once and hands the same tree to every check. With about a dozen pages this takes well under a second.
- **The image work is small.** Sharp writes four small files on each build.
- **The fixture-build test stays small.** The test that proves the shown-numbers hook builds a two-page fixture site (TS-17 review fix), which adds seconds to the run.

The check is the job time on the first three pushes after U5 lands, and the build time Astro prints. Neither is automated: a timing assertion in CI would fail on a slow runner for reasons unrelated to the code.

## Not designed here

- Caching and compression headers for `/_astro/` assets on Vercel (Infrastructure Design). The hashed file names already allow long cache lifetimes.
- The script budget, the live graph and its effect on Home's score (U6).
- The browser tool for the by-hand checks (Build and Test, per the team's Testing Posture).
