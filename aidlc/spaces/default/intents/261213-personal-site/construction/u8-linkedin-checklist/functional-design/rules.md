Builds on: `functional-design-questions.md` (Q1 to Q8, all answered "A (recommended)"), `inception/units-generation/unit-of-work.md` (U8), `inception/requirements-analysis/requirements.md` (FR1.2, FR8.1 to FR8.4, FR6.3, NFR6, NFR11), `inception/domain-design/components.md` (LinkedInChecklist, run order) and `decisions.md` (ADR-005, ADR-006, ADR-007), `inception/refined-mockups/mockups.md` ("Off-site outputs"), `ideation/rough-mockups/wireframes.md` ("LinkedIn paste checklist"), U2's brand data code, U4's `src/lib/writing/order.ts` and `paths.ts`, and U7's `src/lib/github/render.ts`, `markdown.ts` and `scripts/github/render.ts`.

# Rules: u8-linkedin-checklist

Terms used below:
- **Render** is the pure function that turns brand data, the writing and the snapshot (or its absence) into a RenderResult. It reads no file, clock or environment itself.
- **Check** is `bun run linkedin:check`.
- **Mark published** is `bun run linkedin:published`.
- **Refuses** means the command exits 1 and has written nothing.

Every pass/fail criterion below can be checked with fixtures and an injected clock and file port, with no network.

