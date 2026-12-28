# Code generation plan: u2-brand-data (brand data)

## Summary

- Builds: the full brand data (profile, four claims, experience, education, projects) with its strict schema and loader, the parenthesis-only email, draft detection and build warnings, the JPEG metadata check, the multi-key claim matcher, and plain-email checks over every built page and the repo
- Touches: `src/lib/brand/`, `src/lib/receipts/match.ts`, `src/components/ReceiptCard.astro`, `src/pages/index.astro`, `src/data/brand.yaml`, `scripts/verify-built.ts`, `tests/`; `src/assets/photo.jpg` is already in place (cropped, metadata removed)
- Tests: about 45 new or changed Vitest tests in 7 files: schema rules, loader, drafts and warnings, photo metadata, matcher, built-page check, and the repo email test

Builds on:
- `construction/u2-brand-data/functional-design/` (`entities.md`, `rules.md` R-01 to R-16, `functional-spec.md` W1 to W4 and "How the skeleton code adapts");
- `construction/u2-brand-data/nfr-requirements/` (NFR2.1, NFR6.1 to NFR6.3, NFR7.1, NFR8.1, NFR10.5, NFR11.1; TS-4 to TS-6);
- `construction/u2-brand-data/nfr-design/` (`security-design.md` patterns and precise contracts, `logical-components.md`);
- `construction/u2-brand-data/infrastructure-design/cicd-pipeline.md`;
- `inception/units-generation/unit-of-work.md` (U2);
- `inception/requirements-analysis/requirements.md`;
- the existing skeleton code.

Methodology (Testing Contract): **test-after**. Each layer is implemented, then its tests are written and run before the next layer. The runner from U1 is already in place. No user stories exist; steps trace to FR, NFR and the design.

## Existing files

These skeleton files are changed in place, as the functional spec's adaptation section says: `src/lib/brand/schema.ts`, `load.ts`, `src/lib/receipts/match.ts`, `src/components/ReceiptCard.astro`, `src/pages/index.astro`, `scripts/verify-built.ts`, `src/data/brand.yaml`, `tests/lib/schemas.test.ts`, `tests/lib/loaders.test.ts`, `tests/verify-built.test.ts`, and the brand fixtures in `tests/fixtures/data/`.

- No config file changes.
- No new dependency.
- The 80% line threshold stays.
- `.gitignore`, `docs/` and `aidlc/` are not touched.

## Steps

### Brand schema

- [ ] **Step 1: Schema** (`entities.md`; R-02 to R-10, R-14, R-15; NFR6.1)
  - `src/lib/brand/schema.ts` replaces the skeleton shape. It defines `z.strictObject`s for BrandData, Profile, Photo, Links, Claim, ClaimLink, ExperienceEntry, EducationEntry and ProjectMention.
  - **`email`** must match `^[^\s@()]+\(at\)[^\s@()]+\.[^\s@()]+$`, so a plain `@` is refused.
  - **Dates and ids:**
    - `start` and `end` are `YYYY-MM` with a month from 01 to 12, and `end` is not before `start`. This is checked in a `superRefine` that names the entry id.
    - Ids are kebab-case and unique within their list.
  - **Claims:**
    - The claim ids are exactly the four, in the fixed order, and a mismatch names the expected and found order.
    - Receipt keys are kebab-case and unique within a claim.
    - `link.href` starts with `/` and has no scheme and no `..`.
  - **Text and links:**
    - `shortBio` is at most 160 characters.
    - The `links` URLs are `https://`, with GitHub on `github.com` and LinkedIn on `www.linkedin.com`. Each also accepts a `TODO:` draft, and so does `projects[].url`.
  - **Photo:** `src` matches `^src/assets/[A-Za-z0-9._/-]+\.jpe?g$` with no `..`, and `alt` is non-empty.
  - **Types:** export `BrandData`, `Claim` and the entry types.
- [ ] **Step 2: Schema tests** (`tests/lib/schemas.test.ts`, brand part rewritten; brand fixtures moved to the new shape)
  - **Valid:**
    - a valid full fixture passes.
  - **Refused:**
    - an unknown key, and a `location` key in particular;
    - a plain-`@` email;
    - an end date before the start;
    - month `13`;
    - a duplicate experience id;
    - a wrong claim order;
    - a fifth claim;
    - an off-site `link.href`;
    - `..` in the photo path;
    - a `.png` photo;
    - a short bio of 161 characters;
    - a non-`https` URL.
  - **Accepted:**
    - a `TODO:` value in `links.linkedin`;
    - empty `receiptKeys`.
  - Every refusal names its field path.

