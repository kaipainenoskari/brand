# Frontend components: u1-skeleton

Builds on: `functional-spec.md` (this folder), `inception/refined-mockups/interaction-spec.md` (ReceiptCard), `inception/refined-mockups/mockups.md` (homepage), `inception/domain-design/components.md` (Site, ADR-006).

The skeleton renders one page with browser defaults: no design tokens, no font, no client JavaScript. The components are the first real versions of the ones Unit 5 finishes.

## Hierarchy

```
BaseLayout            (html lang="en", title, meta description, <main>)
└── HomePage          (src/pages/index.astro)
    ├── h1            identity line
    └── ReceiptCard   one per claim (the skeleton has one: Ownership)
```

## BaseLayout

| Input | Source | Notes |
|---|---|---|
| `title` | Brand data `name` | Page `<title>` |
| `description` | Brand data `identityLine` | Meta description |

Renders `<html lang="en">`, the head, and one `<main>` around its content. Unit 5 adds the header, skip link, footer and tokens.

## HomePage

- Loads brand data and the export through the loaders (functional-spec W2); holds no text of its own except fixed interface words (ADR-006).
- Renders the identity line as the only h1 (FR3.1).
- Renders one ReceiptCard per claim, in brand data order.

## ReceiptCard

| Input | Source |
|---|---|
| `label` | Claim `label` ("Ownership") |
| `count` | Receipt `count` |
| `unit` | Receipt `unit` ("stages") |
| `href` | Built link to the record file at the build commit (functional-spec W2 step 5) |

Rendered structure:

- A heading (h2) with the label.
- The count and unit as one link to `href`, with an accessible name of the form "15 stages, source record" (interaction-spec ReceiptCard), so a screen reader hears what the number is and where it goes.
- The link opens in the same tab and is a plain `<a>`.

States: only "counted" in the skeleton. The "summary only" and "missing" states (FR2.5) come with Units 3 and 5.

## Interaction and validation

There are no forms and no client-side interaction. All validation happens at build time (functional-spec W2), and a failure stops the build instead of rendering a fallback.

## Accessibility in the skeleton

- One h1; one `<main>`; `lang="en"`.
- The receipt link has a descriptive accessible name.
- Browser default focus styles are kept.
