Builds on: `construction/u5-site-pages/functional-design/functional-spec.md` (W1 build, W5 `verify:built`, "Review fixes"), `frontend-components.md` (BaseLayout font, CodeBlock, diagram slots, "Motion: none"), `rules.md` (BR6.1), `inception/requirements-analysis/requirements.md` (NFR1 to NFR4, NFR10, NFR12), `inception/refined-mockups/design-system-mapping.md` ("Performance budget", "Type", colour roles) and `accessibility-checklist.md` (A1 to A26), the skeleton's NFR set (NFR10.1 to NFR10.4, `construction/u1-skeleton/nfr-requirements/performance-requirements.md`), and the code as it stands: `astro.config.ts` (static output, `inlineStylesheets: 'never'`), `vercel.json`, `scripts/verify-built.ts`, `package.json`.

# Performance, accessibility and layout requirements: u5-site-pages

No questions were needed for this step. The approved mockups set the budgets (one font file of at most 60 KB, no script in U5, the photo at 1x and 2x), the requirements set the score (Lighthouse mobile at least 90), and the team practice says the smoke check's tooling is chosen in Build and Test. This file turns those into numbers each page must meet, and says which numbers the check command enforces on every push and which are measured by hand.

The site is static and has no server code, so there is no response time, throughput or concurrency to set. Speed here means what a phone downloads and draws.

U6 later adds the diagrams, the one script on Home and Work, and the motion. U6 owns NFR1 with the graph in place and NFR3's pause control; its own NFR step amends the rows below that it changes (the script budget, the Home and Work page weight). Until U6 lands, every row here holds for every page.

## Requirements

### NFR1: page speed

