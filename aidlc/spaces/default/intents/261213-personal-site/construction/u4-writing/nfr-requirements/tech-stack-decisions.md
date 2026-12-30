# Tech stack decisions: u4-writing

Builds on: `construction/u4-writing/functional-design/functional-spec.md` ("Review fixes": rendering and ownership), `security-requirements.md` (this folder), and the skeleton's stack (Astro static output, TypeScript strict, Zod 4 strict objects, `yaml` core schema, Vitest with V8 coverage).

No new runtime or dev dependency is added in this Unit.

## TS-11: Content collections with Astro's built-in Markdown

**Context.** Guides and notes are Markdown (Q1 A) and must render to HTML for U5. The functional review found nothing in `package.json` that renders Markdown.

**Decision.** Use Astro's content collections, which ship with Astro and render Markdown with its built-in processor:
- `src/content.config.ts` defines `guides` and `notes`. Each uses the `glob` loader over `src/content/guides/*.md` and `src/content/notes/*.md`, with a strict Zod schema that mirrors `entities.md`.
- U5 renders a piece with `render(entry)`.
- Astro's default heading ids give `## In this build` the id `in-this-build`.

**Alternatives rejected.**
- **MDX (`@astrojs/mdx`).** A new dependency, and it allows hand-typed components and numbers in the prose (Q1).
- **Our own Markdown renderer** (for example `marked`). A new dependency that does what Astro already does.

**Consequences.** Front matter is parsed by Astro, so a YAML error is Astro's message, which names the file. The strict schema gives BR1.1, BR1.2 and BR1.5. The other rules run in the U4 loader (TS-12).

## TS-12: A separate loader for the rules Astro's schema can't express

**Decision.** `src/lib/writing/` holds the pure functions:
- `scan.ts`, the BR2.7 line scanner;
- `split.ts`, the guide parts (BR2.1);
- `terms.ts`, which loads the term list and finds terms (BR2.3, BR2.6);
- `check.ts`, which runs the cross-file and body rules (BR1.3, BR1.6 to BR1.9, BR2.2, BR2.4, BR2.5);
- `order.ts`, for BR3.1 to BR3.4.

`load.ts` reads the two folders with `node:fs` (BR1.9) and runs them all, returning pieces plus `WritingIssue`s. The build calls it once and prints the warnings, then uses the collections for rendering. The tests call it on `tests/fixtures/writing/`.

**Why not inside the collection schema?** Zod refinements can't see the other files (duplicate anchors, slugs) or report a line number. Keeping these rules as pure functions makes them testable without Astro.

**Consequences.**
- Each file is read twice, once by Astro and once by the loader. That costs a few milliseconds for five files.
- A test asserts that the loader's slugs equal the collection's ids, so the two can't drift.

## TS-13: The term list as YAML data

**Decision.** `src/data/aidlc-terms.yaml` holds the list, parsed with the same core-schema YAML settings as `brand.yaml`, with warnings as errors (skeleton NFR5.7). It starts with:
- the framework's own name, `AI-DLC`;
- its phase and step words used as proper nouns: `Inception`, `Construction phase`, `Operation phase`, `Bolt`, `Bolts`, `Unit of work`, `Units of work`, `Functional Design`, `NFR Design`, `Code Generation`;
- its state file name, `aidlc-state`.

Oskari edits it freely; BR2.6 keeps it valid.
