import { REPO_URL } from '../../receipts/link.ts';
import { COMMIT_PATTERN, type ReceiptsExport } from '../../receipts/schema.ts';
import type { CountedOnView } from '../types.ts';

/**
 * "Counted from the record on <date>" (BR4.6): the export's `generatedAt` as
 * a UTC date and a link to the commit the export was counted at. Nothing here
 * changes when the export is stale. Throws when the export's commit is not 40
 * hex characters, because a link is never built from anything else.
 */
export function countedOn(exported: Pick<ReceiptsExport, 'generatedAt' | 'commit'>): CountedOnView {
  if (!COMMIT_PATTERN.test(exported.commit)) {
    throw new Error(
      `site: export commit ${JSON.stringify(exported.commit)} is not 40 lowercase hex characters`,
    );
  }
  const at = new Date(exported.generatedAt);
  if (Number.isNaN(at.getTime())) {
    throw new Error(
      `site: export generatedAt ${JSON.stringify(exported.generatedAt)} is not a time`,
    );
  }
  return {
    date: at.toISOString().slice(0, 10),
    href: `${REPO_URL}/commit/${exported.commit}`,
  };
}
