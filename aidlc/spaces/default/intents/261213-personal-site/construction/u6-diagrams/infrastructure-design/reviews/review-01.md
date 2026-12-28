## Review

**Reviewer:** aidlc-architecture-reviewer-agent
**Verdict:** READY
**Iteration:** 1
**Date:** 2026-12-21
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Minor | aidlc/spaces/default/intents/261213-personal-site/construction/u6-diagrams/infrastructure-design/cicd-pipeline.md > Rollback | Step 1 promotes the previous deployment (Vercel Instant Rollback) and step 2 pushes the revert, but nothing says that Instant Rollback turns off automatic promotion. After step 2, the revert's deployment and every later push would build but not go live until Oskari promotes it. U1's pipeline doc spells this out (step 3); U6 copies U5's shorter text and drops it. | Add a step 3: after the revert deploys, promote that deployment to production (or undo the rollback) so later pushes go live again. | New |
| R-02 | Minor | aidlc/spaces/default/intents/261213-personal-site/construction/u6-diagrams/infrastructure-design/infrastructure-specification.md > How the host serves /styles/loops-replay.css (option A) | The claim holds against vercel.json: only the "/(.*)" and "/_astro/(.*)" blocks exist, so the replay file gets the security headers and no immutable rule, and Vercel's default for static files is revalidation. Option A is sound. But the one-time curl -I at Build and Test is the only guard. A later vercel.json edit, for example a broadened cache rule, would not be caught, because headers.test.ts pins only /_astro/ and the site-wide block. | Keep A. Optionally add one line to the Build and Test plan, or a future pin, so that headers.test.ts also asserts no Cache-Control rule matches /styles/. The assertion needs no vercel.json edit. Record A as the chosen option once Oskari answers. | New |
| R-03 | Minor | aidlc/spaces/default/intents/261213-personal-site/construction/u6-diagrams/infrastructure-design/monitoring-design.md > Browser checks (Safari paragraph) and SLO table row "Replay behaviour in Chrome, Safari and Firefox" | The Safari plan is the iPhone against the preview link. Two gaps. (1) Vercel previews are usually behind deployment protection, which would ask for a Vercel login on the phone; the doc mentions protection only for Lighthouse. (2) The SLO row says every item passes in all three browsers, while the fallback records Safari as "not checked". That is a silent exception to the SLO. | Note that the iPhone needs the preview opened while signed in to Vercel (or a shareable link). State in the SLO row that an unchecked Safari is recorded as an explicit exception in Build and Test's results, not as a pass. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
| --- | --- | --- |
| Read vercel.json | Two header blocks only: "/(.*)" (CSP, nosniff, Referrer-Policy, Permissions-Policy, X-Frame-Options) and "/_astro/(.*)" (immutable). | Confirms that the replay file gets only the site-wide headers and no immutable rule. No block sets Cache-Control for /styles/. |
| Read tests/site/headers.test.ts | Pins the CSP, the other headers, the /_astro/ rule, the source order, and no Cache-Control on "/(.*)". | Consistent with "no vercel.json change". It does not guard /styles/ (see Minor above). |
| Read package.json check script | writing:check, profile:check, linkedin:check, typecheck, lint, test, build, verify:built. | Matches the 8-row order table in cicd-pipeline.md. U6's checks sit in test (step 6) and verify:built (step 8), with no package.json change. |
| Rollback against team.md and U1/U5 | Promote the previous deployment, then revert the squashed commit, with receipts and check before pushing. | Matches team rules and U5. Missing the auto-promotion caveat that U1 has. |
| Edits to vercel.json, .gitignore, the design brief, the workflows or accounts | None required by the design. | Holds. The only new file is source (the endpoint) plus tokens.css, and no account change is needed. Smoke items 5 to 8 are runnable by hand. |

### Summary

The design is implementable and consistent with the real vercel.json, `bun run check` order, package.json scripts and team rollback rules. Relying on Vercel's default revalidation for /styles/loops-replay.css is sound, and option A is reasonable. The findings are three Minor gaps: the Instant Rollback auto-promotion caveat, no regression pin for /styles/ caching, and the unstated deployment-protection and unchecked-Safari exception in the Safari plan.
