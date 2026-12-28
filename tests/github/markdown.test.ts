import { describe, expect, it } from 'vitest';
import {
  encodeTarget,
  escapeLineStart,
  escapeText,
  linkOrText,
} from '../../src/lib/github/markdown.ts';

// The oneLine, escapeText and siteBase cases live in tests/text/markdown.test.ts,
// next to the helpers in src/lib/text/markdown.ts (u8 TS-U8-4).

describe('escapeLineStart (BR1.10)', () => {
  it.each([
    ['# Hi', '\\# Hi'],
    ['- Hi', '\\- Hi'],
    ['+ Hi', '\\+ Hi'],
    ['> Hi', '\\> Hi'],
    ['1. Hi', '1\\. Hi'],
    ['1) Hi', '1\\) Hi'],
    ['12. Hi', '12\\. Hi'],
  ])('turns %s into a plain paragraph', (raw, escaped) => {
    expect(escapeLineStart(raw)).toBe(escaped);
  });

  it('leaves a value that cannot start a block alone', () => {
    expect(escapeLineStart('Hi # there')).toBe('Hi # there');
    expect(escapeLineStart('2026 was a year')).toBe('2026 was a year');
  });

  it('does not escape a quote mark twice after escapeText', () => {
    expect(escapeLineStart(escapeText('> Hi'))).toBe('\\> Hi');
  });
});

describe('encodeTarget and linkOrText (BR1.9, BR1.10)', () => {
  it('draws a link when there is a target', () => {
    expect(linkOrText('Loops', 'https://example.test/guides/loops/')).toBe(
      '[Loops](https://example.test/guides/loops/)',
    );
  });

  it('percent-encodes ( and ) in a target', () => {
    expect(encodeTarget('https://example.test/a_(b)')).toBe('https://example.test/a_%28b%29');
    expect(linkOrText('x', 'https://example.test/(x)')).toBe('[x](https://example.test/%28x%29)');
  });

  it('serialises a target that is not a URL as safely as it can', () => {
    expect(encodeTarget('a b(c)')).toBe('a%20b%28c%29');
  });

  it('gives the plain label when the target is undefined', () => {
    expect(linkOrText('LinkedIn', undefined)).toBe('LinkedIn');
  });
});
