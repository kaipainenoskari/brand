# Functional design questions: u8-linkedin-checklist (LinkedIn checklist)

Builds on: `inception/units-generation/unit-of-work.md` (U8: `out/linkedin.md` in the mockups format with field lengths against limits and over-limit flags, the committed publish snapshot and the "mark published" step, the changes list, the by-hand items list), `inception/requirements-analysis/requirements.md` (FR1.2 checklist side, FR8.1 to FR8.4, FR6.3, NFR6, NFR11), `inception/domain-design/components.md` (LinkedInChecklist with ChecklistField, PublishSnapshot, ManualItem; "LinkedIn field limits recorded in the repo"; the run order) and `decisions.md` (ADR-005: offline, no network, no token, separate from GitHubProfile), `ideation/rough-mockups/wireframes.md` ("LinkedIn paste checklist") and `inception/refined-mockups/mockups.md` ("Off-site outputs": the `out/linkedin.md` layout and `OVER LIMIT by N`), and what U2, U4 and U7 built: the brand data loader (`identityLine`, `currentRole`, `shortBio` at most 160 characters, `longBio`, `atSmartly`, the parenthesis `email`, `links`, `experience` entries with `organisation`, `role`, `start`, `end`, `summary`, `education`, `projects`, the claims) and its `TODO:` draft finder, the writing loader with its `featured` flag and its list order, and the U7 pattern: a pure renderer in `src/lib/github/`, `scripts/github/render.ts`, the `profile` and `profile:check` scripts, and the committed `out/github/` files, whose header carries no commit hash so a later commit never makes them stale.

Settled upstream, not asked again: LinkedIn has no API for personal profiles, so U8 never touches the network and holds no token; the checklist is a Markdown file `out/linkedin.md` for Oskari only, with a tick box per field and each field's text in a fenced block ready to copy; it covers headline, About, one section per experience entry in the same order as the About page, and Featured; each field shows its length against LinkedIn's limit; a field over its limit shows `OVER LIMIT by N` and keeps its full text, never cut; the limits are recorded in the repo and updated by hand when LinkedIn changes them; the file lists what changed since the last publish, or "Nothing changed", and on the first run with no snapshot every field is listed as new; the by-hand items are photo, banner and GitHub pinned repositories, from a fixed list U8 owns; "last publish" is a committed snapshot that Oskari updates by marking the checklist published; a format change updates the existing snapshot in the same commit and drops no field (NFR11); every fact comes from brand data or the writing, never typed into the checklist; the email is only ever written as `oskari.kaipainen(at)hotmail.com`; no location anywhere; the U9 check renders the checklist and prints its LinkedIn items as "confirm by hand".

## Q1. Which brand fields fill each LinkedIn field

The brand data already has the facts, but LinkedIn's About and experience descriptions are longer than the site's one-line experience summaries. The question is whether U8 reuses the existing fields or the brand data grows LinkedIn-only text.

A. Reuse only what exists. Headline = `identityLine`. About = `longBio`, then a blank line, then `atSmartly`. Each experience section = title `role`, company `organisation`, dates from `start` and `end` (shown so Oskari can check them against LinkedIn), and description `summary`. No new brand fields, so the site, the GitHub profile and LinkedIn cannot drift apart (FR1.2). (recommended)
B. The same, plus one optional field per experience entry, `linkedinDescription`, used instead of `summary` when present, for a longer LinkedIn text.
C. A separate `linkedin:` section in the brand data with its own headline, About and descriptions, written by hand.
X. Other (please specify)

[Answer]: A (recommended)

## Q2. The limits and how length is counted

Third-party lists from 2025 give headline 220, About 2,600 and experience description 2,000 characters; older guides still say 120 for the headline. LinkedIn's own help pages could not be checked from here, so the numbers below are unverified and should be confirmed once in LinkedIn's profile editor. LinkedIn also limits the experience title to 100 characters.

A. One small limits table in code (`headline 220`, `about 2600`, `experienceTitle 100`, `experienceDescription 2000`), each with a comment saying where and when it was checked. Length is counted in Unicode characters (code points), not bytes, after trimming, with line breaks counting one each. The title is measured and flagged too, but shown on the section line, not as its own tick box. (recommended)
B. The same table, but in a YAML file next to the brand data so it can be changed without touching code.
C. The same as A, but only headline, About and description are measured; the title is not.
X. Other (please specify)

[Answer]: A (recommended)

## Q3. When the checklist is written, and how a stale one is caught

