import { afterAll, expect, it } from 'vitest';
import { main } from '../../scripts/launch/run.ts';
import { buildFixture, removeFixtures, runDeps } from './fixture.ts';

/** Launch never prints an environment value (NFR5.30). The one U9 test that sets one. */

const NAME = 'LAUNCH_TEST_SENTINEL';
const SENTINEL = 'sentinel-value-of-this-test';

afterAll(removeFixtures);

/** Runs with the variable set, and puts the environment back even after a failure. */
async function withSentinel(run: () => Promise<void>): Promise<void> {
  const before = process.env[NAME];
  process.env[NAME] = SENTINEL;
  try {
    await run();
  } finally {
    if (before === undefined) {
      Reflect.deleteProperty(process.env, NAME);
    } else {
      process.env[NAME] = before;
    }
  }
}

it('a passing and a failing run print nothing of it', async () => {
  const { root } = await buildFixture('env');
  await withSentinel(async () => {
    const passing = runDeps(root);
    expect(await main([], passing.deps)).toBe(0);
    const failing = runDeps(root, { load: () => Promise.reject(new Error('no')) });
    expect(await main([], failing.deps)).toBe(1);
    const printed = [passing, failing].flatMap(({ lines, errors }) => [...lines, ...errors]);
    expect(printed.length).toBeGreaterThan(40);
    expect(printed.join('\n')).not.toContain(SENTINEL);
  });
  expect(process.env[NAME]).toBeUndefined();
});

it('the variable is gone after a failure too', async () => {
  await expect(
    withSentinel(() => {
      expect(process.env[NAME]).toBe(SENTINEL);
      return Promise.reject(new Error('stopped'));
    }),
  ).rejects.toThrow('stopped');
  expect(process.env[NAME]).toBeUndefined();
});
