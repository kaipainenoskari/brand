import { loadReceiptsExport } from '../../../../src/lib/receipts/load.ts';
import { setProofContext } from '../../../../src/lib/site/shown.ts';

/** The site fixture's export (run from the repo root), set as the proof context. */
export const FIXTURE_COMMIT = 'fedcba9876543210fedcba9876543210fedcba98';

export async function useFixtureExport(): Promise<void> {
  const exported = await loadReceiptsExport('tests/fixtures/site/receipts.json');
  setProofContext({ exported, commit: FIXTURE_COMMIT, claims: [] });
}
