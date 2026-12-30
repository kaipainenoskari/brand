# Delivery Planning: questions

Builds on: `inception/units-generation/unit-of-work.md` and `unit-of-work-dependency.md` (8 Units, U1 the walking skeleton), `inception/practices-discovery/team-practices.md` (skeleton on; trunk on `main`, one squashed commit per piece), `ideation/scope-definition/scope-document.md` (order: risk first).

A Bolt is one build pass over a piece of the work that ends in something that runs and is checked. The walking skeleton, U1, the thinnest version that runs end to end, is always the first Bolt.

## Q1. [Trade] What to build after the skeleton
A. Risk first: receipts (U3) next, because the counting rule and the proof rules are the new and uncertain part, and the homepage's claims depend on them; then brand data and notes, the site pages, the profiles, and the check last (recommended; matches the scope's "risk first")
B. Value first: the site pages as early as possible, so there is something to look at, with receipts filled in later
C. Profiles first: the GitHub profile early, since it is seen today
D. Design proposes
X. Other (please specify)

[Answer]: A (recommended)

## Q2. [Trade] Formal scoring
A. No formal scoring: the risk-first order with a short reason per Bolt is enough for one person (recommended)
B. Score each Bolt with WSJF, Weighted Shortest Job First: value, urgency and risk reduction divided by size
X. Other (please specify)

[Answer]: A (recommended)

## Q3. [Trade] Bolt size
A. One Unit per Bolt, so each Bolt is one squashed commit on `main` named after it (recommended; matches the team practice)
B. Bundle small Units together (brand data with notes, LinkedIn with GitHub)
X. Other (please specify)

[Answer]: A (recommended)

## Q4. [Trade] One at a time or side by side during the build
A. One Unit at a time, each through its design steps and code before the next starts; simplest for one person reviewing (recommended)
B. Independent Units side by side, each in its own copy of the project, with the design steps done for several Units together first
X. Other (please specify)

[Answer]: A (recommended)

## Q5. [Trade] Things outside the build that can hold it up
A. These five, each named with the Bolt it blocks:
   - the GitHub token as a repository secret (U6);
   - the LinkedIn photo as a file (U5);
   - the four notes' text (needed before launch, not for any Bolt);
   - the "At Smartly" text and the real experience dates (U2's content);
   - the domain and the host account (Operation, not Construction).

   (recommended)
B. As A, plus anything you add
X. Other (please specify)

[Answer]: A (recommended)

## Q6. [Trade] What worries you most
A. That the receipt counts turn out wrong or misleading
B. Finding the time to write the four notes
C. That the design ends up looking like a template
D. The GitHub automation and its token
X. Other (please specify)

[Answer]: A

## Q7. [Trade] (rev 2) A second review after a failed check
Context: the site shows each step as a loop where a failed check goes back round and is checked again (FR4.6 rev 5). In the record so far, the two failed checks in U3 were fixed but never checked again, because AI-DLC allows one review per step unless Oskari asks for another. Each extra review is one more reviewer run.
A. From now on, every review that comes back NOT-READY gets a second review after the fixes, requested in Oskari's name under this standing answer; the loop ends only on a passing review (recommended)
B. Keep one review per step; the site shows those exits as "fixed, not checked again"
C. Second review only for Units U3 and U6, whose output the site shows most
X. Other (please specify)

[Answer]: A (recommended)
