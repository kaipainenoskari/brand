# Team-Level Rules

> This team's affirmed practices and corrections. Loaded after `org.md` as
> strict-additive guidance.
> Populated by the practices-discovery affirmation gate. Edit at the gate,
> not directly.

## Way of Working

We are a team of one: Oskari decides and builds. We work trunk-based on `main`.

- **Integration branch**: main
- Finished work lands straight on `main` as one squashed commit per piece of work, named after it. We do not use pull requests or a second reviewer outside the AI-DLC review steps.
- During Construction, AI-DLC builds each Bolt on its own short-lived branch and squash-merges it into `main`. `main` history then reads as the delivery plan, one step per commit.
- A commit Oskari asks for outside a Bolt goes on the branch they are on.
- We keep each piece small and independently useful, so stopping between sessions never leaves `main` broken.
- No long-lived feature or release branches. When hosting arrives, releases are marked with git tags, not branches.

## Walking Skeleton

Walking skeleton: on, always, for this project. We build a thin end-to-end slice first: a minimal version that runs the whole way through, built first to prove the pieces connect before the real features go in.

- The skeleton is done when the Construction Verification Command Oskari picks shows that end-to-end result running, and they approve the checkpoint. A reviewed design alone does not count.
- After the skeleton is approved, Oskari chooses whether the remaining Units continue automatically or stop for review at each checkpoint.

## Testing Posture

We treat tests as part of every Bolt, not a later phase.

- **Methodology**: test-after
- **Methodology evidence**: Affirmed in the interview (Q3, answer A): tests are written after each part is built and run straight away. It matches the `org.md` default for the `mvp` scope and suits requirements that are still expected to change.
- **Ordering**: For each testable layer, we implement it first, then write and run that layer's tests before moving to the next layer.
- Coverage: at least 80% line coverage on new code. Build and Test checks it and may not lower it to make a step pass.
- Test volume and types follow the workflow's `Standard` test strategy.
- Checks run on Oskari's computer only, for now: one command runs type check, lint and tests, and it must pass before work lands on `main`. There is no hosted CI service.
- Tooling (suggested, not decided): a TypeScript-native test runner such as Vitest with its built-in coverage. The actual choice follows the tech-stack decisions later in Inception.

## Guard Policy

<!-- Affirmed by the team. Mode: strict, relaxed, or off. Strict here holds for every intent, whatever one person asks in chat; relaxed or off here applies to every intent whose policy came from its scope, unless project.md or the person sets another; changing this line changes it. A section under the retired Change Control heading, written by an earlier release, is still read. -->

## Deployment

Nothing is deployed yet. The app runs on Oskari's own computer; hosting comes later with its own decisions.

- There is no staging or production environment, so "deploy on merge to staging" does not apply.
- A change is "released" when `main` builds, the app starts locally with one documented command, and it passes a quick smoke check (the app loads and shows the player's stored results).
- Undoing a change means reverting its commit on `main` (`git revert` of the squashed commit).
- Stored games and analysis must stay readable after changes: a change to how they are stored keeps existing local data readable or migrates it forward, and never silently drops it.
- Hosting decisions wait until hosting time; this section is revisited then.

## Code Style

We use TypeScript only and the standard TypeScript tooling, and the configuration files decide the details.

- Language: TypeScript only, in strict mode; no plain JavaScript source files.
- Formatter: Prettier, configured at the repo root.
- Linter: ESLint with TypeScript support, configured at the repo root; lint errors fail the local check command.
- Naming: standard TypeScript naming (camelCase for variables and functions, PascalCase for types and components). No extra naming rules.
- When AI-DLC suggests a style change, it reads the Prettier and ESLint configs first and only suggests what they do not already cover.
## Forbidden

<!-- Team-specific forbidden patterns -->

## Mandated

<!-- Team-specific mandates -->

## Corrections

<!-- Self-learning loop appends here. -->
