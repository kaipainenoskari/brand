# Personal site — design brief (input to AI-DLC)

Date: 2026-12-13 · Owner: Oskari Kaipainen

## Intent and why

Replace the old portfolio (oskari-kaipainen.vercel.app: Next.js, 2024, generic
full-stack resume with Sudoku/Wordle solvers) and rebrand GitHub and LinkedIn, all from one
source. This is not just a portfolio: it shows what kind of engineer and person Oskari is.

**Identity (one line):** an applied-AI engineer who takes ownership and builds trust, on
his way to scaling that to team level.

- *Applied AI*: always researching how to apply AI and how to improve; builds with agents.
- *Ownership*: ships whole things end to end (Chess Coach, its analysis pipeline, its
  record), not tickets.
- *Trust*: claims are backed by receipts; work for others (Software Project 3 client team,
  Smartly) is delivered reliably.
- *Scaling to team*: Scrum Master for a student team building for an external client;
  agent workflows as team practice (e.g. org-wide context for agents).

**Target reader:** someone hiring for applied-AI roles (e.g. an Applied AI Architect or
Forward Deployed Engineer at Anthropic) should come away thinking "close, and worth a
conversation". Those roles value customer-facing delivery, evals, architecture and feeding
insights back. The site cannot fake years of experience; it shows the same behaviours early.

## The core idea

The site is itself built with AI-DLC, and its own build record is published on it as
receipts. The chess work (also built with AI-DLC) is the bigger proof. Notes show the
thinking.

## Goals

- Homepage leads with the identity line and proof of it, not adjectives.
- **Receipts** generated at build time from AI-DLC records in this repo and a reviewed
  export from chess-coach (intents, stages, decisions, review findings, tests/sensors).
- **Work**: Chess Coach (flagship), Chess Prep, lichess-move-db (Rust) as one body of
  work; "How this site was built" from its own record.
- **Notes**: short, real write-ups on applied AI (thesis findings on code review with AI,
  agent workflows tried, what failed, evals). MDX files, no CMS. Launch with 2-3.
- **At Smartly (trust)**: member of Smartly's AI Frontier group, helping the whole
  engineering organisation apply AI and work more efficiently. Public-safe threads:
  benchmarking and improving the agent harness; raising agent output quality with static
  lint rules (approach credited to Lauren Tan); making code review more efficient through
  interviews, data analysis and observation (the thesis); finding bottlenecks; improving
  his own team's ways of working. The point: a lot of scope and trust for his tenure.
- **Leadership**: Software Project 3 (Scrum Master, external client), how he runs teams.
- Experience/education carried over: Smartly, Bonwal Oy, Aalto course assistant, MSc/BSc.
- Live on Oskari's own domain.
- **v1.1 - "Ask my agent"**: a Claude agent grounded only in the brand data and notes,
  with published evals and guardrails (refuses to invent facts about Oskari). The evals
  are its receipt.

## One source of truth: the `brand` repo

Repo: github.com/kaipainenoskari/brand. Everything about Oskari's public identity lives
here, so a career update (promotion, new project) is one edit in one place.

- **Brand data** (`brand/profile.yaml` or similar): name, tagline, current role, experience,
  education, projects, links, short and long bios. Plus a voice guide and visual tokens
  (colours, type, logo, photo).
- **Outputs generated from it:**
  1. The website (Astro, in this repo) → Vercel → own domain.
  2. GitHub profile README → generated and pushed by a GitHub Action to
     `kaipainenoskari/kaipainenoskari`. Profile fields (name, bio, website, location) set
     via the GitHub API from the same data. Needs a fine-grained token stored as a secret.
  3. LinkedIn → LinkedIn has no API for editing a personal profile, so the build writes
     `out/linkedin.md` with each field at its length limit (headline, About, experience
     entries, Featured links) and what changed since the last publish. Oskari pastes it in.
- Pinned repos on GitHub and the LinkedIn photo/banner are manual (no API); the build
  lists them in the same checklist.

Dropped from every surface: the ATS demo (went nowhere), the old Sudoku/Wordle solvers
(archive at most).

## Non-goals

- A blog CMS, analytics dashboards, comments.
- Making Chess Coach runnable in the browser.

## Anti-goals (fails even if it works)

- Reads as hype or as looking down on other engineers — claims without proof.
- Overclaims seniority (e.g. implies years of customer-facing experience he does not have).
- Leaks Smartly-internal detail or thesis data not cleared for publication. In
  particular: nothing about unannounced plans (e.g. company-wide AI-DLC adoption), no
  internal metrics, no customer names. Smartly work is described at the level of "what I
  work on and what I learned", and Oskari's manager reviews the Smartly section before it
  goes live.
- Looks like a template portfolio (glassmorphism, rainbow gradients, generic cards).
- Numbers on the site that a reader can't trace to a real record.

## Constraints

- Chess Coach is a private repo and runs locally: show it with screenshots, a short screen
  recording and a write-up (its repo already has a screenshots script).
- Receipts must not publish private repo contents beyond chosen aggregates and excerpts.
- Static hosting; must stay cheap (domain + free tier).

## Approaches considered

1. **Astro static site, receipts ingested at build time — CHOSEN.** MDX case studies; a
   build-time script reads AI-DLC records and emits data for pages/visuals. Fast, cheap,
   robust; receipts refresh on every push. Trade-off: snapshot, not live.
2. Next.js like the old site. Familiar, room for server features; heavier runtime for a
   mostly-static site, and less of a visible fresh start.
3. Next.js + "ask my agent" chat as the core. Most AI-flavoured; per-visit cost, abuse
   surface, and a model that can misstate facts about Oskari. Instead: v1.1 on top of 1,
   with evals and guardrails.

## Decided

- Astro, static output, MDX content, TypeScript.
- Built and documented with AI-DLC (new intent in a new repo with the AI-DLC shell copied
  from chess-coach).
- The `brand` repo holds the site, the brand data and the generators; hosting on Vercel;
  own domain bought and connected in the operation phase.
- GitHub and LinkedIn rebrands are in scope, fed from the same data.
- Chess Coach shown via media, not a live demo.

## Left to AI-DLC inception / the builder

- Domain name choice and registrar.
- Information architecture, visual identity, motion (follow anti-slop/reduced-motion).
- Exactly which records feed the receipts and how private-repo data is reduced to safe
  aggregates (likely a committed, reviewed JSON export from chess-coach rather than
  reading the private repo in CI).
- Which thesis / Smartly content is cleared to appear.
