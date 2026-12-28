import { describe, expect, it } from 'vitest';
import type { Claim } from '../../src/lib/brand/schema.ts';
import { REPO_URL } from '../../src/lib/receipts/link.ts';
import {
  formatProofWarning,
  isStale,
  proofWarnings,
  STALE_EXPORT_LINE,
  stalenessLine,
  type ShownNumber,
} from '../../src/lib/receipts/proof.ts';
import type { Receipt } from '../../src/lib/receipts/schema.ts';

const commit = 'c'.repeat(40);
const record = 'aidlc/spaces/default/intents/x';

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

const receipts: Receipt[] = [
  { key: 'stages-done', count: 15, unit: 'stages', sourcePath: `${record}/aidlc-state.md` },
  { key: 'decisions', count: 0, unit: 'decisions', sourcePath: record },
  { key: 'review-findings', count: 12, unit: 'findings', sourcePath: record },
];

const claims = [
  claim('ownership', ['stages-done', 'decisions']),
  claim('trust', ['review-findings']),
  claim('applied-ai', []),
  claim('scaling-to-team', []),
];

const matching: ShownNumber[] = [
  {
    page: '/',
    key: 'stages-done',
    value: 15,
    href: `${REPO_URL}/blob/${commit}/${record}/aidlc-state.md`,
  },
  { page: '/', key: 'decisions', value: 0, href: `${REPO_URL}/tree/${commit}/${record}` },
  { page: '/', key: 'review-findings', value: 12, href: `${REPO_URL}/tree/${commit}/${record}` },
];

describe('proofWarnings (R-21)', () => {
  it('gives no warnings for a page that matches the export, a count of 0 included', () => {
    expect(proofWarnings({ claims, receipts, shown: matching, commit })).toEqual([]);
  });

  it('warns when a shown value differs from the export', () => {
    const shown = [{ ...matching[0], value: 16 } as ShownNumber];
    const warnings = proofWarnings({ claims, receipts, shown, commit });
    expect(warnings).toEqual([
      {
        code: 'untraceable-number',
        page: '/',
        subject: 'stages-done',
        message: 'page /: "stages-done" shows 16 but the export counts 15',
      },
    ]);
  });

  it('warns when a shown href is not the receipt record link', () => {
    const shown = [{ ...matching[1], href: `${REPO_URL}/blob/${commit}/${record}` } as ShownNumber];
    const [warning] = proofWarnings({ claims, receipts, shown, commit });
    expect(warning?.code).toBe('untraceable-number');
    expect(warning?.message).toMatch(/"decisions" links to .*\/blob\/.*, not its record$/);
  });

  it('warns when a shown key is absent from the export', () => {
    const shown: ShownNumber[] = [{ page: '/work', key: 'reviews', value: 3, href: '#' }];
    const [warning] = proofWarnings({ claims, receipts, shown, commit });
    expect(warning).toMatchObject({
      code: 'untraceable-number',
      page: '/work',
      subject: 'reviews',
    });
    expect(warning?.message).toBe('page /work: "reviews" is not in the export');
  });

  it('warns once per missing claim, naming its keys', () => {
    const warnings = proofWarnings({
      claims: [
        ...claims.slice(0, 1),
        claim('trust', ['findings-settled', 'reviews']),
        ...claims.slice(2),
      ],
      receipts,
      shown: [],
      commit,
    });
    expect(warnings).toEqual([
      {
        code: 'missing-receipt',
        subject: 'trust',
        message: 'claim "trust" has no receipt for "findings-settled", "reviews"',
      },
    ]);
  });

  it('warns when fewer than three claims are counted or summary-only', () => {
    const warnings = proofWarnings({
      claims: [claim('ownership', ['stages-done']), claim('trust', ['reviews'])],
      receipts,
      shown: [],
      commit,
    });
    expect(warnings.map((warning) => warning.code)).toEqual([
      'missing-receipt',
      'too-few-receipts',
    ]);
    expect(warnings[1]?.message).toBe(
      'only 1 claims are counted or summary-only; at least 3 are needed',
    );
  });

  it('never throws on a bad commit; the link simply does not match', () => {
    const warnings = proofWarnings({
      claims,
      receipts,
      shown: matching.slice(0, 1),
      commit: 'bad',
    });
    expect(warnings.map((warning) => warning.code)).toEqual(['untraceable-number']);
  });

  it('prints each warning with the receipts prefix', () => {
    expect(
      formatProofWarning({ code: 'too-few-receipts', subject: 'claims', message: 'only 2' }),
    ).toBe('receipts: too-few-receipts: only 2');
  });
});

describe('isStale (R-24)', () => {
  it('is false for equal digests and true for different ones', () => {
    expect(isStale('a'.repeat(64), 'a'.repeat(64))).toBe(false);
    expect(isStale('a'.repeat(64), 'b'.repeat(64))).toBe(true);
  });

  it('has the one stale line of R-24', () => {
    expect(STALE_EXPORT_LINE).toBe('receipts: export is stale; run bun run receipts');
  });

  it('prints current, stale, or not checked with no audit log (R-39)', () => {
    expect(stalenessLine('a'.repeat(64), 'a'.repeat(64))).toBe('receipts: export is current');
    expect(stalenessLine('a'.repeat(64), 'b'.repeat(64))).toBe(STALE_EXPORT_LINE);
    expect(stalenessLine('a'.repeat(64), null)).toBe(
      'receipts: audit log not found; staleness not checked',
    );
  });
});
