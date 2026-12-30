# Functional spec: u2-brand-data

Builds on: `entities.md` and `rules.md` (this folder), `functional-design-questions.md` (Q1-Q6, all A), `inception/units-generation/unit-of-work.md` (U2), `inception/requirements-analysis/requirements.md` (FR1.1, FR1.2, FR3.1 rev 2 data side, FR3.2, FR4.2, FR6.1-FR6.4), `inception/domain-design/components.md` (BrandData) and `decisions.md` (ADR-001, ADR-006), and the skeleton's `construction/u1-skeleton/functional-design/functional-spec.md`.

## Purpose

BrandData becomes the one checked source of every fact about Oskari (FR1.1). Pages and the two generators read facts only through it (ADR-006), so a change made once reaches every output on the next build or run (FR1.2).

## What changes from the skeleton

| Area | Skeleton (U1) | After U2 |
|---|---|---|
| File shape | `name`, `identityLine`, `claims[{id, label, receiptKey}]` | `profile`, `claims`, `experience`, `education`, `projects` (`entities.md`) |
| Claim receipt | one `receiptKey`, required in the export | `receiptKeys[]`; empty means summary-only (Q1) |
| Missing receipt | build stops | the claim is left off with a warning (R-16) |
| Email, photo, drafts | none | `displayEmail`, optional photo with metadata check, `TODO:` warnings |

The homepage keeps showing the Ownership card with its stage count. Its label, identity line and name now come from `profile` and `claims`.

### How the skeleton code adapts (review finding 1)

