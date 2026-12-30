## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-12-18
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261213-personal-site/construction/u4-writing/nfr-requirements/security-requirements.md > table rows NFR10.10 and NFR11.2 | U3 already owns NFR10.10 ("a format change in the audit log or a review file fails loudly", u3 security-requirements.md line 53, and in u3 traceability.json) and NFR11.2 (the receipts export format change, u3 line 17). U4 reuses both IDs for different requirements (writing errors reported with place; front-matter schema change). Any trace by ID now points at two unrelated requirements. NFR6.6, NFR7.3, NFR7.4, NFR8.5, NFR2.2 and NFR10.11 are free in U1 to U3. | Renumber U4's two rows to unused IDs (for example NFR10.12 for error reporting and NFR11.4 for the writing format) and update the memory, plan and traceability references. | New |
| R-02 | Major | aidlc/spaces/default/intents/261213-personal-site/construction/u4-writing/nfr-requirements/security-requirements.md > NFR2.2, NFR6.6 pass conditions and the "Raw HTML" threat row | The pass conditions rely on loader behaviour that no functional rule defines. A level-1 heading warning (naming the line), a raw `<script` / `<iframe` warning, and a `utm_` / `mailto:` / plain-email scan do not appear in rules.md or functional-spec.md (BR2.1 to BR2.7 only cover the `## In this build` heading). The h1 rule is warn-only, and `verify:built` checks the single-h1 count on the homepage only, so a `#` in a guide body (a second h1 on a guide page) fails nothing. The raw-HTML protection does hold for `<script`, `<style` and `style=` (verified in scripts/verify-built.ts and the CSP in vercel.json). The `<iframe` warning is not backed by any rule. | Either add rule IDs for these checks to the functional design (and say whether the level-1 heading is a warning or a fatal), or state that U5 owns the h1 check, and extend `verify:built` or the NFR2.2 test so that more than one h1 on a guide or note page fails. | New |
| R-03 | Minor | aidlc/spaces/default/intents/261213-personal-site/construction/u4-writing/nfr-requirements/traceability.json | Only NFR13 is listed as upstream and covered (targets NFR13.1, NFR13.2). The document says it builds on NFR2, NFR6 to NFR8, NFR10, NFR11, C-01 and C-02, and defines NFR2.2, NFR6.6, NFR7.3, NFR7.4, NFR8.5, NFR10.x and NFR11.x, none of which is traced. U3's file lists each parent with its child IDs. | Add each parent and the child IDs to `upstream_ids` and `coverage`, in the form U3 uses. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261213-personal-site/construction/u4-writing/nfr-requirements/tech-stack-decisions.md > TS-13 term list | The list contains ordinary English words (`Inception`, `Bolt`, `Bolts`, `conductor`) matched case-insensitively as whole words (BR2.3), and U9 fails on any hit. A general part that says "bolt on" or "the conductor of a train" would block launch. The list is editable, but nothing says how a false positive is cleared. | Note in TS-13 or NFR13.1 how a false positive is handled (for example a narrower phrase such as `Inception phase`, or a documented per-term exemption). | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| node_modules/astro/package.json | Astro 7.5.2, no legacy collections flag in astro.config.ts | `glob()` loader (astro/loaders), `render(entry)` from `astro:content` (templates/content/types.d.ts) and `src/content.config.ts` are available. Heading ids come from the built-in processor's `heading-ids` step (github-slugger), so `in-this-build` holds. TS-11's "no new dependency" claim is correct. |
| package.json | astro, yaml and zod already present | No new runtime or dev dependency is needed for TS-11 to TS-13. |
| scripts/verify-built.ts and vercel.json | Fails on `<script`, `<style`, `style=`, plain email, `mailto:`, and any JS file in dist/ on every page. CSP has `script-src 'none'; style-src 'self'`. | The raw-HTML threat row is accurate. The h1 check is homepage-only (see the second Major). |
| NFR ID collision grep (U1 to U3) | NFR10.10 and NFR11.2 already used in U3; the other eight IDs are free | Confirms the first Major. |

### Summary

The stack decisions are sound and verified against the installed Astro 7.5.2, and the pass conditions are mostly testable. Two Majors remain, within the READY allowance: two requirement IDs collide with U3's, and the h1, raw-HTML and utm_/mailto pass conditions have no functional rule behind them. Fixing both before the approval gate is recommended.
