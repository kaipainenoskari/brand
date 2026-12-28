Builds on: `construction/u5-site-pages/nfr-design/` (`performance-design.md` "Not designed here" and "Font loading"; `security-design.md` "CSP enforcement" and "Privacy"; `logical-components.md` "Data and config" and its "Review fixes": `assetsInlineLimit: 0`, exact pins, `bun.lock`), `functional-design/functional-spec.md` (Scope, W2 "Page not found", W5, "Review fixes" minor 1, "Note from NFR Design"), `nfr-requirements/tech-stack-decisions.md` (TS-14, TS-15, TS-19), `inception/domain-design/components.md` (Site), U3's and U4's `infrastructure-design/cicd-pipeline.md`, and the files as they are today: `vercel.json`, `astro.config.ts`, `package.json`, `.gitignore`, `.prettierignore`, `bun.lock`.

# Infrastructure specification: u5-site-pages

The site stays a static Astro build on Vercel's free tier. There is no server, database, function or cloud account to add. "Infrastructure" for U5 is four config files and the shape of `dist/`. Code Generation makes these changes; this stage only states them.

## Deployment

| Facet | Choice | Rationale |
|---|---|---|
| Compute model | None at request time. `output: 'static'`; Vercel serves files from its CDN | No script and no server code (NFR1.6); nothing can fail or leak at run time |
| Networking | Vercel's edge, HTTPS only; the domain comes in the Operation phase | Unchanged from U1 |
| Storage | The git repo is the only store: content, data, the export and the record | Unchanged (U3, U4) |
| Environments | Local (`astro preview`), Vercel preview per pushed branch (staging), Vercel production from `main` | team.md Deployment |
| IaC approach | `vercel.json` and `astro.config.ts` in the repo; no settings changed in the Vercel dashboard except the two analytics toggles staying off (NFR6.8) | A dashboard change is drift nobody sees in a diff |
| Sizing | Free tier. About a dozen pages, one font, four photo files, two to four CSS files | Far inside free-tier limits |

## Changes by file

### `vercel.json`

| Part | Change | Why |
|---|---|---|
| `installCommand`, `buildCommand`, `outputDirectory`, `framework` | None | Same check on Vercel as in Actions |
| `"/(.*)"` header block (CSP, `nosniff`, `Referrer-Policy`, `Permissions-Policy`, `X-Frame-Options`) | **None.** The CSP string stays character for character as it is | U5 adds no inline style, script or off-site load, so the policy needs nothing new. `tests/site/headers.test.ts` pins it (security design). U6 changes it for its one script |
| New header block for `/_astro/(.*)` | Add `Cache-Control: public, max-age=31536000, immutable` | Every file under `/_astro/` (the CSS, the font, the photo files) has a content hash in its name, so it never changes under the same address. A repeat visit then downloads nothing but the HTML |
| HTML pages | No cache header; Vercel's default applies (browser revalidates, CDN caches until the next deployment) | A release or a rollback shows on the next page load |

The new block, added after the existing one:

```json
{
  "source": "/_astro/(.*)",
  "headers": [
    { "key": "Cache-Control", "value": "public, max-age=31536000, immutable" }
  ]
}
```

Vercel applies every matching block, so `/_astro/` files get both the security headers and the cache header. `tests/site/headers.test.ts` also asserts this block's value exactly, so a change to it is a deliberate two-file edit like the CSP.

- **Chosen: an explicit cache rule.** It does not depend on what Vercel's Astro preset does for a static build without the adapter, and the test can pin it.
- **Rejected: relying on Vercel's defaults.** Without the adapter there is no documented guarantee of long caching for `/_astro/`, and nothing in the repo would show the behaviour.
- **Rejected: long caching for HTML too.** A rollback would then not reach readers who already have the page cached.

### `astro.config.ts`