FR8.1 says "the build writes" the checklist, but the site build on Vercel cannot commit a file, and the changes list only helps if the file is committed. U7 solved the same problem with a separate render command that `bun run check` runs in `--check` mode.

A. Follow U7: `bun run linkedin` writes `out/linkedin.md`, and `bun run linkedin:check` runs inside `bun run check` and fails when the committed file differs from a fresh render. The header says "Built from brand data by bun run linkedin" with no commit hash, so a later commit alone never makes it stale. This counts as "the build" for FR8.1, because every check run (local and in GitHub Actions) proves the file is current. (recommended)
B. An Astro integration writes `out/linkedin.md` during `astro build`; the file is not committed and the changes list is read only on Oskari's computer.
C. As A, but the header keeps the commit from the mockup, so `linkedin:check` ignores the header line when comparing.
X. Other (please specify)

[Answer]: A (recommended)

## Q4. The publish snapshot: format and place

The snapshot holds the field texts as last pasted into LinkedIn. It must stay readable when the format changes (NFR11).

A. `out/linkedin-published.json`, committed: `{ "version": 1, "markedAt": "YYYY-MM-DD", "fields": { "<fieldKey>": "<text>", ... } }`, with stable field keys (`headline`, `about`, `experience/<entry id>`, `featured`), keys sorted and two-space indented so a git diff is readable. No commit hash inside: the commit that changes the file is its own record. A missing file means "never published"; a file that does not parse, or has an unknown `version`, stops the render with an error naming the file. (recommended)
B. The same content as YAML in `src/data/linkedin-published.yaml`, next to the brand data.
C. No separate file: a hidden block at the end of `out/linkedin.md` holds the last published texts.
X. Other (please specify)

[Answer]: A (recommended)

## Q5. How "mark published" works, and when it refuses

A. A command, `bun run linkedin:published`, that renders the current fields and writes them to the snapshot with today's date, then rewrites `out/linkedin.md` so it shows "Nothing changed". It refuses, names each problem, and writes nothing while any field it would record is a `TODO:` draft or over its limit, or while the site address is still a draft. Oskari runs it after pasting, and commits both files together. (recommended)
B. The same command, but it never refuses; drafts and over-limit fields are recorded as they are, with a warning.
C. Oskari ticks every box in `out/linkedin.md` by hand, and the next render takes a fully ticked file as "published".
X. Other (please specify)

[Answer]: A (recommended)

## Q6. How the changes list compares fields

A. Field by field on the exact text after trimming, by field key. Each field is `new` (not in the snapshot), `changed` (text differs) or unchanged and left out of the list. An experience entry in the snapshot but no longer in the brand data is listed as `removed: delete it on LinkedIn by hand`. The list follows the checklist's field order. Each changed field's section heading also gets a `changed` or `new` mark, so Oskari can skip the rest. (recommended)
B. The same, but the list also shows a short line-by-line diff of the old and new text for each changed field.
C. One line only: "Changed since last publish" or "Nothing changed", with no field names.
X. Other (please specify)

[Answer]: A (recommended)

## Q7. What an over-limit field does beyond the flag

A. The flag in the file (`OVER LIMIT by N`, full text kept) plus a warning line from `linkedin` and `linkedin:check`; neither fails, so a long draft never blocks the site. `linkedin:published` refuses while any field is over (Q5 A). (recommended)
B. `linkedin:check` fails while any field is over its limit, so the check command blocks every push until it is shortened.
C. Only the flag in the file; no warning and no refusal anywhere.
X. Other (please specify)

[Answer]: A (recommended)

## Q8. What Featured lists, and whether contact details appear

LinkedIn's Featured section takes links. The site address is still a draft until the domain is chosen in Operation, and LinkedIn's contact info is set once by hand.

A. Featured lists the site link (`links.site`) first, then every piece of writing marked `featured: true`, in the writing list order, each as its title and full site URL. With the site address still a draft, the Featured section shows the draft and a warning instead of broken links. Featured is not measured against a limit. The checklist carries no email, location or phone; contact info stays a by-hand item, added as a fourth by-hand line "Contact info: email in LinkedIn's own field, never in About", so the parenthesis rule is never broken in a committed file. (recommended)
B. The same Featured list, plus the email in the parenthesis form under a "Contact info" section, ready to retype.
C. Featured lists only the site link and the two guides, not the notes, and the by-hand list stays at three items.
X. Other (please specify)

[Answer]: A (recommended)
