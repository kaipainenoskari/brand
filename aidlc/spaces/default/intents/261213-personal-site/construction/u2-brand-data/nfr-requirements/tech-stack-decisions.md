# Tech stack decisions: u2-brand-data

Builds on: `construction/u2-brand-data/functional-design/functional-spec.md` (W1 to W4), `security-requirements.md` (this folder), and the skeleton's tech stack (Bun scripts, Node for Astro and Vitest, Zod 4 strict objects, `yaml` core schema, Vitest with V8 coverage).

No new runtime or dev dependency is added in this Unit.

## TS-4: Checking photo metadata

**Context.** NFR6.3 needs a test that fails when the photo carries EXIF, XMP, IPTC or GPS data.

**Decision.** Write a small function in `src/lib/brand/photo-metadata.ts` that walks the JPEG segment markers. The walk:

- starts at SOI (`FFD8`);
- skips `FF` fill bytes before a marker;
- reads each segment's two-byte length;
- stops at the first SOS (`FFDA`). Metadata segments come before the image data, and a progressive file's later scans hold none.

It refuses the file when it finds any of these, before SOS:

- any APP1 segment: EXIF (`Exif\0\0`), XMP (`http://ns.adobe.com/xap/1.0/`), the XMP extension (`http://ns.adobe.com/xmp/extension/`), or any other APP1;
- APP13 (IPTC/Photoshop);
- a COM comment segment.

A file that is not a JPEG fails, and so does a truncated file or a length that runs past the end. Each failure names the reason.

The fixtures are:

- one JPEG each with EXIF and GPS, XMP, XMP extension, APP13 and COM;
- a truncated file;
- a clean progressive JPEG.

A Vitest test runs the function on the committed photo and on every fixture.

The photo must be a JPEG. R-10 is narrowed to `.jpg` and `.jpeg` to match, so the build and the tests agree (review finding). The check is widened before any other format is allowed.

**Consequences.**
- Positive: no new dependency, the code is about 40 lines, and it is fully unit-testable.
- Negative: it understands JPEG only.
- Neutral: GPS data lives inside EXIF, so refusing EXIF also refuses GPS.

**Alternatives rejected.**
- `sharp().metadata()`: sharp is in `node_modules` only as Astro's optional dependency. Relying on it would add a hidden dependency, or a direct one for a single check.
- `exifr` or a similar library: a new dependency for something the 40-line walker does.

## TS-5: Email form

**Context.** Oskari asked for the parenthesis form so scrapers can't harvest the address (FR6.3, NFR6). The repo is public (NFR8), so the brand data file is as easy to scrape as any page.

**Decision.** `brand.yaml` stores only the parenthesis form, `oskari.kaipainen(at)hotmail.com`.

- The loader checks it by turning `(at)` back into `@` in memory and validating that address. The plain form is never written to disk.
- Pages and generators get the stored value.
- The built-page check and a repo test fail if the plain form appears in any built page or in `src/data/brand.yaml`.

This replaces Q2's "store the normal form" (review finding). It follows the intent behind Oskari's answer, and the recorded deviation explains it.

**Consequences.**
- Positive: the address is never in plain form anywhere in the public repo.
- Negative: a future mail-sending feature would have to convert the form back, and none is planned.

**Alternatives rejected.**
- Plain in the file, parenthesis on pages: this leaves the address scrapeable from the public repo.
- An HTML-entity-encoded address: scrapers decode entities, and FR6.3 names the parenthesis form.

## TS-6: Draft detection

**Context.** Q4 chose `TODO:` drafts for facts that Oskari still has to write. They must stay visible until launch (NFR7.1).

**Decision.** `findDrafts(data)` walks the checked data and returns the field path of every string that starts with `TODO:`. It is a pure function, with no change to the schema, so a draft value still has to pass its field's rules. The exception is URL fields, which accept a draft (R-15).

**Consequences.**
- Positive: there is one place to find drafts, used by both the build warning and the launch check (U8).
- Negative: a real value that happened to start with `TODO:` would be treated as a draft, which is acceptable.

**Alternatives rejected.**
- A separate `draft: true` flag on each entry: this needs more fields and is easy to forget.
- Empty values: these are rejected under Q4.
