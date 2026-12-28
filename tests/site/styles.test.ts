import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { cssRules, touchTargetProblems } from '../../scripts/verify/css.ts';

/*
 * The site stylesheet's own layout rules (NFR2.5, NFR4.1, NFR4.3): a band
 * with a negative side margin wider than the page's side padding makes the
 * page scroll sideways on a phone, and a small link is hard to tap.
 */

const source = readFileSync('src/styles/site.css', 'utf8');
const rules = cssRules(source);

/** The value of a property in the rules whose selector list holds `selector`, last one first. */
function declared(selector: string, property: string): string | undefined {
  const pattern = new RegExp(`(?:^|;)\\s*${property}\\s*:\\s*([^;]+)`);
  return rules
    .filter(([list]) => list.split(',').some((item) => item.trim() === selector))
    .map(([, declarations]) => pattern.exec(declarations)?.[1]?.trim())
    .findLast((value) => value !== undefined);
}

describe('the shaded phase band on Work', () => {
  const frame = declared('main', 'padding-inline');

  it('takes the page frame side padding from one spacing token', () => {
    expect(frame).toMatch(/^var\(--space-\d\)$/);
  });

  it('has a side margin of exactly the page frame side padding', () => {
    expect(declared('.phase', 'margin-inline')).toBe(`calc(-1 * ${frame})`);
  });

  it('has the same side padding, so its text lines up with the page', () => {
    const sides = declared('.phase', 'padding')?.split(/\s+/)[1];
    expect(sides).toBe(frame);
  });
});

describe('the header and footer links', () => {
  it('are at least 44 by 44 px in the source stylesheet', () => {
    expect(touchTargetProblems(new Map([['src/styles/site.css', source]]))).toEqual([]);
  });

  it.each(['.site-header a', '.site-footer a'])('%s centres its text in the target', (selector) => {
    expect(declared(selector, 'display')).toBe('inline-flex');
    expect(declared(selector, 'align-items')).toBe('center');
  });

  it('keep the email level with the taller link', () => {
    expect(declared('.contact-line', 'align-items')).toBe('center');
  });
});
