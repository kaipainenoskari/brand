Builds on: `construction/u5-site-pages/functional-design/functional-spec.md` (W3 guide check, W4 shown numbers, W5 `verify:built`, "Review fixes"), `rules.md` (BR1.4, BR1.6, BR2.5, BR3.1, BR3.2, BR6.1), `frontend-components.md` (ContactLine, CodeBlock, "Form validation", "API integration points"), `inception/requirements-analysis/requirements.md` (NFR5 to NFR8, NFR10, NFR11, NFR13), the earlier Units' NFR sets, which still apply unchanged (U1 NFR5.1 to NFR5.9 and NFR10.1 to NFR10.4; U2 NFR6.1 to NFR6.3; U3 NFR6.4, NFR6.5, NFR8.2 to NFR8.4; U4 NFR6.6, NFR7.3, NFR13.1, NFR13.2), and the code: `vercel.json` (Content-Security-Policy and other headers), `astro.config.ts`, `scripts/verify-built.ts`.

# Security and privacy requirements: u5-site-pages

No questions were needed for this step: the functional answers (Q1 to Q8) and the review fixes settle every point.

The site is static: no login, no forms, no cookies, no server code and no user data. U5 adds pages, not attack surface. Its risks are that a page starts loading something from another site, that an inline style or script slips in and the live CSP silently breaks the page, that a page shows the email in a form that can be harvested, and that a page links or counts something the public record does not back.

## The content security policy U5 builds against

`vercel.json` already sends, on every path:

`default-src 'self'; script-src 'none'; style-src 'self'; img-src 'self'; font-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'; upgrade-insecure-requests`

U5 changes nothing in it. Every page must work under it as it stands: no script at all, styles only from same-origin files (no `<style>` element, no `style=` attribute), images and the font only from the site. U6 later allows its one script; that change is U6's, in its own design.

## Requirements

| ID | Requirement | Pass condition |
|---|---|---|
| NFR6.7 | **No page makes a request to another site.** No analytics, tracking pixel, web font service, CDN or embed | `verify:built` fails on any page whose `src`, `srcset` entry, `poster`, `<object data>`, or `href` of a resource-loading `<link>` (`stylesheet`, `preload`, `icon`, `manifest`, `modulepreload`) is absolute (`http:`, `https:` or `//`), and on any `.css` file in `dist/` with a `url(` or `@import` pointing off the site. The CSP header above is unchanged: a test compares `vercel.json`'s CSP value with the string above and fails on any difference (U6 updates the test with its one script) |
| NFR6.8 | **No analytics, cookies or stored state.** The site sets no cookie and keeps nothing in the reader's browser | The built pages hold no script (NFR1.6), so nothing can write storage. Vercel Web Analytics and Speed Insights stay off for the project (both inject a script). Oskari confirms both toggles off in the Vercel project settings at Build and Test; the record notes the date |
| NFR6.9 | **The email appears only in the parenthesis form and is never a link** (BR1.6) | ContactLine draws `profile.email` as plain text, as stored. `verify:built` fails a page holding the plain address (after entity and whitespace normalising) or `mailto:`, as U1 does now, on every page |
| NFR6.10 | **Links to other sites open in the same tab and pass only the origin** | No anchor in `dist/` has a `target` attribute, so no new window can reach back into the page and no `rel="noopener"` is needed. Every external `href` uses `https:`. The `Referrer-Policy: strict-origin-when-cross-origin` header (already in `vercel.json`) sends other sites only the site's origin. `verify:built` fails on a `target` attribute or an `http:` link, naming the page |
| NFR8.6 | **Every record link points at a tracked file in this public repo, at the build commit** | BR2.5: each link into the repository uses the export's commit and a path `git ls-files` lists (U1's tracked-path rule, now on every page). The CountedOn link is `/commit/<sha>` with the export's `commit`. `verify:built` fails a link to an untracked or missing path, naming the page |
| NFR13.3 | **A guide never shows build numbers the record does not back** | The guide build check (W3, BR3.1, BR3.2) stops the build when a guide's worked step is not in the export, not reviewed, or did not end `approved`, and when the Agent graphs guide has no agent data. Every number on every page is a ShownNumber checked against the export (BR2.2) and listed in `.astro/shown-numbers.json` for U9. Tests feed each failing case |
| NFR10.16 | **Nothing on a page needs an inline style or script to work** | Astro's Markdown syntax highlighting is off (`markdown.syntaxHighlight: false`), because highlighting writes `style=` attributes. The About photo uses Astro's image component without a responsive `layout`, which would add inline styles. `verify:built` keeps U1's rules on every page: no `<script>`, no `<style>` element, no `style=` attribute, no `.js` file in `dist/` |
| NFR7.5 | **U5's own hand-written words pass the content review** | `src/data/step-lines.yaml` (the Work story and step lines) and the fixed page text (Page not found, fallbacks, headings) are on the pre-launch content review list for C-01 to C-04, with the brand data and the writing. Not machine-checked |
| NFR11.5 | **The export format and its file stay readable** | U5 changes U3's proof code only by adding optional fields (`source`, `label`) and new functions (functional spec, "Change to U3's proof code"). The export schema stays at format version 2 and `src/data/receipts.json` is not rewritten. Every existing test in `tests/lib/proof.test.ts` and `tests/lib/state.test.ts` passes unchanged |

