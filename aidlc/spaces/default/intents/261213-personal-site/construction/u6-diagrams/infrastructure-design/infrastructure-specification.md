Builds on: `construction/u6-diagrams/nfr-design/` (`performance-design.md` "The replay stylesheet generator", "Layout shift", "Not designed here"; `security-design.md` "The content security policy", "Not designed here"; `logical-components.md` "Endpoint", "Styles", "U5 changes" and both "Review fixes" sections, which override earlier text), `functional-design/functional-spec.md` (Scope, decisions 1 and 4, W1, W5), `inception/domain-design/components.md` (Site), U5's `infrastructure-design/infrastructure-specification.md` (format, the `/_astro/` cache rule and why HTML gets no cache header), and the files as they are today: `vercel.json`, `astro.config.ts`, `package.json`, `.github/workflows/check.yml`, `dist/`.

# Infrastructure specification: u6-diagrams

The site stays a static Astro build on Vercel's free tier. U6 adds no server, function, database, cloud account, dependency, environment variable or secret. It also adds no script, so the Content-Security-Policy stays as it is. For U6, "infrastructure" means one new file in the build output and how the host serves it. No configuration file changes: `vercel.json`, `astro.config.ts`, `package.json` and both workflows stay byte for byte (`logical-components.md`).

## Deployment

| Facet | Choice | Rationale |
|---|---|---|
| Compute model | None when a reader visits. The diagrams are SVG drawn at build time, and the replay stylesheet is written once per build by a static Astro endpoint | No script (functional spec decision 1), so nothing runs in the browser beyond CSS, and nothing runs on the host |
| Networking | Vercel's edge, HTTPS only; unchanged | The replay file is served from the site's own address, so `style-src 'self'` allows it |
| Storage | The git repo stays the only store. U6 reads the committed receipts export and writes nothing back (NFR11.19) | Unchanged from U3 and U5 |
| Environments | Local (`astro preview`), a Vercel preview for each pushed branch (staging), Vercel production from `main` | team.md Deployment; the visual check happens on the preview |
| IaC approach | No configuration change. The endpoint `src/pages/styles/loops-replay.css.ts` is source code, built by the existing `build` step | Nothing to drift: no dashboard setting is touched |
| Sizing | Free tier. One new 4 to 7.5 KB file per deployment; about 20 KB more gzip HTML on Work and less on Home | Far inside free-tier bandwidth and build limits |

## Build outputs U6 adds

