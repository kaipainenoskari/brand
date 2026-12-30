# Units Generation: questions

Builds on: `inception/domain-design/components.md` (seven components) and `decisions.md` (ADR-001 to ADR-007), `inception/requirements-analysis/requirements.md`, `inception/refined-mockups/mockups.md` and `interaction-spec.md`. The team practice has the walking skeleton on: the first Unit reads the brand data file, runs the receipts step on one real record, and builds one page that shows one traced receipt.

## Q1. [Trade] How to cut the Units
A. A skeleton slice first, then one Unit per component: brand data, receipts, notes, site pages, GitHub profile, LinkedIn checklist, consistency check (8 Units). Each later Unit grows its part of the skeleton to the full requirements (recommended)
B. A skeleton slice first, then by feature across components: "homepage with receipts", "Work timeline", "notes", "About", "profiles", "check" (7 Units, each touching several components)
C. Few and coarse: skeleton, the whole site, the profile outputs and the check (4 Units)
D. Design proposes
X. Other (please specify)

[Answer]: A (recommended)

## Q2. [Trade] Building Units side by side
A. Units with no dependency between them may be built at the same time, each in its own copy of the project (recommended: brand data, receipts and notes are independent after the skeleton)
B. Strictly one Unit at a time
C. Decide later, in Delivery Planning
X. Other (please specify)

[Answer]: A (recommended)

## Q3. [Trade] Deployment model
A. One repository and one package: the static site deploys to the host; the receipts, GitHub, LinkedIn and consistency commands are scripts in the same package, run locally or in GitHub Actions (recommended)
B. Separate packages per command in one repository (a workspace)
C. Separate repositories for the site and the profile tooling
X. Other (please specify)

[Answer]: A (recommended)

## Q4. [Trade] What the skeleton slice contains
A. The project set up with strict TypeScript, Prettier, ESLint, Vitest and the single check command running in GitHub Actions; a minimal brand data file and loader; the receipts command counting one real record of this site into a committed export; a homepage that shows the identity line and that one receipt with a working record link; checked by a local build and preview (recommended)
B. As A, without GitHub Actions (added later)
C. As A, but the page reads the record directly with no export
X. Other (please specify)

[Answer]: A (recommended)

## Q5. [Trade] (rev 2) Where the diagrams and the live loop graph are built
Context: the instructional pivot adds the method overview, the agent graph, the loop chart and the live loop graph (FR3.5, FR4.3 to FR4.6), plus guides next to notes (ADR-009). Oskari deferred the graph's fine visual tuning to its build, with local previews.
A. A Unit of their own, "diagrams", after the site pages: its own design steps and review, and the place for that visual tuning. Later Units move up one number: GitHub profile becomes U7, LinkedIn U8, the consistency check U9 (recommended)
B. Inside the site pages Unit, which grows to extra large
C. Split further: the live loop graph alone in its own Unit, the static diagrams in the site pages
X. Other (please specify)

[Answer]: A (recommended)
