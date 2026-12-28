import { describe, expect, it } from 'vitest';
import { contrastRatio, luminance, parseTokens } from '../../scripts/verify/contrast.ts';

const CSS = `
/* tokens */
:root { --bg: #FFFFFF; --text: #1a1a1a; }
@media (prefers-color-scheme: dark) {
  :root { --bg: #121212; --text: #eeeeee; }
}
`;

describe('contrastRatio', () => {
  it('is 21:1 for black on white and 1:1 for a colour on itself', () => {
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 5);
    expect(contrastRatio('#ffffff', '#000000')).toBeCloseTo(21, 5);
    expect(contrastRatio('#777777', '#777777')).toBe(1);
  });

  it('matches the WCAG value for a known pair', () => {
    expect(contrastRatio('#767676', '#ffffff')).toBeCloseTo(4.54, 2);
  });

  it('refuses a colour that is not six-digit hex', () => {
    expect(() => luminance('#fff')).toThrow(/not a six-digit hex/);
  });
});

describe('parseTokens', () => {
  it('reads both modes, lower-cased', () => {
    expect(parseTokens(CSS, ['--bg', '--text'])).toEqual({
      light: { '--bg': '#ffffff', '--text': '#1a1a1a' },
      dark: { '--bg': '#121212', '--text': '#eeeeee' },
    });
  });

  it('errors on a token that is not six-digit hex', () => {
    expect(() => parseTokens(CSS.replace('#1a1a1a', 'rgb(0 0 0)'), ['--text'])).toThrow(
      'token --text in light mode is rgb(0 0 0); only six-digit hex is accepted',
    );
  });

  it('errors on a token missing in either mode', () => {
    expect(() => parseTokens(CSS, ['--accent'])).toThrow('token --accent is missing in light mode');
    expect(() => parseTokens(CSS.replace('--text: #eeeeee;', ''), ['--text'])).toThrow(
      'token --text is missing in dark mode',
    );
  });
});
