import { describe, expect, it } from 'vitest';
import { countedOn } from '../../../src/lib/site/views/counted-on.ts';

const COMMIT = '0123456789abcdef0123456789abcdef01234567';

describe('countedOn', () => {
  it('gives the UTC date and the commit link', () => {
    expect(countedOn({ generatedAt: '2026-12-18T08:48:37.220Z', commit: COMMIT })).toEqual({
      date: '2026-12-18',
      href: `https://github.com/kaipainenoskari/brand/commit/${COMMIT}`,
    });
  });

  it('uses the UTC date near midnight, whatever the local zone', () => {
    expect(countedOn({ generatedAt: '2026-12-15T23:59:59.999Z', commit: COMMIT }).date).toBe(
      '2026-12-15',
    );
    expect(countedOn({ generatedAt: '2026-12-16T01:30:00+02:00', commit: COMMIT }).date).toBe(
      '2026-12-15',
    );
  });

  it('throws on a commit that is not 40 hex characters', () => {
    expect(() => countedOn({ generatedAt: '2026-12-18T00:00:00Z', commit: 'main' })).toThrow(
      'site: export commit "main" is not 40 lowercase hex characters',
    );
  });

  it('throws on a time that does not parse', () => {
    expect(() => countedOn({ generatedAt: 'soon', commit: COMMIT })).toThrow(/is not a time/);
  });
});
