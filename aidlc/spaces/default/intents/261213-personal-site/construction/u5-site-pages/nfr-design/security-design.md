Builds on: `construction/u5-site-pages/nfr-requirements/security-requirements.md` (NFR6.7 to NFR6.10, NFR7.5, NFR8.6, NFR10.16, NFR11.5, NFR13.3, "Threats considered", "Decision: same-tab external links"), `tech-stack-decisions.md` (TS-14, TS-15, TS-17 to TS-19 and its "Review fixes"), `functional-design/functional-spec.md` (W3, W4, W5, "Change to U3's proof code", "Review fixes"), `rules.md` (BR1.4 to BR1.6, BR2.1 to BR2.5, BR3.1, BR3.2, BR4.1), `frontend-components.md` (ContactLine, CodeBlock, ShownCount), the earlier Units' security designs (U1 to U4, unchanged), and the code: `vercel.json`, `astro.config.ts`, `scripts/verify-built.ts`, `src/lib/receipts/proof.ts`, `src/lib/receipts/link.ts`, `src/lib/receipts/schema.ts`, `eslint.config.ts`.

# Security and privacy design: u5-site-pages

U5 adds pages, not attack surface. There is still no login, form, cookie, server code or reader data. The design keeps four things true on every page, and checks each one before merge:

1. **The page loads nothing from another site.** This protects reader privacy and keeps the CSP intact.
2. **The page needs no inline style or script.** The live CSP blocks both, so a page that used them would break only in production.
3. **The email is never harvestable.**
4. **Every number and record link is backed by the public record.**

## Defence layers

Each risk is stopped as early as possible and checked again on the built output:

| Layer | When | What it stops |
|---|---|---|
| 1. Source rules | `bun run lint` and the source-guard test (`tests/site/source-guard.test.ts`) | `client:`, `is:inline`, `define:vars`, `set:html`, a `<script` tag or a `style=` attribute in any `.astro` file under `src/`; an `@fontsource` CSS import |
| 2. Build refusals | `astro build` | U4's BR1.11 and BR1.12 (raw script, iframe and style in Markdown; plain email and `mailto:` in writing); U5's guide check (BR3.1, BR3.2), slug check (BR1.3) and step-lines schema (BR4.1); `markdown.syntaxHighlight: false` |
| 3. Built-page scan | `verify:built`, after the build, on every page and every `.css` in `dist/` | Everything in "Built-page scans" below |
| 4. Response headers | Vercel, on the live site | The CSP and the other headers in `vercel.json`, pinned by a test |

- **Chosen: catch each risk at the earliest layer that can see it, and re-check it on the built output.** The built output is what the CSP actually judges. A rule that only lives in source can be bypassed by a dependency or a Markdown plugin.
- **Rejected: rely on the CSP alone.** It blocks only on the live site. A broken page would pass every local check and then render unstyled for readers.

## CSP enforcement

The policy in `vercel.json` stays exactly as the security requirements state. U5 enforces it in three places:

- **Pin test.** `tests/site/headers.test.ts` reads `vercel.json` and finds the header block for `"/(.*)"`. It asserts that the `Content-Security-Policy` value equals the expected string, character for character, and that `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: DENY` and the `Permissions-Policy` value are present. Any difference fails the test with both strings shown. U6 updates the expected string together with its one script.
- **Build settings.** `astro.config.ts` keeps `output: 'static'` and `inlineStylesheets: 'never'`, and adds `markdown: { syntaxHighlight: false }` plus the site's code-region rehype plugin (`src/lib/site/rehype-code-region.ts`). That plugin adds only `role`, `tabindex` and `aria-label` attributes, never `style`. Astro's Fonts API and Picture's responsive `layout` are not used, because both write inline styles (TS-14, TS-19).
- **Built-page scan.** `verify:built` fails on anything the CSP would block: see the next section.

- **Chosen: a string-equality pin test.** It is simple, and every intended change becomes a deliberate two-file edit.
- **Rejected: parse the CSP and check each directive.** That catches reordering as a non-change, but it is more code than the policy itself, and any directive change is a security decision someone should see in the diff anyway.
- **Rejected: generate `vercel.json` from TypeScript.** One source for the string, but it adds a generation step to a file the host reads directly, and a forgotten regeneration fails silently.

## Built-page scans

Every check runs on every `.html` file in `dist/`, recursively, or on every `.css` file where stated. Each problem names the page, the check and the offending value. Check modules are listed in `logical-components.md`.

