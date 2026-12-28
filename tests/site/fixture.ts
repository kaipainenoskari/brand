import { loadBrandData } from '../../src/lib/brand/load.ts';
import { loadReceiptsExport } from '../../src/lib/receipts/load.ts';
import type { ReceiptsExport } from '../../src/lib/receipts/schema.ts';
import { assembleSiteData, type AssembleInput } from '../../src/lib/site/assemble.ts';
import { resetCollector, setProofContext } from '../../src/lib/site/shown.ts';
import { loadStepLines } from '../../src/lib/site/step-lines.ts';
import type { SiteData } from '../../src/lib/site/types.ts';
import { loadWriting } from '../../src/lib/writing/load.ts';

/**
 * The site fixture the Site tests share: brand data, writing, a small export
 * and step lines, all read from files under `tests/fixtures/` (no mocks).
 */
export const SITE_FIXTURES = 'tests/fixtures/site';
export const FIXTURE_EXPORT = `${SITE_FIXTURES}/receipts.json`;
export const FIXTURE_COMMIT = 'fedcba9876543210fedcba9876543210fedcba98';

export async function fixtureInput(): Promise<AssembleInput> {
  const [brand, writing, exported, stepLines] = await Promise.all([
    loadBrandData('tests/fixtures/data/brand-valid.yaml'),
    loadWriting(`${SITE_FIXTURES}/writing`, { termsFile: 'tests/fixtures/writing/terms.yaml' }),
    loadReceiptsExport(FIXTURE_EXPORT),
    loadStepLines(`${SITE_FIXTURES}/step-lines.yaml`),
  ]);
  return {
    brand,
    writing,
    exported,
    stepLines,
    currentDigest: exported.recordsDigest,
    commit: FIXTURE_COMMIT,
  };
}

/** A deep copy of the fixture export, to change in one test without touching the others. */
export function copyExport(exported: ReceiptsExport): ReceiptsExport {
  return structuredClone(exported);
}

/**
 * The assembled fixture site, with the collector reset and its proof context
 * set, as `getSiteData()` does in a build. `change` edits the input first.
 */
export async function fixtureSite(
  change: (input: AssembleInput) => AssembleInput = (input) => input,
): Promise<SiteData> {
  const { data } = assembleSiteData(change(await fixtureInput()));
  resetCollector();
  setProofContext({ exported: data.exported, commit: data.commit, claims: data.brand.data.claims });
  return data;
}
