import { describe, expect, it } from 'vitest';
import * as copy from '../../src/lib/site/copy.ts';
import { loadTerms } from '../../src/lib/writing/terms.ts';

/** Every string the module exports, with the template functions called on sample input. */
function allStrings(): string[] {
  const strings: string[] = [];
  for (const value of Object.values(copy)) {
    if (typeof value === 'string') {
      strings.push(value);
    } else if (Array.isArray(value)) {
      strings.push(...value.filter((item): item is string => typeof item === 'string'));
    } else if (typeof value === 'object' && value !== null) {
      strings.push(...Object.values(value).filter((item) => typeof item === 'string'));
    }
  }
  strings.push(copy.approvedBy('gate'), copy.guideBackLink('Loops'));
  return strings;
}

describe('the fixed sentences', () => {
  it('holds the outcome note word for word as BR3.5 writes it', () => {
    expect(copy.OUTCOME_NOTE).toBe(
      "Raised means the review flagged it and the record does not mark it resolved. Most were fixed in the next draft, but only a review's own status counts here.",
    );
  });

  it('uses no AI-DLC term in any general-facing string', async () => {
    const terms = await loadTerms('src/data/aidlc-terms.yaml');
    expect(terms.length).toBeGreaterThan(0);
    for (const text of copy.GENERAL_FACING) {
      for (const term of terms) {
        expect(text.includes(term), `"${text}" holds "${term}"`).toBe(false);
      }
    }
  });

  it('lists the hero fallback, Page not found and the descriptions as general-facing', () => {
    expect(copy.GENERAL_FACING).toContain(copy.HOME_HERO_FALLBACK);
    expect(copy.GENERAL_FACING).toContain(copy.NOT_FOUND_TEXT);
    expect(copy.GENERAL_FACING).toContain(copy.NO_NOTES);
    expect(copy.GENERAL_FACING).toContain(copy.DESCRIPTIONS.work);
  });

  it('builds the approval and back-link wording exactly', () => {
    expect(copy.approvedBy('plan')).toBe('approved by Oskari (plan)');
    expect(copy.approvedBy('checkpoint')).toBe('approved by Oskari (checkpoint)');
    expect(copy.guideBackLink('Loops')).toBe('How this works in general: Loops guide');
  });

  it('holds no digit in any string, so no count is ever typed', () => {
    for (const text of allStrings()) {
      expect(/\d/.test(text), `"${text}" holds a digit`).toBe(false);
    }
  });

  it('keeps the approval wording of BR4.5', () => {
    expect(copy.NOT_REVIEWED).toBe('not reviewed');
    expect(copy.WAITING).toBe("waiting for Oskari's review");
    // It follows a count that already ends in "steps".
    expect(copy.HONEST_LINE_AFTER_COUNT).toMatch(/^moved on by themselves/);
    expect(copy.NOT_IN_RECORD).toBe('approval not in record');
    expect(copy.NOT_CHECKED_AGAIN).toBe('fixed, not checked again');
  });
});
