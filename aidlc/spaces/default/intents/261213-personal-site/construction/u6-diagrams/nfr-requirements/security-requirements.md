Builds on: `construction/u6-diagrams/functional-design/functional-spec.md` (W1 to W7, "Change to U3's receipts code", "Change to U5's build checks", both "Review fixes" sections, Oskari's 2026-12-21 confirmation of R-07), `rules.md` (BR1.1 to BR1.6, BR2.4 to BR2.6, BR3.1 to BR3.5, BR4.1, BR5.1 to BR5.4), `frontend-components.md` (LiveControls, EveryLoopList, "API integration points"), `functional-design-questions.md` (Q1 to Q8, all A), `inception/requirements-analysis/requirements.md` (NFR2 to NFR13 and the 2026-12-20 note), `inception/refined-mockups/design-system-mapping.md` (control-room tokens and their contrast targets), the earlier Units' sets that still apply unchanged (U1 NFR5.1 to NFR5.9, NFR10.1 to NFR10.4; U3 NFR8.2 to NFR8.4; U5 NFR2.3 to NFR2.5, NFR3.1, NFR6.7 to NFR6.10, NFR8.6, NFR10.14 to NFR10.16, NFR13.3), and the code: `vercel.json`, `scripts/verify/css.ts`, `contrast.ts`, `shown.ts`, `src/lib/receipts/shown.ts`, `src/lib/receipts/proof.ts`, `src/lib/site/shown.ts`, `src/styles/tokens.css`, `eslint.config.ts`, `vitest.config.ts`.

# Security, privacy, honesty, accessibility and testability requirements: u6-diagrams

No questions were needed for this step: Q1 to Q8, the review fixes and Oskari's confirmation of R-07 settle every point.

The site stays static: no login, no forms that send anything, no cookies, no server code, no reader data. U6 adds drawings, one generated stylesheet and two checkboxes, not attack surface. Its risks are:

- that the motion needs something the Content-Security-Policy refuses (a script, an inline style, a `<style>` inside an SVG), so the live page breaks while the local preview looks fine;
- that the one exception made for motion in U5's CSS check grows wider than one file;
- that record text (step names, agent names) reaches the generated CSS or raw HTML;
- that a diagram draws a number or a lit part the public record does not back, which breaks the site's main promise;
- that the animation shuts out a reader who cannot or does not want to watch it.

## The content security policy U6 builds against

`vercel.json` sends, on every path, and U6 changes nothing in it:

`default-src 'self'; script-src 'none'; style-src 'self'; img-src 'self'; font-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'; upgrade-insecure-requests`

U5 expected U6 to allow one script (U5 NFR6.7). Q1 A dropped the script, so that change does not happen: U5's test that compares `vercel.json`'s policy with the string above stays exactly as it is.

## Requirements

### Content security and build integrity

| ID | Requirement | Pass condition |
|---|---|---|
| NFR6.18 | **The policy is unchanged and every diagram works under it; nothing is fetched from another site** | U5's header test passes unchanged (the CSP string above, byte for byte). The diagrams and the replay load only same-origin files: the SVGs are inline, the only new request is `/styles/loops-replay.css`. No `href` or `xlink:href` inside an SVG points off the site or at a `data:` URL; no `<image>`, `<foreignObject>` or `<use>` in a U6 SVG references another document. U5's `css-offsite` and `data-url` scans cover `loops-replay.css` as they cover every `.css` file in `dist/`. Checked by: U5's header test; `verify:built` (`css-offsite`, `data-url`, unchanged); a built-page test over U6's SVGs (any `href` must start with `#`) |
| NFR10.34 | **No script, no inline style and no `<style>` element anywhere, SVG included** | The existing checks already cover this and are not duplicated (review fix R-05): U1's no-script check (no `script` element, event-handler attribute or `javascript:` URL, BR2.6) and `scripts/verify/raw.ts`, which fails any `<style` element and any `style=` attribute in a page's HTML by pattern, inside an `svg` as much as outside it, naming the page. U6 adds no check here, only tests and fixtures that prove the existing ones reach SVG content (BR5.1). The SVGs carry only classes and presentation attributes (`x`, `y`, `d`, `r`, `fill`, `stroke`, `opacity`, `stroke-dasharray`, `transform` as an attribute). Astro's `define:vars` and `is:inline` are not used in U6 components (both write inline style or script). Tests feed a `dist/` fixture with a `<style>` inside an SVG and with a `style=` on an SVG element, and each fails `raw.ts`'s check with its page named |
| NFR3.5 | **Motion is allowed in exactly one stylesheet, and only inside the no-preference block** | U5's `css-motion` check (`scripts/verify/css.ts`) allows `@keyframes` and `animation` / `animation-*` only when the file's `dist/` path is exactly `styles/loops-replay.css`, and only inside `@media (prefers-reduced-motion: no-preference)` blocks. `transition` and `scroll-behavior: smooth` stay refused in every file, the replay file included. Every other file is checked exactly as today. The path is matched exactly, not by suffix or pattern. The check finds blocks with the block reader that `css.ts` gains (TS-U6-4, review fix R-01): it returns each `@media` and `@keyframes` block with its name and body by counting brace depth, so a declaration can be placed inside or outside a no-preference block; U5's `cssRules` flattens nesting and is not used for this. Tests (both directions): the replay file with motion inside the block passes; the replay file with a `@keyframes` or `animation` outside it fails; any other file with `@keyframes` or `animation` fails, including a file named `loops-replay.css` in another folder; the replay file with `transition` fails (BR5.4) |
| NFR10.35 | **Record text never reaches the generated CSS or raw HTML** | `replayCss` takes only numbers and indices (ring index, beat index, start, duration, `startLit` indices) and writes only fixed class names (`.b37`, `.r4`, `#l4`), fixed keyframe names and numbers; no step name, agent name or other record text appears in `loops-replay.css`. U6 components write record text only through Astro's escaped text and attribute interpolation; `set:html` is not used in `src/components/diagrams/` or `src/components/slots/`, enforced by the ESLint rule `astro/no-set-html-directive` there (TS-U6-5). Tests: a `replayCss` test feeds a model whose step names contain `}`, `<`, `"` and `*/` and asserts none of them appears in the output; a built-page test asserts a fixture step name with `<script>` text renders as text |
| NFR5.28 | **U6 adds no secret and makes no network call, at build time or on the page** | U6 reads only the build-scoped site data U5 already loads and its own constants. The pure diagram library `src/lib/diagrams/` uses no `fetch`, `process`, `Bun`, `Date`, `performance`, `globalThis`, `import.meta` or dynamic import, and imports no `node:` module, enforced by ESLint like U7's and U8's pure libraries (TS-U6-5). U6 adds no environment variable, token or secret; `project.md`'s Forbidden rule and U1's NFR5.1 to NFR5.9 apply unchanged. The tests run with the network off (U7's `tests/setup/no-network.ts`) |

### Privacy

| ID | Requirement | Pass condition |
|---|---|---|
| NFR6.19 | **The diagrams carry no personal data beyond what the pages already show** | Diagram labels and SVG text are only role names, agent names, step names, phase names, verdicts and counts from the export, and the hand-written general constants and legend text. No email address, location, contact detail or other personal data is drawn in an SVG, a counter line, a figcaption, an `aria-label` or the replay stylesheet; the email appears only where U5's ContactLine draws it, as `oskari.kaipainen(at)hotmail.com`. U1's and U5's email check (no plain address, no `mailto:` on any page, NFR6.9) scans the whole page text, SVG text and attributes included; a built-page test adds the same scan over `loops-replay.css`. The checkboxes store nothing: no cookie, no storage, no form submission (`form-action 'none'`, and they are not in a `form`) |

### Honesty of what is drawn (receipts and proof)

| ID | Requirement | Pass condition |
|---|---|---|
| NFR13.6 | **Every drawn number is a traced, linked receipt** | Every number in an SVG, a counter line, a figcaption or LoopNumbers is the value of a ShownNumber from `shown(page, source, label)`, and the same ShownNumber is drawn as a ShownCount, with its record link, in the visible text version on the same page (BR1.2). Each number is requested once per page and the drawing and the text version both use that one result, so `.astro/shown-numbers.json` lists it once and U5's `verify:built` shown check finds its `data-shown` element both ways. A ShownCount's text starts with its value and holds only the number's own phrase (R-09). A source that does not resolve is drawn nowhere, prints one named warning and the build succeeds (FR2.3). Tests: BR5.2's built-page test (every SVG `data-value` has a matching `data-shown` with the same key and value; every `data-shown` in a diagram text version starts with its value); U5's shown check, unchanged; unit tests of the view functions for an unresolved `lap` and `loopLaps` source (not drawn, warning recorded) |
| NFR13.7 | **Nothing lights, and nothing is gold, without its record file** | A lap's "verify" lights only with its review file; "problem found" only on a NOT-READY verdict; "fix" only with a later lap or a recorded fix source, else dim and labelled "fix not recorded" (BR1.3). Gold appears only on a loop whose exit is `approved` or a lap whose cause is `oskari-changes` (BR1.4). "Steps approved by Oskari" is U3's existing `{ kind: 'loopExits', exit: 'approved' }` count, which equals the gold exits on the graph (BR3.2, Oskari's 2026-12-21 confirmation of R-07). General diagrams show no digit (BR4.1). Tests: unit tests of `ringsFrom` for each case (lit, dim with "fix not recorded", gold, no gold on `not-checked-again`); a test asserting the shown "steps approved by Oskari" equals the count of `approved` exits in the export and the count of gold exits in the model; a unit test failing on any digit in `GENERAL_AGENT_GRAPH` or `GENERAL_LOOP`; BR5.2's test that every lit part's link is in the "Every loop" list |
| NFR8.9 | **Every link the diagrams add points at a tracked file in this public repo, at the build commit** | The new links (each pass's review file, each fix source, each decision, each lap count's step folder) are built by U3's link helpers with the export's commit, and U5's record-link check (NFR8.6) covers them unchanged: `verify:built` fails a link to an untracked or missing path, naming the page. The diagrams show only exported counts and names, never record file contents |
| NFR11.19 | **The receipts export format does not change** | No new export field and no format bump (R-07): `EXPORT_FORMAT_VERSION` stays 2, `src/data/receipts.json` is not rewritten by U6, and `scripts/receipts/run.ts` and the export schema are unchanged. U3's `shown.ts` gains two additive source kinds, `lap` and `loopLaps` (BR3.5), each with a new `sourceKey` and `resolveShownSource` case and tests for resolve, key and the unresolved case. Every existing test in `tests/site/shown.test.ts`, `tests/lib/proof.test.ts`, `tests/lib/schemas.test.ts` and `tests/receipts/` passes unchanged |
| NFR7.8 | **U6's hand-written words pass the content review** | The general-diagram constants (`src/lib/diagrams/general.ts`), the legend's reading notes and caption lines, the exit labels and the fixed panel text are on the pre-launch content review list for C-01 to C-04 with U5's fixed page text. Not machine-checked |

### Accessibility

| ID | Requirement | Pass condition |
|---|---|---|
| NFR2.6 | **Every diagram has a text version and its drawing is hidden from assistive technology** | Each U6 figure holds its SVGs with `aria-hidden="true"` and no link or focusable element inside, a `figcaption` of one sentence, and a text version beside it with the same values (U5's table or list, or U6's "Every loop" list) (BR5.3, A22, A23). LoopLegend is the one exception: `role="img"` with an `aria-label` stating its whole sequence, and its caption `aria-hidden`. The counter is `aria-hidden`. Ids are unique per page (the `-wide` and `-phone` suffixes; one live graph per page). Checked by: BR5.3's built-page test; U5's `verify:built` A22 and A23 (unchanged); a built-page test for duplicate ids on Home and Work |
| NFR2.7 | **The control-room panel and the static diagrams meet WCAG 2.1 AA contrast** | Inside the panel, fixed in both modes: `--cr-text` and `--cr-muted` at least 4.5:1 on `--cr-bg`; `--cr-line`, `--cr-signal`, `--cr-review` and `--cr-human` at least 3:1 on `--cr-bg` (graphics and focus, WCAG 1.4.11). Every text label inside the panel, the "fix not recorded" label included, uses `--cr-text` or `--cr-muted`, never a dimmed colour; only the dot is dim. Outside the panel, the static diagrams use the existing tokens, whose pairs U5's contrast test already covers (series and lines at least 3:1 on `--bg` and `--band`, labels at least 4.5:1). Series are told apart by colour, dash pattern and end label, never by colour alone (A10). Checked by: the Vitest contrast test, extended with the six `--cr-*` pairs (TS-U6-6); a failing pair changes its colour, never the target |
| NFR2.8 | **Pause and Replay are real, labelled, keyboard-reachable controls** | Both are native `input type="checkbox"` elements with a visible `label` ("Pause", "Replay") tied by `for` and `id` (`pause-live`, `replay-live`), placed before the graph. Tab reaches Pause, then Replay, then the list's links; Space toggles each. Focus is visible inside the panel with `--cr-signal` at 3:1. Each control's target is at least 44 by 44 px. U6's component CSS hides both with `display: none` by default, and the only rule that shows them sits inside the `prefers-reduced-motion: no-preference` block of `loops-replay.css` (review fix R-04). So under reduced motion, and when the replay file fails to load or is blocked, the controls are not there at all, and no one tabs to a control that does nothing. Checked by: a built-page test (each live graph has both inputs, each with a matching `label`, both before its `.graph` wrapper, BR2.4); a stylesheet test (the show rule for both controls exists and sits inside the no-preference block of `loops-replay.css`; the component CSS hides them by default); keyboard and target size by hand (NFR2.10) |
| NFR2.10 | **The by-hand checklist items pass on the pages with diagrams** | U5's items A5 (visible focus), A6 (keyboard reach), A10 (not colour alone), A14 (reduced motion), A15 (200% zoom and 320 px reflow) and A16 (44 px targets) are done again on Home, Work and the two guides with a U6 slot, in light and dark mode, once the diagrams land. A14 is done with the system's reduced-motion setting on and off. Each item is recorded pass or fail with the page at Build and Test |

### Reduced motion and pause

| ID | Requirement | Pass condition |
|---|---|---|
| NFR3.3 | **With reduced motion asked for, nothing moves and the final lit state shows** | Every animation rule lives inside `@media (prefers-reduced-motion: no-preference)`; with `reduce`, no keyframes apply and each part shows its lit default from the markup (R-10): each ring with its lap count, "problem found" outlined on a ring with a failed lap, each exit in its look, the legend fully labelled with one caption. The same lit state shows when the replay file fails to load and when CSS is off. Checked by: the stylesheet test, using `css.ts`'s block reader (no animation declaration outside a no-preference block, BR2.5); NFR3.5's check; a built-page test that every lit part's final state is in the markup (class or presentation attribute), not only in `loops-replay.css`; A14 by hand |
| NFR3.4 | **Any motion over 5 seconds has a visible pause, and Replay restarts it** | The replay (up to 60.8 s) and the legend (16 s) both run longer than 5 s, so each live graph has the Pause checkbox: `#pause-live:checked ~ .graph *` sets `animation-play-state: paused` on every animated part, the legend included. Replay switches each part kind's `animation-name` to its `-r` twin, which restarts from the start; unchecking restarts again. The static diagrams do not animate. Checked by: the stylesheet test (one `-r` twin and one override rule for each of the five kinds `light`, `pulse-round`, `pulse-exit`, `gold`, `counter`; the pause rule present; LoopLegend inside `.graph`, BR2.4); Pause and Replay by hand in Chrome, Safari and Firefox at Build and Test |

### Phone and desktop

| ID | Requirement | Pass condition |
|---|---|---|
| NFR4.3 | **The diagrams fit 375 px and 1280 px with no sideways scroll** | Each diagram has a wide and a phone viewBox, and only one shows at a time; at 375 px the phone SVG fits the content width (rings 5 to a row, the agent row a column of up to 10). Labels over 22 characters are cut at a word with `…` and warn (BR1.6); the full text is in the text version. Each SVG scales to its container width. Checked by: unit tests of the layout functions (every part inside its viewBox, no label overlap); `fitLabel` tests; the width check of U5's NFR4.1 on Home and Work (Build and Test's smoke tool, by hand until then) |

### Not a template look

| ID | Requirement | Pass condition |
|---|---|---|
| NFR12.2 | **The control-room panel keeps the approved look without template effects** | No `linear-gradient`, `radial-gradient`, `conic-gradient` or `backdrop-filter` in any `.css` file (U5's `css-look` scan, which also covers `loops-replay.css`), and no `linearGradient`, `radialGradient` or `filter` element inside a U6 SVG. The glow is the static `--cr-glow` copy of the lit part (NFR1.12). The look is judged by Oskari against the mockups in local previews (Q8 A). Checked by: `verify:built` `css-look` (unchanged); a built-page test over U6's SVG elements; Oskari's preview review |

### Testability

| ID | Requirement | Pass condition |
|---|---|---|
| NFR10.36 | **U6's logic is pure, tested and holds the 80% floor** | The ring model, `replayTimeline`, `replayCss`, the layout functions, `fitLabel` and the general constants live in `src/lib/diagrams/` as pure functions with no I/O. `vitest.config.ts` gains `'src/lib/diagrams/**': { lines: 80 }`; the view functions in `src/lib/site/views/diagrams.ts`, the widened `scripts/verify/css.ts` and U6's new `scripts/verify/` checks, and U3's `src/lib/receipts/shown.ts` are held at 80% by the existing `src/lib/site/**`, `scripts/verify/**` and `shown.ts` thresholds. Each tested module has its happy path and at least two error or edge cases (for example: no loops, a waiting step, an unresolved source, 151 beats). No test always passes regardless of the code. Checked by: Vitest coverage thresholds in `bun run check` |
| NFR10.37 | **Built-page tests check the real output and say where and what** | The check command's test run includes U6's built-page tests over `dist/`: BR5.2 (values equal the text version; every lit part's link in the list; every drawn number paired with its `data-shown`), BR5.3 (figure shape), the stylesheet tests of BR2.3 to BR2.5 and NFR1.12, and the element and id checks above. Each failure names the page and the value, class, element or size, and every failure is listed before the test exits (U5's NFR10.15 style). They run in the same `bun run check` locally and in GitHub Actions (NFR10) |

## Threats considered

| Threat | Handled by |
|---|---|
| The motion is built with a script or an inline `<style>`, so the live CSP breaks it while the local preview works | Q1 A (no script); NFR10.34 (`verify:built` fails on any script, `style=` or `style` element, SVG included); NFR6.18 (policy unchanged and tested) |
| The motion exception in `css-motion` is widened to a pattern and later lets motion into other files | NFR3.5 (exact path, only inside the no-preference block, tests in both directions) |
| A step name with `}` or `*/` breaks out of a CSS rule, or one with `<` injects markup | NFR10.35 (no record text in the CSS; escaped interpolation; `astro/no-set-html-directive`) |
| A diagram shows a count, a lit part or a gold approval the record does not back | NFR13.6, NFR13.7, NFR8.9; U5's shown and record-link checks; U9's launch comparison |
| An unresolved number breaks the build or is drawn anyway | NFR13.6 (drawn nowhere, warning, build succeeds; FR2.3) |
| A reader with vestibular sensitivity gets a 60 s animation | NFR3.3 (nothing moves under reduce), NFR3.4 (Pause), NFR3.2 (once, finite) |
| A screen reader reads hundreds of SVG fragments | NFR2.6 (SVG `aria-hidden`, text version, legend as one `role="img"`) |
| Personal data leaks into the drawings | NFR6.19 |
| A diagram adds a third-party request or tracking | NFR6.18, CSP `default-src 'self'` |
| The export format changes silently and older files stop loading | NFR11.19 (no format change; additive source kinds only) |

## Decision: where motion may live (NFR3.5)

- **Chosen:** the `css-motion` check allows motion only in the exact path `styles/loops-replay.css` and only inside the no-preference block. The exception is as narrow as the feature needs, and reduced motion is guaranteed by the check, not by care.
- **Rejected: allow motion in any file inside a no-preference block.** Simpler, but any later component could add motion without passing through the replay's pause and timing rules (NFR3.2, NFR3.4).
- **Rejected: a marker comment in the file that switches the check off.** A comment can be copied into any file; a fixed path cannot.

Security implication: the change loosens one check for one file and keeps `transition` and `scroll-behavior: smooth` banned everywhere; it has no effect on the CSP or any header.

## Not in this Unit

- Response headers, HTTPS, caching of `/styles/loops-replay.css` and the domain (Infrastructure Design and Operation).
- The content review itself (before launch, U9's checklist).
- U9's comparison of the shown numbers with `loopTotals` and `loopExits.approved`.

## Review fixes (iteration 1, READY: 6 Minor)

- **R-01, a block-aware CSS reader.** `cssRules` flattens nested blocks, so it cannot tell a keyframes or no-preference block from the rest. `scripts/verify/css.ts` gains a small brace-depth reader that returns each `@media` and `@keyframes` block with its name and body; NFR1.12, NFR3.3 and NFR3.5 use it. TS-U6-4's rationale is corrected; still no new dependency.
- **R-02, CSS sums.** NFR1.10 now shows site 8.8 + tokens 0.3 + component 3 + replay: about 16.4 KB today, about 18.9 KB at the cap case, and a worst case of about 19.6 KB with the replay file at its 7.5 KB limit, about 0.9 KB under 20 KB.
- **R-03, Work's HTML margin.** NFR1.11 adds a cap-case estimate (U6 about 22 KB gzip on Work, Work about 57.6 KB) and a non-fatal `verify:built` warning when Work's gzipped HTML passes 56 KB, which triggers NFR Design's markup measures early. NFR1.13 gives Work its own cap-case limit of 3,000 elements, so the hero's 2,200 no longer exceeds Work's limit.
- **R-04, where the controls are shown.** NFR2.8: Pause and Replay are hidden by default in U6's component CSS and shown only by a rule inside the no-preference block of `loops-replay.css`, so they are absent under reduced motion and when the replay file does not load (consistent with NFR3.3).
- **R-05, no duplicate style check.** NFR10.34 now says `scripts/verify/raw.ts` already fails any `<style` and `style=`, SVG included; U6 adds only tests and fixtures.
- **R-06, build time measured locally.** NFR10.33's 5 s target is the difference of the median of three local `astro build` runs (Astro's printed time) before and after U6, on one machine; Actions times are only a sanity check against 60 s and 3 min.

## Sources

- `functional-spec.md` "Scope" (no script; CSP unchanged), "Decisions taken here" 1 to 8, W2 step 4, W3 steps 6 and 7, W5 (R-10 lit state), W7, "Change to U3's receipts code", "Change to U5's build checks", review fixes R-01, R-03, R-05, R-07, R-09, R-10, and the 2026-12-21 confirmation of R-07 (message 8ee901e2).
- `rules.md` BR1.1 to BR1.6, BR2.3 to BR2.6, BR3.1 to BR3.5, BR4.1, BR5.1 to BR5.4.
- `frontend-components.md` LiveControls (44 px, Tab order, hidden under reduced motion), EveryLoopList (ShownCount text), LoopLegend, "API integration points" (no request beyond its own stylesheet and font files).
- `functional-design-questions.md` Q1 A (no script), Q6 A (approved count), Q7 A (control room inside the panel only), Q8 A (tests and preview judgement).
- `requirements.md` NFR2 to NFR13; the 2026-12-20 note on FR4.5 and FR4.6.
- `design-system-mapping.md` control-room tokens: `--cr-text` and `--cr-muted` 4.5:1, `--cr-line`, `--cr-signal`, `--cr-review`, `--cr-human` 3:1 on `--cr-bg`.
- U5 `security-requirements.md` (NFR6.7 to NFR6.10, NFR8.6, NFR10.16, NFR13.3, the CSP string) and `performance-requirements.md` (NFR2.3 to NFR2.5, NFR3.1, NFR4.1, NFR10.15); U7 and U8 `tech-stack-decisions.md` (pure-library lint fences).
- Code: `vercel.json` (CSP), `scripts/verify/css.ts` (`MOTION`, `LOOK`, `cssTargets`, `cssFileProblems`), `scripts/verify/contrast.ts` (`parseTokens`, `contrastRatio`), `scripts/verify/shown.ts` (both-way check), `src/lib/site/shown.ts` (`shown()` records every call), `src/lib/receipts/shown.ts` (`ShownSource`, `loopExits`), `src/lib/receipts/proof.ts`, `src/styles/tokens.css`, `eslint.config.ts` (`pureGlobals`, `pureSyntax`), `vitest.config.ts` (thresholds), `tests/site/contrast.test.ts`.
- Memory: `project.md` Forbidden (no secrets); `team.md` Testing Posture (80% line floor, one check command), Deployment (the export stays readable), Code Style (TypeScript strict, ESLint with the Astro plugin).

## Assumptions & Open Questions

- [assumption] `src/lib/site/shown.ts` records every `shown()` call and U5's shown check requires every listed number on its page; so each diagram number must be requested once per page and shared by the drawing and the text version (NFR13.6). This settles the functional design's assumption about a second `shown()` call: there is none.