| Setting | Today | After U5 | Why |
|---|---|---|---|
| `output` | `'static'` | unchanged | No server code |
| `build.inlineStylesheets` | `'never'` | unchanged | CSP `style-src 'self'` |
| `markdown.syntaxHighlight` | default (Shiki, inline `style`) | `false` | Shiki writes inline styles the CSP blocks (NFR10.16) |
| `markdown.rehypePlugins` | none | `[rehypeCodeRegion]` from `src/lib/site/rehype-code-region.ts` | Code blocks become keyboard-reachable regions (A20); attributes only, no `style` |
| `integrations` | none | `[shownNumbers()]` from `src/integrations/shown-numbers.ts` | Writes `.astro/shown-numbers.json` at `astro:build:done` (TS-17) |
| `vite.build.assetsInlineLimit` | Vite default (4 KB) | `0` | A small font or image is never turned into a `data:` URL; every asset is a file under `/_astro/` (NFR design review fix) |
| `image` | default | unchanged: default Sharp service; no `image.layout`, no `image.responsiveStyles` | Both responsive options write inline styles (TS-19) |
| `fonts` (Astro Fonts API) | not used | still not used | Writes an inline `<style>` (TS-14) |
| `build.format`, `trailingSlash` | defaults (`'directory'`, `'ignore'`) | unchanged | Pages build to `<route>/index.html`; Vercel serves `/work` and `/work/` from the same file without a redirect |
| `site` | not set | not set in U5 | The domain is chosen in the Operation phase; no page needs an absolute own-site URL yet |

The shown-numbers integration resolves its output path from Astro's `config.root` (read in `astro:config:done`), not from `process.cwd()`. The fixture-build test then writes into its own fixture root and never touches the repo's `.astro/shown-numbers.json`.

Sharp needs no setting. It is Astro's optional dependency, and `bun.lock` already lists `sharp@0.35.6` with its Windows and Linux x64 binaries, so both Oskari's machine and the Linux runners (Actions and Vercel) install a working build.

### `package.json`

| Part | Change |
|---|---|
| `dependencies` | add `"@fontsource-variable/source-sans-3": "5.3.2"` (exact; the newest 5.x if 5.3.2 does not exist, recorded by Code Generation) |
| `devDependencies` | add `"ultrahtml": "1.7.0"` (exact) |
| Existing dependencies | keep their ranges; `bun.lock` is their pin |
| `scripts` | **no change.** `check` keeps its order: `writing:check`, `typecheck`, `lint`, `test`, `build`, `verify:built`. U5's new checks live inside `test` and `verify:built` |
| `packageManager`, `engines` | unchanged (`bun@1.4.5`, Node `24.x`) |

The font file itself is copied once, by Code Generation, from the package into `src/assets/fonts/` together with the package's `LICENSE` (OFL-1.1), and both are committed. Every build then reads a file in the repo, and no copy step runs in the check. A test compares the committed file's bytes with the one in `node_modules`, so a version bump without a fresh copy fails the check.

### `.gitignore` and `.prettierignore`

No change. `.astro/` (the shown-numbers list), `dist/`, `coverage/` and `tests/.tmp/` are already ignored. The patterns have no leading slash, so they also cover a fixture build's own `dist/` and `.astro/`. The fixture-build test still sets its `outDir` under `tests/.tmp/site-build/` so the fixture folder stays clean. `bun.lock` is not ignored and must be committed (see `cicd-pipeline.md`).

## Infrastructure services

| Service | Role | Configuration | Notes |
|---|---|---|---|
| Vercel CDN | cdn | Static files from `dist/`; headers from `vercel.json` | Free tier |
| Vercel 404 handling | error page | Serves `dist/404.html` with status 404 for any address with no file | Needs no setting for a static build. The `"/(.*)"` headers apply to it too. `verify:built` fails if the file or its two links are missing (BR1.8) |
| Vercel Web Analytics, Speed Insights | none | Both stay off | NFR6.8; checked by hand at Build and Test |
| DNS, domain, TLS | dns | Vercel's `*.vercel.app` until the Operation phase | Not decided here |

No shared infrastructure: the site is one Vercel project and one repo.

## Routes and the output layout

