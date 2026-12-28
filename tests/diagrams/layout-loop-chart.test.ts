import { describe, expect, it } from 'vitest';
import { layoutLoopChart } from '../../src/lib/diagrams/layout-loop-chart.ts';
import type { Breakpoint, ChartModel } from '../../src/lib/diagrams/types.ts';
import { chartModel } from './models.ts';
import { numbers, outside, placed } from './parts.ts';

// u6 FR4.4, BR3.3, NFR1.8, NFR1.13.

const BPS: Breakpoint[] = ['wide', 'phone'];

describe('layoutLoopChart', () => {
  it('ends each series with a label holding its last value', () => {
    const model = chartModel(27);
    const result = layoutLoopChart(model, 'full', 'wide');
    const ends = placed(result).filter(({ part }) => part.num !== undefined);
    expect(ends.map(({ part }) => [part.text, part.num?.value])).toEqual([
      ['81', 81],
      ['54', 54],
      ['27', 27],
    ]);
  });

  it('draws the series with relative commands and their own dash patterns', () => {
    const paths = placed(layoutLoopChart(chartModel(5), 'full', 'wide')).filter(({ part }) =>
      part.classes.includes('sr'),
    );
    expect(paths.map(({ part }) => part.attrs['stroke-dasharray'])).toEqual([
      undefined,
      '6 3',
      '2 2',
    ]);
    for (const { part } of paths) {
      expect(String(part.attrs['d'])).toMatch(/^M[\d.]+ [\d.]+(l-?[\d.]+ -?[\d.]+){4}$/);
    }
  });

  it('covers every step with the bands exactly once', () => {
    const model = chartModel(27);
    const result = layoutLoopChart(model, 'full', 'wide');
    const rects = placed(result)
      .filter(({ part }) => part.classes.includes('bd'))
      .map(({ part }) => [Number(part.attrs['x']), Number(part.attrs['width'])] as const);
    expect(rects).toHaveLength(2);
    const [first, second] = rects;
    expect(first?.[0]).toBe(10);
    expect((first?.[0] ?? 0) + (first?.[1] ?? 0)).toBeCloseTo(second?.[0] ?? 0, 0);
    expect((second?.[0] ?? 0) + (second?.[1] ?? 0)).toBeCloseTo(1000 - 60, 0);
  });

  it('puts the compact marker at the worked step', () => {
    const result = layoutLoopChart(chartModel(10, 4), 'compact', 'wide');
    const marker = placed(result).find(({ part }) => part.classes.includes('mk'));
    const area = 640 - 10 - 60;
    expect(marker?.part.attrs['x1']).toBeCloseTo(10 + (4.5 * area) / 10, 1);
    const label = placed(result).find(({ part }) => part.text === 'this step');
    expect(label).toBeDefined();
  });

  it('draws no marker for compact with no worked row, nor for full', () => {
    for (const result of [
      layoutLoopChart(chartModel(10), 'compact', 'wide'),
      layoutLoopChart(chartModel(10, 3), 'full', 'wide'),
    ]) {
      expect(placed(result).some(({ part }) => part.classes.includes('mk'))).toBe(false);
    }
  });

  it.each([1, 40])(
    'fits %i steps in every size and breakpoint, at one decimal at most',
    (steps) => {
      for (const bp of BPS) {
        for (const size of ['full', 'compact'] as const) {
          const result = layoutLoopChart(chartModel(steps, 0), size, bp);
          expect(outside(result), `${size} ${bp}`).toEqual([]);
          for (const { part } of placed(result)) {
            for (const value of numbers(part)) {
              expect(Math.round(value * 10) / 10, `${part.tag} ${value}`).toBe(value);
            }
            expect(part.attrs['style']).toBeUndefined();
          }
        }
      }
    },
  );

  it('draws nothing for an empty series and no end label without a resolved total', () => {
    const model = chartModel(3);
    const empty: ChartModel = {
      ...model,
      series: [
        { name: 'decisions', values: [] },
        { name: 'raised', values: [1, 2, 3] },
      ],
    };
    const result = layoutLoopChart(empty, 'full', 'phone');
    expect(placed(result).filter(({ part }) => part.classes.includes('sr'))).toHaveLength(1);
    expect(placed(result).some(({ part }) => part.num !== undefined)).toBe(false);
  });

  it('cuts a band name over the label budget, or wider than its band, and reports it', () => {
    expect(layoutLoopChart(chartModel(40), 'full', 'phone').cuts).toEqual([
      'Inception and Construction',
    ]);
    const narrow: ChartModel = {
      ...chartModel(40),
      bands: [{ name: 'Ideation', first: 0, last: 0 }],
    };
    expect(layoutLoopChart(narrow, 'full', 'phone').cuts).toEqual(['Ideation']);
  });
});
