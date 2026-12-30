import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { join, relative } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { loadBrandData } from '../../src/lib/brand/load.ts';
import { loadReceiptsExport } from '../../src/lib/receipts/load.ts';

const fixture = (name: string) => `tests/fixtures/data/${name}`;

describe('brand data loader: the real file', () => {
  it('loads and keeps the skeleton facts (NFR11.1)', async () => {
    const { data } = await loadBrandData();
    expect(data.profile.name).toBe('Oskari Kaipainen');
    expect(data.profile.identityLine.trim()).not.toBe('');
    const ownership = data.claims.find((claim) => claim.id === 'ownership');
    expect(ownership?.label).toBe('Ownership');
    // The record of this build is no proof of anything at work.
    expect(ownership?.receiptKeys).toEqual([]);
  });

  it('gives the parenthesis form as the display email', async () => {
    const { displayEmail, plainEmail } = await loadBrandData();
    expect(displayEmail).toBe('oskari.kaipainen(at)hotmail.com');
    expect(plainEmail).not.toContain('(at)');
    expect(plainEmail.split('@')).toHaveLength(2);
  });
});

describe('brand data loader: fixtures', () => {
  it('returns the data, both email forms and the drafts', async () => {
    const loaded = await loadBrandData(fixture('brand-valid.yaml'));
    expect(loaded.displayEmail).toBe('test.person(at)example.com');
    expect(loaded.plainEmail).toBe(['test.person', 'example.com'].join('@'));
    expect(loaded.drafts).toEqual(['profile.atSmartly', 'claims.1.summary']);
    expect(loaded.data.experience.map((entry) => entry.id)).toEqual(['first-job', 'earlier-job']);
  });

  it('names the path of a missing file', async () => {
    await expect(loadBrandData(fixture('no-such-file.yaml'))).rejects.toThrow(
      'Cannot read brand data file tests/fixtures/data/no-such-file.yaml',
    );
  });

  it('stops on invalid YAML', async () => {
    await expect(loadBrandData(fixture('brand-invalid-syntax.yaml'))).rejects.toThrow(
      /brand-invalid-syntax\.yaml is not valid YAML/,
    );
  });

  it('stops on a YAML warning and on a duplicate key', async () => {
    await expect(loadBrandData(fixture('brand-warning.yaml'))).rejects.toThrow(
      /brand-warning\.yaml is not valid YAML:\n.*tag/,
    );
    await expect(loadBrandData(fixture('brand-duplicate-key.yaml'))).rejects.toThrow(
      /brand-duplicate-key\.yaml is not valid YAML:\n.*unique/,
    );
  });

  it('names the file and the field path of a bad field', async () => {
    await expect(loadBrandData(fixture('brand-bad-field.yaml'))).rejects.toThrow(
      /brand-bad-field\.yaml is invalid:\n {2}claims\.0\.label: must not be empty/,
    );
  });

  it('refuses an email that is not valid once (at) is read as @', async () => {
    await expect(loadBrandData(fixture('brand-bad-email.yaml'))).rejects.toThrow(
      'tests/fixtures/data/brand-bad-email.yaml: profile.email: not a valid address once (at) is read as @',
    );
  });

  it('refuses a photo path to a missing file, naming the field', async () => {
    await expect(loadBrandData(fixture('brand-missing-photo.yaml'))).rejects.toThrow(
      'tests/fixtures/data/brand-missing-photo.yaml: profile.photo.src: src/assets/no-such-photo.jpg does not exist',
    );
  });
});

describe('receipts export loader', () => {
  let dir: string | undefined;

  afterEach(async () => {
    if (dir !== undefined) {
      await rm(dir, { recursive: true, force: true });
      dir = undefined;
    }
  });

  /** Writes the valid fixture with one change to a temporary file and returns its path. */
  async function writeChanged(change: (data: Record<string, unknown>) => void): Promise<string> {
    await mkdir('tests/.tmp', { recursive: true });
    dir = relative(process.cwd(), await mkdtemp(join('tests/.tmp', 'load-')));
    const data = JSON.parse(await readFile(fixture('receipts-valid.json'), 'utf8')) as Record<
      string,
      unknown
    >;
    change(data);
    const path = join(dir, 'receipts.json').replace(/\\/g, '/');
    await writeFile(path, JSON.stringify(data), 'utf8');
    return path;
  }

  it('loads the real export as v2', async () => {
    const exported = await loadReceiptsExport();
    expect(exported.formatVersion).toBe(2);
    expect(exported.countingRuleVersion).toBe(3);
  });

  it('loads the valid v2 fixture', async () => {
    const exported = await loadReceiptsExport(fixture('receipts-valid.json'));
    expect(exported.receipts.map((receipt) => receipt.key)).toEqual([
      'stages-done',
      'decisions',
      'reviews',
    ]);
    expect(exported.loopTotals.approvedByOskari).toBe(1);
  });

  it('refuses a v1 export with the run line, before the full parse', async () => {
    await expect(loadReceiptsExport(fixture('receipts-version-1.json'))).rejects.toThrow(
      'tests/fixtures/data/receipts-version-1.json has formatVersion 1; this build expects 2. Run bun run receipts.',
    );
  });

  it.each([2, 4])('refuses countingRuleVersion %i, naming both versions', async (version) => {
    const path = await writeChanged((data) => {
      data['countingRuleVersion'] = version;
    });
    await expect(loadReceiptsExport(path)).rejects.toThrow(
      `${path} has countingRuleVersion ${version}; this build expects 3. Run bun run receipts.`,
    );
  });

  it('names the field of a bad shape', async () => {
    const path = await writeChanged((data) => {
      delete data['loopTotals'];
    });
    await expect(loadReceiptsExport(path)).rejects.toThrow(/is invalid:\n {2}loopTotals:/);
  });

  it('refuses loop totals that differ from a recount', async () => {
    const path = await writeChanged((data) => {
      (data['loopTotals'] as Record<string, number>)['checks'] = 5;
    });
    await expect(loadReceiptsExport(path)).rejects.toThrow(
      'loopTotals.checks: 5 does not equal the recount 1',
    );
  });

  it('refuses a last totals point that differs from the receipts', async () => {
    const path = await writeChanged((data) => {
      const totals = data['totals'] as Record<string, number>[];
      if (totals[0] !== undefined) totals[0]['decisions'] = 4;
    });
    await expect(loadReceiptsExport(path)).rejects.toThrow(
      'totals.decisions: the last point is 4, but the "decisions" receipt counts 1',
    );
  });

  it('refuses a lap whose step has no loop', async () => {
    const path = await writeChanged((data) => {
      data['loops'] = [];
      (data['loopTotals'] as Record<string, number>)['loops'] = 0;
      (data['loopTotals'] as Record<string, number>)['approvedByOskari'] = 0;
    });
    await expect(loadReceiptsExport(path)).rejects.toThrow(
      'laps.0.stepKey: step ideation/intent-capture#1 has no entry in loops',
    );
  });

  it('names the path of a missing file', async () => {
    await expect(loadReceiptsExport(fixture('no-such-file.json'))).rejects.toThrow(
      'Cannot read receipts export tests/fixtures/data/no-such-file.json',
    );
  });

  it('stops on invalid JSON', async () => {
    await expect(loadReceiptsExport(fixture('receipts-invalid.json'))).rejects.toThrow(
      'tests/fixtures/data/receipts-invalid.json is not valid JSON',
    );
  });
});
