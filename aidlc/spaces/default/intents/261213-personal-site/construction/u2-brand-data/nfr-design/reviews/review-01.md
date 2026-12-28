**Reviewer:** aidlc-architecture-reviewer-agent
**Verdict:** READY
**Iteration:** 1
**Date:** 2026-12-15
**Verdict Dictated:** no, the brief named no verdict to write or prefer.

### Prior Findings

None.

### New Findings

| # | Severity (High/Medium/Low) | File | Finding | Suggested fix |
|---|---|---|---|---|
| 1 | Medium | nfr-design/security-design.md (NFR6.2, built pages) | The requirement says the plain email must be absent from "any page". The existing `verifyBuilt` reads only `dist/index.html`, and the design adds the check inside `verifyHtml` without saying it must run on every `.html` file in `dist/`. A second page (U5 will add some) or a 404 page would go unchecked. | State that `verifyBuilt` runs `verifyHtml` on every `.html` file in `dist/`, or runs a separate plain-email scan over all of `dist/`. Say which. |
| 2 | Medium | nfr-design/security-design.md (NFR6.2, `verifyHtml` check) | The check does not say how the plain address is matched. The existing `decodeEntities` handles only `&quot;`, `&lt;` and similar, not `&#64;`, `&#x40;` or `&commat;`. The match must also be case-insensitive. Without this, an entity-encoded address passes. The test should include these forms. | Specify a case-insensitive match against the decoded page text and raw HTML. Extend entity decoding to numeric forms and `&commat;`. Add `verify-built.test.ts` cases for each form. |
| 3 | Low | nfr-design/security-design.md (NFR6.2, repo test) | The repo test covers only `src/data/brand.yaml`. The same address can reach other tracked files: the brand fixtures in `tests/fixtures/data/`, `receipts.json`, and the generator fixtures in U6 and U7. The test should also derive the domain from the stored value instead of hardcoding it, so the test file does not hold the plain address. | Scan all of `src/` and `tests/fixtures/data/` for the plain form. Derive the address in the test from the parenthesis value. |
| 4 | Low | nfr-design/security-design.md and logical-components.md (loader) | The email is validated in the loader, outside the Zod schema, so the failure message needs an explicit file and field path (`profile.email`). The design says only that the build stops. | Say that the loader reports the failure as `src/data/brand.yaml: profile.email: ...`, matching `formatIssues`. |
| 5 | Low | nfr-design/logical-components.md (Brand loader, Built-page check) | The loader's return type changes from `BrandData` to `{ data, displayEmail, drafts }`. `scripts/verify-built.ts` reads `brand.identityLine` directly today. The design does not list that caller or the `loaders.test.ts` callers as changing. The names `displayEmail` and `plainEmail` also differ between the documents. | List `verify-built.ts` and its tests as changed call sites. Use one name for each value and say that `plainEmail` is derived in memory only. |
| 6 | Low | nfr-design/security-design.md (NFR7.1) vs logical-components.md (Brand warnings) | The signature is `brandWarnings(data, exported)` in one file and `brandWarnings(data, receipts)` in the other. The matcher also changes from throwing on a missing receipt to reporting it, and the new return shape is not given. | Pin one signature, and give the matcher's new result type, for example `{ drawn, missing }`. |
| 7 | Low | nfr-design/security-design.md (NFR6.3, walker) | The walker design is sound for the committed photo and byte-array fixtures: it needs only SOI, a SOF2 segment, the refused segment, and an SOS header. It should say three things. Standalone markers without a length (RSTn, TEM, 0x01) are skipped. Reaching end of file before SOS is reported as a failure, so the clean fixture must include an SOS. Under `noUncheckedIndexedAccess` (the strictest tsconfig), each `bytes[i]` read is `number \| undefined` and needs handling. Metadata appended after EOI is not covered. | Add these three points to the walker spec. Record the after-EOI limit in the Consequences of TS-4. |
| 8 | Low | nfr-design/security-design.md (NFR2.1, R-10) | The existence and `src/assets/` containment of `profile.photo.src` cannot be a pure Zod rule because the schema does no file I/O. The design does not say where it runs. Path traversal such as `../` also needs a refusal. | Put the check in the loader, refuse `..` and absolute paths, and name the failure path. |
| 9 | Low | nfr-design/traceability.json | Coverage targets name whole files, not sections. NFR7.1 points at `logical-components.md` while the pattern is in `security-design.md`. Inherited IDs NFR5.1, NFR5.9, NFR10.1, NFR10.4 and NFR5.7 are marked OK, which fits as they are restated. The skeleton's NFR10.2 (built-page check), which the new verifyHtml checks extend, is not listed. | Point targets at the section name. Add NFR10.2 to the upstream IDs, or note why it is left out. |

**Checks that passed.** The parenthesis regex `^[^\s@()]+\(at\)[^\s@()]+\.[^\s@()]+$` accepts `oskari.kaipainen(at)hotmail.com` and rejects any plain `@` form. The ESLint no-network rule applies only to `scripts/receipts/**`, so the new `src/lib/brand/*`, `scripts/verify-built.ts` and the tests do not clash with it. The new modules fall inside the vitest coverage `include` of `src/**/*.ts` and `scripts/**/*.ts`. No new dependency is needed. The existing `src/assets/photo.jpg` is a progressive JPEG, which matches TS-4. Failure handling separates fatal from recoverable cases clearly.

**Summary.** The design maps every requirement to a buildable pattern that fits the skeleton, with no Critical or High finding. The main gaps are the scope and encoding handling of the plain-email page check, then several small naming and signature inconsistencies to tidy before Code Generation.

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| - | - | - | No findings | No action required | Resolved |
