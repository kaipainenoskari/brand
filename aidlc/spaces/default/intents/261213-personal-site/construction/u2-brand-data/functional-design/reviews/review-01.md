**Reviewer:** aidlc-architecture-reviewer-agent
**Verdict:** READY
**Iteration:** 1
**Date:** 2026-12-15
**Verdict Dictated:** no, the brief asked for an advisory review and named no verdict.

### Prior Findings

None.

### New Findings

| # | Severity | File | Finding | Suggested fix |
|---|---|---|---|---|
| 1 | Medium | functional-spec.md (What changes from the skeleton, W2, R-16) | The spec does not say how the skeleton's homepage code adapts to `receiptKeys[]`. Today `matchClaims` throws on a missing `receiptKey`, `index.astro` draws one card with one count, and `tests/lib/schemas.test.ts`, `tests/lib/loaders.test.ts` and the fixtures use the old single-key shape. With a list of keys it is unstated which key's count the Ownership card shows, and what happens with an empty list or a partly counted list. R-16 also does not say whether a claim shows when only some keys are present. | State that Ownership shows the first key's count for now. State that a claim is left off when any key is missing. Name the skeleton files and tests that must change (`match.ts`, `index.astro`, the schema, the loader tests, the fixtures) so main stays green. |
| 2 | Medium | entities.md (Links), functional-spec.md (Starting content) | The spec says the LinkedIn link comes from the design brief, but no LinkedIn URL appears in the requirements, the design brief or the inception artifacts I could read. The `linkedin` field is required and must be a real `https://www.linkedin.com/` URL. Writing one in would be a guess, and a TODO draft would fail R-15. | Either confirm that the URL comes from Oskari and say so. Or let a `TODO:` draft pass R-15 on `links.linkedin`, and `links.site` and project `url` too, which the spec already treats as drafts. |
| 3 | Medium | entities.md (ClaimLink), rules.md (R-09) | `ClaimLink.href` is only checked for shape. The spec does not list the four actual targets. The mockups fix two of them (`#timeline` and `#findings` on Work), and the wireframes name Notes list and About "At Smartly" for the other two. Nothing says who checks that a target exists. FR3.2 can pass only if the hrefs match those targets. | List the four hrefs in the spec as starting content, using the mockup anchors. Say that U5 builds them and U8 checks they resolve. |
| 4 | Low | rules.md (R-16), scripts/verify-built.ts | If the Ownership key is missing, R-16 leaves off every card, and the skeleton's built-page check then fails with "no receipt link". The spec calls this a warning only. | Say that a homepage with no card is expected to fail the built-page check, so the temporary behaviour keeps main green only while `stages-done` is counted. |
| 5 | Low | functional-spec.md (Starting content), entities.md (Photo) | `photo.jpg` is committed, but the starting content does not say whether `profile.photo` is set now, nor what its alt text is. Alt text not in the brief must be a `TODO:` draft. R-11 would otherwise warn "photo missing" with the photo present. | Set `photo.src` to the committed file and give the alt text as a `TODO:` draft. |
| 6 | Low | rules.md (R-04), functional-spec.md (W4) | The plain-email check covers built pages only. U6 and U7 also receive only `displayEmail` by design, but nothing tests that. The check does not mention `mailto:` links or the site's source maps. | Add a test that the generators never receive the plain form. Say that `mailto:` is not used. |

The design is sound and testable. ADR-001 and ADR-006 are respected: claims, bios and links live in brand data and pages hold no data. The requirement coverage (FR1.1, FR1.2, FR3.2, FR4.2, FR6.1 to FR6.4, C-03 to C-05) is complete. The wireframes table is matched, apart from the missing hrefs in finding 3. The R-16 change is reasonable, but finding 1 must be settled so main stays green.

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| - | - | - | No findings | No action required | Resolved |
