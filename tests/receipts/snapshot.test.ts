import { describe, expect, it } from 'vitest';
import type { GitReader } from '../../scripts/receipts/git.ts';
import { buildReceipts } from '../../scripts/receipts/run.ts';

const git: GitReader = { head: () => 'f'.repeat(40), isDirty: () => false };

describe('the fixture export snapshot', () => {
  it('matches the reviewed snapshot, leaving out generatedAt and commit', async () => {
    const { exported } = buildReceipts({
      recordPath: 'tests/fixtures/record',
      memoryPath: 'tests/fixtures/memory',
      git,
    });
    const stable: Partial<typeof exported> = { ...exported };
    delete stable.generatedAt;
    delete stable.commit;
    await expect(`${JSON.stringify(stable, null, 2)}\n`).toMatchFileSnapshot(
      './__snapshots__/fixture-export.json',
    );
  });

  it('is the same on a second run', () => {
    const first = buildReceipts({
      recordPath: 'tests/fixtures/record',
      memoryPath: 'tests/fixtures/memory',
      git,
    });
    const second = buildReceipts({
      recordPath: 'tests/fixtures/record',
      memoryPath: 'tests/fixtures/memory',
      git,
    });
    expect(second.exported.recordsDigest).toBe(first.exported.recordsDigest);
    expect(second.exported.timeline).toEqual(first.exported.timeline);
  });
});
