# Functional Design questions: u2-brand-data

Builds on: `inception/units-generation/unit-of-work.md` (U2), `inception/requirements-analysis/requirements.md` (FR1.1, FR1.2, FR3.2, FR4.2, FR6.1-FR6.4, C-03 to C-05), `inception/domain-design/components.md` (BrandData: Profile, ExperienceEntry, EducationEntry, ProjectMention, Claim) and `decisions.md` (ADR-001 claims live in brand data, ADR-006 pages carry no data), `ideation/rough-mockups/wireframes.md` ("What backs each homepage claim at launch").

The skeleton's `src/data/brand.yaml` holds a name, the identity line and one claim. This Unit grows it into the full, checked source of every fact: profile, experience, education, project mentions and the four claims.

## Q1. [Trade] How a claim names its receipt
A. Each claim lists the counted receipt keys it shows (Ownership: stages, decisions, review findings; Trust: review findings). Applied AI and Scaling to team list none, so they are summary-only by design. Every claim has its own summary and an internal link ("See the record" target) (recommended)
B. Every claim has exactly one receipt key, and the receipts step decides whether that key has counts
C. Claims carry no keys; the page decides what to show
X. Other (please specify)

[Answer]: A (recommended)

## Q2. [Trade] How the email is stored
A. Stored once in the normal form, checked as a valid address, and handed to pages and the generators only as the parenthesis form `oskari.kaipainen(at)hotmail.com`. A test fails if any built page contains the plain form (recommended)
B. Stored only in the parenthesis form
X. Other (please specify)

[Answer]: A (recommended)

## Q3. [Trade] The photo, which you have not supplied yet
A. The photo reference and its alt text are optional fields until you add the photo. The build warns while the photo is missing. Once it is there, a test fails if the file still carries EXIF, GPS or XMP metadata (recommended)
B. Required now, with a placeholder image until you supply the real one
C. Required now; the build fails until the photo is added
X. Other (please specify)

[Answer]: A (recommended)

## Q4. [Trade] Text you still have to write (bios, "At Smartly", claim summaries, Smartly dates)
A. I draft it from the design brief and the mockups, and mark each draft value with `TODO:` at its start. The build warns on every `TODO:`, and the launch check (U8) fails on any that is left (recommended)
B. Leave those fields empty; the schema allows empty until launch
C. You write it all before this Unit is built
X. Other (please specify)

[Answer]: A (recommended)

## Q5. [Trade] Date format for experience and education
A. `YYYY-MM` for start and end; an empty end means "now". The site shows years only, as in the mockups (recommended)
B. Years only (`YYYY`)
C. Full dates (`YYYY-MM-DD`)
X. Other (please specify)

[Answer]: A (recommended)

## Q6. [Trade] Display order of claims, experience and projects
A. The order in the file is the order on the page. Claims must be exactly the four, in the order Ownership, Trust, Applied AI, Scaling to team, and the loader refuses any other set (recommended)
B. An explicit `order` number on each entry
C. Experience sorted by date automatically; claims in file order
X. Other (please specify)

[Answer]: A (recommended)
