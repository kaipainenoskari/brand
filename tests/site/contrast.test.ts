import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { contrastRatio, parseTokens } from '../../scripts/verify/contrast.ts';

/*
 * The colour pairs of design-system-mapping.md and NFR2.4, in both modes. A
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
  // The thread, and every colour of Home, which is always dark.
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

describe('Home (always dark)', () => {
  const css = readFileSync('src/styles/tokens.css', 'utf8');
  const night = /:root\.night \{([^}]*)\}/.exec(css)?.[1] ?? '';

  it('takes every page colour from the checked dark set', () => {
    const page = NAMES.filter((name) => !name.startsWith('--cr-'));
    for (const name of page) {
      expect(night, name).toMatch(new RegExp(`${name}: var\\(--cr-[a-z]+\\);`));
    }
    expect(night).toContain('color-scheme: dark');
  });
});

describe.each(['light', 'dark'] as const)('%s mode', (mode) => {
  it.each(PAIRS)('%s on %s is at least %d:1', (fore, back, target) => {
    expect(contrastRatio(tokens[mode][fore]!, tokens[mode][back]!)).toBeGreaterThanOrEqual(target);
  });
});
