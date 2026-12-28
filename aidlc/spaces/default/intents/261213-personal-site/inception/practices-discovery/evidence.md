# Practices Discovery Evidence

Lead: `aidlc-pipeline-deploy-agent`. Collaborators are off for this scope (`classic`), so no support agents reviewed this draft. The interview settled every open point below.

## What was inspected

| Source | What it told us |
|---|---|
| `aidlc/spaces/default/intents/261213-personal-site/aidlc-state.md` | Greenfield project, scope `classic`, Standard depth and Standard test strategy. The plan includes CI Pipeline (3.7) and three Operation stages: Deployment Pipeline, Environment Provisioning and Deployment Execution. |
| `aidlc/spaces/default/memory/team.md` | The current baseline: all five sections are filled in. Several lines describe chess-coach, a local app that stores games and analysis. |
| `aidlc/spaces/default/memory/project.md` | Empty. No project-specific rules yet. |
| `aidlc/spaces/default/memory/org.md` | Framework defaults: trunk-based on `main` with squash merges; deploy on merge to staging with a manual approval for production; test-after; defer to Prettier and ESLint. |
| `.claude/scopes/aidlc-classic.md` | The `classic` scope sets the walking skeleton off by default. It adds no extra new-test floor beyond the Standard strategy. |
| `docs/superpowers/specs/2026-12-13-personal-site-design.md` | Decided: Astro, static output, MDX content, TypeScript; hosted on Vercel; own domain connected in the Operation phase; a GitHub Action pushes the generated GitHub profile README using a fine-grained token stored as a secret; LinkedIn stays a manual paste checklist. Must stay cheap (domain plus free tier). |
| `ideation/approval-handoff/initiative-brief.md` and `ideation/feasibility/constraint-register.md` | One person decides, builds and reviews (O-01). No launch date or time budget (O-02). Content rules C-01 to C-06: what may be published, and every number must trace to a real record. |
| Git history (`git log`) | One commit (`fcd497b`, the AI-DLC shell and the design brief) on `main`. No branches, tags, CI files or site code yet. |
| Repo root | `.gitignore` already ignores `node_modules/`, `dist/`, `.astro/` and `.env*`, which matches an Astro project with secrets kept out of git. No Prettier, ESLint, TypeScript or test config exists yet. |

## What was inferred

- **Way of Working still fits.** Trunk-based on `main` with one squashed commit per piece of work matches both the baseline and the org default. The integration branch stays `main`. Only the line about tags "when hosting arrives" is out of date, because hosting is now planned.
- **Deployment is mostly out of date.** The baseline describes an app with no host. This project has a planned host (Vercel, free tier) and its own domain, so there is now a live production site. Vercel's preview links can serve as a lightweight staging step.
- **Testing Posture mostly fits.** The method (test-after) and the 80% floor are team choices and can carry over. Three details are out of date: the evidence line cites the old interview and the `mvp` scope; "no hosted CI" conflicts with a plan that includes a CI Pipeline stage and a GitHub Action; and the test tool is no longer waiting on a tech-stack choice, because Astro and TypeScript are decided.
- **Walking Skeleton needs a choice.** The baseline says "on, always, for this project", but "this project" meant chess-coach, and the `classic` scope defaults to off.
- **Code Style mostly fits.** Astro adds two file types that are not plain TypeScript (`.astro` components and `.mdx` content), and Prettier and ESLint each need an Astro plugin to handle them.
- **No standing hard rules were found.** The brief's content limits (no leaks, every number traceable, private repo data only as reviewed aggregates) are firm, but they read as product requirements. Q17 asks whether any should also become permanent rules.

## Open questions for the interview

Each item quotes the baseline line, says why it may not fit, and offers a suggested replacement. Keeping the line as it is remains a valid answer.

1. **Way of Working: release tags.**
   Baseline: "No long-lived feature or release branches. When hosting arrives, releases are marked with git tags, not branches."
   Why ask: hosting is now part of this project, and Vercel publishes straight from `main`.
   Suggested: "No long-lived feature or release branches. Vercel publishes `main`; we add a git tag only to mark a milestone, such as the launch."

2. **Way of Working: pull requests and previews.**
   Baseline: "We do not use pull requests or a second reviewer outside the AI-DLC review steps."
   Why ask: this still fits, but Vercel gives each pushed branch a preview link, which may be useful to check a change before it lands.
   Suggested: keep the line and add: "A Bolt branch may be pushed to get a Vercel preview link; no pull request is needed."

