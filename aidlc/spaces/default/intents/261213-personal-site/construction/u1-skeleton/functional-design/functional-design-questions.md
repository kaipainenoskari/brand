# Functional Design questions: u1-skeleton

Builds on: `inception/units-generation/unit-of-work.md` (U1), `inception/requirements-analysis/requirements.md` (FR1.1, FR2.1, FR2.2, FR3.1, NFR5, NFR10), `inception/domain-design/components.md` and `decisions.md` (ADR-002 committed export with records digest, ADR-006 pages carry no data).

The walking skeleton is the thinnest version of the site that runs end to end: brand file → receipts command on one real record → committed export → homepage showing one receipt. Unit 3 later writes the full counting rule; this Unit needs only a first, honest version of it.

## Q1. [Trade] What the skeleton's one count counts
A. Stages marked done in this site's build record (`aidlc-state.md`, Stage Progress), so the number only grows as real work finishes (recommended)
B. All planned stages, done or not (25 today, including the 3 setup stages)
C. Planned stages without the 3 setup stages (22, the number drawn in the mockups)
X. Other (please specify)

[Answer]: A (recommended)

## Q2. [Trade] Brand data file format
A. YAML at `src/data/brand.yaml`: easy to read and edit by hand, clean diffs (recommended)
B. JSON at `src/data/brand.json`
C. A TypeScript file exporting an object
X. Other (please specify)

[Answer]: A (recommended)

## Q3. [Trade] When the brand file or the export is missing or invalid at build time
A. The build stops with a message naming the file and the field, so nothing wrong goes live (recommended for the skeleton; the softer "summary only" and "missing" receipt states come with Units 3 and 5)
B. The build carries on, hides the receipt and prints a warning
X. Other (please specify)

[Answer]: A (recommended)

## Q4. [Trade] Which version of the record file the count links to
A. The file at the commit the site is built from, so the link always shows the same file the count came from (recommended)
B. The file on `main`, always the newest version, even when it no longer matches the shown count
X. Other (please specify)

[Answer]: A (recommended)

## Q5. [Trade] Can anyone open the link
A. The repository `kaipainenoskari/brand` is public, or will be before the skeleton checkpoint, so the link opens for anyone (recommended; FR2.2 needs it at launch)
B. It stays private for now; the skeleton demo checks the link while signed in, and making it public waits for launch
X. Other (please specify)

[Answer]: A (recommended)
