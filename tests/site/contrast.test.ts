import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { contrastRatio, parseTokens } from '../../scripts/verify/contrast.ts';

/*
 * The colour pairs of design-system-mapping.md and NFR2.4, on the screen (always dark) and on paper. A
 * failing pair changes its colour in src/styles/tokens.css, never the target.
 */

const NAMES = [
  '--bg',
  '--text',
  '--muted',
  '--rule',
  '--accent',
  '--surface',
  '--line',
  '--series-1',
  '--series-2',
  '--series-3',
  '--band',
  // The thread.
  '--cr-bg',
  '--cr-text',
  '--cr-muted',
  '--cr-line',
  '--cr-signal',
  '--cr-review',
  '--cr-human',
];
const tokens = parseTokens(readFileSync('src/styles/tokens.css', 'utf8'), NAMES);

const PAIRS: [string, string, number][] = [
  ['--text', '--bg', 4.5],
  ['--muted', '--bg', 4.5],
  ['--accent', '--bg', 4.5],
  ['--text', '--surface', 4.5],
  ['--muted', '--surface', 4.5],
  ['--accent', '--surface', 4.5],
  ['--accent', '--bg', 3],
  ['--line', '--bg', 3],
  ['--series-1', '--bg', 3],
  ['--series-2', '--bg', 3],
  ['--series-3', '--bg', 3],
  ['--series-1', '--band', 3],
  ['--series-2', '--band', 3],
  ['--series-3', '--band', 3],
  ['--muted', '--band', 4.5],
  ['--cr-text', '--cr-bg', 4.5],
  ['--cr-muted', '--cr-bg', 4.5],
  ['--cr-line', '--cr-bg', 3],
  ['--cr-signal', '--cr-bg', 4.5],
  ['--cr-review', '--cr-bg', 4.5],
  ['--cr-human', '--cr-bg', 3],
];

describe('the colours', () => {
  it('are dark on every screen and light only on paper', () => {
    const css = readFileSync('src/styles/tokens.css', 'utf8');
    expect(css).not.toContain('prefers-color-scheme');
    expect(css.match(/color-scheme: \w+/g)).toEqual(['color-scheme: dark', 'color-scheme: light']);
    expect(css.indexOf('color-scheme: light')).toBeGreaterThan(css.indexOf('@media print'));
  });
});

describe.each(['screen', 'print'] as const)('on %s', (mode) => {
  it.each(PAIRS)('%s on %s is at least %d:1', (fore, back, target) => {
    expect(contrastRatio(tokens[mode][fore]!, tokens[mode][back]!)).toBeGreaterThanOrEqual(target);
  });
});
