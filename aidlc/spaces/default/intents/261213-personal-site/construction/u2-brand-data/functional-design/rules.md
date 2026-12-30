# Rules: u2-brand-data

Builds on: `entities.md` (this folder), `functional-design-questions.md` (Q1-Q6, all A), `inception/requirements-analysis/requirements.md` (FR1.1, FR1.2, FR2.4, FR3.2, FR6.1-FR6.4, C-03 to C-05), `ideation/rough-mockups/wireframes.md` ("What backs each homepage claim at launch").

| ID | Rule | Fails how |
|---|---|---|
| R-01 | The file must parse as YAML with no error or warning, including no duplicate key | build stops, naming the file and the YAML problem |
| R-02 | Every object is strict; an unknown key, including any `location`, is refused | build stops, naming the field path |
| R-03 | Required strings are non-empty after trimming | build stops, naming the field path |
| R-04 | `profile.email` is stored only in the parenthesis form and is a valid address once `(at)` is read as `@`; the plain form appears nowhere in the repo or the built site | build stops on a bad or plain address; the built-page check and a repo test fail on the plain form |
| R-05 | Dates are `YYYY-MM` with a month 01-12; `end`, when present, is not before `start` | build stops, naming the entry id and field |
| R-06 | Ids are kebab-case and unique within their list | build stops, naming the duplicate |
| R-07 | Claims are exactly `ownership`, `trust`, `applied-ai`, `scaling-to-team`, in that order | build stops, naming the expected and found order |
| R-08 | Every receipt key is kebab-case and unique within its claim; a claim with no keys is summary-only by design | build stops on a bad or repeated key |
| R-09 | A claim's `link.href` starts with `/` and has no scheme or `..` | build stops, naming the claim |
| R-10 | `profile.photo`, when present, names an existing image under `src/assets/` with non-empty alt text | build stops, naming the path |
| R-11 | While `profile.photo` is absent, the build warns "photo missing" | warning only |
| R-12 | A committed photo carries no EXIF, GPS, XMP or IPTC metadata (FR6.4) | the test suite fails, naming the file |
| R-13 | Every string that starts with `TODO:` is a draft; the build prints one warning per draft field path | warning only; the launch check (U8) fails on any draft |
| R-14 | `shortBio` is at most 160 characters | build stops, naming the field |
| R-15 | URLs in `links` and `projects` are `https://`; `links.github` and `links.linkedin` are on their own sites. A `TODO:` draft is allowed in place of a URL not yet known (R-13 warns), so no URL is guessed | build stops, naming the field |
| R-16 | Until the receipts Unit (U3) counts a key, a claim whose keys are not all in the export is left off the homepage with a warning naming the claim and key (the first form of FR2.4's "missing" state). Summary-only claims are not drawn by the skeleton card; the site pages Unit (U5) draws them | warning only |

## Content rules for the text Oskari writes (not machine-checked here)

- "At Smartly" and the Smartly experience line describe Oskari's own practice and lessons only: no internal names, numbers or customers (C-04). Oskari's manager reviews that section before launch.
- Software Project 3 names Oskari's Scrum Master role and never names or describes the client (C-03).
- No location anywhere (C-05).

These are checked by Oskari's content review before launch (NFR7), not by code.
