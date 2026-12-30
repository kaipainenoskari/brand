import { describe, expect, it } from 'vitest';
import { fieldsJson, renderFields } from '../../src/lib/github/fields.ts';
import { renderReadme } from '../../src/lib/github/readme.ts';
import { golden, loadBrand, loadWritingFixture, withProfile } from './fixtures.ts';

const FAKE_TOKEN = 'zz-fake-token-for-fields-test-0123456789abcdefghijklmnop';

describe('renderFields and fieldsJson (BR2.1, BR2.2, BR7.2)', () => {
  it('gives the three keys, in order, with the stored values', async () => {
    const fields = renderFields(await loadBrand('full'));
    expect(Object.keys(fields)).toEqual(['name', 'bio', 'website']);
    expect(fields).toEqual({
      name: 'Example Person',
      bio: 'Applied-AI engineer who takes ownership and builds trust.',
      website: 'https://example.test/',
    });
  });

  it('writes fields-full.json byte for byte', async () => {
    expect(fieldsJson(renderFields(await loadBrand('full')))).toBe(golden('fields-full.json'));
    expect(fieldsJson(renderFields(await loadBrand('today')))).toBe(golden('fields-today.json'));
  });

  it('has no location key and no email in either form', async () => {
    const brand = await loadBrand('full');
    const json = fieldsJson(renderFields(brand));
    expect(json).not.toContain('location');
    expect(json).not.toContain(brand.displayEmail);
    expect(json).not.toContain(brand.plainEmail);
  });

  it('keeps a bio of exactly 160 characters whole', async () => {
    const bio = 'b'.repeat(160);
    const fields = renderFields(withProfile(await loadBrand('full'), { shortBio: bio }));
    expect(fields.bio).toBe(bio);
    expect(fields.bio).toHaveLength(160);
  });

  it('puts no token-shaped text in any rendered file (BR8.5)', async () => {
    const outputs = [
      renderReadme(await loadBrand('full'), await loadWritingFixture('full')),
      renderReadme(await loadBrand('today'), await loadWritingFixture('today')),
      fieldsJson(renderFields(await loadBrand('full'))),
      fieldsJson(renderFields(await loadBrand('today'))),
    ];
    for (const text of outputs) {
      expect(text).not.toContain(FAKE_TOKEN);
      expect(text).not.toContain('github_pat_');
      expect(text).not.toContain('ghp_');
    }
  });
});