### Loader, drafts and warnings

- [ ] **Step 3: Loader and draft finder** (W1; R-01, R-04, R-10, R-13; TS-5, TS-6)
  - `src/lib/brand/load.ts`:
    - It keeps the safe-YAML handling.
    - **Email:** after the schema check, it turns `(at)` into `@` and validates the address with `z.email()`, failing with `src/data/brand.yaml: profile.email: not a valid address once (at) is read as @`.
    - **Photo:** it resolves `profile.photo.src`, refuses a path that leaves `src/assets/` or does not exist, and names `profile.photo.src`.
    - It returns `{ data, displayEmail, plainEmail, drafts }`.
  - `src/lib/brand/drafts.ts`: `findDrafts(value, path?)` walks objects and arrays and returns paths such as `claims.1.summary` for every string starting `TODO:`.
- [ ] **Step 4: Loader and draft tests** (`tests/lib/loaders.test.ts`, `tests/lib/drafts.test.ts`)
  - **The real file:**
    - it loads;
    - it keeps the skeleton's name, identity line and the Ownership claim with `stages-done` (NFR11.1);
    - it has `displayEmail` equal to `oskari.kaipainen(at)hotmail.com`.
  - **Refusals in the loader:**
    - a bad email after conversion;
    - a photo path to a missing file;
    - the YAML error and warning paths, carried over from the skeleton.
  - **Draft finder:**
    - it finds nested and array paths;
    - it ignores strings with `TODO:` in the middle;
    - it returns an empty list when there are no drafts.
- [ ] **Step 5: Claim matcher and warnings** (R-16, W2; NFR design contract 6)
  - `src/lib/receipts/match.ts` returns `{ drawn: { claim, receipts }[], missing: { claimId, key }[], summaryOnly: string[] }` and never throws.
  - `src/lib/brand/warnings.ts` provides `brandWarnings(data, drafts, missing)`. It returns lines prefixed `brand data:`:
    - photo missing;
    - one line per draft;
    - one line per left-off claim and key.
- [ ] **Step 6: Matcher and warnings tests** (`tests/lib/match.test.ts`, `tests/lib/warnings.test.ts`)
  - **Matcher:**
    - all keys present → drawn, with receipts in key order;
    - one key missing → left off and listed;
    - no keys → summary-only;
    - an empty export → nothing drawn.
  - **Warnings:**
    - no warnings for complete data;
    - the photo-missing line;
    - the draft lines;
    - the left-off lines, all with the prefix.

### Photo metadata

- [ ] **Step 7: JPEG metadata walker** (TS-4, NFR design contract 7)
  - `src/lib/brand/photo-metadata.ts`: `findPhotoMetadata(bytes: Uint8Array): string[]`.
  - **The walk:**
    - SOI check;
    - skips fill bytes and standalone markers (`FF01`, `FFD0` to `FFD7`);
    - bounds-checked two-byte lengths;
    - stops at SOS.
  - **It reports:**
    - any APP1, naming EXIF, XMP, XMP extension or other;
    - APP13;
    - COM;
    - not a JPEG;
    - a truncated file or overlong segment;
    - end of file before SOS.
- [ ] **Step 8: Photo metadata tests** (`tests/lib/photo-metadata.test.ts`)
  - The fixtures are built in the test from byte arrays:
    - a clean progressive file with SOF2 and SOS;
    - EXIF with a GPS IFD tag;
    - XMP;
    - XMP extension;
    - APP13;
    - COM;
    - truncated;
    - not a JPEG;
    - fill bytes before a marker.
  - The real `profile.photo.src` from `brand.yaml` reports nothing (NFR6.3).

### Content and pages

