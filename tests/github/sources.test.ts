import { describe, expect, it } from 'vitest';
import { defaultInputs, loadSources, loaderMessage } from '../../scripts/github/sources.ts';
import { TERMS_PATH } from '../../src/lib/writing/paths.ts';
import { WritingError } from '../../src/lib/writing/types.ts';
import { brandPath, writingRoot } from './fixtures.ts';

async function messageOf(promise: Promise<unknown>): Promise<string[]> {
  try {
    await promise;
  } catch (error) {
    return loaderMessage(error);
  }
  throw new Error('expected the loader to fail');
}

describe('loadSources', () => {
  it('loads the real brand data and writing', async () => {
    const { brand, writing } = await loadSources(defaultInputs());
    expect(brand.data.profile.handle).toBe('kaipainenoskari');
    expect(writing.guides.map((guide) => guide.workAnchor).sort()).toEqual([
      '#agent-graph',
      '#loop',
    ]);
  });

  it('loads fixture inputs with an explicit term list', async () => {
    const { writing } = await loadSources({
      root: writingRoot('full'),
      brandPath: brandPath('full'),
      termsFile: TERMS_PATH,
    });
    expect(writing.notes).toHaveLength(3);
  });

  it('builds default inputs under a given root', () => {
    expect(defaultInputs('some/root')).toEqual({
      root: 'some/root',
      brandPath: expect.stringMatching(
        /^some[\\/]root[\\/]src[\\/]data[\\/]brand\.yaml$/,
      ) as string,
    });
  });
});

describe('loaderMessage (BR3.4)', () => {
  it('names profile.shortBio for an invalid brand data file', async () => {
    const lines = await messageOf(
      loadSources({
        root: writingRoot('full'),
        brandPath: brandPath('invalid'),
        termsFile: TERMS_PATH,
      }),
    );
    expect(lines.length).toBeGreaterThanOrEqual(1);
    expect(lines.every((line) => line.startsWith('profile: '))).toBe(true);
    expect(lines.filter((line) => line.includes('profile.shortBio'))).toHaveLength(1);
  });

  it("gives one line per fatal issue of U4's broken writing fixture", async () => {
    let issues = 0;
    const lines = await messageOf(
      loadSources({
        root: 'tests/fixtures/writing/broken',
        brandPath: brandPath('full'),
        termsFile: TERMS_PATH,
      }).catch((error: unknown) => {
        if (error instanceof WritingError) {
          issues = error.issues.length;
        }
        throw error;
      }),
    );
    expect(issues).toBeGreaterThan(1);
    expect(lines).toHaveLength(issues);
    expect(lines.every((line) => line.startsWith('profile: writing: '))).toBe(true);
  });

  it('names a missing brand data file', async () => {
    const lines = await messageOf(
      loadSources({ root: writingRoot('full'), brandPath: 'tests/fixtures/github/missing.yaml' }),
    );
    expect(lines).toEqual([
      'profile: Cannot read brand data file tests/fixtures/github/missing.yaml',
    ]);
  });

  it('prefixes every line of a message over several lines', () => {
    expect(loaderMessage(new Error('first\n\n  second\r\nthird'))).toEqual([
      'profile: first',
      'profile:   second',
      'profile: third',
    ]);
    expect(loaderMessage('plain text')).toEqual(['profile: plain text']);
  });
});
