# Security and privacy design: u2-brand-data

Builds on:
- `construction/u2-brand-data/nfr-requirements/security-requirements.md` (NFR2.1, NFR6.1 to NFR6.3, NFR7.1, NFR7.2, NFR8.1, NFR10.5, NFR11.1);
- `tech-stack-decisions.md` (TS-4 to TS-6);
- `construction/u2-brand-data/functional-design/functional-spec.md` (W1 to W4, rules R-01 to R-16);
- the skeleton's NFR5.1, NFR5.7, NFR5.9, NFR10.1 and NFR10.4. These still hold, and this Unit only extends them.

## Patterns

| Requirement | Pattern | Where |
|---|---|---|
| NFR5.7 safe YAML (inherited) | Unchanged: `parseDocument` with the core schema; any error or warning stops the load | `src/lib/brand/load.ts` |
| NFR6.1 no location | Every object is a `z.strictObject`, so a `location` key, or any key not in `entities.md`, is refused with its field path | `src/lib/brand/schema.ts` |
| NFR6.2 email never in plain form | **Schema:** `email` must match `^[^\s@()]+\(at\)[^\s@()]+\.[^\s@()]+$`. The loader then turns `(at)` into `@` in memory and checks it with `z.email()`. **Built pages:** `verifyHtml` gains a check that fails if a page holds the plain address, given in `VerifyContext.plainEmail` (worked out in memory, never stored). **Repo test:** a test reads `src/data/brand.yaml` as text and fails if it contains `@` followed by the email's domain. **Pages:** no page renders a `mailto:` link, and `verifyHtml` fails on one | `schema.ts`, `load.ts`, `scripts/verify-built.ts`, `tests/lib/brand-email.test.ts` |
| NFR6.3 photo metadata | **The walker (TS-4):** `findPhotoMetadata(bytes): string[]` is a pure function that walks the segments up to the first SOS and returns every refused segment (APP1 of any kind, APP13, COM). It also returns a reason for a bad header, a truncated file or an overlong segment. **The test:** it runs the walker on `profile.photo.src` from the real brand file, and on the fixtures in `tests/fixtures/photos/`. Those are clean progressive, EXIF and GPS, XMP, XMP extension, APP13, COM, and truncated. The fixtures are built in the test from small byte arrays, so no binary file with real metadata is ever committed | `src/lib/brand/photo-metadata.ts`, `tests/lib/photo-metadata.test.ts` |
| NFR2.1 alt text | `photo.alt` is a non-empty string in the schema. When `profile.photo` is absent, the build warns | `schema.ts`; the warning comes from `src/lib/brand/warnings.ts` |
| NFR7.1 drafts visible | `findDrafts(data)` returns field paths, and `brandWarnings(data, exported)` builds every warning line: photo missing, each draft, and each claim left off. The homepage frontmatter prints them with `console.warn` at build time. The launch check (U8) reuses `findDrafts` | `src/lib/brand/drafts.ts`, `warnings.ts`, `src/pages/index.astro` |
| NFR7.2 content rules | Manual: Oskari's content review and his manager's review of "At Smartly". A header comment in `brand.yaml` lists C-03, C-04 and C-05, so the rules sit next to the text | `src/data/brand.yaml` |
| NFR8.1 public facts only | The brand file holds no excerpt from a private repo. Chess Coach appears only as a project name, with its one-line description as a draft | `brand.yaml` |
| NFR11.1 format change | One change moves `brand.yaml`, the brand fixtures in `tests/fixtures/data/` and the tests to the new shape. A test asserts that the real file still holds the skeleton's name, a non-empty identity line and the Ownership claim with `stages-done` (rev 2: the identity line's exact text is no longer pinned, because it becomes a `TODO:` draft and then Oskari's rewrite) | `tests/lib/loaders.test.ts` |
| NFR10.5 coverage | Each new module (`schema.ts` rules, `drafts.ts`, `warnings.ts`, `photo-metadata.ts`, the new `match.ts`) gets unit tests for the happy path and at least two failure cases. The 80% lines threshold in `vitest.config.ts` stays | `tests/lib/` |
| NFR10.1, NFR10.4 (inherited) | Unchanged. Everything runs inside `bun run check`, locally and in GitHub Actions | `package.json`, `.github/workflows/check.yml` |
| NFR5.1, NFR5.9 (inherited) | No secret is added. The NFR5.9 search before going public now also confirms the plain email appears nowhere in git history, `aidlc/` included. The design brief under `docs/` holds the plain address and is Oskari's own file. That search lists it for his decision before the repo goes public | the skeleton's one-time console steps |

## Precise contracts (review fixes)

