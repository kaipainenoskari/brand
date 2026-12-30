# Intent Backlog

Builds on: `ideation/intent-capture/intent-statement.md`, `ideation/feasibility/feasibility-assessment.md` and `ideation/feasibility/constraint-register.md`. Scope and order: `scope-document.md`. Prioritized with MoSCoW, ordered risk first (Q3).

| # | Item (proto-Unit) | MoSCoW | Why this order | Depends on |
|---|---|---|---|---|
| 1 | Brand data: the one source of facts about Oskari (name, role, experience, education, links, bios) | Must | Everything else reads from it | none |
| 2 | Receipts from this site's own build record, reduced to what is safe to publish | Must | Highest risk: it is the core idea and must honor C-06 (traceable numbers) | 1 |
| 3 | Homepage: identity line plus proof | Must | First thing a reader sees; needs receipts | 1, 2 |
| 4 | "How this site was built" | Must | The receipts told as a story | 2 |
| 5 | Smartly section | Must | Content-risk item (C-04) | 1 |
| 6 | 2-3 notes on applied AI | Must | Content-risk items (C-01, C-02) | none |
| 7 | Experience and education, including Software Project 3 and the chess mentions | Must | Lower risk; carried over facts | 1 |
| 8 | GitHub profile, fed from brand data | Must | Part of launch (Q1) | 1 |
| 9 | LinkedIn paste checklist, fed from brand data | Must | Part of launch (Q1) | 1 |
| 10 | Pre-launch consistency check, against a short list (defines RAID R-05) | Must | Gate before launch | 3-9 |
| 11 | Chess Coach case study with its receipts | Should | Soon after launch (Q7) | 2 |
| 12 | "Ask my agent" | Won't (this version) | Planned for version 1.1 | 1, 6 |

## Value stream

Oskari edits **brand data** once → it feeds **the site, the GitHub profile and the LinkedIn checklist** → the **consistency check** confirms all three tell the same story → a **hiring reader** sees the identity line, follows a claim to its **receipt**, and comes away thinking "close, and worth a conversation".

## Launch dependencies (from feasibility)

Register the domain (D-01) and set up hosting (D-02) before launch. Neither blocks building.
