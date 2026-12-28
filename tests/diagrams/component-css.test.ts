import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { cssFileProblems, cssRules, stripComments } from '../../scripts/verify/css.ts';

// u6 TS-U6-6, NFR1.10, NFR12.2: diagrams.css is static, rooted under .dg,
// and stays within 3,072 bytes. thread.css is covered by the site-wide checks.

const LIMIT = 3072;
const css = readFileSync('src/styles/diagrams.css', 'utf8');

/** The measured size: comments stripped, every whitespace run collapsed to one space, in UTF-8 bytes. */
function measured(text: string): number {
  const compact = stripComments(text).replace(/\s+/g, ' ').trim();
  return new TextEncoder().encode(compact).length;
}

describe('diagrams.css', () => {
  it('is at most 3,072 bytes once measured', () => {
    const size = measured(css);
    console.info(`diagrams: diagrams.css measures ${size} B of ${LIMIT} B`);
    expect(size).toBeLessThanOrEqual(LIMIT);
  });

  it('passes the stylesheet checks: no motion, gradient, filter or off-site url', () => {
    expect(cssFileProblems('styles/diagrams.css', css)).toEqual([]);
    expect(stripComments(css)).not.toMatch(/url\(|filter|@keyframes|animation|transition/);
  });

  it('roots every selector under .dg', () => {
    for (const [selector] of cssRules(css)) {
      for (const part of selector.split(',')) {
        expect(part.trim(), selector).toMatch(/^(?:\.night )?\.dg\b/);
      }
    }
  });

  it('counts a 3,073-byte string as over', () => {
    expect(measured(`.dg{a:${'b'.repeat(LIMIT - 6)}}`)).toBe(LIMIT + 1);
  });
});

describe('thread.css', () => {
  it('never lets a hidden chapter’s links catch the mouse', () => {
    // `.shown` is the class of every counted link, so a chapter in view needs a name of its own.
    const css = readFileSync('src/styles/thread.css', 'utf8');
    expect(css).toContain('.story.on .current a');
    expect(css).not.toMatch(/\.story\.on \.shown/);
  });
});
