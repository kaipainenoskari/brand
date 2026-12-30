import { DRAFT_PREFIX } from './schema.ts';

/** Stand-in for a date Oskari has not given yet; counted as a draft (review finding 3). */
export const PLACEHOLDER_DATE = '1900-01';

/**
 * Finds every draft (a string that starts with `TODO:`, TS-6, R-13) in a
 * value and returns its field path, such as `claims.1.summary`. Objects and
 * arrays are walked; everything else is ignored. Pure; it never throws.
 */
export function findDrafts(value: unknown, path = ''): string[] {
  if (typeof value === 'string') {
    return value.startsWith(DRAFT_PREFIX) || value === PLACEHOLDER_DATE ? [path] : [];
  }
  const join = (key: string | number) => (path === '' ? String(key) : `${path}.${key}`);
  if (Array.isArray(value)) {
    return value.flatMap((item: unknown, index) => findDrafts(item, join(index)));
  }
  if (typeof value === 'object' && value !== null) {
    return Object.entries(value).flatMap(([key, item]) => findDrafts(item, join(key)));
  }
  return [];
}