3. **Walking Skeleton: on for this project?**
   Baseline: "Walking skeleton: on, always, for this project."
   Why ask: "this project" was chess-coach, and the `classic` scope defaults to off. A walking skeleton is a minimal version that runs the whole way through, built first to prove the pieces connect.
   Suggested: keep it on, and define the slice for this site: "The skeleton reads the brand data file, runs the receipts step on one real record, and builds one page that shows one traced receipt; it is checked with a local build and preview." Also choose whether the skeleton must already reach the live host (suggested: no, because the domain is set up in the Operation phase).

4. **Testing Posture: methodology evidence.**
   Baseline: "Affirmed in the interview (Q3, answer A) ... It matches the `org.md` default for the `mvp` scope ..."
   Why ask: it refers to the chess-coach interview and the `mvp` scope; this workflow uses `classic`.
   Suggested: "Carried over from the team's earlier choice and confirmed for this site in this interview: tests are written after each part is built and run straight away, which suits a site whose content and design will still change." The method itself (test-after) stays unless you choose otherwise.

5. **Testing Posture: what the 80% coverage floor covers.**
   Baseline: "Coverage: at least 80% line coverage on new code."
   Why ask: much of this site is content (MDX, YAML) and page markup, where line coverage means little.
   Suggested: "At least 80% line coverage on new TypeScript code (data loading, the receipts step, the GitHub and LinkedIn generators). Content files and page markup are covered by the build and the smoke check instead."

6. **Testing Posture: local checks only, no hosted CI.**
   Baseline: "Checks run on Oskari's computer only, for now ... There is no hosted CI service."
   Why ask: the plan includes a CI Pipeline stage, the GitHub profile README is pushed by a GitHub Action, and Vercel builds every push.
   Suggested: "One command runs type check, lint, tests and the site build. It must pass on Oskari's computer before work lands on `main`, and the same command runs in GitHub Actions on every push to `main`."

7. **Testing Posture: test tool.**
   Baseline: "Tooling (suggested, not decided): ... such as Vitest ... The actual choice follows the tech-stack decisions later in Inception."
   Why ask: Astro and TypeScript are already decided, and Vitest is built on the same tool Astro uses (Vite).
   Suggested: "Tooling: Vitest with its built-in coverage. How pages are smoke-checked is decided in Build and Test."

8. **Deployment: where the site runs.**
   Baseline: "Nothing is deployed yet. The app runs on Oskari's own computer; hosting comes later with its own decisions."
   Why ask: hosting is decided (Vercel, static, free tier) and the site will live on Oskari's own domain.
   Suggested: "The site is a static build hosted on Vercel's free tier, on Oskari's own domain. The domain and registrar are chosen in the Operation phase."

9. **Deployment: environments.**
   Baseline: "There is no staging or production environment, so 'deploy on merge to staging' does not apply."
   Why ask: the live site on the own domain is a production environment.
   Suggested: "Production is the live site on the own domain. Vercel preview links act as our staging: we check a change there before it goes live when it changes how a page looks."

10. **Deployment: does every push to `main` go live?** (new decision, not in the baseline)
    Why ask: the framework default is to wait for a manual approval before production. With one person and a local check that must pass before `main`, publishing automatically is simpler.
    Suggested: "Every push to `main` that passes the check goes live automatically on Vercel. Oskari can pause publishing in Vercel when needed."

11. **Deployment: what "released" means and the smoke check.**
    Baseline: "... the app starts locally with one documented command, and it passes a quick smoke check (the app loads and shows the player's stored results)."
    Why ask: "the player's stored results" is chess-coach.
    Suggested: "A change is released when `main` passes the check command, Vercel's production publish succeeds, and a quick smoke check passes: the homepage loads on the own domain, every page in the main menu opens, and each homepage claim shows its receipt with a working link to its record."

12. **Deployment: undoing a change.**
    Baseline: "Undoing a change means reverting its commit on `main` (`git revert` of the squashed commit)."
    Why ask: still right, but Vercel can also switch the live site back to the previous version in seconds, and the GitHub profile README is published by a separate Action.
    Suggested: "To undo a bad release, first switch the live site back to the previous version in Vercel, then revert the squashed commit on `main`. For the GitHub profile, revert and let the Action publish again."

13. **Deployment: keeping data readable.**
    Baseline: "Stored games and analysis must stay readable after changes ..."
    Why ask: this site has no stored games. Its data is the brand data file and the committed receipts exports.
    Suggested: "The brand data file and the committed receipts exports stay readable after changes: a change to their format updates the existing files in the same commit and never silently drops a field or record."

