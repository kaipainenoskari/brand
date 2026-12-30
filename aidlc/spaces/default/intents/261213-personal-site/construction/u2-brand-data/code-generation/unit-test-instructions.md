# Unit test instructions: u2-brand-data

Builds on: `code-generation-plan.md` (this folder), `construction/u2-brand-data/nfr-design/security-design.md`, and the skeleton's Vitest setup (`vitest.config.ts`: V8 coverage over `src/**/*.ts` and `scripts/**/*.ts`, `thresholds.lines: 80`).

## Runner

Vitest is already set up by U1, and nothing new is installed.

## Commands

Unit-scoped run, without coverage:

```
bunx vitest run tests/lib/schemas.test.ts tests/lib/loaders.test.ts tests/lib/drafts.test.ts tests/lib/match.test.ts tests/lib/warnings.test.ts tests/lib/photo-metadata.test.ts tests/lib/brand-email.test.ts tests/verify-built.test.ts
```

Full check, including coverage and the real-record test:

```
bun run receipts
bun run check
```

Build and Test checks the 80% line floor, and it may not be lowered.

## Test files and what each covers

| File | Covers | Happy path | Error and edge cases (at least two) |
|---|---|---|---|
| `tests/lib/schemas.test.ts` | R-02 to R-10, R-14, R-15 | valid full fixture | `location` key, plain email, end before start, month 13, duplicate id, claim order, off-site href, `..` photo, `.png`, 161-character bio, `http` URL |
| `tests/lib/loaders.test.ts` | R-01, R-04, R-10, NFR11.1 | the real brand file loads and keeps the skeleton facts | bad email after conversion, missing photo file, YAML error and warning |
| `tests/lib/drafts.test.ts` | R-13 | nested and array paths found | `TODO:` mid-string ignored, no drafts gives an empty list |
| `tests/lib/match.test.ts` | R-16 | all keys present → drawn | one key missing, no keys, empty export |
| `tests/lib/warnings.test.ts` | R-11, R-13, R-16 | complete data gives no warnings | photo missing, drafts, left-off claims |
| `tests/lib/photo-metadata.test.ts` | R-12, NFR6.3 | clean progressive bytes and the real photo | EXIF and GPS, XMP, XMP extension, APP13, COM, truncated, not a JPEG, fill bytes |
| `tests/lib/brand-email.test.ts` | R-04, NFR6.2 | no plain address in the repo's code and tests | fails on a missing folder; the address is built at run time |
| `tests/verify-built.test.ts` | W4, NFR10.2 on every page | the parenthesis form passes | plain, `&#64;`-encoded and upper-case email, `mailto:`, script on a second page |

## Mocking and fixtures

- **Brand fixtures:** YAML fixtures sit in `tests/fixtures/data/`, moved to the new shape. Invalid cases are written as small in-memory objects passed to the schema, so they don't each need their own file.
- **Photo fixtures:** these are byte arrays built in the test. No binary file with real metadata is committed.
- **Loader photo-existence tests:** these pass a path into a fixture folder. Nothing is mocked, and the real file system is used.
- **Built-page tests:** these pass HTML strings and a `VerifyContext`, as in U1.

## Note on the real-record test

As in U1, run `bun run receipts` before `bun run check` whenever AI-DLC has marked another stage done since the last export.
