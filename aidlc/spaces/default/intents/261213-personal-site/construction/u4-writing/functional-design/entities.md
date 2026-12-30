# Entities: u4-writing

Builds on: `functional-design-questions.md` (Q1-Q6, all A, message 114bb9da), `inception/domain-design/components.md` (Writing: Note and Guide), `inception/requirements-analysis/requirements.md` (FR3.3, FR5.1 to FR5.4, NFR13), `inception/units-generation/unit-of-work.md` (U4).

```yaml
entities:
  - name: Guide
    description: One teaching piece. A general part any engineer can use, then "In this build" with this site's real instances (FR5.4).
    source: one Markdown file per guide in the guides folder; the slug is the file name without its extension
    attributes:
      - { name: slug, type: string, required: true, unique: true, constraints: "kebab-case; from the file name" }
      - { name: kind, type: enum, required: true, allowed: [guide], default: guide, constraints: "set by the folder, never written in the file" }
      - { name: title, type: string, required: true, constraints: "non-empty after trimming" }
      - { name: date, type: date, required: true, constraints: "YYYY-MM-DD, a real calendar date" }
      - { name: gist, type: string, required: true, max: 200, constraints: "one line" }
      - { name: sources, type: list of Source, required: false, constraints: "empty or missing gives a warning (BR1.4)" }
      - { name: featured, type: boolean, required: false, default: false }
      - { name: draft, type: boolean, required: false, default: false }
      - { name: workAnchor, type: enum, required: true, allowed: ["#agent-graph", "#loop"] }
      - { name: workedStep, type: string, required: false, constraints: "an export step key: <phase>/<stage>#<n> or construction/<unit>/<stage>#<n> (BR2.4)" }
      - { name: general, type: markdown, required: true, constraints: "body text before the single '## In this build' heading; non-empty" }
      - { name: inThisBuild, type: markdown, required: true, constraints: "body text after that heading; non-empty" }
    constraints:
      - "workAnchor is unique across guides: one guide per Work section (FR5.5)"
      - "the guide whose workAnchor is #loop has a workedStep (BR2.5)"
  - name: Note
    description: A shorter piece: a finding, a talk write-up, an experiment (FR5.1).
    source: one Markdown file per note in the notes folder; the slug is the file name without its extension
    attributes:
      - { name: slug, type: string, required: true, unique: true, constraints: "kebab-case; from the file name" }
      - { name: kind, type: enum, required: true, allowed: [note], default: note }
      - { name: title, type: string, required: true }
      - { name: date, type: date, required: true }
      - { name: gist, type: string, required: true, max: 200 }
      - { name: sources, type: list of Source, required: false }
      - { name: featured, type: boolean, required: false, default: false }
      - { name: draft, type: boolean, required: false, default: false }
      - { name: body, type: markdown, required: true, constraints: "non-empty" }
  - name: Source
    description: One source or credit for a piece (FR5.2).
    attributes:
      - { name: label, type: string, required: true }
      - { name: href, type: url, required: false, constraints: "https:// only" }
      - { name: note, type: string, required: false, constraints: "for example 'talk by Lauren Tan' (C-02)" }
  - name: TermList
    description: The AI-DLC words the general part of a guide must not use (FR5.4, NFR13).
    source: one YAML data file
    attributes:
      - { name: terms, type: list of string, required: true, min: 1, constraints: "unique, case-insensitive; matched as whole words or phrases" }
  - name: WritingIssue
    description: One problem found while loading writing, printed as a build line.
    attributes:
      - { name: severity, type: enum, required: true, allowed: [fatal, warning] }
      - { name: file, type: string, required: true, constraints: "repo-relative path" }
      - { name: field, type: string, required: false }
      - { name: message, type: string, required: true }
relationships:
  - "Guide 1..* Source, Note 1..* Source (zero allowed with a warning)"
  - "Guide 0..1 -> export step (workedStep), resolved and checked by U5"
  - "Guide 1 -> Work section (workAnchor), drawn by U5"
  - "TermList 1 -> Guide.general, checked by the build (warning) and U9 (fails)"
```

**Summary.** Two kinds of piece share one shape: title, date, gist, sources, featured and draft. A guide adds `workAnchor`, an optional `workedStep` and a body split at its one `## In this build` heading. A note has a plain body. `TermList` is the AI-DLC word list. `WritingIssue` is how problems are reported, either stopping the build or warning. The writing holds no export numbers: U5 draws them from the receipts export by `workedStep` (Q1 A).