1. **Every page is checked (finding 1).** `verifyBuilt` reads every `.html` file under `dist/`, recursively. The checks for a script, an inline style and the plain email run on all of them. The h1 and receipt-link checks stay on `dist/index.html`. The other pages get their own h1 checks in U5.
2. **How the plain email is matched (finding 2).**
   - Before matching, each page is normalised: the existing entities are decoded, plus `&#64;`, `&#x40;` (any case) and `&commat;`, and the text is lower-cased.
   - The page fails if it contains the plain address, lower-cased.
   - It also fails on any `mailto:`, matched case-insensitively.
3. **The repo test (finding 3).**
   - `tests/lib/brand-email.test.ts` takes the domain from the stored value (the text after `(at)`).
   - It walks the file system (no git needed, so it runs the same in Actions, on Vercel and locally) under `src/`, `scripts/`, `tests/` and the repo-root config files, skipping `node_modules/`, `dist/`, `coverage/`, `.astro/` and `tests/.tmp/`. If a listed folder is missing, the test fails rather than passing on nothing.
   - It fails if any of them contains `@<domain>` as the same user name, case-insensitively.
   - `docs/` and `aidlc/` are Oskari's and the records'. The one-time NFR5.9 search covers them, not this test.
4. **Email errors (finding 4).** The loader runs the `(at)`-to-`@` validation itself. A failure names the field, as in `src/data/brand.yaml: profile.email: not a valid address once (at) is read as @`.
5. **Names and callers (finding 5).**
   - **The loader:** `loadBrandData()` returns `{ data: BrandData; displayEmail: string; plainEmail: string; drafts: string[] }`. `displayEmail` is the stored parenthesis form and goes to pages and generators. `plainEmail` lives in memory only and goes only to `verifyBuilt`.
   - **Changed callers:** `src/pages/index.astro`, `scripts/verify-built.ts` (`VerifyContext` gains `plainEmail`) and its tests, and `tests/lib/loaders.test.ts`.
6. **Signatures (finding 6).**
   - `matchClaims(claims, receipts)` returns `{ drawn: { claim; receipts: Receipt[] }[]; missing: { claimId; key }[]; summaryOnly: string[] }`.
   - `brandWarnings(data: BrandData, drafts: string[], missing: { claimId; key }[]): string[]` is the single signature, used in both documents.
7. **The photo walker (finding 7).**
   - It skips standalone markers (`FF01`, `FFD0`–`FFD7`) and fill bytes.
   - It fails when the file ends before SOS, so the clean fixture includes an SOS segment.
   - Every byte read is bounds-checked, which suits `noUncheckedIndexedAccess`.
   - **Known limit:** data appended after EOI is not inspected, and neither is metadata inside scan data. Neither is written by the cropping tool.
8. **The photo path (finding 8).** The schema checks only the form: `^src/assets/[A-Za-z0-9._/-]+\.jpe?g$`, with no `..`. The loader then checks that the resolved path stays inside `src/assets/` and that the file exists, and names the field on failure.
9. **Traceability (finding 9).** The targets below name the section of this file. NFR7.1 points here, at its pattern row. The skeleton's NFR10.2 (no client JS) is unchanged, and the plain-email checks extend the same built-page check.

## Failure handling

| Failure | Kind | Behaviour |
|---|---|---|
| YAML, schema, email or photo-path problem | fatal | The build stops, and the message names the file and the field path |
| Photo metadata found | fatal in the check | The test fails and names the segment kind |
| Plain email in a page or in `brand.yaml` | fatal in the check | The check fails and names the file |
| Photo absent, draft present, claim not yet counted | recoverable | One warning line each, and the build continues |
| No claim drawn at all | fatal in the check | `verify:built` still requires one receipt link (functional spec, review finding 4) |

## Revision 2 re-check (2026-12-17)

One test contract changes; the rest of U2's NFR design holds. Checked against U2's re-checked functional design and NFR requirements, Domain Design revision 2 and Units revision 2:
- The patterns, precise contracts and failure handling in this file and logical-components.md hold. Revision 2's two U2 changes are values in `brand.yaml`: the Applied AI link becomes `/guides#notes`, which R-09's internal-path rule already accepts, and `identityLine` becomes a `TODO:` draft, which the existing draft detection (TS-6, R-13) already reports.
- The data flow is unchanged. Brand data is read at build time and by the generators (U7 GitHub profile, U8 LinkedIn checklist, numbered U6 and U7 before revision 2). The new Writing content (U4) and the loop data (U3) don't flow through BrandData.
- **NFR11.1 test contract:** `tests/lib/loaders.test.ts` pins the exact identity-line string, which would fail once `identityLine` becomes a draft. The row above now asks only for a non-empty identity line, and U2's code step changes the test to match.
- **Where a draft identity line is stopped:** a draft builds with only a warning (drafts are recoverable). The gate that fails on any remaining draft, the identity line included, is the launch check (U9, numbered U8 in this file before revision 2).
- Unit numbers here predate revision 2; read them with the crosswalk in unit-of-work.md.
