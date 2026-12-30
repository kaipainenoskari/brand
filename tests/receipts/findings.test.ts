import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  isSettled,
  mergeFindings,
  parseReview,
  plainCell,
  splitRow,
  type ParsedReview,
} from '../../scripts/receipts/findings.ts';
import { RecordFormatError } from '../../src/lib/receipts/errors.ts';

const R = 'tests/fixtures/record';

function parsed(relative: string, number: number): ParsedReview {
  const path = `${R}/${relative}`;
  return { path, number, rows: parseReview(readFileSync(path, 'utf8'), path).result };
}

describe('parseReview: which table (R-06, R-07)', () => {
  it('reads the New Findings table and never the later placeholder Findings table', () => {
    const path = `${R}/ideation/intent-capture/reviews/review-01.md`;
    const { result, notices } = parseReview(readFileSync(path, 'utf8'), path);
    expect(notices).toEqual([]);
    expect(result).toEqual([
      {
        id: '1',
        severity: 'High',
        text: 'The goal has no measure. Contact someone(at)example.org for it.',
        status: null,
      },
      {
        id: '2',
        severity: 'Medium',
        text: 'The path aidlc/spaces/default/x.md is local.',
        status: null,
      },
      {
        id: '3',
        severity: 'Low',
        text: 'A pipe | inside the cell, with bold text and a link.',
        status: null,
      },
    ]);
  });

  it('takes a bold lead-in as the anchor and skips the dash placeholder row', () => {
    expect(parsed('ideation/rough-mockups/reviews/review-01.md', 1).rows).toEqual([
      { id: 'F-1', severity: 'Minor', text: 'The menu label is vague.', status: 'Unresolved' },
    ]);
  });

  it('prefers New Findings over an earlier-tried Findings heading and ignores the later table', () => {
    const rows = parsed('inception/refined-mockups/reviews/review-02.md', 2).rows;
    expect(rows.map((row) => row.id)).toEqual(['N-1', 'N-2']);
    expect(rows[1]?.text).toBe('Contrast is low, see <local path>.');
  });

  it('falls back to a Findings heading and skips None. and No findings rows', () => {
    expect(parsed('construction/u2-demo/code-generation/reviews/review-01.md', 1).rows).toEqual([]);
    expect(parsed('construction/u1-demo/functional-design/reviews/review-02.md', 2).rows).toEqual(
      [],
    );
    expect(parsed('ideation/rough-mockups/reviews/review-02.md', 2).rows).toEqual([
      { id: 'f-1', severity: 'Minor', text: 'The menu label is now clear.', status: null },
    ]);
  });

  it('gives a notice, not an error, with no anchor', () => {
    const path = `${R}/inception/refined-mockups/reviews/review-01.md`;
    expect(parseReview(readFileSync(path, 'utf8'), path)).toEqual({
      result: [],
      notices: [{ path, reason: 'no New Findings or Findings heading; 0 findings read' }],
    });
  });

  it('names a row after its review and its place when the table has no ID column', () => {
    const text =
      '## New Findings\n\n| Severity | Finding |\n|---|---|\n| Minor | A. |\n| Minor | B. |\n';
    expect(parseReview(text, 'reviews/review-02.md')).toMatchObject({
      result: [
        { id: 'N-02-1', text: 'A.' },
        { id: 'N-02-2', text: 'B.' },
      ],
      notices: [],
    });
  });

  it('gives a notice for an anchor with no table, or a table without the needed columns', () => {
    expect(parseReview('## Findings\n\nNone.\n', 'r.md').notices[0]?.reason).toBe(
      'no findings table after the findings heading; 0 findings read',
    );
    expect(
      parseReview('## Findings\n\n| A | B |\n|---|---|\n| 1 | 2 |\n', 'r.md').notices[0]?.reason,
    ).toBe('the findings table has no Finding column; 0 findings read');
  });

  it('stops on a row with the wrong cell count, naming the file and line (R-11)', () => {
    const text = [
      '## New Findings',
      '',
      '| ID | Finding |',
      '|---|---|',
      '| 1 | ok |',
      '| 2 | too | many |',
    ].join('\n');
    expect(() => parseReview(text, 'r/review-01.md')).toThrow(
      new RecordFormatError('r/review-01.md', 6, 'findings row has 3 cells but the header has 2'),
    );
  });

  it('reads CRLF the same as LF', () => {
    const path = `${R}/ideation/intent-capture/reviews/review-01.md`;
    const text = readFileSync(path, 'utf8');
    expect(parseReview(text.replace(/\r?\n/g, '\r\n'), path)).toEqual(
      parseReview(text.replace(/\r\n/g, '\n'), path),
    );
  });
});

describe('cells (R-10)', () => {
  it('keeps an escaped pipe in its cell', () => {
    expect(splitRow('| a \\| b | c |')).toEqual(['a | b', 'c']);
  });

  it('reduces markup to text', () => {
    expect(plainCell('**Bold** `code` [link](https://x.example/y)')).toBe('Bold code link');
  });
});

describe('settled and merged (R-08, R-09)', () => {
  it('settles only resolved or fixed statuses', () => {
    expect(isSettled({ status: 'Resolved' })).toBe(true);
    expect(isSettled({ status: 'Fixed in place' })).toBe(true);
    expect(isSettled({ status: 'Unresolved' })).toBe(false);
    expect(isSettled({ status: 'New' })).toBe(false);
    expect(isSettled({ status: '' })).toBe(false);
    expect(isSettled({ status: null })).toBe(false);
  });

  it('merges the same ID across passes; the highest-numbered file wins', () => {
    const merged = mergeFindings('ideation/intent-capture#1', [
      parsed('ideation/intent-capture/reviews/review-02.md', 2),
      parsed('ideation/intent-capture/reviews/review-01.md', 1),
    ]);
    expect(merged.anyStatus).toBe(true);
    expect(
      merged.findings.map((finding) => [
        finding.findingRef,
        finding.outcome,
        finding.reviewPath.slice(-12),
      ]),
    ).toEqual([
      ['ideation/intent-capture#1/1', 'settled', 'review-02.md'],
      ['ideation/intent-capture#1/2', 'raised', 'review-01.md'],
      ['ideation/intent-capture#1/3', 'raised', 'review-01.md'],
      ['ideation/intent-capture#1/4', 'raised', 'review-02.md'],
    ]);
  });

  it('merges IDs case-insensitively and puts review-10 after review-9', () => {
    const merged = mergeFindings('construction/u1-demo/nfr-requirements#1', [
      parsed('construction/u1-demo/nfr-requirements/reviews/review-10.md', 10),
      parsed('construction/u1-demo/nfr-requirements/reviews/review-9.md', 9),
    ]);
    expect(merged.findings).toHaveLength(1);
    expect(merged.findings[0]).toMatchObject({ findingId: 'd-1', outcome: 'settled' });
  });

  it('gives raised findings and no Status for a layout without a Status column', () => {
    const merged = mergeFindings('ideation/x#1', [
      { path: 'r.md', number: 1, rows: [{ id: 'W-1', severity: '', text: 't', status: null }] },
    ]);
    expect(merged).toMatchObject({ anyStatus: false, findings: [{ outcome: 'raised' }] });
  });
});
