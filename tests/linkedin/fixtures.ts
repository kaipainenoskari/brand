import { readFileSync } from 'node:fs';
import { findDrafts } from '../../src/lib/brand/drafts.ts';
import { loadBrandData, type LoadedBrandData } from '../../src/lib/brand/load.ts';
import type { BrandData } from '../../src/lib/brand/schema.ts';
import { loadWriting, type LoadedWriting } from '../../src/lib/writing/load.ts';
import { TERMS_PATH } from '../../src/lib/writing/paths.ts';

/** Shared loaders for the u8 fixtures under tests/fixtures/linkedin/. */

export const FIXTURES = 'tests/fixtures/linkedin';
export const GOLDEN = `${FIXTURES}/golden`;

export type BrandFixture = 'full' | 'today' | 'site-path' | 'invalid';
export type WritingFixture = 'full' | 'featured-draft' | 'none-featured';

/** A golden file as text, with any CR LF from a Windows checkout read as LF. */
export function golden(name: string): string {
  return readFileSync(`${GOLDEN}/${name}`, 'utf8').replace(/\r\n/g, '\n');
}

/** A snapshot fixture as text, LF only. */
export function snapshotText(name: string): string {
  return readFileSync(`${FIXTURES}/snapshots/${name}.json`, 'utf8').replace(/\r\n/g, '\n');
}

/** The CR LF copy of LF text, built in the test so git never normalises it. */
export function crlf(text: string): string {
  return text.replace(/\n/g, '\r\n');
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

/** A copy of loaded brand data changed by `change`, with its drafts worked out again. */
export function withData(
  brand: LoadedBrandData,
  change: (data: BrandData) => BrandData,
): LoadedBrandData {
  const data = change(structuredClone(brand.data));
  return { ...brand, data, drafts: findDrafts(data) };
}
