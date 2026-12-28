import type { MissingReceipt } from '../receipts/state.ts';
import type { BrandData } from './schema.ts';

/** Every brand warning starts with this, so one search of a build log finds them all. */
export const WARNING_PREFIX = 'brand data:';

/**
 * Builds the build-time warning lines (u2 functional-spec W2; R-11, R-13,
 * R-16): photo missing, one line per draft, and one line per claim key left
 * off the homepage. Pure; it never throws, and a warning never fails a build.
 */
export function brandWarnings(
  data: BrandData,
  drafts: readonly string[],
  missing: readonly Pick<MissingReceipt, 'claimId' | 'key'>[],
): string[] {
  const lines: string[] = [];
  if (data.profile.photo === undefined) {
    lines.push(`${WARNING_PREFIX} photo missing`);
  }
  for (const path of drafts) {
    lines.push(`${WARNING_PREFIX} draft at ${path}`);
  }
  for (const { claimId, key } of missing) {
    lines.push(`${WARNING_PREFIX} claim "${claimId}" left off: receipt "${key}" not in the export`);
  }
  return lines;
}
