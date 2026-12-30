Builds on: `functional-design-questions.md` (Q1 to Q7, all answered "A", message f2bda09e), `inception/units-generation/unit-of-work.md` (U9), `inception/requirements-analysis/requirements.md` (FR9.1, FR9.2, FR5.1, FR5.2, FR5.4, FR5.5, NFR13), `inception/domain-design/components.md` (ConsistencyCheck) and `decisions.md` (ADR-003, ADR-006, ADR-007), the hand-offs U2 to U8 left for U9, and the code named in `entities.md`.

# Rules: u9-consistency-check

Terms used below:
- **Launch** is `bun run launch`, the command this Unit adds (Q1 A).
- **Check** is `bun run check`, unchanged by this Unit.
- **Normalised text** is text as a reader sees it, with every run of white space (spaces, tabs, line ends) turned into one space and the ends trimmed. "As a reader sees it" means HTML entities decoded once in built pages, Markdown backslash escapes removed in the README, and brand data taken as written (BR2.1).
- **Marker** is a `data-testid` attribute on a built element, the convention the site already uses (`claim-link-<id>`, `contact-github`, `see-work-link`, `guide-back-link`).
- **Draft** is a brand data value starting `TODO:`, a `1900-01` placeholder date, or a piece with `draft: true` (U2, U4).

Every pass/fail criterion below can be checked with fixtures: a small `dist/` folder, a fixture brand data object, a fixture export, and injected process, file and clock ports. No test needs the network or a real build.

