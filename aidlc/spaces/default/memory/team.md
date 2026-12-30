# Team-Level Rules

> This team's affirmed practices and corrections. Loaded after `org.md` as
> strict-additive guidance.
> Populated by the practices-discovery affirmation gate. Edit at the gate,
> not directly.

## Way of Working
We are a team of one: Oskari decides and builds. We work trunk-based on `main`.

- **Integration branch**: main
- Finished work lands straight on `main` as one squashed commit per piece of work, named after it. We do not use pull requests or a second reviewer outside the AI-DLC review steps.
- A Bolt branch may be pushed to get a Vercel preview link; no pull request is needed.
- During Construction, AI-DLC builds each Bolt on its own short-lived branch and squash-merges it into `main`. `main` history then reads as the delivery plan, one step per commit.
- A commit Oskari asks for outside a Bolt goes on the branch they are on.
- We keep each piece small and independently useful, so stopping between sessions never leaves `main` broken.
- No long-lived feature or release branches. Vercel publishes `main`; we add a git tag only to mark a milestone, such as the launch.

## Walking Skeleton
Walking skeleton: on for this site. We build a thin end-to-end slice first: a minimal version that runs the whole way through, built first to prove the pieces connect before the real features go in.

- The slice: read the brand data file, run the receipts step on one real record, and build one page that shows one traced receipt.
- The slice is checked with a local build and preview. It does not need to be live on the host, because the domain is set up in the Operation phase.
- The skeleton is done when the Construction Verification Command Oskari picks shows that end-to-end result running, and they approve the checkpoint. A reviewed design alone does not count.
- After the skeleton is approved, Oskari chooses whether the remaining Units continue automatically or stop for review at each checkpoint.

## Testing Posture
We treat tests as part of every Bolt, not a later phase.

- **Methodology**: test-after
- **Methodology evidence**: Affirmed for this site in this interview (Q3, answer A): tests are written after each part is built and run straight away, which suits a site whose content and design will still change.
- **Ordering**: For each testable layer, we implement it first, then write and run that layer's tests before moving to the next layer.
- Coverage: at least 80% line coverage on new TypeScript code (data loading, the receipts step, the GitHub and LinkedIn generators). Content files and page markup are covered by the build and the smoke check instead. Build and Test checks the floor and may not lower it to make a step pass.
- Test volume and types follow the workflow's `Standard` test strategy.
- One command runs type check, lint, tests and the site build. It must pass on Oskari's computer before work lands on `main`, and the same command runs in GitHub Actions on every push.
- Tooling: Vitest with its built-in coverage. How pages are smoke-checked is decided in Build and Test.

## Guard Policy

<!-- Affirmed by the team. Mode: strict, relaxed, or off. Strict here holds for every intent, whatever one person asks in chat; relaxed or off here applies to every intent whose policy came from its scope, unless project.md or the person sets another; changing this line changes it. A section under the retired Change Control heading, written by an earlier release, is still read. -->

## Deployment
The site is a static build hosted on Vercel's free tier, on Oskari's own domain.

- Production is the live site on the own domain. Vercel preview links act as our staging: we check a change there before it goes live when it changes how a page looks.
- Every push to `main` that passes the check goes live automatically on Vercel. Oskari can pause publishing in Vercel when needed.
- A change is released when `main` passes the check command, Vercel's production publish succeeds, and a quick smoke check passes: the homepage loads on the own domain, every page in the main menu opens, and each homepage claim shows its receipt with a working link to its record.
- To undo a bad release, first switch the live site back to the previous version in Vercel, then revert the squashed commit on `main`. For the GitHub profile, revert and let the Action publish again.
- The brand data file and the committed receipts exports stay readable after changes: a change to their format updates the existing files in the same commit and never silently drops a field or record.
- The domain and registrar are chosen in the Operation phase; this section is revisited then.

## Code Style
We use TypeScript and the standard TypeScript tooling, and the configuration files decide the details.

- Language: code is TypeScript in strict mode. Astro components (`.astro`) and content files (`.mdx`, `.yaml`) are allowed; config files use TypeScript where the tool supports it; no plain JavaScript source files.
- Formatter: Prettier with its Astro plugin, configured at the repo root.
- Linter: ESLint with TypeScript support and its Astro plugin, configured at the repo root; lint errors fail the check command.
- Naming: standard TypeScript naming (camelCase for variables and functions, PascalCase for types and components). No extra naming rules.
- When AI-DLC suggests a style change, it reads the Prettier and ESLint configs first and only suggests what they do not already cover.
## Forbidden

<!-- Team-specific forbidden patterns -->

## Mandated

<!-- Team-specific mandates -->

## Corrections

<!-- Self-learning loop appends here. -->