- **Schema and loader** (`src/lib/brand/schema.ts`, `load.ts`): replaced with the `entities.md` shape. `loadBrandData` returns `{ data, displayEmail, drafts }`.
- **`matchClaims`** (`src/lib/receipts/match.ts`) no longer throws. For each claim it returns the claim, the receipts found for its keys (in key order), and the keys that are missing. A claim is **drawn** only when it has at least one key and all of them are in the export. A claim that is partly counted, or not counted at all, is **left off** with one warning per missing key (R-16). A summary-only claim (no keys) is **not drawn** until U5.
- **Card** (`ReceiptCard.astro`): shows one count per receipt, joined with " · " (as in the mockups' counts row). Its link stays the record link from the first receipt's `sourcePath`, at the build commit, as in the skeleton. U5 adds the claim's own "See the record" link. Today Ownership has one key, so the card reads "15 stages", as before.
- **Tests and fixtures**: the skeleton's brand fixtures and tests move to the new shape in the same change. Nothing keeps the old `receiptKey` field.
- **Zero cards drawn**: the built-page check still requires at least one receipt link, so losing the Ownership key fails the check (review finding 4). This is intended. A homepage with no proof at all should not go live, and this is the one case where R-16 leads to a failure rather than a warning.

## Workflows

### W1 Load (every build and generator run)

1. Read `src/data/brand.yaml`. On a read failure, stop and name the file.
2. Parse it with the safe YAML core schema. Any error or warning stops the run (R-01).
3. Check the data with the strict schema (R-02 to R-10, R-14, R-15). The first failure stops the run with every issue listed, each as file plus field path, for example `src/data/brand.yaml: experience.1.end: must not be before start`.
4. Return the checked data together with the derived values: `displayEmail`, `drafts` and `years` (`entities.md`).

### W2 Warnings (every build)

1. While `profile.photo` is absent, print `brand data: photo missing` (R-11).
2. Print one line per draft: `brand data: draft at claims.1.summary` (R-13).
3. When a claim's receipt keys are not all in the export, print `brand data: claim "trust" left off: receipt "review-findings" not in the export` and leave the card out (R-16).

The build never fails for a warning.

### W3 Photo check (test suite)

A test reads the committed photo's bytes and fails if any EXIF (APP1 `Exif`), XMP (APP1 `http://ns.adobe.com/xap/1.0/`), IPTC (APP13) or GPS block is present (R-12). The committed photo is the one Oskari supplied on 2026-12-15: cropped to the face, resized to 800 × 800 and re-encoded without metadata, at `src/assets/photo.jpg`.

### W4 Plain-email check (built-page check)

The built-page check (`scripts/verify-built.ts`) fails if any built page contains the address in its plain form, and a test fails if `src/data/brand.yaml` does (R-04, FR6.3). The file stores only `oskari.kaipainen(at)hotmail.com` (NFR TS-5).

- Pages show the address as text only, with no `mailto:` link, because such a link would carry the plain form.
- The GitHub and LinkedIn generators (U6, U7) take only `displayEmail`. Each of those Units adds a test that its output does not contain the plain form (review finding 6).

## Starting content

- **Facts the design brief states** are written as given:
  - name and identity line;
  - links to `github.com/kaipainenoskari` and the LinkedIn profile;
  - the four claims, with links from the wireframes table;
  - the experience organisations: Smartly, Bonwal Oy, the Aalto course assistant, and Software Project 3 as Scrum Master;
  - education: MSc and BSc;
  - projects: Chess Prep and lichess-move-db.
- **Facts the brief does not give** are written as `TODO:` drafts (Q4) and are never guessed:
  - dates;
  - role titles;
  - bios;
  - "At Smartly";
  - claim statements and summaries;
  - project one-liners;
  - project URLs whose repo is not yet known.
- **The LinkedIn URL** is not in any record, so `links.linkedin` starts as a `TODO:` draft for Oskari to fill in (review finding 2).
- **The photo** is set now: `src: src/assets/photo.jpg`, alt "Oskari Kaipainen, smiling, in a red collared sweater". The photo-missing warning therefore does not fire (review finding 5).
- **Claim links** follow the wireframes table (review finding 3). U5 builds these targets, and the launch check (U8) confirms each one resolves to a built page and fragment:

  | Claim | `link.text` | `link.href` |
  |---|---|---|
  | Ownership | See the record | `/work#timeline` |
  | Trust | See the record | `/work#findings` |
  | Applied AI | See the notes | `/guides#notes` (rev 2; was `/notes`) |
  | Scaling to team | See 'At Smartly' | `/about#at-smartly` |
- **Receipt keys:**
  - Ownership: `stages-done`, which is counted today. The receipts Unit adds `decisions` and `review-findings` when it counts them.
  - Trust: `review-findings`. This card stays off the homepage with a warning until that receipt exists (R-16).
  - Applied AI and Scaling to team: none, so they are summary-only.

## Errors

| Situation | Result |
|---|---|
| File missing or unreadable | build stops: `Cannot read brand data file src/data/brand.yaml` |
| YAML error or warning | build stops, listing each YAML problem |
| Schema failure | build stops, listing each issue as file plus field path |
| Photo listed but file missing | build stops, naming the path |
| Photo carries metadata | test suite fails, naming the file |
| Plain email in a built page | built-page check fails, naming the page |
| Photo absent, draft left, receipt not yet counted | warning; build continues |

## Out of scope here

- Drawing summary-only and missing states on the page, and the About, Work and Notes pages: the site pages Unit (U5).
- Counting `decisions`, `review-findings` and the rest: the receipts Unit (U3).
- Writing the final text: Oskari, before launch.

## Revision 2 re-check (2026-12-17)

One data change and one content note; the design otherwise holds. Checked against requirements revisions 2 to 5, Refined Mockups revision 5, Domain Design revision 2 and Units revision 2:
- **Applied AI claim link changes from `/notes` to `/guides#notes`.** Revision 2 puts guides and notes together under `/guides` (mockups L2, FR10.1 rev 2: the menu shows Guides, Work and About), so no `/notes` page exists. The link text stays "See the notes" (mockups line 228), and the fragment lands the reader on the Notes section of the Guides page; U5 gives that section's h2 the id `notes`. The other three links (`/work#timeline`, `/work#findings`, `/about#at-smartly`) match the revised Work and About mockups and stay. U2's code step changes `src/data/brand.yaml` to match. U9 (Unit 8 in this file's "launch check") confirms each target resolves.
- **Identity line becomes a `TODO:` draft.** FR3.1 rev 2 asks for a line naming agent graphs and loops in Oskari's words. The current text ("Applied-AI engineer who takes ownership and builds trust...") predates that, so U2's code step rewrites `identityLine` as a `TODO:` draft that keeps the old wording after the marker. The existing draft warning then fires on every build, and the launch check (U9) fails while it remains, so the old line can't ship silently. The schema doesn't change. Oskari writes the final line at content review, where FR3.1's pass is judged; the README (U7) reads the same field.
- **Out of scope here,** updated for revision 2: pages are U5, diagrams U6, receipts U3, the guides and notes themselves U4 (Writing, with its own content files, not brand data).
- Unit numbers here predate revision 2; read them with the crosswalk in unit-of-work.md.