Draft pages carry `<meta name="robots" content="noindex">` (BR1.4). That is not a security control: a draft is public text in a public repo. It only keeps unfinished pieces out of search results until U9's launch check fails on any draft.

## Threats considered

| Threat | Handled by |
|---|---|
| A later change adds a font, image or script from another site, and reader IPs leak to it | NFR6.7 (`verify:built` and the CSP test), CSP `default-src 'self'` |
| Someone turns on Vercel analytics, which injects a script | NFR6.8 (setting off); the CSP `script-src 'none'` blocks it on the live site anyway, and `verify:built` fails on any script in the build |
| Markdown or a component writes an inline style, which the live CSP blocks, so the page renders unstyled in production but fine locally | NFR10.16 (`verify:built` fails before merge); `inlineStylesheets: 'never'` |
| Raw HTML in a guide adds a script, iframe or style | U4's BR1.11 stops the build; NFR10.16 catches anything that gets past it |
| The email is harvested from the page | NFR6.9 (parenthesis form only, never `mailto:`) |
| A link opened in a new tab rewrites the site's tab (reverse tabnabbing) | NFR6.10 (no `target` attribute at all) |
| A page shows a number or link the public record does not back | NFR13.3, NFR8.6, BR2.2 warnings, U9's launch check |
| The site is framed by another site | `frame-ancestors 'none'` and `X-Frame-Options: DENY` (already in `vercel.json`) |
| A form posts reader data somewhere | There are no forms; `form-action 'none'` |

## Decision: same-tab external links (NFR6.10)

- **Chosen:** no `target` attribute anywhere. The reader's browser decides; the back button works; no window handle is shared; no `rel` bookkeeping can be forgotten.
- **Rejected: `target="_blank"` with `rel="noopener noreferrer"`.** It works, but each new link is one forgotten `rel` away from reverse tabnabbing, and opening new windows unasked is an accessibility annoyance (WCAG 3.2.5 advisory).
- **Rejected: `rel="noreferrer"` on every external link.** The header already limits the referrer to the origin; dropping the origin too gains nothing for a public personal site and adds an attribute to every link.

## Not in this Unit

- The CSP change for the one script and its hash or path (U6).
- Response headers, HTTPS and the domain (Infrastructure Design and Operation).
- The GitHub token (U7), secrets in the repo (U1's NFR5 set; U5 adds no secret and no network call at build time).
- The content review itself (before launch, U9 checklist).