```yaml
rules:
  # BR1: the command, its order and its exit code (Q1 A, Q2 A, ADR-007)
  - id: BR1.1
    statement: >-
      The launch check is its own command, bun run launch, and nothing that runs on a push or on the host runs it
    category: policy
    applies_to: [LaunchRun]
    trigger: >-
      package.json, check.yml, the Vercel build
    logic: >-
      package.json gains "launch": "bun scripts/launch/run.ts". The check script, .github/workflows/check.yml and the Vercel build command stay as they are and never call launch
    violation: >-
      a test fails if any other package.json script, any workflow file under .github/workflows/ or vercel.json's buildCommand runs the launch command. A name, a comment or another tool's launch() call is fine. The exact pattern is in infrastructure-design/cicd-pipeline.md, 'What changes in the repository's configuration'
    source: FR9.2
  - id: BR1.2
    statement: >-
      Launch runs in this order - staleness test, bun run check, items 1 to 8, the by-hand list, the summary
    category: policy
    applies_to: [LaunchRun]
    trigger: >-
      launch starts
    logic: >-
      record startedAt; take the staleness (BR1.3); run bun run check as a child process with its output passed straight through (BR1.4); IF it passed THEN run every item function in number order, then print the report (BR10)
    violation: >-
      a test with a fake process port fails unless the staleness port is called before the process port, and the item functions only after the process port reports success
    source: FR9.1, FR9.2
  - id: BR1.3
    statement: >-
      The staleness test is taken before the build, and its result is kept for item 8 rather than stopping the run
    category: calculation
    applies_to: [LaunchRun]
    trigger: >-
      launch starts
    logic: >-
      load the export and take current = currentDigest() (U3); IF either throws (a malformed record file or export) THEN staleness = error and its message is kept ELSE IF current is null THEN staleness = audit-missing ELSE IF isStale(export.recordsDigest, current) THEN stale ELSE current
    violation: >-
      fixture tests for the four cases fail unless staleness is error, audit-missing, stale and current, and none of them stops the run
    source: FR9.1
  - id: BR1.4
    statement: >-
      When bun run check fails, launch stops before any item and says so
    category: policy
    applies_to: [LaunchRun]
    trigger: >-
      the child bun run check exits
    logic: >-
      IF its exit code is not 0 THEN print "Launch check stopped: bun run check failed. Fix it and run bun run launch again." and exit 1 with no item lines and no by-hand list. IF the person interrupts (Ctrl+C) THEN the child is stopped, launch prints "Launch check interrupted" and exits 130
    violation: >-
      a fake process port that exits 1 fails the test unless the output has the stop line, no item line, and exit code 1
    source: FR9.2
  - id: BR1.5
    statement: >-
      After a passing check, every item runs, even after an earlier one fails
    category: policy
    applies_to: [CheckItem]
    trigger: >-
      bun run check passed
    logic: >-
      each item function runs inside its own guard; an unexpected error inside one item becomes a FAIL of that item with the problem "could not check: <error message>", and the next item still runs
    violation: >-
      a fixture where item 2 throws fails the test unless items 1 and 3 to 8 still report and item 2 is FAIL with the could-not-check line
    source: FR9.2
  - id: BR1.6
    statement: >-
      Launch exits 0 only when bun run check passed and all eight items pass; by-hand items never change the exit code
    category: calculation
    applies_to: [LaunchRun]
    trigger: >-
      launch ends
    logic: >-
      exitCode = 0 IF precheck is passed AND every item status is PASS; 130 IF interrupted; otherwise 1. Launch takes no arguments - IF one is given THEN print "Launch check takes no options: '<argument>'" and exit 1 before the staleness or the check runs. An error outside the items prints "Launch check failed: <error message>" and exits 1
    violation: >-
      tests for all-pass (0), one FAIL (1), all-pass with twelve by-hand lines (0), an argument (1, with no port called) and an error outside the items (1) fail on any other code
    source: FR9.2
  - id: BR1.7
    statement: >-
      Launch writes no file, changes nothing in git and makes no network call
    category: constraint
    applies_to: [LaunchRun]
    trigger: >-
      always
    logic: >-
      launch has no write port and no fetch; it only reads files, through the loaders of U2 to U5 and its own read-only port. Files written by the child bun run check (dist/, .astro/, coverage/, caches under node_modules/) are the check's own. It never runs bun run receipts, profile, linkedin or linkedin:published, and never creates a tag
    violation: >-
      a test that records every node:fs and node:fs/promises call of a full fixture run fails if any write or delete call is made (NFR8.10, NFR11.20); a lint import rule fails if src/lib/launch/ or scripts/launch/ imports node:http, node:https, fetch helpers or a writing function from node:fs
    source: FR9.2
  - id: BR1.8
    statement: >-
      An item that finds nothing to compare fails; it never passes by default
    category: validation
    applies_to: [CheckItem]
    trigger: >-
      an item function runs
    logic: >-
      IF a page the item needs is not in dist/ or does not parse THEN problem "<page>: page not built or not readable". IF a list the item walks is empty (claims, experience or education entries, guides, built pages) THEN problem "nothing to compare: no <what>". A missing marker or line is a problem of its own rule. The pages each item needs are in NFR10.41's table
    violation: >-
      fixtures without dist/work/index.html, without claims, without experience entries and without guides fail the test unless every item that needs them is FAIL with that line
    source: FR9.1

  # BR2: item 1, identity line and current role (Q3 A)
  - id: BR2.1
    statement: >-
      Values are compared as normalised text, exactly
    category: validation
    applies_to: [ComparedValue]
    trigger: >-
      items 1 to 4
    logic: >-
      each side is first turned into the text a reader sees - built page text has its HTML entities decoded once; README text has its Markdown backslash escapes removed and no entities decoded; brand data and fields.json values are taken as written. Then white space is collapsed and the ends trimmed on both sides, and they match only if the strings are identical. Case, punctuation and dashes are not changed
    violation: >-
      tests fail unless page text "A&amp;B  x\n" and README text "A\&B x" both match brand data "A&B x", brand data "A&amp;B" does not match page text "A&amp;B", and "Software engineer" does not match "Software Engineer"
    source: FR9.1
  - id: BR2.2
    statement: >-
      The identity line on Home and in the README is the brand data identity line
    category: validation
    applies_to: [CheckItem]
    trigger: >-
      item 1
    logic: >-
      Home: the text of the h1 of dist/index.html (where Home shows the identity line today) equals profile.identityLine. README: the first paragraph after the '# <name>' heading of out/github/README.md, with its Markdown escapes removed (BR2.1), equals profile.identityLine. A missing marker or paragraph is a problem "identity line not found"
    violation: >-
      a fixture whose Home shows a different identity line fails item 1 with a problem naming index.html; one whose README shows it fails naming out/github/README.md
    source: FR9.1, FR1.2
  - id: BR2.3
    statement: >-
      The current role is the same everywhere - brand data currentRole, the role of the ongoing experience entry on About, and the first line of the README's Now block
    category: validation
    applies_to: [CheckItem]
    trigger: >-
      item 1
    logic: >-
      the ongoing entry is the first experience entry with no end date (U8's rule). IF none THEN problem "no current position: every experience entry has an end date" at experience. ELSE currentRole must equal that entry's role in brand data, the title shown in its About row (the row-title element inside the row marked experience-<id>, BR3.1), and the first paragraph under '## Now' in the README, with its Markdown escapes removed (BR2.1). currentRole is a bare job title (U8 R-01 A); Oskari's is "Software Engineer"
    violation: >-
      fixtures where currentRole is "Software Engineer" and the ongoing entry's role is "Engineer", or the README Now line differs, fail item 1 with one problem per mismatch
    source: FR9.1, FR1.2
  - id: BR2.4
    statement: >-
      The GitHub profile fields carry the same name and short bio as brand data
    category: validation
    applies_to: [CheckItem]
    trigger: >-
      item 1
    logic: >-
      out/github/fields.json name equals profile.name and bio equals profile.shortBio
    violation: >-
      a fixture fields.json with another bio fails item 1 naming out/github/fields.json
    source: FR9.1
  - id: BR2.5
    statement: >-
      Item 1's LinkedIn part is a by-hand line
    category: policy
    applies_to: [CheckItem]
    trigger: >-
      item 1
    logic: >-
      byHandLine = "Confirm on LinkedIn: the headline is the identity line, and the current position's title is '<currentRole>'"
    violation: >-
      a test fails unless item 1 carries the line with the current role filled in, and the line does not change the exit code
    source: FR9.2

  # BR3: item 2, experience and education (Q3 A)
  - id: BR3.1
    statement: >-
      About shows every experience and education entry of brand data, in the same order, with the same text
    category: validation
    applies_to: [CheckItem]
    trigger: >-
      item 2
    logic: >-
      in dist/about/index.html, the rows marked experience-<id> come in brand data order, then the rows marked education-<id> in brand data order. Inside each row, four sub-element markers hold the values (R-02 fix): row-title (the strong), row-subtitle (the muted span), row-dates (the dates paragraph) and row-summary (the summary paragraph). Each is read as normalised text (BR2.1) and compared with U5's experienceRows or educationRows - title = role or degree, subtitle = organisation or institution, dates = dateRange(start, end) with U5's NOW word for an ongoing entry, summary = summary. An entry whose summary is null (every education entry) must have no row-summary element; one that has a summary must have exactly one. A missing, extra or reordered row, or a missing or extra sub-element, is a problem naming the entry id and the part
    violation: >-
      fixtures with a missing row, an extra row, two swapped rows, a changed summary, an education row with a stray row-summary, and an ongoing entry whose dates do not end with the NOW word each fail item 2 with a problem naming the entry id and the part
    source: FR9.1
  - id: BR3.2
    statement: >-
      The README has no experience or education list, and item 2 says so without failing
    category: policy
    applies_to: [CheckItem]
    trigger: >-
      item 2
    logic: >-
      item 2 adds the note "README: not in the README, by design (it mirrors Home)"; nothing in the README is compared for item 2
    violation: >-
      a test fails unless item 2 passes on a fixture where About matches, and its output has the note line
    source: FR9.1
  - id: BR3.3
    statement: >-
      Item 2's LinkedIn part is a by-hand line
    category: policy
    applies_to: [CheckItem]
    trigger: >-
      item 2
    logic: >-
      byHandLine = "Confirm on LinkedIn: each experience section matches out/linkedin.md, and education matches the About page"
    violation: >-
      a test fails unless item 2 carries this line
    source: FR9.2

  # BR4: item 3, every claim links to its proof (Q3 A)
  - id: BR4.1
    statement: >-
      Every claim on Home links to the claim's own target, and that target exists in the build
    category: validation
    applies_to: [CheckItem]
    trigger: >-
      item 3
    logic: >-
      FOR each claim in brand data, the element marked claim-link-<id> in dist/index.html exists, its text equals claim.link.text and its href points to the same page and anchor as claim.link.href (a trailing slash before '#' is ignored). The target page exists in dist/ and has an element whose id is the anchor
    violation: >-
      fixtures with a missing claim link, a link to '/work#nowhere', and a link to a page not built each fail item 3 naming the claim id
    source: FR9.1
  - id: BR4.2
    statement: >-
      Every claim in the README links to the same target on the site
    category: validation
    applies_to: [CheckItem]
    trigger: >-
      item 3
    logic: >-
      FOR each claim, the README's '## The proof' line for its label ends with a Markdown link whose text is claim.link.text and whose URL is links.site joined with claim.link.href. A claim shown as plain text (because links.site is still a draft) is a problem "README claim <id> has no link"
    violation: >-
      today's README (drafts, no links) fails item 3 with four such problems; a fixture with a real site address and correct links passes
    source: FR9.1
  - id: BR4.3
    statement: >-
      Item 3's LinkedIn part is a by-hand line
    category: policy
    applies_to: [CheckItem]
    trigger: >-
      item 3
    logic: >-
      byHandLine = "Confirm on LinkedIn: About makes no claim the site does not back, and Featured links to the site"
    violation: >-
      a test fails unless item 3 carries this line
    source: FR9.2

  # BR5: item 4, the three link to each other (Q4 A)
  - id: BR5.1
    statement: >-
      Every built page links to GitHub and LinkedIn with the exact brand data URLs
    category: validation
    applies_to: [CheckItem]
    trigger: >-
      item 4
    logic: >-
      Home, Guides, Work and About must be in dist/ (BR1.8). On every .html page in dist/, the elements marked contact-github and contact-linkedin are links whose href equals profile.links.github and profile.links.linkedin. A draft URL (shown as text, no link) is a problem "<page>: LinkedIn link is a draft (profile.links.linkedin)"; a problem repeated on every page is reported once with "on every page"
    violation: >-
      a fixture where one page's GitHub link differs fails naming that page; today's brand data fails with one draft problem "on every page"
    source: FR9.1, FR9.2
  - id: BR5.2
    statement: >-
      The GitHub profile links to the site and to LinkedIn with the exact brand data URLs
    category: validation
    applies_to: [CheckItem]
    trigger: >-
      item 4
    logic: >-
      out/github/fields.json website equals profile.links.site; the README's Contact line has a link to profile.links.linkedin and a link to the origin of profile.links.site. Neither value may be a draft
    violation: >-
      fixtures with a draft site address, a wrong website and a missing LinkedIn link each fail item 4 naming the file
    source: FR9.1
  - id: BR5.3
    statement: >-
      No link is fetched; only URLs are compared
    category: constraint
    applies_to: [CheckItem]
    trigger: >-
      item 4
    logic: >-
      item 4 compares strings only (BR1.7). Whether the live pages answer, and whether LinkedIn links back, is checked by hand
    violation: >-
      covered by BR1.7's no-network test
    source: FR9.2
  - id: BR5.4
    statement: >-
      Item 4's LinkedIn part is a by-hand line
    category: policy
    applies_to: [CheckItem]
    trigger: >-
      item 4
    logic: >-
      byHandLine = "Confirm on LinkedIn: contact info lists the site '<links.site>' and GitHub '<links.github>'"
    violation: >-
      a test fails unless item 4 carries the line with both URLs filled in
    source: FR9.2

  # BR6: item 5, proof warnings (ADR-003)
  - id: BR6.1
    statement: >-
      Item 5 runs U3's proof rules itself on the numbers the fresh build showed, and also fails on every number the build could not draw
    category: validation
    applies_to: [CheckItem]
    trigger: >-
      item 5
    logic: >-
      read .astro/shown-numbers.json. (a) call proofWarnings({ claims, receipts, shown: file.numbers, commit: file.commit, exported }) from src/lib/receipts/proof.ts; (b) turn each entry of file.unresolved into an untraceable-number warning with unresolvedWarnings(), the same pure function the build's checkCollected uses (U5 change, R-01 fix), so its text is the build's own ("page <page>: <key> is not in the export" or "... was not drawn: <reason>"). Each warning from (a) and (b) is one problem with formatProofWarning's text. The build log is never read (ADR-003)
    violation: >-
      fixtures with an untraceable number, a claim with no receipt, only two backed claims, and a file whose unresolved list holds one diagram number each fail item 5 with the matching line; a fixture with an empty unresolved list and clean numbers passes
    source: FR9.1, NFR13
  - id: BR6.2
    statement: >-
      The shown-numbers list must come from the build this run made
    category: validation
    applies_to: [CheckItem]
    trigger: >-
      item 5
    logic: >-
      IF .astro/shown-numbers.json is missing, does not parse, has no unresolved list, or its builtAt is earlier than the run's startedAt THEN item 5 fails with "shown numbers not from this run's build" and no proof rule runs
    violation: >-
      a fixture with builtAt one second before startedAt, and one without the unresolved key, each fail item 5 with that line
    source: FR9.1

  # BR7: item 6, the guide checks (FR5.4, FR5.5, NFR13)
  - id: BR7.1
    statement: >-
      Each guide links to its Work section, and each Work section links back to its guide
    category: validation
    applies_to: [CheckItem]
    trigger: >-
      item 6
    logic: >-
      FOR each guide with workAnchor '#agent-graph' or '#loop': its built page has a link marked see-work-link pointing to /work/ with that anchor; and in dist/work/index.html, the part from the h2 whose id is that anchor to the next h2 holds a link marked guide-back-link pointing to /guides/<slug>/. Each missing direction is one problem
    violation: >-
      fixtures with the guide's Work link removed, and with the Work back link pointing to another guide, each fail item 6 naming the page
    source: FR5.5
  - id: BR7.2
    statement: >-
      A guide's general part uses no AI-DLC term
    category: validation
    applies_to: [CheckItem]
    trigger: >-
      item 6
    logic: >-
      FOR each guide, split it with U4's splitGuide and run findTerms on the general lines with the term list src/data/aidlc-terms.yaml (case-sensitive, code ignored, as U4 BR2.3). Each hit is a problem "<file> line <n>: AI-DLC term '<term>' in the general part"
    violation: >-
      a fixture guide using "Bolt" in its general part fails item 6 with the file and line; the same word inside a code fence passes
    source: FR5.4, NFR13
  - id: BR7.3
    statement: >-
      Every link in a guide's "In this build" section resolves
    category: validation
    applies_to: [CheckItem]
    trigger: >-
      item 6
    logic: >-
      on each built guide page, take every link inside the "In this build" section (from its h2 to the next h2). A site link must name a built page and, when it has one, an anchor that exists there. A repository link must pass U5's record-link rule (an existing path at the export's commit, or the export's commit); scripts/launch/pages.ts runs that rule over the whole guide page, which holds the section, and hands its problems to item 6. Any other link must be https and is not fetched
    violation: >-
      fixtures with a link to '/work/#nowhere' and a record link to a missing file each fail item 6 naming the guide page
    source: FR5.4, NFR13
  - id: BR7.4
    statement: >-
      The worked loop step's approval is not checked again here
    category: policy
    applies_to: [CheckItem]
    trigger: >-
      item 6
    logic: >-
      U5's guide check stops the build when a worked step is missing, not reviewed or not approved (U5 BR3.1), so a passing bun run check already proves it. Item 6 adds the note "worked steps: proved by bun run check"
    violation: >-
      a test fails unless item 6 carries the note
    source: FR5.4

  # BR8: item 7, nothing left in draft (Q5 A)
  - id: BR8.1
    statement: >-
      No brand data value is a draft, and the photo is set
    category: validation
    applies_to: [CheckItem]
    trigger: >-
      item 7
    logic: >-
      every path findDrafts reports (TODO: values and 1900-01 dates) is one problem "draft at <path>" with place src/data/brand.yaml; IF profile.photo is absent THEN problem "photo missing"
    violation: >-
      today's brand data fails item 7 with one problem per draft path; a fixture with none and a photo passes
    source: FR9.1
  - id: BR8.2
    statement: >-
      No guide or note is a draft, and every one lists its sources
    category: validation
    applies_to: [CheckItem]
    trigger: >-
      item 7
    logic: >-
      FOR each piece from U4's loader, IF draft is true THEN problem "draft: true"; IF it lists no source THEN problem "no sources"; place is the piece's file. Read from the loaded pieces, never from warning text
    violation: >-
      fixtures with one draft note and one guide without sources each fail item 7 naming the file
    source: FR5.2
  - id: BR8.3
    statement: >-
      Two guides and at least three notes are published
    category: validation
    applies_to: [CheckItem]
    trigger: >-
      item 7
    logic: >-
      count pieces that are not drafts. IF guides is not 2 THEN problem "<n> guides published; launch needs 2"; IF notes is less than 3 THEN problem "<n> notes published; launch needs 3"
    violation: >-
      fixtures with one guide, and with two notes, each fail item 7 with the count line
    source: FR5.1
  - id: BR8.4
    statement: >-
      The GitHub and LinkedIn renders report no problem
    category: validation
    applies_to: [CheckItem]
    trigger: >-
      item 7
    logic: >-
      call U7's render(brand, writing) and U8's render(brand, writing, snapshot) in memory; each problem they report (drafts, site address, role mismatch, a LinkedIn field over its limit) is one item 7 problem with the render's own message and place. A problem already listed by BR8.1 for the same path is listed once
    violation: >-
      a fixture whose About text is over LinkedIn's limit fails item 7 with the OVER LIMIT message; a fixture with no problems passes
    source: FR9.1

  # BR9: item 8, receipts are current
  - id: BR9.1
    statement: >-
      The receipts export matches the record, and the audit folder is there
    category: validation
    applies_to: [CheckItem]
    trigger: >-
      item 8
    logic: >-
      from BR1.3: current passes; stale fails with "receipts: export is stale; run bun run receipts, then commit"; audit-missing fails with "receipts: audit log not found; the export can't be checked"; error fails with "could not check: <the kept message>". This is the only place a stale export fails anything (U3)
    violation: >-
      fixtures for stale, audit-missing and error each fail item 8 with their line; current passes
    source: FR9.1

  # BR10: the report (Q6 A)
  - id: BR10.1
    statement: >-
      Each item prints one result line, then its problems, notes and by-hand line indented below
    category: policy
    applies_to: [CheckItem]
    trigger: >-
      report
    logic: >-
      line '<STATUS>  <n>. <name>' with STATUS PASS or FAIL padded to 7 characters; then for each problem '        <place>: <message>'; then each note '        note: <text>'; then, for items 1 to 4, '  BY HAND  <byHandLine>'
    violation: >-
      a golden-output test of a fixture run with one FAIL, one note and one by-hand line fails on any difference
    source: FR9.2
  - id: BR10.2
    statement: >-
      After the items, the by-hand list prints in its four groups, then one summary line
    category: policy
    applies_to: [LaunchRun]
    trigger: >-
      report
    logic: >-
      heading 'By hand (these never fail the check)'; for each group its title, then '  [ ] <text>' per item. Then 'Launch check: <p> of 8 automatic items pass; <m> by-hand items to confirm'. When exitCode is 0 the summary adds '. Ready once the by-hand items are done.'
    violation: >-
      the golden-output test fails on any difference
    source: FR9.2
  - id: BR10.3
    statement: >-
      Build warnings that no item covers stay notes of bun run check and are not repeated
    category: policy
    applies_to: [LaunchRun]
    trigger: >-
      report
    logic: >-
      a cut diagram label, the Work page size warning and any other build warning not named in BR6 to BR9 (an unresolved or untraceable number is named in BR6.1 and always fails) is shown only in the check output printed above the report, and fails nothing
    violation: >-
      a test with a fixture whose only issue is a cut label fails unless every item passes
    source: FR9.1
  - id: BR10.4
    statement: >-
      The report never prints a plain email address, a token or an environment value
    category: constraint
    applies_to: [ItemProblem]
    trigger: >-
      report
    logic: >-
      U9 has its own masking step in src/lib/launch/text.ts, which replaces the at sign of any address-like text with "(at)". Quoted expected and found values are masked first and then cut to 80 characters; every whole line is masked again just before printing and is not cut. So Oskari's address is only ever shown as oskari.kaipainen(at)hotmail.com. U2's normaliseForEmail is not used, because it turns text into the plain form. Launch reads no environment variable; the child check reads what it reads today
    violation: >-
      a fixture whose identity line contains a plain address, and one whose address crosses the 80th character, each fail the test unless the printed problem shows only the (at) form
    source: FR9.1

  # BR11: the by-hand list (Q7 A)
  - id: BR11.1
    statement: >-
      The by-hand list is one fixed list in src/lib/launch/copy.ts, printed in four groups
    category: policy
    applies_to: [ByHandItem]
    trigger: >-
      report, after a passing bun run check
    logic: >-
      groups and order - linkedin, before-announcing, content-review, housekeeping - with the items in functional-spec.md "The by-hand list". Group 1 adds one line per field section of U8's render() (headline, About, each experience entry, Featured), plus the four U8 by-hand items (photo, banner, pinned repositories, contact info). IF U8's render can't run because an input did not load THEN those section lines are replaced by one line "LinkedIn sections could not be listed: <error message>" and the rest of the list still prints. Group 3 covers every place with hand-written public words, src/lib/diagrams/general.ts, src/components/ and src/layouts/ included
    violation: >-
      a test fails unless the groups come in this order, group 1 has one line per U8 section in U8's order, and every path group 3 names exists
    source: FR9.2
  - id: BR11.2
    statement: >-
      Leftover temporary files are named, never deleted
    category: policy
    applies_to: [ByHandItem]
    trigger: >-
      report
    logic: >-
      list files in out/ (and out/github/) whose name matches '.*.tmp'; the housekeeping line reads "Delete leftover temporary files: <paths>" when any are found, else "No leftover temporary files in out/" with no tick box
    violation: >-
      a fixture with out/.linkedin.md.tmp fails the test unless the line names it and the file still exists afterwards
    source: FR9.2
```

