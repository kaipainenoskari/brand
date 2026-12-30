## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-12-18
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Minor | aidlc/spaces/default/intents/261213-personal-site/construction/u5-site-pages/nfr-requirements/performance-requirements.md > NFR4.2 | The functional-design review fixes say FR10.2's pass (header links visible and usable by keyboard at 375 px with 44 px targets) is checked by U5's automatic accessibility check. NFR4.2 checks the 44 px height by hand only, and a static HTML scan cannot measure height. The two documents disagree about what is automatic. | Say in NFR4.2 that the automatic part is the four header links being present in the header, and that the 44 px height is by hand. Add a note to the functional spec's review fix so both agree. | New |
| R-02 | Minor | aidlc/spaces/default/intents/261213-personal-site/construction/u5-site-pages/nfr-requirements/performance-requirements.md > NFR1.5 and tech-stack-decisions.md > TS-19 | NFR1.5 promises "AVIF with a WebP fallback". Astro's `<Picture>` with `formats={['avif','webp']}` still writes the `<img>` fallback in the source format (JPEG or PNG) unless `fallbackFormat` is set. As written, the 40 KB check would apply to a JPEG, not a WebP. | Set `fallbackFormat="webp"` in TS-19, or reword NFR1.5 to say the fallback is the source format. Also say whether the 200 KB total counts every srcset file or only the one a browser loads. | New |
| R-03 | Minor | aidlc/spaces/default/intents/261213-personal-site/construction/u5-site-pages/nfr-requirements/tech-stack-decisions.md > TS-14 | `@fontsource-variable/source-sans-3` 5.3.2 is not in node_modules or in package.json, so the version and the file name `source-sans-3-latin-wght-normal.woff2` could not be confirmed. The package's `exports` map may also block a deep `?url` import of the file. A typical Latin variable WOFF2 is about 30 to 40 KB, so the 60 KB cap is plausible, but this is unchecked. | At Code Generation, run `bun add` at the exact version and confirm the file's size and that it can be imported. If the version or import fails, change TS-14 before building on it. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261213-personal-site/construction/u5-site-pages/nfr-requirements/tech-stack-decisions.md > TS-17 | The `globalThis` collector assumes the Astro 7 prerender runs in the same process and realm as the integration. If prerender runs in a worker thread, the collector would be empty in the hook. The design has a fixture-build test and a per-page-file fallback, so the risk is handled. It also does not say what `shown()` does when the collector does not exist yet (module loaded before `astro:build:start`), and the fixture build adds time to a check with a 3-minute limit (NFR10.13). | State that `shown()` creates the collector if it is missing. State that the fixture-build test is the first thing run in Code Generation. Include its run time in the NFR10.13 timing. | New |
| R-05 | Minor | aidlc/spaces/default/intents/261213-personal-site/construction/u5-site-pages/nfr-requirements/security-requirements.md > NFR8.6 | The tracked-path rule needs `git ls-files`. `scripts/verify-built.ts` already handles missing git by falling back to a working-tree check with a notice, and fails only in CI. The Vercel build runs `bun run check`, and `.git` may not exist there. NFR8.6 does not say whether the rule passes or fails in that case. | Say in NFR8.6 what the rule does when `.git` is absent on Vercel (fallback check, or fail). Make it match what the code does today. | New |
| R-06 | Minor | aidlc/spaces/default/intents/261213-personal-site/construction/u5-site-pages/nfr-requirements/performance-requirements.md > NFR1.1 and NFR1.3 | Lighthouse is measured on a Vercel preview. Preview deployment protection, if on, blocks PageSpeed Insights. The 60 KB HTML cap for Work has no estimate recorded. From `receipts.json`, the 234 findings are 150 KB raw and 35 KB gzip in full. The page shows the first sentence plus a link, listed twice (timeline and findings), so I estimate 20 to 35 KB gzip. That fits, but with an unrecorded margin. | Note that previews need protection off or a local Lighthouse run. Record the Work-page size estimate and the measured size at first build. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| NFR ID collision check (grep of U1 to U4 nfr-requirements for U5's new IDs) | No U5 ID appears in U1 to U4 | U1 to U4 use up to NFR2.2, NFR6.6, NFR8.5 and NFR10.12. U5's NFR6.7 to NFR6.10, NFR8.6, NFR10.13 to NFR10.16, NFR7.5, NFR11.5 and NFR13.3 do not collide. |
| `ultrahtml` presence | 1.7.0 in node_modules, ESM, with `selector` export | TS-15 is feasible under Vitest on Node. Adjacent-sibling selector support was not tested. |
| NFR10.16 against `astro.config.ts` | `markdown.syntaxHighlight: false` is not set yet | The design is sound: with highlighting off and no `layout` on the image, no inline style is produced. `verify:built` also fails any `style=` or `<style>`. Code Generation must add the config line. |

### Summary

The NFR set is checkable and consistent with the functional design: the push-time checks (budgets, static accessibility, CSS scans, link rules) are separated from the browser-only ones (Lighthouse, reflow, 44 px targets), which are labelled by hand. There are no Critical or Major findings. The six Minor items are wording and verification gaps to close at Code Generation.
