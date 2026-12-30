import { afterAll, expect, it } from 'vitest';
import { byHandGroups } from '../../src/lib/launch/by-hand.ts';
import { runItems } from '../../src/lib/launch/items/index.ts';
import { reportLines } from '../../src/lib/launch/report.ts';
import { loadFixture, removeFixtures } from './fixture.ts';

/** The comparing part alone stays under a second (NFR10.44). */

const LIMIT_MS = 1000;

afterAll(removeFixtures);

it('the items, the by-hand list and the report take under a second', async () => {
  const inputs = await loadFixture('timing');
  const start = performance.now();
  const lines = reportLines(runItems(inputs), byHandGroups(inputs), '.');
  const took = performance.now() - start;
  console.log(`launch: items, by-hand list and report took ${took.toFixed(1)} ms`);
  expect(lines.length).toBeGreaterThan(40);
  expect(took).toBeLessThan(LIMIT_MS);
});
