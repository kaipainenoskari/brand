import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// The markers the launch check reads on About (u9 BR3.1, NFR11.22). Without
// one of them item 2 could not compare that part, so its loss is caught here.

const SOURCE = readFileSync('src/pages/about.astro', 'utf8');

const MARKERS: [string, string][] = [
  ['the experience marker', "marker: 'experience',"],
  ['the education marker', "marker: 'education',"],
  ['the row marker', '<li data-curl data-testid={`${section.marker}-${row.id}`}'],
  ['row-title', 'data-testid="row-title"'],
  ['row-subtitle', 'data-testid="row-subtitle"'],
  ['row-dates', 'data-testid="row-dates"'],
  ['row-summary', 'data-testid="row-summary"'],
];

function missingMarkers(source: string): string[] {
  return MARKERS.filter(([, text]) => !source.includes(text)).map(([name]) => name);
}

describe('the About row markers', () => {
  it('are all in about.astro', () => {
    expect(missingMarkers(SOURCE)).toEqual([]);
  });

  it.each(MARKERS)('reports a page without %s', (name, text) => {
    expect(missingMarkers(SOURCE.replaceAll(text, ''))).toEqual([name]);
  });
});
