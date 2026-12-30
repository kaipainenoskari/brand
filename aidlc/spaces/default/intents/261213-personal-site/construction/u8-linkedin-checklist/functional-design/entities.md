# Entities: u8-linkedin-checklist

Builds on: `functional-design-questions.md` (Q1 to Q8, all answered "A (recommended)"), `inception/domain-design/components.md` (LinkedInChecklist: ChecklistField, PublishSnapshot, ManualItem), `inception/requirements-analysis/requirements.md` (FR1.2, FR8.1 to FR8.4, NFR6, NFR11), `inception/units-generation/unit-of-work.md` (U8), U2's brand data (`src/lib/brand/schema.ts`, `load.ts`, `drafts.ts`), U4's writing (`src/lib/writing/order.ts`, `paths.ts`, `types.ts`) and U7's render pattern (`src/lib/github/render.ts`, `scripts/github/render.ts`).

LinkedInChecklist owns three entities from Domain Design (ChecklistField, PublishSnapshot, ManualItem) and the value types its flows pass around. Every checklist value comes from brand data and the writing at run time (ADR-006). The Unit stores data in only one place, the committed publish snapshot. It writes two committed files: `out/linkedin.md` and `out/linkedin-published.json`. It has no network access and no token (ADR-005).

```yaml
entities:
  - name: FieldLimit
    description: One LinkedIn length limit, recorded in the repo (Q2 A; components.md "LinkedIn field limits")
    owner: LinkedInChecklist
    identifier: kind
    source: a fixed table in src/lib/linkedin/limits.ts, changed by hand when LinkedIn changes a limit
    attributes:
      - { name: kind, type: enum, required: true, unique: true, allowed: [headline, about, experienceTitle, experienceDescription] }
      - { name: limit, type: integer, required: true, min: 1, constraints: "headline 220, about 2600, experienceTitle 100, experienceDescription 2000" }
      - { name: checked, type: string, required: true, constraints: "one line: where the number came from and when it was checked, e.g. 'third-party list, late 2025; not yet confirmed in LinkedIn's editor'. Updated after Oskari confirms it in LinkedIn's profile editor (U9 by-hand item)" }
    constraints:
      - "the four kinds are the only measured kinds; company, dates and Featured carry no limit (BR2.1)"

  - name: ChecklistField
    description: One piece of text Oskari pastes into LinkedIn, with its length and change mark (FR8.1, FR8.2, FR8.3)
    owner: LinkedInChecklist
    identifier: fieldKey
    source: rendered by the pure field builder from brand data and the writing (BR1.x)
    attributes:
      - { name: fieldKey, type: string, required: true, unique: true, constraints: "one of 'headline', 'about', 'experience/<entry id>/title', 'experience/<entry id>/company', 'experience/<entry id>/dates', 'experience/<entry id>/description', 'featured'; <entry id> is the brand data experience id (kebab-case)" }
      - { name: section, type: string, required: true, constraints: "the checklist section it belongs to: 'Headline', 'About', 'Experience: <organisation>' or 'Featured'" }
      - { name: text, type: string, required: true, constraints: "trimmed; line ends are LF only; never cut, whatever its length (BR2.4)" }
      - { name: length, type: integer, required: false, min: 0, constraints: "Unicode code points of text; set only when limitKind is set (BR2.2)" }
      - { name: limitKind, type: FieldLimit.kind, required: false, constraints: "headline for headline, about for about, experienceTitle for .../title, experienceDescription for .../description; absent for company, dates and featured" }
      - { name: limit, type: integer, required: false, constraints: "FieldLimit.limit of limitKind" }
      - { name: overLimit, type: integer, required: false, min: 0, constraints: "length minus limit when length is greater than limit, else 0" }
      - { name: changed, type: enum, required: true, allowed: [new, changed, same], constraints: "against the snapshot (BR4.1); 'new' for every field when there is no snapshot" }
    constraints:
      - "fields come in checklist order: headline, about, then per experience entry in brand data order title, company, dates, description, then featured (BR1.1)"
      - "no field holds an email address, location or phone number (BR6.3)"
      - "the current position's title is profile.currentRole, a bare job title such as 'Software Engineer' (BR1.5, Oskari's decision R-01 A)"
      - "an experience entry has four keys (title, company, dates, description), refining Q4 A's 'experience/<entry id>' so the changes list can name the changed parts (Q6 A)"

  - name: PublishSnapshot
    description: The field texts as Oskari last pasted them into LinkedIn (FR8.4, Q4 A)
    owner: LinkedInChecklist
    identifier: markedAt
    source: committed file out/linkedin-published.json, written only by bun run linkedin:published (BR5.x)
    attributes:
      - { name: version, type: integer, required: true, allowed: [1], constraints: "the format version; a reader refuses any other value (BR3.3)" }
      - { name: markedAt, type: date, required: true, constraints: "YYYY-MM-DD, the local calendar date on Oskari's computer when the snapshot was written" }
      - { name: fields, type: map of fieldKey to text, required: true, constraints: "every key matches a ChecklistField.fieldKey pattern; values are the texts exactly as rendered; keys written in sorted order" }
    constraints:
      - "the file holds no commit hash: the commit that changes it is its record (Q4 A)"
      - "a missing file means 'never published'; an unreadable, unparsable or wrong-version file stops every command that reads it (BR3.3)"
      - "a format change bumps version and rewrites the committed file in the same commit, dropping no field (NFR11, BR3.5)"

  - name: ManualItem
    description: Something Oskari sets on LinkedIn by hand because it is not text from brand data (FR8.3, Q8 A)
    owner: LinkedInChecklist
    identifier: key
    source: a fixed list in src/lib/linkedin/copy.ts
    attributes:
      - { name: key, type: enum, required: true, unique: true, allowed: [photo, banner, pinned, contact] }
      - { name: label, type: string, required: true, constraints: "photo 'Photo', banner 'Banner', pinned 'GitHub pinned repositories', contact 'Contact info'" }
      - { name: note, type: string, required: false, constraints: "contact: 'email in LinkedIn's own field, never in About'; the others have none" }
    constraints:
      - "the list is fixed and in this order; it is never read from brand data"

  - name: Change
    description: One line of "What changed since the last publish" (FR8.3, Q6 A)
    owner: LinkedInChecklist
    attributes:
      - { name: section, type: string, required: true, constraints: "'Headline', 'About', 'Experience: <organisation>' or 'Featured'" }
      - { name: kind, type: enum, required: true, allowed: [new, changed, removed] }
      - { name: parts, type: list of string, required: false, constraints: "for an experience section marked changed: the parts that differ, from [title, company, dates, description], in that order" }

  - name: ChecklistProblem
    description: One reason the checklist is not ready to mark published. Render and check print it as a warning; mark published refuses on any (BR5.2)
    owner: LinkedInChecklist
    attributes:
      - { name: kind, type: enum, required: true, allowed: [brand-draft, site-address, piece-draft, over-limit, role-mismatch] }
      - { name: where, type: string, required: true, constraints: "a brand data field path such as 'profile.longBio' or 'experience.0.start', a writing file path, or a fieldKey for over-limit" }
      - { name: message, type: string, required: true, constraints: "one line, printed after 'linkedin: '" }

  - name: RenderResult
    description: What one render gives; bun run linkedin, linkedin:check, linkedin:published and U9 all use it
    owner: LinkedInChecklist
    attributes:
      - { name: fields, type: list of ChecklistField, required: true }
      - { name: changes, type: list of Change, required: true, constraints: "empty means 'Nothing changed'" }
      - { name: manual, type: list of ManualItem, required: true }
      - { name: markdown, type: markdown text, required: true, constraints: "the whole out/linkedin.md: UTF-8 without BOM, LF, one trailing newline" }
      - { name: problems, type: list of ChecklistProblem, required: true, constraints: "in a fixed order (BR6.1)" }
```

## Summary

- **FieldLimit** is the limits table: four numbers, each with a note saying where it came from. They are not yet confirmed against LinkedIn's own editor.
- **ChecklistField** is one paste-ready text. The keys are stable, so the snapshot can compare by key. An experience entry is four fields (title, company, dates, description), so the changes list can say which part changed.
- **PublishSnapshot** is the committed `out/linkedin-published.json`: a version, a date, and the texts by key.
- **ManualItem** is the fixed by-hand list: photo, banner, GitHub pinned repositories, and contact info.
- **Change**, **ChecklistProblem** and **RenderResult** are values that exist only while a command runs.
