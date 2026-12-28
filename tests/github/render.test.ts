import { describe, expect, it } from 'vitest';
import { loadBrandData } from '../../src/lib/brand/load.ts';
import { render, staleFiles } from '../../src/lib/github/render.ts';
import { loadWriting } from '../../src/lib/writing/load.ts';
import { golden, loadBrand, loadWritingFixture } from './fixtures.ts';

async function fullResult() {
  return render(await loadBrand('full'), await loadWritingFixture('full'));
}

describe('render (W1)', () => {
  it('renders the full fixture as both golden files, with no problem', async () => {
    const result = await fullResult();
    expect(result.readme).toBe(golden('README-full.md'));
    expect(
      staleFiles(result, { 'README.md': result.readme, 'fields.json': golden('fields-full.json') }),
    ).toEqual([]);
    expect(result.problems).toEqual([]);
  });

  it('finishes on the real brand data and writing in under 1,000 ms (NFR10.17)', async () => {
    const started = performance.now();
    const result = render(await loadBrandData(), await loadWriting(process.cwd()));
    expect(performance.now() - started).toBeLessThan(1000);
    expect(result.readme.startsWith('<!-- Generated from brand data')).toBe(true);
  });
});

describe('staleFiles (BR7.3)', () => {
  it('gives [] for a matching pair', async () => {
    const result = await fullResult();
    expect(
      staleFiles(result, {
        'README.md': golden('README-full.md'),
        'fields.json': golden('fields-full.json'),
      }),
    ).toEqual([]);
  });

  it('does not count committed CR LF files as stale', async () => {
    const result = await fullResult();
    const crlf = (text: string) => text.replace(/\n/g, '\r\n');
    expect(
      staleFiles(result, {
        'README.md': crlf(golden('README-full.md')),
        'fields.json': crlf(golden('fields-full.json')),
      }),
    ).toEqual([]);
  });

  it('names the README when one character differs', async () => {
    const result = await fullResult();
    const changed = golden('README-full.md').replace('Example Person', 'Example Persom');
    expect(
      staleFiles(result, { 'README.md': changed, 'fields.json': golden('fields-full.json') }),
    ).toEqual(['README.md']);
  });

  it('names a missing fields.json', async () => {
    const result = await fullResult();
    expect(
      staleFiles(result, { 'README.md': golden('README-full.md'), 'fields.json': undefined }),
    ).toEqual(['fields.json']);
  });
});