```yaml
rules:
  # BR1: where each field comes from (FR8.1, FR1.2, Q1 A, Q8 A)
  - id: BR1.1
    statement: >-
      The checklist has these fields in this order - headline, about, then for each experience entry in brand data file order its title, company, dates and description, then featured
    category: constraint
    applies_to: [ChecklistField]
    trigger: >-
      render
    logic: >-
      fieldKeys are 'headline', 'about', 'experience/<id>/title', 'experience/<id>/company', 'experience/<id>/dates', 'experience/<id>/description' for each experience entry in file order (the order the About page lists them, U5 experienceRows), then 'featured'. Education and projects are not checklist fields
    violation: >-
      a fixture test with three experience entries fails unless the field keys come in exactly this order; a test that reorders the entries in the fixture fails unless the experience fields follow the new order
    source: FR8.1
  - id: BR1.2
    statement: >-
      The headline is the brand data identity line
    category: calculation
    applies_to: [ChecklistField]
    trigger: >-
      render
    logic: >-
      headline.text = profile.identityLine, trimmed
    violation: >-
      a fixture test fails unless the headline text equals the fixture's identityLine
    source: FR8.1, FR1.2
  - id: BR1.3
    statement: >-
      About is the long bio, one blank line, then the "At Smartly" text
    category: calculation
    applies_to: [ChecklistField]
    trigger: >-
      render
    logic: >-
      about.text = trim(profile.longBio) + LF + LF + trim(profile.atSmartly), with every CRLF turned into LF first. Blank lines inside longBio are kept as they are
    violation: >-
      a fixture test with a two-paragraph longBio fails unless about.text is the two paragraphs, a blank line, then atSmartly, with no CR anywhere
    source: FR8.1
  - id: BR1.4
    statement: >-
      Each experience entry gives four fields - title from its role, company from its organisation, dates from start and end, description from its summary
    category: calculation
    applies_to: [ChecklistField]
    trigger: >-
      render
    logic: >-
      title = entry.role (except BR1.5); company = entry.organisation; dates = "<start> – <end>" or "<start> – present" when end is absent (YYYY-MM as stored, en dash with a space each side); description = trim(entry.summary). The dates field is shown so Oskari can check it against LinkedIn's month and year pickers; it is not measured
    violation: >-
      a fixture test fails unless an ended entry gives "2023-01 – 2024-06" and an ongoing one gives "2025-02 – present", and each of the four texts equals its source
    source: FR8.1
  - id: BR1.5
    statement: >-
      The current position's title is the brand data current role, a bare job title such as "Software Engineer", and it must equal that entry's role
    category: validation
    applies_to: [ChecklistField, ChecklistProblem]
    trigger: >-
      render
    logic: >-
      binding (Oskari's decision on review finding R-01, option A, message e47f26b9) - profile.currentRole holds a bare job title, such as "Software Engineer", never a sentence or a company ("Software Engineer at Smartly" is wrong). The current position is the first experience entry in file order with no end. Its title field = profile.currentRole, so changing currentRole changes the checklist (FR1.2, FR8.3). IF that entry's role differs from profile.currentRole THEN a role-mismatch problem names both values, because the site's About page shows the entry's role. IF no entry is ongoing THEN a role-mismatch problem says profile.currentRole has no position to go to, and currentRole appears nowhere else in the checklist
    violation: >-
      FR8.3's own test - a fixture with a snapshot taken from itself, then currentRole changed once, fails unless the changes list holds exactly "Experience: <organisation>: changed (title)"; a fixture where the entry's role and currentRole are both "Software Engineer" fails if any role-mismatch problem is raised, and one where currentRole is "Software Engineer" and role is "Developer" fails unless one role-mismatch problem is raised and mark published refuses; a fixture with every entry ended fails unless one role-mismatch problem is raised
    source: FR1.2, FR8.3
  - id: BR1.6
    statement: >-
      Featured lists the site first, then every piece of writing marked featured, in the writing list order, each as its full site URL
    category: calculation
    applies_to: [ChecklistField]
    trigger: >-
      render
    logic: >-
      items = [Site: links.site] then, for each piece in U4's featured(guides + notes) (the BR3.1 order the Guides page uses), [<title>: <origin><pieceHref(slug)>]. featured.text is the item URLs, one per line, in that order. IF links.site is a draft or not an https origin (U7's siteBase, kind draft or not-origin) THEN the site line shows links.site exactly as stored, each piece line shows its path pieceHref(slug) only, and a problem is raised (BR6.1). Featured has no limit
    violation: >-
      a fixture with site https://example.test and two featured pieces (one guide, one note, different dates) fails unless featured.text is three lines - the origin, then the two piece URLs in featured() order; a fixture with no featured piece fails unless featured.text is the site line only; a fixture with a draft site fails unless the lines are the draft text and two paths and a brand-draft problem names profile.links.site
    source: FR8.1
  - id: BR1.7
    statement: >-
      Rendering is pure and deterministic, and the checklist holds no commit hash, time or clock value
    category: constraint
    applies_to: [RenderResult]
    trigger: >-
      render
    logic: >-
      render(brand, writing, snapshot) reads nothing itself. The only date in the output is the snapshot's markedAt. IF the same inputs are rendered twice on different commits and at different times THEN the markdown is byte-identical
    violation: >-
      a unit test renders one fixture twice with two injected clocks and fails on any byte difference; a test fails unless the three header lines (BR7.2) equal the fixed text with only the markedAt value filled in, and markedAt equals the snapshot's value (or 'never'). Content such as experience dates may hold years and is not searched
    source: FR8.1, FR1.2

  # BR2: limits, counting and over-limit flags (FR8.1, FR8.2, Q2 A, Q7 A)
  - id: BR2.1
    statement: >-
      The four limits live in one table in code, each with a note saying where it came from and when it was checked
    category: constraint
    applies_to: [FieldLimit]
    trigger: >-
      render
    logic: >-
      LIMITS = headline 220, about 2600, experienceTitle 100, experienceDescription 2000, each with a 'checked' note. Today every note says "third-party list, late 2025; not yet confirmed in LinkedIn's editor", because LinkedIn's own help pages could not be read. Company, dates and featured are not measured. Changing a number is a one-line change in that table, and its note is updated in the same commit
    violation: >-
      a test fails unless the table has exactly these four kinds, each with a positive integer and a non-empty note; a test fails if any other module holds one of the four numbers
    source: FR8.1
  - id: BR2.2
    statement: >-
      Length is the number of Unicode code points in the trimmed text, with each line break counting as one
    category: calculation
    applies_to: [ChecklistField]
    trigger: >-
      render
    logic: >-
      length = count of code points of text after BR1 trimming and CRLF-to-LF, so 'é' counts 1, an emoji outside the Basic Multilingual Plane counts 1 (not 2 UTF-16 units), and a blank line between paragraphs counts 2
    violation: >-
      a test fails unless 'aé' is 2, a single astral emoji is 1, 'a\r\nb' is 3 and 'a\n\nb' is 4
    source: FR8.1
  - id: BR2.3
    statement: >-
      Every measured field shows "<length> / <limit>", numbers grouped by thousands with a comma
    category: calculation
    applies_to: [ChecklistField]
    trigger: >-
      render
    logic: >-
      numbers of 1000 or more are written with a comma every three digits counted from the right (1,240 / 2,600), done without any locale API so the output is the same on every machine. The title's figure is on the experience section heading, after the description figure (BR7.4)
    violation: >-
      a test fails unless 87, 1240, 2600 and 12345 format as 87, 1,240, 2,600 and 12,345, and the rendered headline heading shows "105 / 220" for a 105-code-point headline
    source: FR8.1
  - id: BR2.4
    statement: >-
      A field over its limit shows "OVER LIMIT by N" next to its figure and keeps its full text; it raises a warning and fails nothing except mark published
    category: policy
    applies_to: [ChecklistField, ChecklistProblem]
    trigger: >-
      render
    logic: >-
      IF length > limit THEN overLimit = length - limit, the figure reads "<length> / <limit> OVER LIMIT by <N>", the fenced text is the whole text, and an over-limit problem names the field. A field exactly at its limit is not over. bun run linkedin and linkedin:check print the problem as a warning and keep their exit code; mark published refuses (BR5.2)
    violation: >-
      FR8.2's own test - a 230-code-point headline fails unless the heading reads "230 / 220 OVER LIMIT by 10" and the fence holds all 230 code points; a 220-code-point headline fails if any flag appears; a test fails unless linkedin:check exits 0 on an up-to-date file with an over-limit field and prints the warning
    source: FR8.2

  # BR3: the publish snapshot (FR8.4, NFR11, Q4 A)
  - id: BR3.1
    statement: >-
      The snapshot is the committed file out/linkedin-published.json holding version 1, markedAt and the field texts by key
    category: constraint
    applies_to: [PublishSnapshot]
    trigger: >-
      mark published, render
    logic: >-
      the JSON object has exactly the keys version (the number 1), markedAt ("YYYY-MM-DD") and fields (an object of fieldKey to text). It holds no commit hash and nothing but the texts the checklist showed
    violation: >-
      a golden-file test of a written snapshot fails on any difference; a test fails if the file holds any key other than these three
    source: FR8.4
  - id: BR3.2
    statement: >-
      With no snapshot file, the checklist says "never" and every field is new
    category: policy
    applies_to: [PublishSnapshot, ChecklistField, Change]
    trigger: >-
      render
    logic: >-
      IF out/linkedin-published.json does not exist THEN 'Last marked published' reads 'never', every field's changed is 'new', and the changes list holds one 'new' line per section in checklist order
    violation: >-
      FR8.4's first pass test - a fixture with no snapshot fails unless every field is new, the header says never, and there is one 'new' line for each section
    source: FR8.4
  - id: BR3.3
    statement: >-
      A snapshot file that cannot be read, is not valid JSON, has a version other than 1, or breaks BR3.1 stops the command and names the file and the reason
    category: validation
    applies_to: [PublishSnapshot]
    trigger: >-
      every command that reads the snapshot
    logic: >-
      reading out/linkedin-published.json gives exactly one of - absent (BR3.2), valid, or broken. Broken covers read errors other than "not found", invalid JSON, a missing or wrong-typed key, an extra key, version not 1, markedAt not a real YYYY-MM-DD date, a field value that is not a string, or a field key matching no fieldKey pattern. A broken file stops bun run linkedin, linkedin:check and linkedin:published with exit 1, writes nothing, and the message names out/linkedin-published.json and the first reason. It is never treated as absent and never overwritten
    violation: >-
      one test per broken case fails unless the command exits 1, names the file and the reason, and leaves both committed files byte-for-byte unchanged
    source: FR8.4, NFR11
  - id: BR3.4
    statement: >-
      The snapshot is written the same way every time - keys sorted, two-space indent, LF, one trailing newline
    category: constraint
    applies_to: [PublishSnapshot]
    trigger: >-
      mark published
    logic: >-
      top-level keys in the order version, markedAt, fields; the field keys sorted by UTF-16 code units; JSON with two-space indentation; UTF-8 without BOM; LF; one trailing newline
    violation: >-
      a golden-file test fails on any difference; a test that builds the same fields in two insertion orders fails unless both files are byte-identical
    source: NFR11
  - id: BR3.5
    statement: >-
      A change to the snapshot format raises the version and rewrites the committed snapshot in the same commit, keeping every recorded text
    category: policy
    applies_to: [PublishSnapshot]
    trigger: >-
      a code change to the snapshot format
    logic: >-
      a new format ships with a reader for the old version that converts it, and the committed file is converted in that same commit. No field key or text present in the old file is dropped by the conversion. A field is left out of a snapshot only when mark published runs, because then the snapshot holds what was just pasted (BR4.3)
    violation: >-
      Build and Test of any later format change fails unless a test converts a version-1 fixture and finds every old key and text in the result; until then the reader accepts version 1 only (BR3.3)
    source: NFR11

  # BR4: the changes list (FR8.3, FR8.4, Q6 A)
  - id: BR4.1
    statement: >-
      Each field is compared with the snapshot by key on its exact text - new when the key is missing, changed when the text differs, same otherwise
    category: calculation
    applies_to: [ChecklistField]
    trigger: >-
      render
    logic: >-
      for each rendered field, IF the snapshot has no such key THEN new, ELSE IF the texts differ (compared as code units after BR1 normalisation) THEN changed, ELSE same. Nothing else is compared - no case folding, no whitespace collapsing
    violation: >-
      a test fails unless a one-character edit gives changed, an identical text gives same, and a field missing from the snapshot gives new
    source: FR8.3
  - id: BR4.2
    statement: >-
      The changes list has one line per section that is not the same, in checklist order; an experience line names the parts that differ
    category: calculation
    applies_to: [Change]
    trigger: >-
      render
    logic: >-
      sections are Headline, About, each "Experience: <organisation>", Featured. A section whose fields are all new is "<section>: new". A section with any changed field is "<section>: changed", and an experience section adds the changed parts in brackets in the order title, company, dates, description, such as "Experience: Smartly: changed (title, description)". A new field next to existing ones in one section counts as changed with that part named. Sections that are all same are left out
    violation: >-
      a fixture test fails unless changing one entry's summary and role gives exactly one line "Experience: <organisation>: changed (title, description)", and changing the headline gives "Headline: changed" before any experience line
    source: FR8.3
  - id: BR4.3
    statement: >-
      An experience entry in the snapshot but no longer in the brand data is listed as removed, to delete by hand
    category: calculation
    applies_to: [Change]
    trigger: >-
      render
    logic: >-
      for each <id> with snapshot keys 'experience/<id>/...' and no brand data entry of that id, add "Experience: <snapshot company text, or the id when the company key is missing>: removed - delete it on LinkedIn by hand". The company text comes from the snapshot file, so it is made one line (oneLine) and escaped (escapeText) before it is written, as every organisation is (BR7.4). Removed lines come after the last experience section and before Featured, in snapshot key order. They have no section in "Fields". The next mark published leaves those keys out of the new snapshot
    violation: >-
      a fixture whose snapshot has an entry 'bonwal-oy' the brand data no longer has fails unless exactly one removed line names Bonwal Oy and appears before any Featured line; after mark published the snapshot has no 'experience/bonwal-oy/' key; a snapshot company "Acme [x]*\nCo" fails unless the removed line is one line with the brackets and asterisk escaped
    source: FR8.3
  - id: BR4.4
    statement: >-
      When no section is new, changed or removed, the changes list is the single line "Nothing changed"
    category: calculation
    applies_to: [Change]
    trigger: >-
      render
    logic: >-
      IF changes is empty THEN the block under "What changed since the last publish" is "Nothing changed"
    violation: >-
      FR8.4's second pass test - render, mark published, render again with the same inputs; the test fails unless the second render's changes block is exactly "Nothing changed" and every field is same
    source: FR8.4
  - id: BR4.5
    statement: >-
      Each section heading in "Fields" carries the section's change mark, so unchanged sections can be skipped
    category: calculation
    applies_to: [ChecklistField]
    trigger: >-
      render
    logic: >-
      a section that is new or changed gets " - new" or " - changed" at the end of its heading; a same section gets no mark
    violation: >-
      a fixture test fails unless only the changed sections' headings carry a mark, and it is the same word the changes list uses
    source: FR8.3

  # BR5: mark published (FR8.4, Q5 A)
  - id: BR5.1
    statement: >-
      bun run linkedin:published records the current fields as the snapshot with today's date, then rewrites the checklist so it shows "Nothing changed"
    category: policy
    applies_to: [PublishSnapshot, RenderResult]
    trigger: >-
      Oskari runs bun run linkedin:published after pasting
    logic: >-
      load brand data, the writing and the snapshot; render; IF any problem (BR5.2) THEN refuse. ELSE build the new snapshot from the render's fields (every rendered key, nothing else) with markedAt = the injected clock's local date; write out/linkedin-published.json, then render again with the new snapshot and write out/linkedin.md; print the done message. Oskari commits both files together
    violation: >-
      a fixture test with no snapshot and no problems fails unless, after the command, the snapshot holds every rendered field, markedAt is the clock's date, and out/linkedin.md shows "Nothing changed" and that date
    source: FR8.4
  - id: BR5.2
    statement: >-
      Mark published refuses while there is any problem - a draft field it would record, a site address that is not an origin, a featured draft piece, an over-limit field or a role mismatch - and names each
    category: validation
    applies_to: [ChecklistProblem]
    trigger: >-
      mark published
    logic: >-
      IF render.problems is not empty THEN print "linkedin: refusing to mark published: <n> problem(s)", each problem line, then "Nothing written.", exit 1, and leave both files unchanged
    violation: >-
      one test per problem kind fails unless the command exits 1, prints that problem, and both files are byte-for-byte unchanged; with today's brand data (all drafts) the command must refuse
    source: FR8.4, FR8.2
  - id: BR5.3
    statement: >-
      When nothing changed since the snapshot, mark published writes nothing and says so
    category: policy
    applies_to: [PublishSnapshot]
    trigger: >-
      mark published
    logic: >-
      IF there are no problems AND a snapshot exists AND the render's changes list is empty THEN the snapshot is not written, out/linkedin.md is rewritten only when it differs from the render, the command prints "linkedin: nothing changed since <markedAt>; snapshot kept" and exits 0. The date therefore stays the day the texts last changed on LinkedIn
    violation: >-
      a test fails if running mark published twice in a row with different clocks changes either file on the second run
    source: FR8.4
  - id: BR5.4
    statement: >-
      Mark published writes the snapshot first and the checklist second, and a failed write says which file was written
    category: policy
    applies_to: [PublishSnapshot]
    trigger: >-
      mark published
    logic: >-
      IF the snapshot write fails THEN print "linkedin: cannot write out/linkedin-published.json (<reason>). Nothing written." and exit 1. IF the snapshot write succeeds and the checklist write fails THEN print "linkedin: snapshot written, but cannot write out/linkedin.md (<reason>). Run bun run linkedin before you commit." and exit 1. linkedin:check catches a checklist left behind (BR7.3)
    violation: >-
      a test with a file port that fails on the first write fails unless the exit is 1 and the checklist is unchanged; a test failing only the second write fails unless the message says the snapshot was written
    source: FR8.4

  # BR6: problems, privacy and the by-hand items (FR8.3, FR6.3, NFR6, Q8 A)
  - id: BR6.1
    statement: >-
      Problems are the used brand data drafts, the site address, featured draft pieces, over-limit fields and role mismatches, in a fixed order
    category: validation
    applies_to: [ChecklistProblem]
    trigger: >-
      render
    logic: >-
      in this order - (1) brand-draft for each path in brand.drafts (U2's findDrafts, which also counts the 1900-01 placeholder date) that the checklist uses, in file order: profile.identityLine, profile.currentRole, profile.longBio, profile.atSmartly, profile.links.site, experience.<n>.(organisation|role|start|end|summary); (2) site-address when links.site is not a draft and not an https origin; (3) piece-draft for each featured piece with draft true, in Featured order; (4) over-limit for each field over its limit, in checklist order; (5) role-mismatch (BR1.5). Drafts in other paths (for example nowLine or claims) raise nothing here
    violation: >-
      a fixture with one draft of each used kind plus a draft nowLine fails unless the problems come in this order and nowLine is not among them; today's brand data fails unless profile.identityLine is the first problem
    source: FR8.1, FR8.4
  - id: BR6.2
    statement: >-
      The by-hand list is fixed - photo, banner, GitHub pinned repositories, and contact info with its note
    category: constraint
    applies_to: [ManualItem]
    trigger: >-
      render
    logic: >-
      the "By hand" block lists, as tick boxes in this order, "Photo", "Banner", "GitHub pinned repositories" and "Contact info: email in LinkedIn's own field, never in About". It reads nothing from brand data
    violation: >-
      a golden test fails unless the block is exactly these four lines in this order
    source: FR8.3
  - id: BR6.3
    statement: >-
      Neither committed file ever holds an email address, location or phone number
    category: constraint
    applies_to: [RenderResult, PublishSnapshot]
    trigger: >-
      render, mark published
    logic: >-
      the checklist reads no email, location or phone field (brand data has no location or phone; profile.email is not read). The Contact info item names where the email goes, never the address. IF Oskari writes an address into longBio or another used field THEN it is copied as written, but the plain at-sign form is already refused by the brand data repo rule, and U9's privacy check covers the texts
    violation: >-
      a test fails if the field builder reads profile.email (checked by giving a fixture whose email is a sentinel and searching both outputs for it); a test fails if either output of the full fixture holds an '@', '(at)', 'mailto:' or the word 'location'
    source: FR6.3, NFR6

  # BR7: commands and the file (FR8.1, Q3 A)
  - id: BR7.1
    statement: >-
      bun run linkedin writes out/linkedin.md from brand data, the writing and the committed snapshot, with no network, and prints each problem as a warning
    category: policy
    applies_to: [RenderResult]
    trigger: >-
      Oskari runs bun run linkedin
    logic: >-
      load sources and the snapshot (BR3.3 on a broken one), render, print each problem as "linkedin: warning: <message>", write out/linkedin.md, print the done line with the warning count, exit 0. It never writes the snapshot. A loader failure prints its lines and exits 1 without writing. The scripts import nothing that makes network calls
    violation: >-
      a test with today's brand data fails unless the file is written, the exit is 0 and a warning is printed per problem; a lint rule (import restriction) fails if src/lib/linkedin or scripts/linkedin imports fetch wrappers, node:http(s), node:net or scripts/github/api.ts
    source: FR8.1
  - id: BR7.2
    statement: >-
      The checklist's first lines are a generated-file comment and a header naming the command, never a commit hash
    category: constraint
    applies_to: [RenderResult]
    trigger: >-
      render
    logic: >-
      line 1 is "<!-- Generated from brand data by bun run linkedin. Edits here are overwritten. -->", then "# LinkedIn update", then "Built from brand data by bun run linkedin. Last marked published: <markedAt | never>". This refines the mockup's "Built from brand data at <commit>" (Q3 A), so a commit that changes nothing else never makes the file stale
    violation: >-
      the golden test fails on any difference in these lines; BR1.7's fixed three-header-lines test applies
    source: FR8.1
  - id: BR7.3
    statement: >-
      bun run linkedin:check runs inside bun run check and fails when the committed out/linkedin.md differs from a fresh render
    category: validation
    applies_to: [RenderResult]
    trigger: >-
      bun run check, locally and in GitHub Actions on every push
    logic: >-
      render as BR7.1 does without writing; compare with the committed out/linkedin.md after turning CRLF into LF; IF it is missing or differs THEN print "linkedin: out/linkedin.md is out of date; run bun run linkedin and commit it" and exit 1, ELSE print the passed line with the warning count and exit 0. package.json's check runs linkedin:check right after profile:check. Over-limit and draft problems are warnings only here (BR2.4). This is how "the build writes" of FR8.1 is met
    violation: >-
      a test fails unless a stale file gives exit 1 and the message, a missing file gives exit 1, a CRLF copy of a fresh file passes, and an up-to-date file with problems gives exit 0; a test of package.json fails unless check contains linkedin:check after profile:check
    source: FR8.1, FR1.2
  - id: BR7.4
    statement: >-
      The checklist follows the mockups layout, with each field's text in a fenced block that its own text cannot close
    category: constraint
    applies_to: [RenderResult]
    trigger: >-
      render
    logic: >-
      blocks in order - comment, h1, header line, "## What changed since the last publish" with its list, "## Fields" with one h3 per section ("### [ ] Headline   <figure>", "### [ ] About   <figure>", "### [ ] Experience: <organisation>   description <figure> · title <figure>", "### [ ] Featured"), then "## By hand". An experience section shows "Title:", "Company:" and "Dates:" lines, each value in a fence, then the description in a fence. Every fence uses backticks one longer than the longest backtick run in its text, and at least three. Text inside a fence is written as is, never escaped. Every organisation in a heading or a changes line, and the snapshot company text of a removed line (BR4.3), goes through oneLine then escapeText (the shared helpers in src/lib/text/markdown.ts). Headings and list lines are escaped the same way. UTF-8 without BOM, LF, one blank line between blocks, one trailing newline
    violation: >-
      a golden test on a full fixture fails on any difference; a fixture whose About holds a line of three backticks fails unless the fence uses four and the text is unchanged inside it; a fixture whose organisation is "Acme [x]*" with a line break inside fails unless its heading and changes line are each one line with the brackets and asterisk escaped, while the company fence holds the text as written
    source: FR8.1
  - id: BR7.5
    statement: >-
      Every command takes no options except --check on bun run linkedin, and refuses an unknown one
    category: validation
    applies_to: [RenderResult]
    trigger: >-
      any of the three commands
    logic: >-
      linkedin:check is "bun scripts/linkedin/render.ts --check"; linkedin:published takes no options. IF an unknown option is given THEN print "linkedin: unknown option <option>" and exit 1 without reading or writing anything
    violation: >-
      a test fails unless "--force" gives exit 1 and the message on each command, with no file written
    source: FR8.1
```

