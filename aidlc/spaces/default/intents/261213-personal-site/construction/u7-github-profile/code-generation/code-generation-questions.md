# Code Generation Plan Approval

AI-DLC writes this file when it asks you to approve the plan. To answer here
instead of in chat, write your answer after `[Answer]:` and tell me in chat when you are done.

## Plan Approval

Approve the code plan for u7-github-profile?

- **Builds:** the GitHubProfile component.
- A pure renderer in `src/lib/github/` for the profile README, the three profile fields (name, bio, website) and the problem list. It also holds the stale-file compare, the publish plan, the prefligh...
- The render-only command `bun run profile`, which writes `out/github/README.md` and `out/github/fields.json`.
- The staleness check `bun run profile:check`, a step of `bun run check`.
- The publish run `bun run profile:publish`. It goes through one network adapter, `scripts/github/api.ts`, the only code that calls `fetch` or holds the token.

Full plan: aidlc/spaces/default/intents/261213-personal-site/construction/u7-github-profile/code-generation/code-generation-plan.md
Test instructions: aidlc/spaces/default/intents/261213-personal-site/construction/u7-github-profile/code-generation/unit-test-instructions.md

[Approval Fingerprint]: sha256:v3:0a2f85bab84df16c2e8178fa32a98e344b87392c2e16b486d90a0dd62e02c05e
[Planned Source]: a68c8835c48c21f403fc588a2c89cf6b682a02c0bbd29210899bea4555b645d4

- A. Approve Plan
- B. Request Changes
- C. I'll edit the files

[Answer]: A. Approve Plan