| Check | Fails on | Serves |
|---|---|---|
| `script` | `<script` anywhere in the raw text (U1 rule, kept as a raw-text regex because the raw text is exactly what the CSP sees) | NFR10.16, NFR1.6 |
| `style` | a `<style` element, or a `style=` attribute on any element (raw text, U1 rule) | NFR10.16 |
| `email` | the plain address after entity, percent and case normalising, with whitespace runs also collapsed (U1's `normaliseForEmail`, extended) | NFR6.9 |
| `mailto` | `mailto:` after the same normalising | NFR6.9 |
| `offsite` | an absolute (`http:`, `https:` or `//`) `src`, any `srcset` entry, `poster`, `<object data>`, or `href` on a `<link>` whose `rel` is `stylesheet`, `preload`, `icon`, `manifest` or `modulepreload` | NFR6.7 |
| `css-offsite` | in any `.css` file, a `url(` or `@import` whose target is absolute or protocol-relative | NFR6.7 |
| `target` | any `target` attribute on any element | NFR6.10 |
| `http-link` | an `<a href>` starting `http:` | NFR6.10 |
| `record-link` | a link into `REPO_URL` (`/blob/` or `/tree/` at a 40-hex commit) whose path does not exist, contains `..`, or (in CI) is not tracked by `git ls-files` | NFR8.6, BR2.5 |
| `commit-link` | a `REPO_URL/commit/<sha>` link whose `<sha>` is not the export's `commit` | NFR8.6 (functional-design review fix 5) |
| `shown-list` | `.astro/shown-numbers.json` missing, unreadable, or with `builtAt` older than `dist/index.html`; a `data-shown` element not in the list with the same page, key, value and href; a listed number not on its page | NFR13.3, BR2.5 |
| `no-js` | any `.js` or `.mjs` file in `dist/` | NFR1.6 |

Off-site anchors (`<a href="https://...">`) are allowed: they are navigation, not loads, and the CSP does not govern them. Only `https:` is accepted. Resource attributes are read from the `ultrahtml` tree, not by regex, so an attribute split across lines or quoted differently is still found (TS-15).

Outside CI, an untracked record link warns instead of failing. Without `.git` (on Vercel) the tracked rule prints a notice and checks only the working tree. Both behave as in U1 and U3 (tech-stack review fix).

## Privacy

- **No reader data exists.** There are no cookies, storage, forms, analytics or third-party loads. With no script on any page, nothing can write browser storage (NFR6.8).
- **Vercel Web Analytics and Speed Insights stay off.** Each injects a script, which `script-src 'none'` would block anyway and `verify:built` would refuse in the build. Oskari confirms both toggles off in the Vercel project settings at Build and Test, and the results file records the date. This is a by-hand item because the setting lives in the Vercel dashboard, not the repo.
- **Referrers carry only the origin.** `Referrer-Policy: strict-origin-when-cross-origin` (pinned) sends other sites only the site's origin.
- **The photo is the only personal image.** Its metadata is stripped at the source (U2 NFR6.3), and only Sharp's re-encoded files reach `dist/` (the `photo` check refuses a JPEG or PNG there).
- **Drafts are public, not private.** The `noindex` meta on draft pieces (BR1.4) only keeps them out of search results. It is not access control, and the design treats every draft as published text.

## Link rules

| Rule | How | Check |
|---|---|---|
| Same tab, always | No component accepts a `target` prop. Rendered Markdown links come from Astro's processor, which adds no `target` | `target` |
| HTTPS only | U4 refuses `http:` sources (its fixture `http-source.md`). Brand data URLs are `https:` by U2's schema | `http-link` |
| Draft links are text | BR1.5: a `TODO:` link value is drawn as a plain label by ContactLine, the footer and the Work "Also" list | U2 warns; no `verify:built` check needed because the label has no `href` |
| Email in parenthesis form, never linked | BR1.6: ContactLine draws `profile.email` as stored, as text | `email`, `mailto` |
| Record links at the build commit | Built only by U3's `buildRecordUrl` and `buildRecordTreeUrl`, which refuse a non-40-hex commit or an unsafe path | `record-link` |
| The commit link | CountedOn builds `REPO_URL/commit/<export commit>` with `COMMIT_PATTERN` checked first | `commit-link` |

- **Chosen: no `target` attribute anywhere** (security requirements, "Decision: same-tab external links").
- **Rejected: `target="_blank"` with `rel="noopener noreferrer"`.** Each link is one forgotten `rel` away from reverse tabnabbing.

## Numbers and record links the record backs

How NFR13.3 and NFR8.6 hold:

- **One function makes every number.** `shown(page, source, label)` in `src/lib/site/shown.ts` resolves a typed `ShownSource` through `resolveShownSource` in `src/lib/receipts/shown.ts`. It builds the link with U3's link builders and records the result on the build's collector. No component accepts a bare number for a count: ShownCount takes a `ShownNumber` (BR2.1).
- **The check uses the same resolver.** `shownNumberWarnings` resolves each number with `resolveShownSource` too, so the view and the check cannot disagree about what a source means (functional spec W4).
- **Guides cannot show unbacked builds.** The guide check (`src/lib/site/guide-check.ts`) stops the build when a worked step is not in the export, has no loop, or did not exit `approved`, and when the Agent graphs guide has no agent data. Every problem is listed in one message (BR3.1, BR3.2).
- **The list goes to U9, and is never published.** `.astro/shown-numbers.json` is written by the integration's `astro:build:done` hook through a temporary file and a rename, so a crash never leaves half a file. `.astro/` is git-ignored and outside `dist/`.

## Hand-written text and the content review

U5 adds two kinds of hand-written words: the Work story, unit names and step lines in `src/data/step-lines.yaml`, and fixed page text (the outcome note, the honest line, the glosses, fallbacks, Page not found).

- **One file for fixed sentences.** All fixed sentences live in `src/lib/site/copy.ts` as named constants. Only headings and link labels of one to four words stay in the `.astro` markup. Together with `step-lines.yaml`, that makes two files to read in the content review.
- **The pre-launch review list.** `src/data/step-lines.yaml`, `src/lib/site/copy.ts` and the headings in `src/pages/*.astro` join the U9 pre-launch content review for C-01 to C-04, beside the brand data and the writing (NFR7.5). The review is by hand. The machine checks below cover shape, not truth.
- **Shape checks on load.** The step-lines loader parses with `yaml` in its default safe mode (no custom tags), then validates with a strict Zod schema. Unknown keys fail. Every line is one line of at most 100 characters. A `TODO:` line is drawn as missing and warned as a draft (BR4.1, BR4.2).
- **Text is always text.** Step lines, story paragraphs and finding sentences are rendered with Astro's escaping `{}` expressions. `set:html` is refused by the source-guard test, so hand-written YAML or an export string can never become markup. The only rendered HTML is U4's Markdown, through Astro's `<Content />`, already gated by U4's BR1.11.

- **Chosen: fixed sentences in one module.** The content review has one place to read, and tests can assert the exact outcome-note wording.
- **Rejected: sentences inline in each `.astro` file.** That is natural to edit, but the review would have to read every page's markup, and a repeated sentence (the outcome note on Work and in the Loops guide) could drift between copies.

## Input validation at the build's boundaries

U5's inputs are all local files, so validation means "refuse the shape, never guess":

| Input | Validated by | On failure |
|---|---|---|
| `src/data/brand.yaml` | U2's loader (unchanged) | build stops (U2) |
| `src/content/**` | U4's two gates (unchanged) | build stops (U4) |
| `src/data/receipts.json` | U3's loader and schema, format version 2 (unchanged) | build stops (U3) |
| `src/data/step-lines.yaml` | `stepLinesSchema` (strict Zod) | build stops, naming the file and field (BR4.1); a missing file is read as empty |
| A `ShownSource` | a discriminated union type; `resolveShownSource` returns `undefined` for an unknown step, group, role or label, and never throws | the number is not drawn; `untraceable-number` warning (BR2.2) |
| Commit and record paths in links | U3's `COMMIT_PATTERN` and `isSafeSourcePath`, inside the link builders | build stops (U3 R-22) |

## Export compatibility

NFR11.5 holds by construction:

- **Optional fields only.** `ShownNumber` gains optional `source` and `label`. A number without `source` takes U3's existing path, with word-for-word the same messages.
- **The rest is untouched.** `ProofWarningCode`, `formatProofWarning`, the export schema and format version 2 are unchanged, and `src/data/receipts.json` is not rewritten.
- **Old tests stay as they are.** `tests/lib/proof.test.ts` and `tests/lib/state.test.ts` run unchanged, and a new test file covers the additions.
- **The dependency points one way.** `src/lib/receipts/` never imports from `src/lib/site/`. A lint rule (`no-restricted-imports` with a `../site/*` pattern) on `src/lib/receipts/**` keeps it that way.

## Threats and where each is stopped

| Threat | Stopped at |
|---|---|
| A font, image, stylesheet or script from another site | layer 3 `offsite` and `css-offsite`; layer 4 CSP |
| Vercel analytics turned on | by-hand toggle check; layer 3 `script`; layer 4 `script-src 'none'` |
| Inline style from Markdown highlighting, the Fonts API or a responsive image | layer 2 settings; layer 3 `style` |
| A component or page adds inline script or style | layer 1 source guard; layer 3 `script`, `style` |
| Hand-written YAML or an export string injects markup | layer 1 (`set:html` refused); Astro escaping |
| The email is harvested | BR1.6; layer 3 `email`, `mailto` |
| Reverse tabnabbing | layer 3 `target` |
| A number or link the record does not back | guide check, `shown()` with the shared resolver, layer 3 `shown-list`, `record-link`, `commit-link`; U9 |
| The CSP is loosened by accident | the pin test |
| A change to the proof code breaks U3's behaviour | unchanged U3 tests; additive fields only |

## Not designed here

- The CSP change for U6's one script.
- Response headers beyond the pin test, HTTPS and the domain (Infrastructure Design and Operation).
- Secrets: U5 adds none and makes no network call at build time (U1's NFR5 set applies unchanged).
- The content review itself (U9 pre-launch checklist).
