# Requirements Analysis: Questions

These questions build on the intent statement (`ideation/intent-capture/intent-statement.md`), the scope document (`ideation/scope-definition/scope-document.md`), the team practices (`inception/practices-discovery/team-practices.md`) and the design brief. Most requirements follow straight from those. The questions below cover only facts about your world, and choices that were handed to this stage.

Put the option letter after `[Answer]:`. Where a question says several are allowed, give more than one letter.

## Q1. [Product] Will the brand repo be public? Receipts link a reader to their record, so this decides where "See the record" can point.

A. Public: receipts link to the record files on GitHub
B. Private: the site publishes its own readable copy of each record it cites
C. Public, but only after launch; until then the site's own copy
D. Not decided
X. Other (please specify)

[Answer]: A

## Q2. [Quality] What happens when a number on the site cannot be traced to its record? (carried over from Practices Discovery)

A. The build fails
B. The build warns, and the pre-launch consistency check catches it
C. Checked by hand only
D. Not decided
X. Other (please specify)

[Answer]: B

## Q3. [Product] What goes on the consistency check's short list? (several allowed; this is the risk accepted earlier)

A. The identity line and current role match on the site, GitHub and LinkedIn
B. Experience and education entries match on all three
C. Every claim on all three links to its proof
D. Links between the three work both ways
X. Other (please specify)

[Answer]: X. Figure it out: the lead proposes the list (it uses A, B, C and D)

## Q4. [Integration] How should the GitHub profile update?

A. README and profile fields (name, bio, website) update automatically on every push to `main` that changes brand data
B. README automatic; profile fields set by hand from the checklist
C. Both, but only when I trigger it
D. Not decided
X. Other (please specify)

[Answer]: C

## Q5. [Quality] How fast must pages load?

A. Fast on a mid-range phone: each page scores at least 90 for performance in Lighthouse's mobile test
B. A looser target, for example 75
C. No measured target
D. Not decided
X. Other (please specify)

[Answer]: A

## Q6. [Product] Which email address goes on the site?

A. A new address made for public use
B. My existing personal address
C. My existing work-free address, already used for recruiters
D. Not decided
X. Other (please specify)

[Answer]: X. oskari.kaipainen(at)hotmail.com, shown with the at sign in parentheses so scrapers cannot pick it up easily

## Q7. [Product] Which topics should the 2-3 launch notes cover? (several allowed; pick up to three)

A. Thesis findings on code review with AI (public parts only)
B. Raising agent output quality with static lint rules
C. Agent workflows I tried, and what failed
D. How this site was built with AI-DLC
X. Other (please specify)

[Answer]: A, B, C, D (all four)

## Q8. [Product] Should the site show a photo of you?

A. Yes, on the About page
B. Yes, on the homepage
C. No photo
D. Not decided
X. Other (please specify)

[Answer]: X. Yes, the same photo as on LinkedIn

## Added on 2026-12-16: the site becomes instructional

Oskari, during Construction (message 7a99a79b): "let's pivot a bit. This should be a brand website, but I want it to be an instructional one. I want it to be like: how I build with graphs, loops, etc. This all then ties into how I built the website"

## Q9. [Product] Where should the change be made?

A. Reopen Requirements Analysis now, keeping all files; revise requirements, mockups and Units, then return
B. Build the receipts first, then reopen Requirements
C. Do not reopen; add a new requirement and change only the notes and site pages Units
X. Other (please specify)

[Answer]: A (recommended)

## Q10. [Product] What does the site teach?

A. Oskari's method in general (graphs and loops), with this site's own build as the worked example on every page, using real numbers and links
B. Only a case study of how this site was built
C. General guides plus a separate case-study section
X. Other (please specify)

[Answer]: A (recommended)

## Q11. [Product] How much of the brand stays?

A. A short profile and About stay; the homepage leads with the method and its proof; the four claims stay as supporting evidence
B. Drop the claims and CV parts; purely instructional
C. Brand and guides weighted equally
X. Other (please specify)

[Answer]: A (recommended)

## Q12. [Product] What does "graphs" mean here?

A. Both: diagrams of the work as a graph of stages and Units from the record, and charts of the loop data over time
B. Only the data charts
C. Only the stage and Unit diagrams
X. Other (please specify)

[Answer]: X. A graph is an orchestrator agent controlling several subagents, with shared saved context. Oskari wants to show he is up to date with it, and wants it linked nicely to how this site was built (message f7819942)
