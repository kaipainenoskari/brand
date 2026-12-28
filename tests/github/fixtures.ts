import { readFileSync } from 'node:fs';
import { loadBrandData, type LoadedBrandData } from '../../src/lib/brand/load.ts';
import { loadWriting, type LoadedWriting } from '../../src/lib/writing/load.ts';
import { TERMS_PATH } from '../../src/lib/writing/paths.ts';

/** Shared loaders for the u7 fixtures under tests/fixtures/github/. */

export const FIXTURES = 'tests/fixtures/github';
export const GOLDEN = `${FIXTURES}/golden`;

export type BrandFixture = 'full' | 'today' | 'site-path' | 'invalid';
export type WritingFixture = 'full' | 'today' | 'two-pieces' | 'empty' | 'draft-latest';

/** A golden file as text, with any CR LF from a Windows checkout read as LF. */
export function golden(name: string): string {
  return readFileSync(`${GOLDEN}/${name}`, 'utf8').replace(/\r\n/g, '\n');
}

export function brandPath(name: BrandFixture): string {
  return `${FIXTURES}/brand-${name}.yaml`;
}

export function writingRoot(name: WritingFixture): string {
  return `${FIXTURES}/writing/${name}`;
}

export function loadBrand(name: BrandFixture): Promise<LoadedBrandData> {
  return loadBrandData(brandPath(name));
}

export function loadWritingFixture(name: WritingFixture): Promise<LoadedWriting> {
  return loadWriting(writingRoot(name), { termsFile: TERMS_PATH });
}

/**
 * The writing without its loop guide. U4's loader refuses a guide set that
 * misses a Work anchor, so a "no loop guide" input cannot be loaded from a
 * folder; it is derived from a loaded one instead.
 */
export function withoutLoopGuide(writing: LoadedWriting): LoadedWriting {
  return { ...writing, guides: writing.guides.filter((guide) => guide.workAnchor !== '#loop') };
}

/** A copy of loaded brand data with some profile values replaced; drafts are kept as loaded. */
export function withProfile(
  brand: LoadedBrandData,
  changes: Partial<LoadedBrandData['data']['profile']>,
): LoadedBrandData {
  return {
    ...brand,
    data: { ...brand.data, profile: { ...brand.data.profile, ...changes } },
  };
}
