# External dependency map

Builds on: `bolt-plan.md`, answer Q5 A in `delivery-planning-questions.md`, `ideation/feasibility/raid-log.md` (D-01 domain, D-02 hosting, D-03 GitHub profile repository).

A **Bolt** is one build pass over one Unit of Work, ending in something that runs and passes the check command. Everything else is built by the AI developer with Oskari's review. The items below are what only Oskari, or an outside service, can provide.

| Item | Owner | Lead time | Blocks | If it slips |
|---|---|---|---|---|
| GitHub token as a repository secret, scoped to the profile repository and fields | Oskari | Minutes | Bolt 7's live run (the render-only command does not need it) | Bolt 7 lands with render-only tested; the live run waits |
| LinkedIn photo as a file, metadata stripped | Oskari | Minutes | Bolt 5's About photo | About ships without the photo until it arrives; alt text and layout are ready |
| "At Smartly" text and real experience dates | Oskari | An evening | Launch; placeholders are marked as such in the brand data | Placeholders stay in the brand data until replaced; launch waits for the real text |
| The two guides and three notes (rev 2) | Oskari | Several evenings | Launch only (FR5.1) | Launch waits; Bolts carry on |
| Domain and registrar | Oskari | Days | Operation phase, not any Bolt | Previews on the host's own address meanwhile |
| Host account (Vercel free tier) | Oskari | Minutes | Bolt 5's preview check; Operation for the live site | Bolt 5 is checked with a local build until previews exist |
| GitHub profile repository | Oskari (exists, D-03) | — | Bolt 7 | — |

Content items are reviewed by Oskari against C-01 to C-04 before launch (NFR7). No other team or outside approval is involved.
