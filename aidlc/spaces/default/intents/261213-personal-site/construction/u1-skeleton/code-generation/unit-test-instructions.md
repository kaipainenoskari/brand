# Unit test instructions: u1-skeleton

Builds on: `code-generation-plan.md` (this folder), the Testing Contract (test-after, Standard strategy), and `construction/u1-skeleton/nfr-design/performance-design.md` (coverage settings).

## Framework and setup

- Vitest with V8 coverage, configured in `vitest.config.ts` at the repository root. It runs on Node; Bun only starts it.
- Install once: `bun install --frozen-lockfile`.
- Test files live in `tests/`, and fixtures in `tests/fixtures/`. Temporary files go in `tests/.tmp/`, which is gitignored and cleaned by the tests themselves.

## Running this Unit's tests

Run from the repository root.

Before any real test exists (Step 2, runner check):

```
bunx vitest run tests/setup.test.ts
```

This Unit's tests, with no coverage threshold applied:

```
bunx vitest run tests/lib/schemas.test.ts tests/lib/loaders.test.ts tests/lib/link-commit.test.ts tests/receipts/count.test.ts tests/receipts/digest.test.ts tests/receipts/run.test.ts tests/receipts/real-record.test.ts tests/verify-built.test.ts tests/lint-no-network.test.ts
```

The same files with coverage, as a separate command because the project-wide threshold can fail it:

```
bunx vitest run --coverage tests/lib/schemas.test.ts tests/lib/loaders.test.ts tests/lib/link-commit.test.ts tests/receipts/count.test.ts tests/receipts/digest.test.ts tests/receipts/run.test.ts tests/receipts/real-record.test.ts tests/verify-built.test.ts tests/lint-no-network.test.ts
```

`tests/verify-built.test.ts` uses its own HTML fixtures and does not need a build. The built-page check against the real `dist/` runs as `bun run build`, then `bun run verify:built`.

## Expected coverage

- Project floor: 80% line coverage over `src/**/*.ts` and `scripts/**/*.ts` (team practice, NFR10.4), set as Vitest's `coverage.thresholds.lines`. Build and Test checks it on the full suite. In this Unit the full suite is this Unit's tests, so the coverage command above should pass it.
- If that command exits non-zero only on the threshold while every test passes, record it as a coverage result, not a failed test.

## Mocking and stubbing

- Git: `run.ts` takes a git function as a parameter. Tests pass a fake that returns a fixed 40-hex commit and a chosen clean or dirty status. No test runs real git, except the real-record test, which only reads files.
- Environment: `resolveBuildCommit` takes the environment object as a parameter. Tests pass plain objects and never change `process.env`.
- File system: loaders and the receipts command take file paths. Tests use fixture files and a temporary folder, never the real `src/data/` files, except the real-record test and the "real files load" test.
- Rename failure: simulated by passing a rename function that throws.

## Test data

- `tests/fixtures/records/stage-progress.md`, plus LF and CRLF variants, with the expected done count written in `count.test.ts`.
- `tests/fixtures/data/`: valid and invalid `brand.yaml` and `receipts.json` samples.
- `tests/fixtures/html/`: small built-page samples for `verify-built.test.ts`.
- `tests/fixtures/lint/`: snippets with and without network calls.

## Real-record test

`tests/receipts/real-record.test.ts` fails whenever the build record changed after the last `bun run receipts`. That is its purpose. When it fails, run `bun run receipts` and commit the export together with the records.