- [ ] **Step 9: Brand content** (functional-spec "Starting content")
  - `src/data/brand.yaml` in the new shape, with a header comment listing C-03, C-04 and C-05. It holds:
    - the profile, with `handle: kaipainenoskari`;
    - the name and identity line, as they are now;
    - `email: oskari.kaipainen(at)hotmail.com`;
    - the photo `src/assets/photo.jpg`, with alt "Oskari Kaipainen, smiling, in a red collared sweater";
    - the links, with GitHub `https://github.com/kaipainenoskari`, LinkedIn as a `TODO:` draft, and `site` as a `TODO:` draft;
    - the four claims, with the labels, hrefs and link texts from the functional spec. Ownership has `[stages-done]`, Trust has `[review-findings]`, and the other two have no keys;
    - the experience entries Smartly, Bonwal Oy, Aalto course assistant, and Software Project 3 (Scrum Master, no client detail);
    - the education entries MSc and BSc;
    - the projects Chess Prep and lichess-move-db.
  - Every fact not in the design brief is a `TODO:` draft and is never guessed:
    - dates;
    - role titles not stated;
    - bios and "At Smartly";
    - statements and summaries;
    - one-liners;
    - the institution, if not stated;
    - unknown URLs.
  - A date draft cannot pass the `YYYY-MM` rule, so unknown dates use the placeholder `1900-01` and the entry's `summary` starts with `TODO: dates`. This is flagged in the code summary for Oskari to fill in before launch.
- [ ] **Step 10: Card and homepage** (functional-spec adaptation; ADR-006)
  - `ReceiptCard.astro` takes `label`, `receipts: { count, unit }[]` and `href`. It shows the counts joined with " · " in one link, keeping `data-testid="receipt-link"`, with an aria-label of the same text plus ", source record". The skeleton's "15 stages, source record" is unchanged for one key.
  - `index.astro`:
    - uses `loadBrandData()` and `matchClaims`;
    - prints each `brandWarnings(...)` line with `console.warn`;
    - draws only the drawn claims;
    - takes the title and description from `profile`.

### Built-page and repo checks

- [ ] **Step 11: Built-page check over every page** (W4; NFR design contracts 1 and 2)
  - `scripts/verify-built.ts`:
    - It reads every `dist/**/*.html`.
    - **On every page:** the script, inline-style, plain-email and `mailto:` checks run. Each page is normalised first: entities are decoded, including `&#64;`, `&#x40;` and `&commat;`, and the text is lower-cased.
    - **On `index.html` only:** the h1 and receipt-link checks stay.
    - `VerifyContext` gains `plainEmail`, supplied from the loader.
  - Update `tests/verify-built.test.ts`:
    - the plain email fails;
    - an `&#64;`-encoded email fails;
    - an upper-case email fails;
    - `mailto:` fails;
    - the parenthesis form passes;
    - a second page with a script fails.
- [ ] **Step 12: Repo email test** (NFR design contract 3)
  - `tests/lib/brand-email.test.ts` walks `src/`, `scripts/`, `tests/` and the root config files, skipping `node_modules/`, `dist/`, `coverage/`, `.astro/` and `tests/.tmp/`. It fails if a folder is missing.
  - It searches, case-insensitively, for `<user>@<domain>`, taken from the stored value, and fails naming each file.
  - The test builds that search string at run time, so the test file itself never holds the plain address.

### Finish

- [ ] **Step 13: Full check.** Run `bun run receipts`, then `bun run check`. Everything passes with line coverage of at least 80%. The build log shows the `brand data:` warnings (drafts, Trust left off) and no failure.
- [ ] **Step 14: Records.** The conductor writes `code-summary.md`, `source-manifest.json` and `traceability.json`.

### Revision 2 re-check (2026-12-17)

These steps apply the U2 design re-checks after the instructional pivot. Steps 1 to 14 are already built and stay as they are.

- [x] **Step 15: Applied AI claim link.** In `src/data/brand.yaml`, change the Applied AI claim's `link.href` from `/notes` to `/guides#notes`. The text stays "See the notes" (functional-spec re-check; R-09 already accepts it).
- [x] **Step 16: Identity line as a draft.** In `src/data/brand.yaml`, make `identityLine` a `TODO:` draft that keeps the old wording after the marker, so the draft warning fires until Oskari rewrites it for FR3.1 rev 2 (functional-spec re-check; NFR7.1).
- [x] **Step 17: Loader test.** In `tests/lib/loaders.test.ts`, stop pinning the exact identity-line text. Assert the name, a non-empty identity line and the Ownership claim with `stages-done` (NFR design re-check, NFR11.1). Update any other test or fixture that pins the old identity line or the `/notes` link.
- [x] **Step 18: Full check.** Run `bun run check`. Everything passes with line coverage of at least 80%, and the build log shows a draft warning for the identity line.

## Testing Contract

