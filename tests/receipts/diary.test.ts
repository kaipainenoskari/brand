import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { findFixLine, readFixLines } from '../../src/lib/receipts/facts/diary.ts';

const HREF = 'tests/fixtures/record/inception/refined-mockups/memory.md';
const diary = readFileSync(HREF, 'utf8');

describe('readFixLines (R-32a)', () => {
  it('takes only matching Deviations lines, never the Interpretations one or the plain note', () => {
    expect(readFixLines(diary, HREF).map((line) => line.at)).toEqual([
      '2026-12-14T11:00:00Z',
      '2026-12-14T10:00:00Z',
      '2026-12-14T09:45:00Z',
    ]);
  });

  it('needs review, fix and NOT-READY on the line', () => {
    const text = [
      '## Deviations',
      '- 2026-12-14T10:00:00Z — Review iteration 1 (READY), fixed a typo.',
      '- 2026-12-14T10:01:00Z — NOT-READY review, nothing changed.',
      '- 2026-12-14T10:02:00Z — review NOT-READY; FIXED all.',
    ].join('\n');
    expect(readFixLines(text, HREF).map((line) => line.at)).toEqual(['2026-12-14T10:02:00Z']);
  });
});

describe('findFixLine (R-32a)', () => {
  it('takes the earliest matching line at or after the lap, not the first in file order', () => {
    const fix = findFixLine(diary, '2026-12-14T09:50:00Z', HREF);
    expect(fix?.at).toBe('2026-12-14T10:00:00Z');
    expect(fix?.href).toBe(HREF);
    expect(fix?.lineDigest).toMatch(/^[0-9a-f]{64}$/);
  });

  it('never takes a line from before the lap', () => {
    expect(findFixLine(diary, '2026-12-14T11:30:00Z', HREF)).toBeNull();
  });

  it('takes no line for a null lap time', () => {
    expect(findFixLine(diary, null, HREF)).toBeNull();
  });

  it('returns a link and a hash, never the diary text (NFR6.5)', () => {
    expect(diary).toContain('MARKER-DIARY-5c1e');
    const output = JSON.stringify(findFixLine(diary, '2026-12-14T09:50:00Z', HREF));
    expect(output).not.toContain('MARKER');
    expect(output).not.toContain('legend');
    expect(Object.keys(JSON.parse(output) as object).sort()).toEqual(['at', 'href', 'lineDigest']);
  });

  it('gives a different line digest when the line changes, and the same for CRLF', () => {
    const before = findFixLine(diary, '2026-12-14T09:50:00Z', HREF);
    const changed = findFixLine(
      diary.replace('legend added', 'legend moved'),
      '2026-12-14T09:50:00Z',
      HREF,
    );
    expect(changed?.lineDigest).not.toBe(before?.lineDigest);
    expect(findFixLine(diary.replace(/\r?\n/g, '\r\n'), '2026-12-14T09:50:00Z', HREF)).toEqual(
      before,
    );
  });
});
