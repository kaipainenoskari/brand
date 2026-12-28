import { readFileSync } from 'node:fs';
import { parse } from 'yaml';
import { describe, expect, it } from 'vitest';
import { brandDataSchema, type BrandData } from '../../src/lib/brand/schema.ts';
import { brandWarnings } from '../../src/lib/brand/warnings.ts';
import { receiptStates } from '../../src/lib/receipts/state.ts';

const complete: BrandData = brandDataSchema.parse(
  parse(readFileSync('tests/fixtures/data/brand-valid.yaml', 'utf8')),
);

describe('brandWarnings', () => {
  it('gives no warnings for complete data', () => {
    expect(brandWarnings(complete, [], [])).toEqual([]);
  });

  it('warns that the photo is missing while profile.photo is absent', () => {
    const noPhoto = structuredClone(complete);
    delete noPhoto.profile.photo;
    expect(brandWarnings(noPhoto, [], [])).toEqual(['brand data: photo missing']);
  });

  it('gives one line per draft', () => {
    expect(brandWarnings(complete, ['profile.atSmartly', 'claims.1.summary'], [])).toEqual([
      'brand data: draft at profile.atSmartly',
      'brand data: draft at claims.1.summary',
    ]);
  });

  it('gives one line per claim key left off', () => {
    expect(
      brandWarnings(
        complete,
        [],
        [
          { claimId: 'trust', key: 'review-findings' },
          { claimId: 'ownership', key: 'decisions' },
        ],
      ),
    ).toEqual([
      'brand data: claim "trust" left off: receipt "review-findings" not in the export',
      'brand data: claim "ownership" left off: receipt "decisions" not in the export',
    ]);
  });

  it('takes the missing keys from receiptStates, one line per key', () => {
    const { missing } = receiptStates(complete.claims, [
      { key: 'stages-done', count: 3, unit: 'stages', sourcePath: 'r/aidlc-state.md' },
    ]);
    expect(brandWarnings(complete, [], missing)).toEqual([
      'brand data: claim "trust" left off: receipt "review-findings" not in the export',
    ]);
  });

  it('prefixes every line, in the order photo, drafts, left-off claims', () => {
    const noPhoto = structuredClone(complete);
    delete noPhoto.profile.photo;
    const lines = brandWarnings(noPhoto, ['profile.nowLine'], [{ claimId: 'trust', key: 'x' }]);
    expect(lines).toHaveLength(3);
    expect(lines.every((line) => line.startsWith('brand data: '))).toBe(true);
    expect(lines[0]).toBe('brand data: photo missing');
  });
});