| Output | Source | Published | Size limit and check |
|---|---|---|---|
| `dist/styles/loops-replay.css` | the endpoint `src/pages/styles/loops-replay.css.ts`, from `replayCss` | yes, at `/styles/loops-replay.css` | 7,680 bytes, warning at 6,656 (`replay-size`; generator warning) |
| `src/styles/diagrams.css`, bundled into the pages' hashed CSS under `dist/_astro/` | imported by four diagram components | yes, inside the existing `/_astro/*.css` files | 3,072 bytes at source (`tests/diagrams/component-css.test.ts`); 20 KB linked CSS per page (U5's `css-size`) |
| Inline SVG and the "Every loop" list in `index.html`, `work/index.html` and the guide pages with a slot | the diagram components | yes, inside the HTML | 60 KB gzip HTML per page (U5's `html-size`); Work warns at 57,344 bytes (`work-size`) |

Nothing else is added. No `.js`, image or font file appears (U5's `no-js`, `photo` and `asset-hash` checks are unchanged). `asset-hash` reads only `dist/_astro/`, so the replay file's fixed name does not trip it. There is still no `public/` folder.

## How the host serves `/styles/loops-replay.css`

The file is outside `/_astro/`, and its name has no content hash. It must therefore **not** get the `immutable` header: the name stays the same while the content changes whenever the export changes.

| `vercel.json` header block | Matches the replay file? | Effect |
|---|---|---|
| `"/(.*)"`: CSP, `nosniff`, `Referrer-Policy`, `Permissions-Policy`, `X-Frame-Options` | yes | The same security headers as every page and asset. `nosniff` is safe, because Vercel serves a `.css` file as `text/css` by its extension |
| `"/_astro/(.*)"`: `Cache-Control: public, max-age=31536000, immutable` | **no** | The file never gets the year-long `immutable` cache |
| (no other block) | | No `Cache-Control` is set, so Vercel's default for static files applies: the browser revalidates on each load and the CDN caches the file until the next deployment |

**Conclusion: the existing rules already cover the file correctly, and `vercel.json` needs no change.** It is cached the same way as the HTML pages that link it:

- **A release** reaches readers on their next load. The page and its replay file come from the same deployment, so the beat classes in the HTML always have their rules (`replay-classes` checks this inside one build).
- **A rollback** also reaches readers on their next load, for the same reason. An older deployment without U6 does not link the file at all.
- **The cost of revalidating** is one conditional request per visit to Home or Work, normally answered "not modified" with no body. The file is at most 7.5 KB, so a full download is small even when the export has changed.

- **Chosen: Vercel's default revalidation, with no new header block** (option A in "Assumptions & Open Questions").
- **Rejected: a content-hashed name under `/_astro/`.** A static endpoint has a fixed route. Hashing it would mean a build step or an integration that renames the file and rewrites the link, for about 4 KB. That is more moving parts than the saving justifies.
- **Rejected: a short `max-age` for `/styles/(.*)`.** For up to that many seconds after a release or rollback, a reader could get new HTML with an old replay file. The worst case is a beat with no rule, so a part does not animate and shows its lit default. That is harmless, but it is a mismatch the default never produces. It would also mean editing `vercel.json` and its pin test for no reader-visible gain.

Build and Test confirms the default on the U6 preview with one `curl -I` on `/styles/loops-replay.css`: status 200, `content-type: text/css`, the CSP present, and no `immutable` and no long `max-age` in `cache-control` (`monitoring-design.md`).

## Configuration files

| File | Change | Why |
|---|---|---|
| `vercel.json` | **None.** The CSP stays character for character, and `tests/site/headers.test.ts` keeps its expected string | No script and no inline style (security design). The replay file is covered as shown above |
| `astro.config.ts` | None | `output: 'static'` already writes an endpoint's response as a file. `inlineStylesheets: 'never'` keeps `diagrams.css` a linked file. `compressHTML` stays at its default (on) |
| `package.json` | None: no dependency, and `check` keeps its order | U6's checks run inside `test` and `verify:built` (`cicd-pipeline.md`) |
| `bun.lock` | None | No dependency change, so the Bun cache key in `check.yml` is unchanged |
| `.github/workflows/check.yml`, `profile.yml` | None | The existing `bun run check` step runs everything U6 adds |
| `.gitignore`, `.prettierignore` | None | `dist/` and `.astro/` are already ignored. The fixtures under `tests/fixtures/diagrams/` are committed |
| `src/styles/tokens.css` | Seven `--cr-*` tokens, in the light and the dark block | Source, not hosting. Listed because it changes every page's CSS bytes (about 0.3 KB, counted in the 20 KB budget) |

## Infrastructure services

| Service | Role | Configuration | Notes |
|---|---|---|---|
| Vercel CDN | cdn | Serves `dist/`, now including `styles/loops-replay.css`; headers from `vercel.json`, unchanged | Free tier |
| Vercel build | build | `installCommand: bun install --frozen-lockfile`, `buildCommand: bun run check`, unchanged | A failed check means no deployment |
| Vercel 404 handling | error page | Unchanged | U6 adds no route a reader can mistype into |
| Vercel Web Analytics, Speed Insights | none | Both stay off | They need a script (U5 NFR6.8) |
| DNS, domain, TLS | dns | `*.vercel.app` until the Operation phase | Not decided here |

## Shared infrastructure

None. The site is one Vercel project and one repo. U6 reuses U5's `verify:built` interface and U3's `shown.ts`, but those are code, not shared resources.

## Cost

| Item | Monthly cost | Note |
|---|---|---|
| Hosting, bandwidth, builds | 0 | Vercel free tier. U6 adds about 20 KB gzip to Work, a few KB to Home and at most 7.5 KB of CSS per first visit. That is far inside the free-tier bandwidth for a personal site |
| GitHub Actions minutes | 0 | Public repository, or the free private minutes. U6 adds a few seconds of tests and at most 5 s of build per push (NFR10.33) |
| New services, accounts, licences | 0 | None added |

## Sources

- `nfr-design/performance-design.md`: "Where it runs" (endpoint steps, `dist/styles/loops-replay.css`), "Size and the fallback", "Component stylesheet", "Page weight", "Layout shift", "Build time", "Not designed here" (the replay file's caching handed to this stage).
- `nfr-design/security-design.md`: "The content security policy" (unchanged, pinned by `tests/site/headers.test.ts`), "Pure library, no network, no secret", "Not designed here".
- `nfr-design/logical-components.md`: opening statement (no dependency, no environment variable; `vercel.json`, `astro.config.ts`, `package.json` unchanged), "Endpoint", "Styles", "U5 changes", "Review fixes" iterations 1 and 2.
- `functional-design/functional-spec.md`: Scope, decisions 1 and 4, W1 step 3, W5.
- `inception/domain-design/components.md`: Site (static pages and diagrams).
- U5 `infrastructure-design/infrastructure-specification.md`: the `/_astro/` cache rule, its rationale, and "HTML pages: no cache header".
- Files: `vercel.json` (two header blocks, `"/(.*)"` and `"/_astro/(.*)"`), `astro.config.ts`, `package.json` (`check` script), `.github/workflows/check.yml`, `dist/` (no `styles/` folder yet).
- Memory: `team.md` Deployment (Vercel free tier, previews as staging, rollback order) and `project.md` Forbidden (no secrets).

## Assumptions & Open Questions

- [assumption] Vercel serves a static file that matches no `Cache-Control` block with its default revalidating cache header, and with `content-type: text/css` for a `.css` file. Build and Test confirms both with `curl -I` on the U6 preview.
- Open question for Oskari: should `vercel.json` get a cache rule for `/styles/loops-replay.css`?
  - A. No change to `vercel.json`. Rely on Vercel's default revalidation, confirmed by the `curl -I` probe at Build and Test. Code Generation adds one assertion to `tests/site/headers.test.ts` (planned here, not written now): no header block in `vercel.json` sets `Cache-Control` on a `source` that matches `/styles/loops-replay.css`. A later rule that would give the file long or `immutable` caching then fails the check, so the probed behaviour stays pinned in the repo without editing `vercel.json`. **Recommended:** releases and rollbacks reach readers at once, and `vercel.json` stays untouched.
  - B. Add an explicit block for `/styles/(.*)` with `Cache-Control: public, max-age=0, must-revalidate`, pinned in `tests/site/headers.test.ts`. Readers see the same behaviour, written down in the repo rather than left to the host's default. The cost is a `vercel.json` edit that the NFR design said U6 would not need.
  - X. Other (please specify).
  - Status: pending Oskari's answer.
  - If the probe at Build and Test shows anything other than revalidation (for example `immutable` or a long `max-age`), A no longer holds, and B becomes the fix.

- 2026-12-21: Oskari chose option A (message 68ac903a): vercel.json stays unchanged; the default cache behaviour for /styles/loops-replay.css is confirmed with curl -I at Build and Test and pinned by the headers.test.ts assertion.
