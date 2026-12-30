import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { loadBrandData } from '../../src/lib/brand/load.ts';
import { render } from '../../src/lib/linkedin/render.ts';
import { snapshotJson } from '../../src/lib/linkedin/snapshot.ts';
import { loadBrand, loadWritingFixture } from './fixtures.ts';

/**
 * u8 BR6.3, NFR6.15: the email never reaches the checklist or the snapshot.
 * The full fixture's email is a sentinel; the real address is read from
 * brand data at run time and never written in this file.
 */

const AT_FORM = ['(', 'at', ')'].join('');
const BANNED = ['u8-sentinel', '@', AT_FORM, 'mailto:', 'location'];

const fixtureBrand = await loadBrand('full');
const fixtureWriting = await loadWritingFixture('full');
const realBrand = await loadBrandData();

describe('privacy: the full fixture (BR6.3)', () => {
  const brand = fixtureBrand;
  const result = render(brand, fixtureWriting, { kind: 'absent' });
  const outputs = {
    checklist: result.markdown,
    snapshot: snapshotJson(result.fields, '2027-01-15'),
  };

  it('has the sentinel in its brand data, so the check means something', () => {
    expect(brand.data.profile.email).toContain('u8-sentinel');
  });

  it.each(Object.entries(outputs))('keeps the email out of the %s', (_name, text) => {
    for (const banned of BANNED) {
      expect(text, banned).not.toContain(banned);
    }
  });
});

describe('privacy: the committed files (NFR6.15)', () => {
  const brand = realBrand;
  const committed = ['out/linkedin.md', 'out/linkedin-published.json'].filter((file) =>
    existsSync(file),
  );

  it('works out both forms of the real address at run time', () => {
    expect(brand.data.profile.email).toContain(AT_FORM);
    expect(brand.plainEmail).not.toBe(brand.data.profile.email);
  });

  it.each(committed.length > 0 ? committed : ['(none yet)'])('%s holds no email', (file) => {
    if (!existsSync(file)) {
      return;
    }
    const text = readFileSync(file, 'utf8');
    for (const banned of ['@', AT_FORM, 'mailto:', brand.data.profile.email, brand.plainEmail]) {
      expect(text.includes(banned), `${file} holds a banned string`).toBe(false);
    }
  });
});
