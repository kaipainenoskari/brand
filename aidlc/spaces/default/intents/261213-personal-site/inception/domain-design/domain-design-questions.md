# Domain Design: questions

Builds on: `inception/requirements-analysis/requirements.md` (FR and NFR IDs), `inception/refined-mockups/mockups.md`, `inception/practices-discovery/team-practices.md`.

The building blocks proposed so far:
- Brand data: loads and checks the one brand file.
- Receipts: turns build records into counts.
- Notes: the notes and their sources.
- Site pages.
- GitHub profile generator.
- LinkedIn checklist generator.
- Consistency check.

The questions settle the boundaries that have more than one sensible answer.

## Q1. [Trade] Where the four homepage claims live
A. In the brand data file: claim wording plus which receipt backs it. The site and the GitHub README both read them from there, so they cannot drift apart (recommended)
B. In the receipts step, next to the counts
C. In the homepage page itself, with the GitHub generator copying them
D. Design proposes
X. Other (please specify)

[Answer]: A (recommended)

## Q2. [Trade] How receipts reach the site
A. The build reads the AI-DLC record files directly every time and counts them then
B. A receipts command reads the records and writes a committed export file; the build and the GitHub generator read only that export. The consistency check fails if the export is older than the records. This matches the team practice that committed receipts exports stay readable, and the later Chess Coach case study, whose records are private, can only ever come in as a reviewed export (recommended)
C. Both: the build counts directly, and also writes an export for reference
D. Design proposes
X. Other (please specify)

[Answer]: B (recommended)

## Q3. [Trade] How the consistency check sees build warnings (open requirements point R-08)
A. The build writes its warnings to a file; the check reads that file
B. The check runs the same receipts and claims checks itself, so it never relies on a saved build log (recommended)
C. Warnings fail the check only in GitHub Actions, where the build log is kept
D. Design proposes
X. Other (please specify)

[Answer]: B (recommended)

## Q4. [Trade] Notes as their own building block
A. Notes are their own block: content files that are checked (title, date, sources required) and read by the site and by the GitHub README's latest notes (recommended)
B. Notes are part of the site pages; the GitHub generator reads the page output
C. Design proposes
X. Other (please specify)

[Answer]: A (recommended)

## Q5. [Trade] GitHub and LinkedIn outputs
A. Two separate blocks: they run at different times (GitHub only when you trigger it; LinkedIn on every build), fail differently, and only GitHub needs a token (recommended)
B. One "profile outputs" block that writes both
C. Design proposes
X. Other (please specify)

[Answer]: A (recommended)