| ID | Requirement | Pass condition | How checked |
|---|---|---|---|
| NFR1.1 | Every page type scores at least 90 for performance in Lighthouse's mobile test | Home, Guides, one guide (the Loops guide), one note, Work, About and Page not found each score 90 or more in Lighthouse's default mobile run (simulated slow 4G, mid-tier phone), on the Vercel preview of the Bolt that finishes U5. The median of three runs per page counts | By hand at Build and Test and again before launch; the scores go in Build and Test's results. The tool (Chrome DevTools Lighthouse or PageSpeed Insights on the preview URL) is chosen in Build and Test |
| NFR1.2 | The page draws its main content quickly and does not jump | In the same runs: Largest Contentful Paint at most 2.5 s, Cumulative Layout Shift at most 0.1, Total Blocking Time at most 200 ms. These are the "good" thresholds behind a 90 score; a page that scores 90 but misses one of them is reported, not failed | Same runs as NFR1.1 |
| NFR1.3 | Each page stays inside a fixed weight budget | Every built page's HTML is at most 60 KB gzip-compressed (Work included: its findings list and timeline are the largest part). The CSS a page links totals at most 20 KB uncompressed (the one site stylesheet, plus any scoped component CSS Astro splits out). U5 ships 0 bytes of JavaScript. The total a page loads (HTML compressed, stylesheet, font, images) is at most 200 KB. Each limit failure names the page and the number | Automatic in `verify:built` on every push: it measures each file in `dist/` with `node:zlib` gzip at level 9 |
| NFR1.4 | The text font costs one small file and never blocks text | One Source Sans 3 variable file, Latin subset, WOFF2, at most 60 KB, carries weights 400 and 650 (TS-14). Its `@font-face` sets `font-display: swap`. Every page preloads that one file with `<link rel="preload" as="font" type="font/woff2" crossorigin>`. No other font file is downloaded: the mono text uses the system stack | `verify:built`: exactly one `.woff2` in `dist/`, its size at most 60 KB, the preload link on every page, no other font format in `dist/` |
| NFR1.5 | The About photo is light and reserves its space | The photo is served at 160 px and 320 px wide (1x and 2x) in AVIF with a WebP fallback, each file at most 40 KB. The `img` has `width` and `height` set, so the layout does not jump | `verify:built`: About's `img` has `width="160"` and `height="160"`; each photo file in `dist/` is at most 40 KB |
| NFR1.6 | Pages ship no render-blocking third-party or script work | No page has a `<script>` element and `dist/` holds no `.js` file (U1's NFR10.2 rule, now on every page). Stylesheets are linked from `/_astro/`, never inlined (`inlineStylesheets: 'never'`) | `verify:built`, as today, on every page |

### NFR2: accessibility basics

| ID | Requirement | Pass condition | How checked |
|---|---|---|---|
| NFR2.3 | Every built page passes the automatic checklist items | BR6.1 on every page in `dist/`: exactly one h1 (A1); no skipped heading level (A2); `header`, `nav` labelled "Main", `main#main` and `footer` once each (A3); at most one `aria-current="page"`, inside the nav (A7); non-empty `alt` on every `img` (A11); `html lang="en"` (A17); every shown date in a `time` element with `datetime` (A18); a visible `#findings` on `/work` (A21); every `figure` followed by its text version (A22); every `svg` `aria-hidden="true"` with no link inside (A23). Also, from the checklist's automatic items: each ReceiptCard count link's accessible name holds the count and "source record" (A13), and each code block is a region with `tabindex="0"` and `aria-label` starting "Code example" (A20, static part) | Automatic in `verify:built`; each failure names the page and the item number |
| NFR2.4 | Colour pairs meet WCAG 2.1 AA in both modes | Text roles (`--text`, `--muted`, `--accent`) at least 4.5:1 on `--bg` and on `--surface`; the focus ring and meaningful borders (`--accent`) at least 3:1 (A8, A9); `--line` at least 3:1 on `--bg` (A25). Checked for the light and the dark values. A failing pair changes its colour, never the target | Automatic: a Vitest test reads the token stylesheet and computes the WCAG contrast ratio of each pair (TS-16) |
| NFR2.5 | The by-hand checklist items pass before launch | A4 (skip link), A5 (visible focus in both modes), A6 (keyboard reach), A10 (not colour alone), A12 (link text), A14 (reduced motion), A15 (200% zoom and 320 px reflow), A16 (44 px touch targets), A19 (email read aloud), and A20's keyboard part are each done once on the Vercel preview, on every page type, and again when a page's layout changes. Each item is recorded pass or fail with the page | By hand at Build and Test; the record lists each item, page and result |

### NFR3: reduced motion

| ID | Requirement | Pass condition | How checked |
|---|---|---|---|
| NFR3.1 | U5's pages have no motion at all | No `.css` file in `dist/` holds `@keyframes`, no `animation` property, no `transition` property and no `scroll-behavior: smooth`. The timeline disclosure (`details`) opens and closes instantly. With the system's reduced-motion setting on, nothing on any U5 page moves. U6 adds the only motion, with its own pause and reduced-motion rules | Automatic: `verify:built` scans every `.css` file in `dist/` (site stylesheet and scoped component CSS alike) for those properties. By hand: A14 in NFR2.5 |

### NFR4: phone and desktop equal

| ID | Requirement | Pass condition | How checked |
|---|---|---|---|
| NFR4.1 | No page scrolls sideways at 375 px or 1280 px | On every page type at 375 px and 1280 px wide, the page's `scrollWidth` equals its viewport width: long titles, step names and URLs wrap (`overflow-wrap: anywhere` on text that can run long), wide tables and code blocks scroll inside their own region. Every page has `<meta name="viewport" content="width=device-width, initial-scale=1">` | `verify:built` checks the viewport meta on every page. The width check is part of the smoke check chosen in Build and Test (a browser at both widths); until then, by hand on the preview |
| NFR4.2 | The header links are usable on a phone | At 375 px the four header links (name, Guides, Work, About) are all visible with no menu button, and each is at least 44 px tall (FR10.2 as amended in the functional-design review fixes; A16) | By hand at 375 px on the preview, recorded with NFR2.5 |

### NFR10: the check command

| ID | Requirement | Pass condition | How checked |
|---|---|---|---|
| NFR10.13 | The check stays fast with every page built | With all U5 pages, `bun run check` still finishes in under 3 minutes in GitHub Actions (NFR10.1's target, unchanged), and `astro build` alone takes under 60 s on the same runner with today's export (234 findings, every step) | The job's time on the first three pushes after U5 lands; Astro prints the build time |
| NFR10.14 | U5's new code keeps the 80% line floor | `bun run check` passes with at least 80% line coverage over U5's new TypeScript: the derived views, `shown.ts` and the extended `proof.ts`, the step-lines loader, the guide build check, the shown-numbers integration and the new `verify:built` checks. Each has the happy path and at least two error cases | Vitest coverage threshold (NFR10.4), as today |
| NFR10.15 | A failed built-page check says where and what | Every `verify:built` failure names the page and the item (checklist number, budget name or rule), and the check lists every failure before it exits, not only the first | Tests feed a `dist/` fixture with several broken pages |

### NFR12: not a template look

| ID | Requirement | Pass condition | How checked |
|---|---|---|---|
| NFR12.1 | The pages keep the approved look, with no template patterns | The site uses only its own tokens and Astro components: no UI framework, component library or CSS framework (TS-18). No `.css` file in `dist/` holds `linear-gradient`, `radial-gradient`, `conic-gradient` or `backdrop-filter`. Each page type matches the approved mockups | Automatic: the CSS scan in NFR3.1 also fails on those four. By hand: Oskari compares each page type on the preview with the mockups at Build and Test |

## Budget summary

| Item | Limit | Enforced by |
|---|---|---|
| HTML per page, gzip | 60 KB | `verify:built` |
| CSS per page | 20 KB uncompressed in total | `verify:built` |
| JavaScript | 0 bytes in U5 | `verify:built` |
| Font | one WOFF2, 60 KB | `verify:built` |
| Photo | 40 KB per file, 160 and 320 px | `verify:built` |
| Total per page | 200 KB | `verify:built` |
| Lighthouse mobile performance | at least 90 per page type | by hand on the preview |
| LCP / CLS / TBT | 2.5 s / 0.1 / 200 ms | by hand, same runs |
| `astro build` / `bun run check` | 60 s / 3 min in Actions | job time |

## Not set here

- The script, its 8 KB budget and Home's score with the live graph (U6). U6 also raises Home's and Work's HTML budget if its inline SVG needs it, in its own NFR step.
- Caching headers and compression on Vercel (Infrastructure Design). The budgets above are measured before the host compresses, so they hold whatever it does.
- Which browser tool runs the width check and Lighthouse (Build and Test, per the team's Testing Posture).

## Note from the Home redesign (2026-12-28)

Approved by Oskari (message 2afc2b26, design in `docs/superpowers/specs/2026-12-28-home-loop-story-design.md`):
- **NFR1.3:** a page's HTML is at most 100 KB gzip-compressed, up from 60 KB. The Work page grows with the record it quotes. The other weight limits stay, and a page's total now counts its script.
- **NFR1.6:** Home and Work each load exactly one deferred script from the site's own `_astro/` folder, at most 20 KB gzip-compressed. Every other page has none. `verify:built` checks both.
- The phone speed score of at least 90 (NFR1.1) is unchanged.
