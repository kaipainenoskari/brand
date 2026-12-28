import { describe, expect, it } from 'vitest';
import { loadBrandData } from '../../src/lib/brand/load.ts';
import type { Claim } from '../../src/lib/brand/schema.ts';
import { loadReceiptsExport } from '../../src/lib/receipts/load.ts';
import type { Receipt, ReceiptKey } from '../../src/lib/receipts/schema.ts';
import { receiptState, receiptStates } from '../../src/lib/receipts/state.ts';

function claim(id: Claim['id'], receiptKeys: string[]): Claim {
  return {
    id,
    label: id,
    statement: 'Statement.',
    summary: 'Summary.',
    receiptKeys,
    link: { text: 'See the record', href: '/work' },
  };
}

function receipt(key: ReceiptKey, count: number): Receipt {
  return { key, count, unit: 'things', sourcePath: `records/${key}.md` };
}

describe('receiptState (R-20)', () => {
  it('is counted when every key is in the export, with receipts in key order', () => {
    const state = receiptState(claim('ownership', ['decisions', 'stages-done']), [
      receipt('stages-done', 15),
      receipt('decisions', 4),
    ]);
    expect(state.state).toBe('counted');
    expect(state.receipts.map((entry) => entry.key)).toEqual(['decisions', 'stages-done']);
    expect(state.missingKeys).toEqual([]);
  });

  it('is counted for a count of 0', () => {
    const state = receiptState(claim('trust', ['review-findings']), [
      receipt('review-findings', 0),
    ]);
    expect(state).toMatchObject({ claimId: 'trust', state: 'counted', missingKeys: [] });
    expect(state.receipts[0]?.count).toBe(0);
  });

  it('is summary-only for a claim with no keys', () => {
    expect(receiptState(claim('applied-ai', []), [receipt('stages-done', 1)])).toEqual({
      claimId: 'applied-ai',
      state: 'summary-only',
      receipts: [],
      missingKeys: [],
    });
  });

  it('is missing, listing every missing key', () => {
    const state = receiptState(
      claim('ownership', ['stages-done', 'decisions', 'review-findings']),
      [receipt('stages-done', 15)],
    );
    expect(state.state).toBe('missing');
    expect(state.missingKeys).toEqual(['decisions', 'review-findings']);
    expect(state.receipts.map((entry) => entry.key)).toEqual(['stages-done']);
  });
});

describe('receiptStates', () => {
  it('draws a claim whose keys are all present', () => {
    const result = receiptStates(
      [claim('ownership', ['decisions', 'stages-done'])],
      [receipt('stages-done', 15), receipt('decisions', 4)],
    );
    expect(result.missing).toEqual([]);
    expect(result.summaryOnly).toEqual([]);
    expect(result.drawn[0]?.claim.id).toBe('ownership');
  });

  it('gives one missing entry per key, each carrying every missing key', () => {
    const result = receiptStates(
      [claim('ownership', ['stages-done', 'decisions', 'reviews'])],
      [receipt('stages-done', 15)],
    );
    expect(result.drawn).toEqual([]);
    expect(result.missing).toEqual([
      { claimId: 'ownership', key: 'decisions', missingKeys: ['decisions', 'reviews'] },
      { claimId: 'ownership', key: 'reviews', missingKeys: ['decisions', 'reviews'] },
    ]);
  });

  it('draws nothing from an empty export and never throws', () => {
    const result = receiptStates(
      [
        claim('ownership', ['stages-done']),
        claim('trust', ['review-findings']),
        claim('applied-ai', []),
      ],
      [],
    );
    expect(result.drawn).toEqual([]);
    expect(result.missing.map((entry) => entry.key)).toEqual(['stages-done', 'review-findings']);
    expect(result.summaryOnly).toEqual(['applied-ai']);
  });

  it('sorts the fixture brand file against the fixture export, keeping claim order', async () => {
    const { data } = await loadBrandData('tests/fixtures/data/brand-valid.yaml');
    const exported = await loadReceiptsExport('tests/fixtures/data/receipts-valid.json');
    const result = receiptStates(data.claims, exported.receipts);
    expect(result.drawn.map((entry) => entry.claim.id)).toEqual(['ownership']);
    expect(result.drawn[0]?.receipts[0]?.count).toBe(7);
    expect(result.missing).toEqual([
      { claimId: 'trust', key: 'review-findings', missingKeys: ['review-findings'] },
    ]);
    expect(result.summaryOnly).toEqual(['applied-ai', 'scaling-to-team']);
  });
});
