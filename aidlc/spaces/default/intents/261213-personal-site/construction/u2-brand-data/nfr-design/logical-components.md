# Logical components: u2-brand-data

Builds on: `security-design.md` (this folder), `construction/u2-brand-data/nfr-requirements/tech-stack-decisions.md` (TS-4 to TS-6), `construction/u2-brand-data/functional-design/functional-spec.md` (W1 to W4, "How the skeleton code adapts").

All components are build-time TypeScript modules. There is no runtime service, network call or new dependency.

| Component | File | Responsibility | Failure domain |
|---|---|---|---|
| Brand schema | `src/lib/brand/schema.ts` | Strict Zod shape of `entities.md`, with rules R-02 to R-10, R-14 and R-15 | Fatal: names the field path |
| Brand loader | `src/lib/brand/load.ts` | Read, safe-parse and validate. Returns `{ data, displayEmail, plainEmail, drafts }` (plainEmail in memory only) | Fatal |
| Draft finder | `src/lib/brand/drafts.ts` | `findDrafts(data)`: the field paths of every `TODO:` value | Pure; it does not fail |
| Brand warnings | `src/lib/brand/warnings.ts` | `brandWarnings(data, drafts, missing)`: the photo-missing, draft and left-off claim lines | Pure; it does not fail |
| Photo metadata walker | `src/lib/brand/photo-metadata.ts` | `findPhotoMetadata(bytes)`: lists refused segments and structural problems | Pure; the caller decides |
| Claim matcher | `src/lib/receipts/match.ts` | Changed: claims with all keys present are drawn, the rest are reported missing | Pure; it does not fail |
| Receipt card | `src/components/ReceiptCard.astro` | Changed: one count per receipt, joined with " · ", and the record link | Build-time render |
| Homepage | `src/pages/index.astro` | Changed: reads `profile` and `claims`, prints the warnings, and draws only the drawn claims | Build-time render |
| Built-page check | `scripts/verify-built.ts` | Adds the plain-email check and the `mailto:` check | Fatal in the check |
| Brand data | `src/data/brand.yaml`, `src/assets/photo.jpg` | The content: real facts, `TODO:` drafts, and the photo with its metadata removed | n/a |

## Data flow

```mermaid
flowchart LR
  Y[src/data/brand.yaml] --> L[Brand loader]
  L --> S[Brand schema]
  L --> D[Draft finder]
  X[src/data/receipts.json] --> M[Claim matcher]
  L --> M
  M --> H[Homepage]
  D --> W[Brand warnings]
  M --> W
  W --> H
  H --> V[Built-page check]
  P[src/assets/photo.jpg] --> T[Photo metadata walker in tests]
```

The same flow as text:

1. The brand file goes into the loader, which checks it against the schema and finds the drafts.
2. The loader's data and the receipts export go into the claim matcher.
3. The matcher's result goes to the homepage.
4. The drafts and the matcher's missing claims go into the warnings, which the homepage prints.
5. The built homepage goes through the built-page check.
6. The photo is checked by the metadata walker in the test suite.
