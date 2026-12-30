# Functional design questions: u7-github-profile (GitHub profile)

Builds on: `inception/units-generation/unit-of-work.md` (U7: the README renderer with a render-only mode, the publish run as a manual GitHub Actions run, the token in a repository secret), `inception/requirements-analysis/requirements.md` (FR1.2, FR7.1 rev 2 to FR7.4, NFR5), `inception/domain-design/components.md` (GitHubProfile, ProfileReadme, ProfileFields, the run order) and `decisions.md` (ADR-005, ADR-007), `ideation/rough-mockups/wireframes.md` ("GitHub profile"), `inception/refined-mockups/mockups.md` ("Off-site outputs"), and what U2 to U5 built: the brand data loader (`name`, `identityLine`, `nowLine`, `shortBio` at most 160 characters, `links.site`, the claims with their links), the writing loader with its list order, the receipts export, and the `check` workflow in `.github/workflows/check.yml`.

Settled upstream, not asked again: the README lives in the profile repository `kaipainenoskari/kaipainenoskari`; it is plain Markdown, mirrors the homepage and is built only from brand data, the writing and the receipts export, never typed by hand; the run sets name, bio and website and never location; it runs only when Oskari starts it by hand, as a manual GitHub Actions run, so a push to `main` alone never changes the profile; the token lives only in a repository secret, is limited to the profile repository and the profile fields, and is never on Oskari's computer or in the repo; a local render-only command shows the README and the fields without any token; a missing or under-scoped token stops the run before anything changes and names the problem; a partial failure says which part succeeded; a second run with nothing changed reports that nothing changed; a count appears in the README only where the site shows the same count; pinned repositories are set by hand and listed in the LinkedIn checklist (U8); the U9 launch check renders the README and compares it with the site.

## Q1. The token and how the run checks it before changing anything

GitHub's fine-grained tokens can be limited to one repository and to the "Profile" account permission. The run has to prove both parts work before it writes either, because there is no read-only way to test a profile write.

A. One fine-grained token, stored as the repository secret `PROFILE_TOKEN`: repository access only to `kaipainenoskari/kaipainenoskari` with Contents read and write, plus the account permission Profile read and write. Before any change the run reads the profile repository and checks it may push, then reads the current profile and sends those same current values back unchanged as a probe. If either check fails, it stops with an error naming which permission is missing, and nothing has changed. (recommended)
B. The same token, but the run only checks that the token exists and lets the first real write fail. A field failure after the README write is then reported as a partial failure.
C. Two tokens, one for the README and one for the profile fields, each checked separately.
X. Other (please specify)

[Answer]: A (recommended)

## Q2. How the README is written and how "nothing changed" is decided

A. The run reads the current `README.md` from the profile repository through the GitHub API, compares it byte for byte with the rendered text, and writes it only when it differs, as one commit with the message `Update profile from brand@<short commit>`. The fields are compared the same way and only the ones that differ are sent. A run with no differences writes nothing and reports "Nothing changed". (recommended)
B. Always write the README and the fields; GitHub makes no commit when the content is the same, and the run reports what it sent.
C. Clone the profile repository with git in the workflow, write the file, and commit and push only when `git diff` shows a change.
X. Other (please specify)

[Answer]: A (recommended)

## Q3. Whether the README shows receipt numbers

The homepage shows counts on the Ownership and Trust receipts. The README is only updated when you run the publish, so its numbers can fall behind the site between runs.

A. No numbers in the README. Each claim is one line: its label, its claim sentence, and a link to the matching receipt on the site. The site stays the one place where counts are shown and traced. (recommended)
B. The same counts as the homepage receipts, each linking to its record, stamped "counted on <date>", checked by the proof rules at render time.
C. One summary line only, for example "Built through 22 reviewed steps, see the record", from the Ownership receipt.
X. Other (please specify)

[Answer]: A (recommended)

## Q4. Where the agent graphs and loops lines come from

FR7.1 rev 2 asks for one line each on agent graphs and loops, linking to the guides.

A. From the two guides themselves: each line is the guide's title linked to its page on the site, followed by its gist. One source, so the README, Home and the guides cannot disagree. (recommended)
B. Two new hand-written lines in the brand data file, used only by the README.
C. One combined line from the brand data's identity line, with both guide links after it.
X. Other (please specify)

[Answer]: A (recommended)

## Q5. Which guides and notes the README lists, and how drafts are handled

A. The latest three pieces in the same order as Home ("Latest guides and notes"), never a draft. The publish run refuses to start while the brand data has any draft field it uses (for example a `TODO:` line), or while the site address is still a draft, and names each one. The render-only command shows the same list and prints the same problems as warnings, so you can preview before the content is final. (recommended)
B. The same list, but drafts are left out and the run publishes anyway with a warning.
C. Only the two guides, with no notes, and the same draft refusal as A.
X. Other (please specify)

[Answer]: A (recommended)

## Q6. What the render-only command writes, and where

A. `bun run profile` writes `out/github/README.md` and `out/github/fields.json` (name, bio, website), both committed like `out/linkedin.md`, so a change shows up in the diff of the commit that caused it and the U9 check can compare them. It needs no token and makes no network calls. It also runs inside `bun run check`, which fails if the committed files are out of date. (recommended)
B. The same files, but not committed (ignored by git); the command only prints where it wrote them.
C. No files: the command prints the README and the fields to the terminal.
X. Other (please specify)

[Answer]: A (recommended)

## Q7. What the manual run does before it publishes

A. A separate workflow, `profile.yml`, with only a manual trigger (`workflow_dispatch`) and no inputs. It refuses to run on any branch but `main`. It installs, runs `bun run check`, then publishes from that same checkout, and writes a short report to the run's summary page: README changed or unchanged, each field changed or unchanged, and any failure. Only this job can read `PROFILE_TOKEN`. (recommended)
B. The same workflow, with a "preview only" input that is on by default, so a real publish needs a second run with it turned off.
C. A manual step added to the existing `check.yml`.
X. Other (please specify)

[Answer]: A (recommended)

## Q8. The order of the two writes and what a partial failure leaves behind

A. README first, then the fields. If the README write fails, the fields are not tried and the run reports "nothing changed". If the fields fail after the README succeeded, the run reports "README updated, fields not updated", names the GitHub error, and fails. Running it again is the fix, because both writes compare first and skip what is already right. (recommended)
B. Fields first, then the README, with the same reporting.
C. Try both whatever happens, then report each one's result.
X. Other (please specify)

[Answer]: A (recommended)
