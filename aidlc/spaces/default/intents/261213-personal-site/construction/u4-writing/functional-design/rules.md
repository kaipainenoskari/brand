# Rules: u4-writing

Builds on: `entities.md` (this folder), `functional-design-questions.md` (Q1-Q6, all A), `inception/requirements-analysis/requirements.md` (FR3.3, FR5.1 to FR5.4, NFR13), `inception/units-generation/unit-of-work.md` (U4).

```yaml
rules:
  - id: BR1.1
    statement: A piece's front matter must parse, and every object is strict; an unknown key is refused
    category: validation
    applies_to: [Guide, Note]
    trigger: build and tests
    logic: IF the front matter fails to parse OR has a key not in entities.md THEN fatal
    violation: build stops, naming the file and the key
    source: FR5.2
  - id: BR1.2
    statement: Title, date and gist are required; a date is a real YYYY-MM-DD date
    category: validation
    applies_to: [Guide, Note]
    trigger: build
    logic: IF title or gist is empty after trimming, OR date is missing or not a real date THEN fatal
    violation: build stops, naming the file and field
    source: FR5.2
  - id: BR1.3
    statement: The slug comes from the file name and must be kebab-case and unique across guides and notes
    category: validation
    applies_to: [Guide, Note]
    trigger: build
    logic: IF a file name is not kebab-case OR two pieces share a slug THEN fatal
    violation: build stops, naming both files
    source: FR5.2
  - id: BR1.4
    statement: A piece with no sources gets a warning, not a failure
    category: policy
    applies_to: [Guide, Note]
    trigger: build
    logic: IF sources is missing or empty THEN warn "writing: no sources in <file>"
    violation: warning only
    source: FR5.2
  - id: BR1.5
    statement: A source href is https:// only
    category: validation
    applies_to: [Source]
    trigger: build
    logic: IF href is present and does not start with https:// THEN fatal
    violation: build stops, naming the file and source label
    source: FR5.2
  - id: BR1.6
    statement: A body must be non-empty
    category: validation
    applies_to: [Guide, Note]
    trigger: build
    logic: IF the body (or either guide part) is empty after trimming THEN fatal
    violation: build stops, naming the file
    source: FR5.2
  - id: BR1.7
    statement: Drafts are built and listed but warned about; the launch check fails on any draft
    category: policy
    applies_to: [Guide, Note]
    trigger: build; U9 launch check
    logic: IF draft is true THEN warn "writing: draft at <file>"; U9 fails while any draft remains
    violation: warning in the build; failure in U9
    source: FR5.1
  - id: BR2.1
    statement: A guide body has exactly one '## In this build' heading, which splits it into the general part and the In this build part
    category: validation
    applies_to: [Guide]
    trigger: build
    logic: IF the heading (matched as a level-2 heading, text exactly 'In this build') appears zero times or more than once THEN fatal
    violation: build stops, naming the file and the count found
    source: FR5.4
  - id: BR2.2
    statement: workAnchor is '#agent-graph' or '#loop', and each value is used by exactly one guide
    category: validation
    applies_to: [Guide]
    trigger: build
    logic: IF workAnchor is another value OR two guides share one THEN fatal
    violation: build stops, naming the files
    source: FR5.5
  - id: BR2.3
    statement: The general part is checked against the AI-DLC term list; each term found is a warning
    category: policy
    applies_to: [Guide, TermList]
    trigger: build; U9 launch check
    logic: FOR each term, matched case-insensitively as a whole word or phrase, outside fenced code, IF found in the general part THEN warn "writing: AI-DLC term '<term>' in the general part of <file>"; U9 fails on any
    violation: warning in the build; failure in U9
    source: FR5.4, NFR13
  - id: BR2.4
    statement: workedStep, when present, has the shape of an export step key
    category: validation
    applies_to: [Guide]
    trigger: build
    logic: IF workedStep does not match <phase>/<stage>#<n> or construction/<unit>/<stage>#<n> (lower-case slugs, n >= 1) THEN fatal. Whether the step exists and is approved is U5's check
    violation: build stops, naming the file
    source: FR5.4
  - id: BR2.5
    statement: The guide with workAnchor '#loop' must name a workedStep
    category: constraint
    applies_to: [Guide]
    trigger: build
    logic: IF workAnchor is '#loop' AND workedStep is missing THEN fatal
    violation: build stops, naming the file
    source: FR5.4
  - id: BR2.6
    statement: The term list file parses, has at least one term and no duplicates (case-insensitive)
    category: validation
    applies_to: [TermList]
    trigger: build
    logic: IF the list is empty or has a duplicate THEN fatal
    violation: build stops, naming the file and the term
    source: FR5.4
  - id: BR3.1
    statement: Lists are newest date first; on the same date, guides before notes, then title A to Z
    category: calculation
    applies_to: [Guide, Note]
    trigger: every list
    logic: sort by date descending, then kind (guide < note), then title ascending (locale-independent)
    violation: n/a
    source: FR3.3, FR5.3
  - id: BR3.2
    statement: The Guides page order is every guide first, then every note, each group by BR3.1
    category: calculation
    applies_to: [Guide, Note]
    trigger: Guides page list
    logic: guides by BR3.1, then notes by BR3.1
    violation: n/a
    source: FR5.3
  - id: BR3.3
    statement: The latest list is the first three pieces of the combined BR3.1 order, guides and notes together
    category: calculation
    applies_to: [Guide, Note]
    trigger: homepage, GitHub profile
    logic: take the first min(3, count) items of the BR3.1 order
    violation: n/a
    source: FR3.3
  - id: BR3.4
    statement: The featured list is every piece with featured true, in BR3.1 order
    category: calculation
    applies_to: [Guide, Note]
    trigger: LinkedIn checklist (U8)
    logic: filter featured, keep BR3.1 order
    violation: n/a
    source: FR5.1
```