| Route | Source | File in `dist/` |
|---|---|---|
| `/` | `src/pages/index.astro` | `index.html` |
| `/guides/` | `src/pages/guides/index.astro` | `guides/index.html` |
| `/guides/<slug>/` (each guide and each note, drafts included with `noindex`) | `src/pages/guides/[slug].astro` | `guides/<slug>/index.html` |
| `/work/` | `src/pages/work.astro` | `work/index.html` |
| `/about/` | `src/pages/about.astro` | `about/index.html` |
| any unknown address | `src/pages/404.astro` | `404.html` |

Assets, all under `dist/_astro/` with hashed names:
- one site stylesheet plus a few scoped CSS chunks (`*.css`);
- one font (`*.woff2`, at most 60 KB);
- four photo files (AVIF and WebP at 160 and 320 px, each at most 40 KB).

There are no `.js`, `.mjs`, `.jpg`, `.jpeg` or `.png` files (the `no-js` and `photo` checks). There is no `public/` folder, so nothing is copied to `dist/` as it is.

Outside `dist/` and never published: `.astro/shown-numbers.json` (read by `verify:built` and later by U9).

Not in U5: `robots.txt`, a sitemap and a favicon. A browser's `/favicon.ico` request gets the 404 page until one is added. That is harmless, and is listed as an open point for U9 or the Operation phase.

## Review fixes (iteration 1, READY: 0 Critical, 1 Major, 3 Minor)

- **Major: the Markdown plugin hook.**
  - Astro 7.5.2 renders Markdown with its default processor, Sätteri (0.11.7, installed). `markdown.rehypePlugins` is the old unified hook: it throws at config load unless `@astrojs/markdown-remark` is installed, and under Sätteri it would be ignored.
  - So `rehypeCodeRegion` is registered through the Sätteri processor's own plugin option: `markdown.processor: satteri({ ... })` with its HAST plugin list. No new dependency is added. Code Generation reads the exact option name and plugin signature from `node_modules/satteri/dist/plugin.d.ts` and `node_modules/astro/dist/core/config/schemas/base.d.ts` before writing it.
  - If Sätteri's HAST plugins can't wrap a `<pre>` without adding inline style, the fallback needs no plugin at all: the guide and note page styles the bare `pre` from `site.css` and gives it an accessible name in the template. The plain `<pre>` is still keyboard-reachable through `tabindex`, which Sätteri's code-block option or the template sets. Either way, the result is recorded in `code-summary.md`.
  - A fixture test renders one Markdown file with a fenced block and checks four things in the output: the code-region wrapper (or the fallback markup), no `style=`, no `<span` colour tokens, and the code text unchanged.
  - `syntaxHighlight: false` stays.
- **Minor: the immutable cache on `/_astro/`.**
  - A new `verify:built` check, `asset-hash`, fails when any file in `dist/_astro/` lacks Astro's content-hash part in its name. That keeps "immutable" true.
  - At Build and Test, `curl -I` on the preview for a made-up `/_astro/missing.css` checks that a 404 there does not carry `immutable`. If it does, the header block's `source` narrows to the file types Astro writes (`/_astro/(.*)\.(css|woff2|avif|webp)`), but a 404 for one of those types would still match, so the narrowing is recorded as a residual risk.
- **Minor: where the font package goes.** `@fontsource-variable/source-sans-3` goes in `devDependencies`, because only the byte-compare test reads it and the built site uses the committed copy. Code Generation confirms that 5.3.2 exists before pinning it; otherwise it pins the newest 5.x and records the choice.
- **Minor: the fixture build test.**
  - The test sets its own `{ timeout: 60_000 }`.
  - Its Astro root is `tests/fixtures/site-build/`, with output under `tests/.tmp/site-build/`.
  - `tsconfig.json` `exclude` and the ESLint ignores gain `tests/fixtures/site-build/**`, so type checking and lint don't process the fixture's own `.astro` files twice. The fixture stays tiny: two pages and one component calling `shown()`.