14. **Deployment: revisit later.**
    Baseline: "Hosting decisions wait until hosting time; this section is revisited then."
    Why ask: hosting is now decided; only the domain and registrar are still open.
    Suggested: "The domain and registrar are chosen in the Operation phase; this section is revisited then." Or remove the line.

15. **Deployment: content check before going live?** (new, optional)
    Why ask: the brief's main risks are about content (leaks, numbers that cannot be traced). A check in the build could catch some of these before they reach the live site.
    Suggested: "The build fails if a number shown on the site cannot be traced to its source record." Or leave this to Requirements Analysis.

16. **Code Style: Astro files and tool plugins.**
    Baseline: "TypeScript only, in strict mode; no plain JavaScript source files." and the Prettier and ESLint lines.
    Why ask: Astro uses `.astro` component files and MDX content, which are not TypeScript files, and Prettier and ESLint each need an Astro plugin to check them.
    Suggested: "Code is TypeScript in strict mode. Astro components (`.astro`) and content files (`.mdx`, `.yaml`) are allowed; config files use TypeScript where the tool supports it; no plain JavaScript source files. Prettier and ESLint include their Astro plugins."

17. **Standing rules: should any content limit become a permanent rule?**
    Why ask: no standing Mandated or Forbidden rule has been stated. The brief and constraint register name firm limits that could be written as permanent rules, for example:
    - "NEVER publish private repo contents except reviewed aggregates and excerpts."
    - "NEVER commit the GitHub token or any other secret; keep it in a repository secret."
    - "ALWAYS trace every number shown on the site to a real record."
    Suggested: leave `discovered-rules.md` as `None.` and carry these to Requirements Analysis as requirements, unless you want any of them as permanent rules for all future work in this repo.

## Interview decisions

The interview (`practices-discovery-questions.md`) grouped the 17 items above into 11 questions. Oskari answered every one; the lead integrated each answer into `team-practices.md` and `discovered-rules.md`.

| Question | Evidence items | Answer | What changed |
|---|---|---|---|
| Q1 | 1, 2 | A | Vercel publishes `main`; git tags mark milestones only, such as the launch; a Bolt branch may be pushed for a Vercel preview link, with no pull request. |
| Q2 | 3 | A | Walking skeleton on. The slice reads the brand data, runs the receipts step on one real record and builds one page showing one traced receipt. It is checked with a local build and preview and does not need to be live on the host. |
| Q3 | 4, 7 | A | Methodology stays test-after; its evidence now cites this interview (Q3) and this site. Tooling: Vitest with its built-in coverage. |
| Q4 | 5 | A | The 80% line-coverage floor applies to new TypeScript code only; content and page markup are covered by the build and the smoke check. |
| Q5 | 6 | A | One command runs type check, lint, tests and the site build, locally before `main` and in GitHub Actions on every push. |
| Q6 | 8, 9, 14 | A | Static site on Vercel's free tier, own domain. The live site is production; Vercel preview links act as staging. The domain and registrar are chosen in Operation. |
| Q7 | 10 | A | Every push to `main` that passes the check goes live automatically; Oskari can pause publishing in Vercel. |
| Q8 | 11, 12, 13 | A | Released = check passes, Vercel publish succeeds, smoke check passes. Undo = roll back in Vercel, then revert the commit; for the GitHub profile, revert and let the Action publish again. Brand data and receipts exports stay readable after format changes. |
| Q9 | 15 | B | No build-fails-on-untraceable-number practice. Left to Requirements Analysis; the placeholder line was removed. |
| Q10 | 16 | A | TypeScript strict; `.astro`, `.mdx` and `.yaml` allowed; no plain JavaScript source; Prettier and ESLint with their Astro plugins. |
| Q11 | 17 | B | One Forbidden rule: never commit the GitHub token or any other secret. The other two content limits stay requirements for Requirements Analysis. Mandated holds none. |

Lines the interview did not address were kept word for word from the baseline.

## Unresolved uncertainty

- Outside review of content, for Requirements Analysis: the design brief says the manager reviews the Smartly section, while the constraint register says no outside reviewer approves content (O-01). Ideation already settled this: Oskari reviews everything himself and the manager does not review. Requirements Analysis should follow that decision and correct the brief's wording where it carries into requirements. It is not a team practice, so it was not asked here.
- The two content limits not made rules in Q11 (publish private repo contents only as reviewed aggregates and excerpts; trace every number to a real record) and the build-time trace check from Q9 are carried to Requirements Analysis as candidate requirements.