## Rules summary

| ID | Rule | Item |
|---|---|---|
| BR1.1 | `bun run launch` is its own command; never in check, CI or the host build | run |
| BR1.2 | Order: staleness, `bun run check`, items 1 to 8, by-hand list, summary | run |
| BR1.3 | Staleness taken before the build, kept for item 8 | run |
| BR1.4 | A failed check stops launch before any item | run |
| BR1.5 | Every item runs, even after a failure | run |
| BR1.6 | Exit 0 only when the check and all eight items pass; an argument is refused | run |
| BR1.7 | No file written, no git change, no network | run |
| BR1.8 | An item with nothing to compare fails | 1-7 |
| BR2.1 | Compare normalised text exactly | 1-4 |
| BR2.2 | Identity line on Home and in the README | 1 |
| BR2.3 | Current role: brand data, About's ongoing entry, README Now | 1 |
| BR2.4 | GitHub fields: name and short bio | 1 |
| BR2.5 | LinkedIn headline and title by hand | 1 |
| BR3.1 | About shows every entry, in order, with the same text | 2 |
| BR3.2 | README has none, by design; a note | 2 |
| BR3.3 | LinkedIn experience and education by hand | 2 |
| BR4.1 | Home claim links reach an existing target | 3 |
| BR4.2 | README claim links reach the same target on the site | 3 |
| BR4.3 | LinkedIn claims and Featured by hand | 3 |
| BR5.1 | Every page links to GitHub and LinkedIn exactly | 4 |
| BR5.2 | GitHub profile links to the site and LinkedIn | 4 |
| BR5.3 | Nothing fetched | 4 |
| BR5.4 | LinkedIn contact info by hand | 4 |
| BR6.1 | Proof rules on the fresh shown numbers, plus every undrawn number | 5 |
| BR6.2 | Shown numbers must be from this run's build | 5 |
| BR7.1 | Guide and Work link both ways | 6 |
| BR7.2 | No AI-DLC term in a general part | 6 |
| BR7.3 | Every "In this build" link resolves | 6 |
| BR7.4 | Worked step approval proved by the check | 6 |
| BR8.1 | No brand draft; photo set | 7 |
| BR8.2 | No draft piece; every piece has sources | 7 |
| BR8.3 | Two guides, at least three notes | 7 |
| BR8.4 | GitHub and LinkedIn renders report no problem | 7 |
| BR9.1 | Export current; audit folder present | 8 |
| BR10.1 | One line per item, details indented | report |
| BR10.2 | By-hand groups, then the summary | report |
| BR10.3 | Other build warnings stay notes | report |
| BR10.4 | No plain email, token or environment value printed | report |
| BR11.1 | One fixed by-hand list in four groups | by hand |
| BR11.2 | Leftover tmp files named, never deleted | by hand |

## Corrections from NFR Requirements (2026-12-22)

The rule bodies above are corrected where the code showed something else. The full list with reasons is in `functional-spec.md` under the same heading. Changed here: BR1.3, BR1.6, BR1.7, BR2.1, BR2.2, BR2.3, BR5.1, BR7.3, BR9.1, BR10.4 and BR11.1, plus the new BR1.8. No answer to Q1 to Q7 and no accepted assumption changes.

**Correction from Code Generation (2026-12-28).** BR1.1's `violation` said "names launch", which also caught harmless text such as a job name or a comment. It now names what must not happen, running the command, and matches NFR10.38 as corrected on 2026-12-28. BR1.1's `statement` and `logic` stay.
