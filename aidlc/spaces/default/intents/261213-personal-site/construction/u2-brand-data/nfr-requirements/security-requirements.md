# Security and privacy requirements: u2-brand-data

Builds on: `construction/u2-brand-data/functional-design/functional-spec.md` and `rules.md` (R-01 to R-16), `inception/requirements-analysis/requirements.md` (NFR2, NFR5 to NFR8, NFR10, NFR11, C-03 to C-05), and the skeleton's NFR set (NFR5.1 to NFR5.9, NFR10.1 to NFR10.4), which still applies unchanged.

No questions were needed for this step: the functional answers (Q1 to Q6) and the skeleton's choices settle every point.

The brand data file is public, like every file in the repo (NFR8). So the risk is not that someone reads it. The risk is that it holds something it should not, or that a page shows a fact in the wrong form.

| ID | Requirement | Pass condition |
|---|---|---|
| NFR6.1 | No location appears anywhere in the brand data or the photo | The strict schema refuses a `location` key (R-02). The photo test finds no GPS block (R-12) |
| NFR6.2 | The email is never in plain form anywhere in the public repo or the built site. `brand.yaml` stores only the parenthesis form (TS-5) | The built-page check fails on the plain form in any page (W4). A repo test fails on it in `src/data/brand.yaml`. Pages use no `mailto:` link. The generator tests for U6 and U7 are their own Units' work (FR7.1 and the LinkedIn checklist) |
| NFR6.3 | The committed photo carries no EXIF, XMP, IPTC, GPS or comment metadata | The photo test passes on `src/assets/photo.jpg` and on a clean progressive fixture. It fails on each fixture listed in TS-4 |
| NFR2.1 | The photo has non-empty alt text in the brand data | The schema refuses an empty `photo.alt` (R-10) |
| NFR7.1 | Unfinished text cannot go live silently | Every `TODO:` value prints a build warning naming its field path (R-13). The launch check (U8) fails on any that is left |
| NFR7.2 | Content rules C-03 and C-04 are kept for the Smartly and Software Project 3 text | Oskari's own content review before launch, plus his manager's review of "At Smartly". This is not machine-checked; `rules.md` lists the rules |
| NFR8.1 | The brand data holds no private repository content | The file holds only public facts and links. Chess Coach is named only as a project, with no excerpt |
| NFR11.1 | The format change keeps existing data readable | The same change moves `brand.yaml`, the fixtures and the tests to the new shape. Every skeleton field (name, identity line, the Ownership claim) is carried over, and none is dropped |
| NFR10.5 | The new code keeps the 80% line floor | `bun run check` passes with coverage of at least 80% lines. New brand code is covered by unit tests for each rule R-01 to R-16 |

## Threats considered

| Threat | Handled by |
|---|---|
| A typo adds a field (say `locaton`) that pages never read but that sits in the public repo | Strict objects refuse unknown keys (R-02) |
| A photo is replaced later by one taken straight from a phone, with location metadata | The photo test runs in every check (NFR6.3) |
| A YAML trick (anchors expanding to huge values, custom tags) | The safe core schema; any warning stops the build (skeleton NFR5.7) |
| A claim link points off-site to a look-alike page | `link.href` must be an internal path with no scheme and no `..` (R-09) |
| A guessed fact (date, role, URL) is published as true | Unknown facts are `TODO:` drafts, never guesses. NFR7.1 makes them visible |

## Revision 2 re-check (2026-12-17)

No change to U2's NFR requirements. Checked against requirements revisions 2 to 5, Domain Design revision 2 and Units revision 2, and against U2's re-checked functional design:
- NFR6.1 to NFR6.3 (no location, parenthesis email only, clean photo), NFR2.1 (photo alt) and NFR8.1 (no private repository content) hold. Revision 2 adds no field that carries personal data to brand data. The guides and notes are U4's own content files (Writing, ADR-009), so they are not brand data and these rows don't cover them.
- **NFR7.1 (no unfinished text goes live silently) now also covers the identity line.** U2's functional design re-check makes `identityLine` a `TODO:` draft until Oskari rewrites it for FR3.1 rev 2. The existing warning and the launch check catch it, so the requirement needs no new row. NFR7.1 checks only that the `TODO:` marker is gone. Whether the rewritten line names agent graphs and loops (FR3.1 rev 2's pass) is judged at Oskari's content review and by U5's homepage check, not by U2's NFRs.
- NFR11.1 (the format stays readable) holds. The Applied AI link change (`/notes` to `/guides#notes`) and the draft identity line are value changes, not format changes. The schema is unchanged.
- NFR10.5 (keep the 80% line floor) holds. The numbering here is U2's own, and differs from U1's renumbered NFR5.7.
- Unit numbers here predate revision 2; read them with the crosswalk in unit-of-work.md.
