# Functional design questions: u4-writing (guides and notes)

Builds on: `inception/units-generation/unit-of-work.md` (U4, revision 2), `inception/requirements-analysis/requirements.md` (FR3.3, FR5.1 to FR5.4, NFR13), `inception/domain-design/components.md` (Writing, ADR-009).

Settled upstream, not asked again: guides and notes are content files in the repo; a missing title or date stops the build; missing sources gives a warning; newest first; the latest three on the homepage; guides list first on the Guides page; U5 draws the pages and owns the "worked step is approved" build check; U9 runs the word-list check.

## Q1. File format for guides and notes

Each guide's "In this build" section shows live numbers from the receipts export, so something has to put export numbers into the guide.

A. Plain Markdown for both. A guide names its worked step and its Work anchor in its front matter, and U5's guide layout draws the numbers from the export. The guide's own "In this build" prose stays plain text with no numbers typed in. No new dependency. (recommended)
B. MDX for guides (components inside the text), Markdown for notes. More freedom, but adds the `@astrojs/mdx` dependency, and a number typed by hand into the prose is easier to slip past the proof check.
C. MDX for both.
X. Other (please specify)

[Answer]: A (recommended)

## Q2. How the "In this build" part is found

A. The guide body must have exactly one `## In this build` heading. Everything before it is the general part (checked against the word list), and everything after it is "In this build". A missing or doubled heading stops the build, naming the file. (recommended)
B. Two separate fields in the front matter, `general` and `inThisBuild`, each holding Markdown.
X. Other (please specify)

[Answer]: A (recommended)

## Q3. Unwritten content before launch

You write the prose of the two guides and three notes. Until then, the files exist with placeholder text.

A. A `draft: true` front-matter flag. Drafts are built and listed, and the build prints one `writing: draft at <file>` warning each, as the brand data does with its `TODO:` lines. The U9 launch check fails on any draft. (recommended)
B. Drafts are built but hidden from every list and the homepage until the flag is removed.
C. No flag. Placeholder text is caught only by your own review.
X. Other (please specify)

[Answer]: A (recommended)

## Q4. The AI-DLC word list for the general part

FR5.4 says a guide's general part uses no AI-DLC term, and a word-list check confirms it.

A. U4 owns the list as a data file (`src/data/aidlc-terms.yaml`, for example "Bolt", "Unit of work", "Inception", "Construction phase", "AI-DLC") and the function that splits a guide into its parts. U9 runs the check at launch, and the build prints a warning for each term it finds, so you see it early. (recommended)
B. The same, but the build stops on a term instead of warning.
C. The list lives in U9 only; the build doesn't look.
X. Other (please specify)

[Answer]: A (recommended)

## Q5. Sort order when two pieces share a date

A. Newest date first; on the same date, guides before notes, then title A to Z. The order is then the same on every build. (recommended)
B. Newest date first; on the same date, file name A to Z.
X. Other (please specify)

[Answer]: A (recommended)

## Q6. What a guide names about its worked example

A. The Loops guide names its worked step with a `workedStep` key, written as the export's step key (for example `inception/units-generation#1`; the export keys end in `#<n>`, corrected at review). The Agent graphs guide names none. U4 checks only that the key has the right shape. U5 checks that the step exists in the export and has a recorded approval, and stops the build if not. (recommended)
B. Both guides name a worked step.
C. No key. U5 picks the most recent approved step on its own.
X. Other (please specify)

[Answer]: A (recommended)
