# Infrastructure Design questions: u1-skeleton

Builds on: `construction/u1-skeleton/nfr-design/security-design.md` (vercel.json runs `bun run check` as the build, frozen install, Actions hardening), `performance-design.md`, `logical-components.md`, team practices (Vercel free tier; previews as staging; domain chosen in Operation).

The site is static, so there are no servers, databases or queues to design. The open choices are about when Vercel is connected, which response headers it sends, and how you hear about failures.

## Q1. [Trade] When the Vercel project is connected
A. Now, in the skeleton: connect the repository, production branch `main`, previews for other branches, served on the free `*.vercel.app` address until the domain is set up in Operation. This proves early that Vercel's build runs the check (recommended; risk first)
B. Later, in Unit 5 or Operation; the skeleton is checked only locally and in GitHub Actions
X. Other (please specify)

[Answer]: A (recommended)

## Q2. [Trade] Security headers the site sends
A. Set them now in `vercel.json`: a strict Content Security Policy (only this site's own files, no scripts), no framing, no MIME sniffing, a strict referrer policy, and browser features off (recommended; the site has no scripts, so a strict policy costs nothing)
B. Leave them to Operation
X. Other (please specify)

[Answer]: A (recommended)

## Q3. [Trade] How you hear about problems
A. GitHub's email for a failed check and Vercel's email for a failed deploy; no analytics or uptime service (recommended; matches no tracking, NFR6)
B. As A, plus a free external uptime check on the homepage
X. Other (please specify)

[Answer]: A (recommended)
