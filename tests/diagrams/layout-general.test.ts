import { describe, expect, it } from 'vitest';
import { layoutGeneral } from '../../src/lib/diagrams/layout-general.ts';
import { outside, placed } from './parts.ts';

// u6 Q3 A, BR4.1, BR4.2: the general diagrams carry no number.

const VARIANTS = ['agent-graph', 'loop'] as const;
const SIZES = ['guide', 'card', 'thumbnail'] as const;

describe('layoutGeneral', () => {
  it.each(VARIANTS)('fits the %s variant at guide size, with its words', (variant) => {
    const result = layoutGeneral(variant, 'guide');
    expect(result.viewBox).toEqual([640, 320]);
    expect(outside(result)).toEqual([]);
    expect(placed(result).some(({ part }) => part.tag === 'text')).toBe(true);
  });

  it('fits both variants at card and thumbnail size, with no words', () => {
    for (const variant of VARIANTS) {
      for (const size of ['card', 'thumbnail'] as const) {
        const result = layoutGeneral(variant, size);
        expect(outside(result), `${variant} ${size}`).toEqual([]);
        expect(placed(result).some(({ part }) => part.tag === 'text')).toBe(false);
      }
    }
  });

  it('puts no number, no digit, no id and no style on any part', () => {
    for (const variant of VARIANTS) {
      for (const size of SIZES) {
        for (const { part } of placed(layoutGeneral(variant, size))) {
          expect(part.num).toBeUndefined();
          expect(part.attrs['id']).toBeUndefined();
          expect(part.attrs['style']).toBeUndefined();
          if (part.text !== undefined) expect(part.text).not.toMatch(/\d/);
        }
      }
    }
  });

  it('labels the guide-size loop with its three parts, its entry and its exit', () => {
    const words = placed(layoutGeneral('loop', 'guide')).flatMap(({ part }) =>
      part.text === undefined ? [] : [part.text],
    );
    expect(words).toEqual([
      'verify',
      'problem found',
      'fix',
      'agent writes',
      'Oskari reviews → next loop',
    ]);
  });
});