## Rules summary

| ID | Rule | On violation |
|---|---|---|
| BR1.1 | Field order: headline, about, experience (title, company, dates, description) per entry, featured | test fails |
| BR1.2 | Headline = identityLine | test fails |
| BR1.3 | About = longBio, blank line, atSmartly | test fails |
| BR1.4 | Experience title, company, dates, description from the entry | test fails |
| BR1.5 | Current position's title = currentRole, a bare job title (R-01 A); must equal the entry's role | role-mismatch problem; mark published refuses |
| BR1.6 | Featured: site, then featured writing in list order, as full URLs | draft site is a problem |
| BR1.7 | Pure, deterministic; header holds only markedAt | test fails |
| BR2.1 | Limits table 220 / 2,600 / 100 / 2,000 with check notes | test fails |
| BR2.2 | Length in Unicode code points | test fails |
| BR2.3 | "length / limit" with comma grouping | test fails |
| BR2.4 | OVER LIMIT by N, full text kept, warning only | mark published refuses |
| BR3.1 | Snapshot file, version 1, markedAt, fields | test fails |
| BR3.2 | No snapshot: "never", every field new | test fails |
| BR3.3 | Broken snapshot stops every command | exit 1, nothing written |
| BR3.4 | Snapshot written sorted, two-space, LF | test fails |
| BR3.5 | Format change bumps version, converts, drops nothing | Build and Test fails |
| BR4.1 | Compare by key on exact text | test fails |
| BR4.2 | One line per changed section, parts named | test fails |
| BR4.3 | Removed experience entries listed, delete by hand; company text one line and escaped | test fails |
| BR4.4 | "Nothing changed" when all same | test fails |
| BR4.5 | Section headings carry the change mark | test fails |
| BR5.1 | Mark published writes snapshot then checklist | test fails |
| BR5.2 | Mark published refuses on any problem | exit 1, nothing written |
| BR5.3 | Nothing changed: no write | exit 0 |
| BR5.4 | Snapshot first; a failed write names what was written | exit 1 |
| BR6.1 | Problems and their order; only used drafts | listed |
| BR6.2 | Fixed by-hand list of four | test fails |
| BR6.3 | No email, location or phone in either file | test fails |
| BR7.1 | bun run linkedin writes the file, warns, no network | test or lint fails |
| BR7.2 | Header names the command, no commit hash | golden test fails |
| BR7.3 | linkedin:check inside bun run check fails when stale | check fails |
| BR7.4 | Mockup layout, safe fences, organisations one line and escaped, LF | golden test fails |
| BR7.5 | Unknown options refused | exit 1 |