| ID | Rule | Fails how |
|---|---|---|
| BR1.1 | Strict front matter | stops |
| BR1.2 | Title, date, gist required; real date | stops |
| BR1.3 | Kebab-case unique slug from the file name | stops |
| BR1.4 | No sources | warns |
| BR1.5 | Source links https:// only | stops |
| BR1.6 | Non-empty body and parts | stops |
| BR1.7 | Draft flag | warns; U9 fails |
| BR2.1 | Exactly one `## In this build` heading | stops |
| BR2.2 | `workAnchor` valid and one guide each | stops |
| BR2.3 | AI-DLC term in the general part | warns; U9 fails |
| BR2.4 | `workedStep` shape | stops |
| BR2.5 | The `#loop` guide names a worked step | stops |
| BR2.6 | Term list valid | stops |
| BR3.1 | Newest first, guides before notes, then title | n/a |
| BR3.2 | Guides page: guides then notes | n/a |
| BR3.3 | Latest three, combined | n/a |
| BR3.4 | Featured, in order | n/a |

## Content rules checked by Oskari, not by code

Oskari checks these in his content review before launch (NFR7, NFR13):
- The thesis note uses public parts only (C-01).
- The lint-rules note links its source talk and names Lauren Tan where natural (C-02).
- No guide names a vendor product as "the" way.

## Review fixes (iteration 1, READY: 1 Major, 7 Minor)

```yaml
rules_added:
  - id: BR1.8
    statement: A published piece (draft false) may hold no 'TODO:' placeholder
    category: validation
    applies_to: [Guide, Note]
    trigger: build
    logic: IF draft is false AND title, gist, a source label or the body (outside fenced code) contains 'TODO:' THEN fatal
    violation: build stops, naming the file and field
    source: FR5.1, FR5.2
  - id: BR1.9
    statement: File discovery reads only '.md' files in the guides and notes folders, not in subfolders, and never README.md
    category: validation
    applies_to: [Guide, Note]
    trigger: build
    logic: |
      A missing folder, or one with no '.md' files, gives zero pieces and no error (the U9 launch check counts them against FR5.1).
      Any other file (not '.md', or a README.md) gives one warning naming it and is skipped.
      The slug is the file name without '.md' and must match ^[a-z0-9]+(-[a-z0-9]+)*$ (BR1.3).
    violation: warning for a skipped file; BR1.3 for a bad name
    source: FR5.2
  - id: BR2.7
    statement: One line scanner finds headings, fences and inline code for both BR2.1 and BR2.3
    category: validation
    applies_to: [Guide]
    trigger: build
    logic: |
      The file is read as UTF-8, and a leading BOM is dropped. CRLF and LF read the same.
      A fence opens on a line starting with ``` or ~~~ (up to three leading spaces) and closes on the same marker. Lines inside a fence are code.
      The BR2.1 heading is an ATX level-2 heading outside fences: '##', one or more spaces, then 'In this build' (case-sensitive), then optional trailing spaces or closing '#' characters.
      A setext heading ('In this build' underlined with '-') or a level other than 2 with that text is fatal, naming the line: "use '## In this build'".
    violation: build stops, naming the file and line
    source: FR5.4
```

**Changed in place by these fixes**
- **BR2.2.** The logic now also fails when no guide uses one of the two anchors. Each of `#agent-graph` and `#loop` must be used by exactly one guide, once there is at least one guide. With zero guides, nothing fails here; U9 counts them.
- **BR2.3 matching.** Terms are matched case-insensitively against the general part, after the BR2.7 scanner removes fenced code, inline code spans (backtick runs), link URLs and HTML comments. A term matches when it isn't joined to a letter or digit on either side, so `AI-DLC` matches in "AI-DLC's" and in "(AI-DLC)", and `Bolt` doesn't match "Bolton". The spaces inside a phrase term match any run of whitespace, including a line break. Plurals are not derived: the list holds each form it means, for example `Bolt` and `Bolts`.
- **`kind`.** For both Guide and Note, `kind` is set from the folder and never written in the file. A `kind` key in front matter is an unknown key (BR1.1).

## Added by NFR Requirements review (2026-12-18)

```yaml
rules_added:
  - id: BR1.10
    statement: A body has no level-1 heading; the page's one h1 is the title
    category: validation
    applies_to: [Guide, Note]
    trigger: build
    logic: IF the BR2.7 scanner finds an ATX '# ' heading or a setext '=' heading outside fences THEN fatal
    violation: build stops, naming the file and line
    source: NFR2
  - id: BR1.11
    statement: A body holds no raw script, iframe or style markup
    category: validation
    applies_to: [Guide, Note]
    trigger: build
    logic: IF '<script', '<iframe', '<style' or 'style=' appears outside fences and inline code (case-insensitive) THEN fatal
    violation: build stops, naming the file and line
    source: NFR5
  - id: BR1.12
    statement: A piece holds no plain email address, mailto link or utm_ tracking parameter
    category: validation
    applies_to: [Guide, Note]
    trigger: build
    logic: IF the front matter or body contains a plain 'name@domain' address, 'mailto:' or a URL with a 'utm_' query parameter THEN fatal. The parenthesis form name(at)domain is allowed
    violation: build stops, naming the file and line
    source: NFR6
```

**BR2.3 change.** Terms are matched case-sensitively, exactly as written in the list, with the same boundaries as before.
