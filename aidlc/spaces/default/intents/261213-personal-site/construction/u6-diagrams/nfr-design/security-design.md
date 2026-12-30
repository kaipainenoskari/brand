Builds on: `construction/u6-diagrams/nfr-requirements/security-requirements.md` (NFR6.18, NFR6.19, NFR10.34, NFR10.35, NFR5.28, NFR3.3 to NFR3.5, NFR13.6, NFR13.7, NFR8.9, NFR11.19, NFR7.8, NFR2.6 to NFR2.8, NFR2.10, NFR4.3, NFR12.2, NFR10.36, NFR10.37, "Threats considered", "Decision: where motion may live", and "Review fixes (iteration 1 ...)", which overrides the earlier text), `performance-requirements.md` (NFR1.12, NFR2.9), `tech-stack-decisions.md` (TS-U6-4 to TS-U6-7), `functional-design/functional-spec.md` ("Change to U3's receipts code", "Change to U5's build checks", W2, W3, W5, both "Review fixes" sections, Oskari's 2026-12-21 confirmation of R-07), `rules.md` (BR1.1 to BR1.6, BR2.4 to BR2.6, BR3.1 to BR3.5, BR4.1, BR5.1 to BR5.4), U5's `nfr-design/security-design.md` (defence layers, built-page scans), and the code: `vercel.json`, `scripts/verify/css.ts`, `raw.ts`, `shown.ts`, `contrast.ts`, `scripts/verify-built.ts`, `src/lib/receipts/shown.ts`, `src/lib/receipts/proof.ts`, `src/lib/site/shown.ts`, `src/styles/tokens.css`, `eslint.config.ts`, `tests/site/source-guard.test.ts`, `tests/site/headers.test.ts`.

# Security, honesty and accessibility design: u6-diagrams

U6 adds drawings, one generated stylesheet and two checkboxes. There is still no login, form submission, cookie, server code or reader data. The design keeps five things true, and checks each one before merge:

1. **The motion works under the live Content-Security-Policy, unchanged.** No script, no inline style, no `<style>` element, in SVG or anywhere else.
2. **The one motion exception stays one file wide,** and covers only the no-preference block.
3. **Record text never reaches the generated CSS, or the HTML unescaped.**
4. **Every drawn number and every lit or gold part is backed by the public record,** and an untraceable number is not drawn.
5. **A reader who cannot or does not want to watch loses nothing.**

## Defence layers

U5's four layers stay. U6 adds to each:

| Layer | When | What U6 adds |
|---|---|---|
| 1. Source rules | `bun run lint`, and the source-guard test | `astro/no-set-html-directive` on `src/components/diagrams/**` and `src/components/slots/**`. The pure-library fence on `src/lib/diagrams/**`. U5's source guard (`client:`, `is:inline`, `define:vars`, `set:html`, `<script`, `style=` in any `.astro` under `src/`) already covers U6's components unchanged |
| 2. Pure generators | the unit tests | `replayCss` takes numbers only. The layout functions emit no `style` and no `href` other than same-figure `#` ids |
| 3. Built-page scan | `verify:built`, after the build | U5's scans, now reaching SVG content and `loops-replay.css`, plus U6's `diagrams.ts` checks (below) |
| 4. Response headers | Vercel | The CSP in `vercel.json`, unchanged and pinned by U5's `tests/site/headers.test.ts` |

- **Chosen: U6's built-page checks run in `verify:built` on the real `dist/`, and are unit-tested on small HTML and CSS fixtures in Vitest.** `bun run check` runs `test` before `build`, so a Vitest file cannot read a fresh `dist/`. The checks sit where the fresh output is, and their tests prove they fail on each bad fixture. This is how the requirements' "built-page tests" are carried out (NFR10.37).
- **Rejected: an Astro fixture build inside Vitest for U6** (as U5's `fixture-build.test.ts` does for one integration). It would add 30 to 60 s to every test run to rebuild a site that `bun run check` builds a minute later anyway.

## The content security policy

`vercel.json` stays byte for byte:

`default-src 'self'; script-src 'none'; style-src 'self'; img-src 'self'; font-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'; upgrade-insecure-requests`

`tests/site/headers.test.ts` keeps its expected string unchanged. U5's plan to change it for a U6 script is void, because there is no script (Q1 A). What U6 relies on, and why the policy allows it:

| U6 needs | Allowed by | Never used |
|---|---|---|
| Inline `<svg>` in the HTML | SVG elements are markup, not script or style | `<script>` in SVG; `on*` attributes; `<foreignObject>`; `<image>` |
| Presentation attributes (`fill`, `stroke`, `opacity`, `stroke-dasharray`, `transform`) | They are attributes, not the `style` attribute, so `style-src` does not govern them | `style=`; `<style>` in SVG |
| `<use href="#…">`, `marker-end="url(#…)"` | Same-document references, no fetch | Any `href` not starting with `#`; `data:` URLs |
| `/styles/loops-replay.css` and the site's CSS files | `style-src 'self'` | `define:vars`, `is:inline`, scoped `<style>` written inline |
| Two checkboxes and `:checked` and `:has()` selectors | CSS only | A form, which `form-action 'none'` would block anyway; the inputs sit in no `form` |

## Built-page checks added by U6 (`scripts/verify/diagrams.ts`)

Every check returns `Problem`s in U5's form, `<page>: <check>: <message>`, and all are listed before the exit (U5 NFR10.15).

| Check | Fails on | Serves |
|---|---|---|
| `svg-ref` | inside a U6 SVG: an `href` or `xlink:href` not starting with `#`; any `<image>`, `<foreignObject>`, `<script>`, `<a>`, `linearGradient`, `radialGradient` or `filter` element; an `on*` attribute | NFR6.18, NFR12.2, BR5.3 |
| `diagram-shape` | a U6 SVG without `aria-hidden="true"`, `viewBox`, `width` and `height`; a figure without one `figcaption`; LoopLegend without `role="img"` and a non-empty `aria-label`; a focusable element inside an `aria-hidden` subtree; an id twice on a page | NFR2.6, NFR1.8, BR5.3 |
| `diagram-pairs` | a wide-SVG element with `data-key` and `data-value` that has no `data-shown` element on the page with the same key whose text starts with the same value; a `data-shown` element in a diagram's text version whose text does not start with its value (R-09); a lit part (`data-p`) whose ring's list item lacks the link for that part | NFR13.6, NFR13.7, BR5.2 |
| `diagram-controls` | a live panel without `#pause-live` and `#replay-live`, each with a `label for` it, both before the `.graph` wrapper; LoopLegend outside `.graph` | NFR2.8, NFR3.4, BR2.4 |
| `lit-default` | a lit part whose final state is not in the markup (an `on` or `au` class, or its presentation attribute) | NFR3.3, R-10 |
| `replay-link` | `/styles/loops-replay.css` linked on any page other than `/` and `/work`, or more than once on a page | NFR1.10, BR5.1 |
| `replay-size` | `dist/styles/loops-replay.css` over 7,680 bytes | NFR1.9 |
| `replay-classes` | a `b<n>` or `g<n>` class used on `/` or `/work` with no rule in the replay file | BR5.1 |
| `replay-css` | in the replay file: a property other than `transform` or `opacity` in any `@keyframes` block; `infinite`, or an iteration count above 2; a missing `-r` twin or Replay override for any of the five kinds; the controls' show rule outside the no-preference block; record text (see "Record text never reaches CSS") | NFR1.12, NFR3.2, NFR3.4, NFR2.8, NFR10.35 |
| `diagram-elements` | elements added over today's limits (`performance-design.md`) | NFR1.13 |
| `privacy-css` | the plain email, after U1's normalising, or `mailto:` inside `loops-replay.css` | NFR6.19 |
| `slots-filled` | one of the seven slot names with no `data-slot` figure on any page | BR5.3, the slot contract |
| `work-size` (warning) | Work's HTML at 57,344 bytes gzip or more: a `notify` line, not a problem | NFR1.11 |

"U6 SVG" means any `svg` inside an element with the class `dg` (every U6 figure root) or `live` (the panel).

## The block-aware CSS reader, and the narrowed motion exception

### `cssBlocks` (new, in `scripts/verify/css.ts`; TS-U6-4, review fix R-01)

`cssBlocks(css)` strips comments with the existing `stripComments`. It then walks the text once, tracking brace depth and ignoring braces inside quoted strings. It returns `{ blocks, error }`:

- `blocks` holds every block whose prelude starts with `@media` or `@keyframes`, as `{ kind: 'media' | 'keyframes', prelude, body, depth, start, end }`. `prelude` is the at-rule text with its whitespace collapsed to one space. `body` is the text between the braces.
- `error` is set when braces do not balance (an unclosed or stray brace), with the offset.

`cssRules` is unchanged and still serves flat rule lookups, such as `touchTargetProblems`.

### `css-motion` (changed, in `cssFileProblems`)

- **Every file except the replay file:** exactly as today. Any `@keyframes`, `animation`, `transition` or `scroll-behavior: smooth` fails.
- **The replay file.** The file qualifies only when its `dist/`-relative path, with forward slashes, equals the string `styles/loops-replay.css`. No suffix match, no pattern, no case folding: a file named `loops-replay.css` in another folder, or `styles/loops-replay.min.css`, is checked like any other file.
  - `transition` and `scroll-behavior: smooth` are checked on the whole file and fail anywhere.
  - `@keyframes` and `animation` / `animation-*` are checked on the file with every qualifying block cut out. A qualifying block is a top-level (`depth` 0) `media` block whose prelude, lower-cased, is exactly `@media (prefers-reduced-motion: no-preference)` once its whitespace is collapsed. Any hit in what is left fails, naming the file and what it uses.
  - **The check fails closed.** If `cssBlocks` reports an error for the replay file, `css-motion` fails with "dist/styles/loops-replay.css: braces do not balance at <offset>", and no exception applies.

`touch-target`, `css-look`, `data-url` and `css-offsite` run on the replay file exactly as on every other `.css` file.

- **Chosen: cut the qualifying blocks out, then run the existing patterns on the remainder.** The patterns stay U5's, so nothing about what counts as motion changes. Only the place where motion is allowed changes.
- **Rejected: allow motion in any `prefers-reduced-motion` block,** for example one combined with `and (min-width: …)`. The generated file never needs that, and a wider prelude match is a wider exception.

Tests in `tests/verify/css.test.ts`, both directions:

- the replay file with motion inside the block passes;
- the replay file with `@keyframes` outside it fails, and with `animation` outside it fails;
- the replay file with `transition`, inside or outside, fails;
- `site.css` with `@keyframes` fails;
- `other/loops-replay.css` with motion inside a no-preference block fails;
- `styles/loops-replay.css` with an unclosed brace fails;
- a no-preference block nested inside another `@media` does not qualify.

`cssBlocks` has its own tests: nested blocks, comments that hold braces, a brace inside a quoted string, and an unbalanced file.

## No raw HTML, and record text never reaches CSS

- **Escaped interpolation only.** U6 components write every step name, agent name and label through Astro's `{…}` text and attribute interpolation, which escapes it. `set:html` is banned twice:
  - by `astro/no-set-html-directive` in an ESLint block for `src/components/diagrams/**/*.astro` and `src/components/slots/**/*.astro` (`logical-components.md` gives the block);
  - by U5's source guard on every `.astro` file under `src/`.
- **`replayCss` cannot receive text.** Its input type is `ReplayTimeline` (numbers: beat length, and per beat a ring index, lap, kind enum and start) plus a ring count. Every class name, keyframe name and selector it writes is a fixed string or a number. The exit value and the step names never enter it.
- **Tests.**
  - `tests/diagrams/replay-css.test.ts` builds the timeline from a model whose step names hold `}`, `{`, `<`, `"`, `*/` and `</style>`, and asserts that none of these strings appears in the output.
  - `verify:built`'s `replay-css` check fails if the built file contains any step name or agent name from the export longer than 3 characters. This is a second net for a later change that passes text in.
  - `tests/verify/diagrams.test.ts` feeds a page fixture where a step name holds `<script>alert(1)</script>`, and asserts it is present as escaped text and that `rawProblems` finds no `<script`.
- **The export side is unchanged** (U3 NFR8.2, NFR8.4). The export holds only committed record text, and agent and stage fields are lower-case slugs. U6 reads them and never writes them back (NFR11.19).

## No inline style, SVG included (NFR10.34)

`scripts/verify/raw.ts` already fails any `<style` element and any `style=` attribute in a page's raw text, by pattern, wherever it is. U6 adds no second check (review fix R-05). It adds fixtures to `tests/verify/raw.test.ts`, each of which must fail with its page named:

- a page with `<svg><style>…</style></svg>`;
- a page with `<circle style="opacity:0">` inside an `svg`.

U6 components use none of `define:vars`, `is:inline` or scoped `<style>` (`performance-design.md`, technique 1), so nothing in Astro can write one.

## Numbers and lit parts the record backs

### One number, one `shown()` call, drawn twice (NFR13.6, BR1.2)

The view function `loopGraphView(data, page)` is the only U6 code that calls `shown()`. It calls it once per number per page and returns the `ShownNumber`. The component draws that one object in two places:

- **in the wide SVG**, as `<text data-key="<key>" data-value="<value>">`;
- **in the text version**, as U5's `ShownCount`, which carries `data-shown`, the record link, and text starting with the value ("7 findings", "3 passes"; R-09).

So `.astro/shown-numbers.json` lists each number once, U5's `shown-list` check finds its `data-shown` element both ways, and `diagram-pairs` ties the drawing to it. The phone SVG draws the same value with no attributes. LoopNumbers, the figcaption and the counter lines use the same `ShownNumber`. The counter is `aria-hidden` and carries no attributes.

**No number is made that is not drawn (review fix R-01).** Home no longer builds `loopRows` for the hero: `index.astro` passes no slot data, and the hero takes every number from `loopGraphView(data, '/')`. On Work, the `rows` and `running` numbers in the slot data are the ones U5's tables already draw on the page. `tests/site/diagrams-real.test.ts` asserts that the numbers `loopGraphView` records and that resolved are exactly those in `loopGraphNumbers(view)` on `/` and `/work`; an unresolved source is recorded only as unresolved and drawn nowhere. `verify:built`'s `shown-list` then checks both pages both ways on the real build, with every slot filled.

The new source kinds in U3's `src/lib/receipts/shown.ts` (BR3.5) are additive:

- `{ kind: 'lap', lapRef }` resolves to that lap's findings, linked to its review file, with key `lap:<lapRef>.findings`;
- `{ kind: 'loopLaps', stepKey }` resolves to the loop's lap count, linked to the step folder, with key `loop:<stepKey>.laps`.

Neither changes the export or its version (NFR11.19). The existing tests in `tests/site/shown.test.ts`, `tests/lib/proof.test.ts`, `tests/lib/schemas.test.ts` and `tests/receipts/` pass unchanged. New cases cover resolve, key and the unresolved case for each kind.

### Untraceable numbers are not drawn (FR2.3)

When `shown()` returns `undefined`, the view omits that number from the model, so the component draws it nowhere: not in the SVG, the counter, the figcaption or the list. U5's collector puts the source on its `unresolved` list, and `astro:build:done` prints one `untraceable-number` warning naming the page and the source. The build succeeds. Because the number was never drawn and is never in the written list, no check fails on it. The ring and its parts are still drawn when their files exist.

Tested in `tests/site/views/diagrams.test.ts`: an unresolved `lap` and an unresolved `loopLaps` each leave the number out of the model and add one unresolved entry.

### Lit, dim and gold (NFR13.7, BR1.3 to BR1.5)

`ringShapes` decides each part's state from the export only:

- verify lights only with a review file;
- problem found lights only on a NOT-READY verdict;
- fix lights only with a later lap or a recorded fix source. Otherwise the fix part is dim and its list item says "fix not recorded";
- gold appears only on an `approved` exit, or a lap whose cause is `oskari-changes`.

The tests:

- `tests/diagrams/loop-model.test.ts` covers each case, including no gold on `not-checked-again`;
- `diagram-pairs` fails a lit part whose link is missing from the list;
- `tests/site/diagrams-real.test.ts`, over the real export, asserts that three counts are equal: the shown "steps approved by Oskari" (U3's existing `loopExits` source with exit `approved`, as Oskari confirmed on 2026-12-21), the number of `approved` exits in the export, and the number of gold exits in the model;
- `tests/diagrams/general.test.ts` fails on any digit in `GENERAL_AGENT_GRAPH` or `GENERAL_LOOP` (BR4.1).

### Record links (NFR8.9)

Every new link is built by U3's link helpers at the export's commit, and it appears only in the HTML list, never in an SVG. U5's `record-link` check covers it unchanged.

## Privacy (NFR6.19)

Diagram text is only role, agent, step and phase names, verdicts and counts from the export, plus U6's fixed constants. U1's and U5's email and `mailto:` scans read the whole raw page, SVG text and attributes included. `privacy-css` adds the same scan over `loops-replay.css`. The checkboxes store nothing: no cookie, no storage, no form, and their state is lost on reload.

## Pure library, no network, no secret (NFR5.28)

`src/lib/diagrams/` is fenced by ESLint like U7's and U8's pure libraries:

- `pureGlobals` and `pureSyntax`, so no `fetch`, `process`, `Bun`, `Date`, `performance`, `globalThis`, `import.meta` or dynamic import;
- an import allow-list: its own files, and type-only imports from `src/lib/receipts/schema.ts`. That bans `node:` modules, `src/lib/site/` and every value import from U3.

U6 adds no environment variable, token or secret. The tests run with U7's `tests/setup/no-network.ts`. `project.md`'s Forbidden rule and U1's NFR5.1 and NFR5.9 apply unchanged: `bun run check` needs no repository secret, and the public record holds nothing private.

## Accessibility

| Need | Design | Check |
|---|---|---|
| Drawings hidden from assistive technology, with a text version (NFR2.6) | Every U6 SVG and the defs SVG carry `aria-hidden="true"` and hold no link or focusable element. Each figure has one `figcaption` sentence. The text version is U5's table or list, or U6's "Every loop" list. LoopLegend is `role="img"` with an `aria-label` stating its whole sequence, and its caption lines are `aria-hidden`. The counter is `aria-hidden`. Ids are unique per page: `-wide` and `-phone` suffixes, figure-prefixed defs ids, one live graph per page | `diagram-shape`; U5's A22 and A23 (unchanged) |
| Lit by default (NFR3.3, R-10) | Each part's final state is in the markup, as an `on`, `dm`, `au` or `gy` class plus presentation attributes. The dim start exists only in the replay file's keyframes. With reduced motion, a blocked or failed replay file, or no CSS at all, the graph shows its final lit state | `lit-default`; `css-motion`; A14 by hand |
| Pause and Replay only where they work (NFR2.8, R-04) | Native `input type="checkbox"` with visible `label for` ("Pause", "Replay"), ids `pause-live` and `replay-live`, placed before `.graph`. `diagrams.css` sets `.ctl{display:none}`. The only rule that shows them is `.live .ctl{display:inline-flex}`, inside the no-preference block of `loops-replay.css`. So under reduced motion, or with no replay file, they are absent from the page and from the tab order. They sit absolutely in a corner the graph keeps empty, so they leave no blank row when hidden (review fix R-06) | `diagram-controls`; `replay-css` (show rule inside the block); `tests/diagrams/component-css.test.ts` (hidden by default) |
| Keyboard (NFR2.8, NFR2.10) | Tab order: Pause, Replay, then the list's summary (Home) and its links. Space toggles a checkbox. Hovering or focusing within a list item raises its ring through `:has()`. Without `:has()`, nothing else is lost | A5, A6 by hand |
| Visible focus and targets (NFR2.8, A16) | Inside the panel the focus outline uses `--cr-signal` (3:1 on `--cr-bg`). Each control's label is at least 44 by 44 px, set in `diagrams.css` | by hand, A5 and A16 |
| Control-room contrast (NFR2.7) | Seven `--cr-*` tokens in `tokens.css`, repeated in the dark block with the same values (TS-U6-6). Every label in the panel, "fix not recorded" included, uses `--cr-text` or `--cr-muted`, never a dimmed colour: only the dot dims | `tests/site/contrast.test.ts`, extended with six pairs: `--cr-text` and `--cr-muted` at 4.5:1 on `--cr-bg`; `--cr-line`, `--cr-signal`, `--cr-review` and `--cr-human` at 3:1. A failing pair changes its colour, never the target |
| Not by colour alone (A10) | The chart's series differ by colour, dash pattern and end label. Ring states differ by fill, outline and the list's words | by hand, A10 |
| Fits 375 px and 1280 px (NFR4.3, U5 NFR4.1) | Wide and phone SVGs, one shown at a time. Labels over 22 characters are cut at a word by `fitLabel`, with a warning, and the full text is in the list | layout and `fitLabel` tests; the width check by hand |
| Static diagrams in light and dark mode | Existing tokens, whose pairs U5's contrast test already covers (U5 NFR2.3, NFR2.5) | U5's tests, unchanged |

The by-hand items A5, A6, A10, A14 (with the system reduced-motion setting on and off), A15 and A16 are done on Home, Work and the two guides with a U6 slot, in light and dark mode, and recorded at Build and Test (NFR2.10, U5 NFR2.5).

## Threats, where each is stopped, and what remains

| Threat | Stopped by | Residual risk |
|---|---|---|
| The motion needs a script or an inline style, so the live CSP breaks it while the local preview works | No script (Q1 A); `raw.ts` `script` and `style` checks reach SVG (fixtures); source guard; CSP pinned unchanged | Low. A new Astro feature that writes inline style would be caught by `raw.ts` on the built page |
| The motion exception widens to other files or outside the block | Exact path match; only top-level no-preference blocks qualify; fail closed on unbalanced braces; tests in both directions | Low. Changing the exception means editing `css.ts` and its tests, which shows in the diff |
| Record text breaks out of a CSS rule or injects markup | `replayCss` takes numbers only; fixed class names; escaped interpolation; `set:html` banned by lint and source guard; `replay-css` text scan | Very low. The input type makes it unrepresentable |
| A diagram draws a number, a lit part or a gold approval the record does not back | One `shown()` per number; `diagram-pairs`; U5's `shown-list` and `record-link` checks; `ringShapes` tests; the approved-count equality test; U9's launch comparison | Low. A wrong rule in `ringShapes` that its tests miss would draw a consistent but wrong state; U9 compares the totals before launch |
| An unresolved number breaks the build or is drawn anyway | The view omits it; one warning; the build succeeds | A warning can be overlooked. It is printed in every build log, and U9's launch check reads the unresolved list |
| A 60 s animation reaches a reader with vestibular sensitivity | All motion inside the no-preference block; Pause; plays once; legend twice | A reader whose system does not report a preference sees up to 60.8 s of motion; Pause is the first control in the panel |
| A screen reader reads hundreds of SVG fragments | `aria-hidden` SVG, the text version, LoopLegend as one `role="img"` | None known; Lighthouse's audits and A-items confirm |
| The controls appear where they do nothing | Hidden by default; shown only by a rule inside the no-preference block of the replay file | Replay depends on browsers restarting an animation when its name changes (functional spec assumption). If one browser fails, only Replay is lost there |
| Personal data leaks into a drawing or the stylesheet | U1 and U5 email scans over the raw page; `privacy-css`; diagram text comes only from export names and counts | Very low |
| A third-party request or tracking arrives with a diagram | CSP `default-src 'self'`; `svg-ref`; U5's `offsite`, `css-offsite` and `data-url` | Very low |
| The export format changes silently | No new field; additive source kinds only; existing tests unchanged | None |
| The pure library reaches the network, the clock or site data | ESLint fence; no-network test setup | Low. Lint can be bypassed only by a disable comment, which shows in review |

Security implication of the whole Unit: one check (`css-motion`) is loosened for one file and one block, and fails closed. No header, CSP directive or permission changes.

## Which test proves each requirement

| NFR | Proved by |
|---|---|
| NFR6.18 | `tests/site/headers.test.ts` (unchanged); `verify:built` `svg-ref`, `css-offsite`, `data-url`; `tests/verify/diagrams.test.ts` |
| NFR10.34 | `tests/verify/raw.test.ts` (new SVG fixtures); `tests/site/source-guard.test.ts` (unchanged) |
| NFR3.5 | `tests/verify/css.test.ts` (`cssBlocks` and both directions of `css-motion`) |
| NFR10.35 | `tests/diagrams/replay-css.test.ts` (hostile names); `tests/diagrams/lint.test.ts` (`set:html` fence); `tests/verify/diagrams.test.ts` (escaped name, `replay-css` text scan) |
| NFR5.28 | `tests/diagrams/lint.test.ts` (pure fence on fixture files); `tests/setup/no-network.ts` (unchanged) |
| NFR6.19 | `tests/verify/diagrams.test.ts` (`privacy-css`); U1 and U5 email tests (unchanged) |
| NFR13.6 | `tests/site/views/diagrams.test.ts` (unresolved sources); `tests/site/shown.test.ts` (new kinds); `tests/verify/diagrams.test.ts` (`diagram-pairs`); `tests/site/diagrams-real.test.ts` (recorded = drawn on `/` and `/work`); `verify:built` `shown-list` on the real build with the slots filled |
| NFR13.7 | `tests/diagrams/loop-model.test.ts`; `tests/diagrams/general.test.ts`; `tests/site/diagrams-real.test.ts` (approved count = gold exits) |
| NFR8.9 | `tests/verify/record-links.test.ts` (unchanged); `tests/site/views/diagrams.test.ts` (links built with the export commit) |
| NFR11.19 | `tests/site/shown.test.ts`, `tests/lib/proof.test.ts`, `tests/lib/schemas.test.ts`, `tests/receipts/*` (unchanged, still passing) |
| NFR7.8 | the pre-launch content review list (by hand) |
| NFR2.6 | `tests/verify/diagrams.test.ts` (`diagram-shape`); U5's `tests/verify/a11y.test.ts` |
| NFR2.7 | `tests/site/contrast.test.ts` (six `--cr-*` pairs) |
| NFR2.8 | `tests/verify/diagrams.test.ts` (`diagram-controls`, `replay-css` show rule); `tests/diagrams/component-css.test.ts`; by hand for keyboard and size |
| NFR2.10 | the by-hand checklist at Build and Test |
| NFR3.3 | `tests/diagrams/replay-css.test.ts` (one no-preference block holds everything); `tests/verify/diagrams.test.ts` (`lit-default`) |
| NFR3.4 | `tests/diagrams/replay-css.test.ts` (five twins, five overrides, Pause rule, legend overrides); `tests/verify/diagrams.test.ts` (`diagram-controls`); by hand in three browsers |
| NFR4.3 | `tests/diagrams/layout-*.test.ts`; `tests/diagrams/labels.test.ts` |
| NFR12.2 | `verify:built` `css-look` (unchanged); `svg-ref` |
| NFR10.36 | `vitest.config.ts` thresholds (`logical-components.md`) |
| NFR10.37 | `tests/verify/diagrams.test.ts` (every check fails on its fixture, names page and item, and lists all failures) |

## Prior-Unit requirements that still hold

| ID | How U6 keeps it |
|---|---|
| NFR5.1, NFR5.9 (U1) | No secret added; diagrams show only exported names and counts |
| NFR10.1, NFR10.4 (U1) | The check stays under 3 minutes (`performance-design.md`); the 80% floor stays, with a new folder threshold |
| NFR8.2, NFR8.4 (U3) | The export is read, never widened; identifier fields stay slugs |
| NFR2.3, NFR2.5 (U5) | The automatic A-items run on the pages with diagrams; the by-hand items are repeated (NFR2.10) |
| NFR3.1 (U5) | Motion only in the one replay file, inside its block (NFR3.5) |
| NFR6.7 (U5) | Nothing is loaded off the site; the CSP is unchanged, not widened for a script |
| NFR6.9 (U5) | The email appears only through ContactLine, as `oskari.kaipainen(at)hotmail.com`; the scans cover SVG and the replay file |
| NFR6.10 (U5) | U6 adds no external anchor and no `target` attribute |
| NFR8.6 (U5) | Record links in the list are checked by `record-link` unchanged |
| NFR10.14 (U5) | `src/lib/site/**` and `scripts/verify/**` keep their 80% thresholds and now hold U6's views and checks |
| NFR10.15 (U5) | Every U6 check uses the same message form and lists every failure |
| NFR10.16 (U5) | No inline style or script is needed; the source guard covers U6's components |
| NFR13.3 (U5) | `shown-list` still agrees both ways; diagram numbers join the list through `shown()` |

## Not designed here

- Response headers other than the unchanged CSP, HTTPS, and caching of `/styles/loops-replay.css` (Infrastructure Design and Operation).
- The content review itself (U9's pre-launch checklist).
- U9's comparison of the shown numbers with `loopTotals` and `loopExits.approved`.

## Sources

- `security-requirements.md`: every requirement named above, "Threats considered", "Decision: where motion may live", "Review fixes (iteration 1 ...)" R-01 (block reader), R-04 (controls shown only in the block), R-05 (no duplicate style check).
- `performance-requirements.md`: NFR1.12 and NFR2.9. `tech-stack-decisions.md`: TS-U6-4 (block reader, no new dependency), TS-U6-5 (fences), TS-U6-6 (tokens), TS-U6-7 (tests).
- `functional-spec.md`: "Change to U3's receipts code", "Change to U5's build checks", W2 step 4, W3 steps 6 and 7, W5 (R-10), review fixes R-03, R-05, R-07, R-09, R-10; the 2026-12-21 confirmation of R-07.
- `rules.md`: BR1.1 to BR1.6, BR2.4 to BR2.6, BR3.1 to BR3.5, BR4.1, BR5.1 to BR5.4.
- U5 `nfr-design/security-design.md`: defence layers, CSP pin test, built-page scan table.
- Code: `vercel.json`; `scripts/verify/css.ts` (`stripComments`, `MOTION`, `cssFileProblems`, `cssRules`); `raw.ts` (`rawProblems`: `<style[\s>]` and `style=` by pattern); `shown.ts` (`drawnNumbers` reads `data-shown` and `href`); `scripts/verify-built.ts` (`checkSite`, `notify`); `src/lib/receipts/shown.ts` (`ShownSource`, `loopExits`); `src/lib/site/shown.ts` (`shown()`, the unresolved list); `src/lib/receipts/proof.ts` (`ShownNumber`); `eslint.config.ts` (`pureGlobals`, `pureSyntax`); `tests/site/source-guard.test.ts` (`ASTRO_BANNED`).
- Memory: `project.md` Forbidden (no secrets); `team.md` Testing Posture and Code Style.

## Assumptions & Open Questions

- [assumption] The replay-file text scan for export names (names longer than 3 characters) finds no false positive in the generated file, which holds only fixed names, numbers and selectors. If a step name ever equals a fixed word such as `light`, the scan skips names that are one of the five kind names or `graph`.
- [assumption] Running U6's built-page checks in `verify:built` (fatal) with fixture-based Vitest tests meets NFR10.37's intent. The requirement's "test run over `dist/`" cannot see a fresh `dist/`, because `bun run check` runs the tests before the build.
