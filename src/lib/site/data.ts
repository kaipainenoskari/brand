import { loadBrandData } from '../brand/load.ts';
import { resolveBuildCommit } from '../receipts/commit.ts';
import { currentDigest } from '../receipts/facts/index.ts';
import { loadReceiptsExport } from '../receipts/load.ts';
import { getWriting } from '../writing/build.ts';
import { assembleSiteData } from './assemble.ts';
import { setProofContext } from './shown.ts';
import { loadStepLines, STEP_LINES_PATH } from './step-lines.ts';
import type { SiteData } from './types.ts';

/**
 * The build's one load of the site data (BR1.1; logical-components "Site
 * data glue"). It is glue only: every rule lives in `assembleSiteData`, which
 * the tests run on fixtures. Memoised per build process, so each warning
 * prints once however many pages ask for it.
 */

let cached: Promise<SiteData> | undefined;

async function load(): Promise<SiteData> {
  const [brand, writing, exported, stepLines] = await Promise.all([
    loadBrandData(),
    getWriting(),
    loadReceiptsExport(),
    loadStepLines(STEP_LINES_PATH),
  ]);
  const { data, warnings } = assembleSiteData({
    brand,
    writing,
    exported,
    stepLines,
    currentDigest: currentDigest(),
    commit: resolveBuildCommit(process.env),
  });
  warnings.forEach((line) => console.warn(line));
  setProofContext({ exported: data.exported, commit: data.commit, claims: data.brand.data.claims });
  return data;
}

export function getSiteData(): Promise<SiteData> {
  cached ??= load();
  return cached;
}