```json
{
  "version": 1,
  "methodology": "test-after",
  "source": "team",
  "ordering": "For each testable layer, we implement it first, then write and run that layer's tests before moving to the next layer.",
  "scope": "classic",
  "test_strategy": "standard",
  "project_type": "greenfield",
  "applicable_notes": [
    {
      "layer": "org",
      "text": "We treat tests as a first-class deliverable in every Bolt. The specific\nmethodology (TDD, BDD, ATDD, or classic test-after) is affirmed at\npractices-discovery and recorded in `team.md` under this heading with explicit\n`Methodology` and `Ordering` fields; Code Generation resolves those fields\nindependently from coverage, tooling, and scope notes.\n\nWhen no posture has been affirmed, our default per scope is:\n- **Methodology**: test-after\n- **Ordering**: implement each applicable testable layer, then write and run\n  that layer's tests.\n- `mvp`, `enterprise`, `feature`, `infra` add an 80% line-coverage\n  floor and CI execution before merge.\n- `bugfix`, `security-patch` add a targeted regression for the specific\n  bug/vulnerability and require the existing suite to remain green.\n- `express` uses the Minimal strategy: requirement-driven unit tests (one per\n  requirement, with a happy-path floor per component); existing tests remain\n  green.\n- `poc`, `refactor`, `workshop`, `classic` add no extra new-test floor and require the\n  existing suite to remain green.\n\nThe active `Test Strategy` still applies in every scope and determines test\nvolume/types. Scope floors are additive; they never reduce or replace the\nselected strategy.\n\nBuild and Test verifies defined coverage floors and affirmed quality targets;\nthey may not be weakened to make a step pass.\n\nAffirm a stricter posture in `team.md` if the team commits to one."
    },
    {
      "layer": "team",
      "text": "We treat tests as part of every Bolt, not a later phase.\n\n- **Methodology**: test-after\n- **Methodology evidence**: Affirmed for this site in this interview (Q3, answer A): tests are written after each part is built and run straight away, which suits a site whose content and design will still change.\n- **Ordering**: For each testable layer, we implement it first, then write and run that layer's tests before moving to the next layer.\n- Coverage: at least 80% line coverage on new TypeScript code (data loading, the receipts step, the GitHub and LinkedIn generators). Content files and page markup are covered by the build and the smoke check instead. Build and Test checks the floor and may not lower it to make a step pass.\n- Test volume and types follow the workflow's `Standard` test strategy.\n- One command runs type check, lint, tests and the site build. It must pass on Oskari's computer before work lands on `main`, and the same command runs in GitHub Actions on every push.\n- Tooling: Vitest with its built-in coverage. How pages are smoke-checked is decided in Build and Test."
    }
  ],
  "obligations": {
    "strategy": "standard",
    "strategy_volume": [
      "Five to eight tests per component.",
      "Unit tests plus integration tests for key boundaries.",
      "Add E2E, performance, or security tests when requirements demand them."
    ],
    "scope_floor": [
      "Keep the existing test suite green.",
      "This scope adds no extra new-test floor beyond the selected test strategy."
    ],
    "combination_rule": "Apply every selected-strategy obligation and every scope-floor obligation; neither replaces the other, and a targeted scope regression may add the narrowest necessary test type beyond the strategy default."
  },
  "plan_profile": {
    "methodology": "test-after",
    "runner_step": "Bootstrap the minimal test runner/configuration and record the exact unit-scoped command.",
    "runner_ready_before_first_test": true,
    "testable_layers": [
      "Data model / database behavior",
      "Repository / data access",
      "Business logic",
      "API / endpoint",
      "Frontend behavior"
    ],
    "steps": [
      "Project structure and production configuration skeleton.",
      "Bootstrap the minimal test runner/configuration and record the exact unit-scoped command.",
      "Data model / database behavior - implement.",
      "Data model / database behavior - write and run its tests after implementation.",
      "Repository / data access - implement.",
      "Repository / data access - write and run its tests after implementation.",
      "Business logic - implement.",
      "Business logic - write and run its tests after implementation.",
      "API / endpoint - implement.",
      "API / endpoint - write and run its tests after implementation.",
      "Frontend behavior - implement.",
      "Frontend behavior - write and run its tests after implementation.",
      "Environment/build configuration.",
      "Documentation and traceability."
    ]
  },
  "input_sha256": "sha256:abdccd74b3176d8bc79cd530d119b6ff3c48918aea15f051249ca181164721ab",
  "contract_sha256": "sha256:993aa604164b87fd146a38ade5d8fdb08c031e86eb96c885d61f9ec04da42511"
}
```
