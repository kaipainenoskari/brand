import { describe, expect, it } from 'vitest';
import { layoutGeneral } from '../../src/lib/diagrams/layout-general.ts';
import { outside, placed } from './parts.ts';

// u6 Q3 A, BR4.2: the pictures on Home's method cards are shapes only.

describe.each(['agent-graph', 'loop'] as const)('layoutGeneral: %s', (variant) => {
  const layout = layoutGeneral(variant);

  it('fits its viewBox', () => {
    expect(layout.viewBox).toEqual([320, 160]);
    expect(outside(layout)).toEqual([]);
  });

  it('has shapes, and no word, number, id or style', () => {
    const parts = placed(layout).map(({ part }) => part);
    expect(parts.length).toBeGreaterThan(4);
    for (const part of parts) {
      expect(part.tag).not.toBe('text');
      expect(part.num).toBeUndefined();
      expect(part.attrs['id']).toBeUndefined();
      expect(part.attrs['style']).toBeUndefined();
    }
  });
});
