# Entities: u2-brand-data

Builds on: `inception/domain-design/components.md` (BrandData entities), `inception/requirements-analysis/requirements.md` (FR1.1, FR3.2, FR4.2, FR6.2-FR6.4), `functional-design-questions.md` (Q1-Q6, all A), and the skeleton's `construction/u1-skeleton/functional-design/functional-spec.md` (brand file at `src/data/brand.yaml`, strict schema).

The brand data file is one YAML document. Every object is strict: an unknown key is refused so a typo never goes unnoticed. A "draft" value is a string that starts with `TODO:` (Q4).

## BrandData (root)

| Field | Type | Rule |
|---|---|---|
| `profile` | Profile | required |
| `claims` | Claim[] | exactly four, ids and order fixed (Q6, R-07) |
| `experience` | ExperienceEntry[] | at least one; file order is page order |
| `education` | EducationEntry[] | at least one; file order is page order |
| `projects` | ProjectMention[] | at least one; file order is page order |

## Profile

| Field | Type | Rule |
|---|---|---|
| `handle` | string | identifier, `kaipainenoskari` |
| `name` | string | non-empty |
| `identityLine` | string | non-empty; the homepage's only h1 (FR3.1) |
| `currentRole` | string | non-empty, may be a draft |
| `nowLine` | string | non-empty, may be a draft; the "now" line for the README (FR7.1) |
| `shortBio` | string | non-empty, at most 160 characters (fits the GitHub bio), may be a draft |
| `longBio` | string | non-empty plain text; blank lines separate paragraphs; may be a draft |
| `atSmartly` | string | non-empty plain text, own practice and lessons only (FR6.1, C-04); may be a draft |
| `email` | string | stored only in the parenthesis form `name(at)domain`; valid once `(at)` is read as `@` (Q2, amended by NFR TS-5) |
| `photo` | Photo | optional until the photo is added (Q3) |
| `links` | Links | required |

There is no location field, and the strict schema refuses one (C-05).

## Photo

| Field | Type | Rule |
|---|---|---|
| `src` | string | repo path under `src/assets/`, a `.jpg` or `.jpeg` file that exists (JPEG only, NFR TS-4) |
| `alt` | string | non-empty alternative text (FR6.4) |

## Links

| Field | Type | Rule |
|---|---|---|
| `github` | string | `https://github.com/` URL |
| `linkedin` | string | `https://www.linkedin.com/` URL |
| `site` | string | `https://` URL; may stay the Vercel address until the domain is chosen |

## Claim

| Field | Type | Rule |
|---|---|---|
| `id` | enum | `ownership`, `trust`, `applied-ai`, `scaling-to-team` |
| `label` | string | non-empty, shown as the card's h2 |
| `statement` | string | the claim sentence, non-empty, may be a draft |
| `summary` | string | up to two sentences, non-empty, may be a draft |
| `receiptKeys` | string[] | the counted receipts the card shows; empty means summary-only by design (Q1) |
| `link` | ClaimLink | the "See the record" target |

## ClaimLink

| Field | Type | Rule |
|---|---|---|
| `text` | string | names where it goes: "See the record", "See the notes", "See 'At Smartly'" |
| `href` | string | an internal site path starting with `/`, optionally with a `#fragment` |

## ExperienceEntry

| Field | Type | Rule |
|---|---|---|
| `id` | string | kebab-case, unique among experience entries |
| `organisation` | string | non-empty |
| `role` | string | non-empty |
| `start` | string | `YYYY-MM` (Q5) |
| `end` | string or empty | `YYYY-MM`, or absent for "now"; not before `start` |
| `summary` | string | one line, non-empty, may be a draft; no client detail (C-03) |

## EducationEntry

| Field | Type | Rule |
|---|---|---|
| `id` | string | kebab-case, unique among education entries |
| `degree` | string | non-empty |
| `institution` | string | non-empty |
| `start` | string | `YYYY-MM` |
| `end` | string or empty | `YYYY-MM`, or absent while studying |

## ProjectMention

| Field | Type | Rule |
|---|---|---|
| `id` | string | kebab-case, unique among projects |
| `name` | string | non-empty |
| `oneLine` | string | one line, non-empty, may be a draft |
| `url` | string | `https://` URL |

## Derived values (not stored)

| Value | From | Used by |
|---|---|---|
| `displayEmail` | `email` as stored (already the parenthesis form) | every page and both generators (FR6.3) |
| `drafts` | every string field that starts with `TODO:`, as field paths | the build's warnings; the launch check (U8) |
| `years` | `start`/`end` as years, `end` absent shown as "now" | the About page |
