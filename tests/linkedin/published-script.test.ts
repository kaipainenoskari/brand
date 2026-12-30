import { describe, expect, it } from 'vitest';
import { localDate } from '../../scripts/linkedin/published.ts';
import { DEFAULT_LOADERS, type SourceLoaders } from '../../scripts/linkedin/sources.ts';
import type { BrandData } from '../../src/lib/brand/schema.ts';
import { render } from '../../src/lib/linkedin/render.ts';
import { parseSnapshot } from '../../src/lib/linkedin/snapshot.ts';
import { crlf, golden, loadBrand, loadWritingFixture, snapshotText, withData } from './fixtures.ts';
import { pathsFor, runPublished, runRender, type RunState } from './harness.ts';
import { MemoryFiles } from './memory-files.ts';

const FULL = { brand: 'full', writing: 'full' } as const;
const PATHS = pathsFor(FULL);
const JAN_15 = () => new Date(2027, 0, 15, 12, 0);
const JAN_16 = () => new Date(2027, 0, 16, 12, 0);

function changing(change: (data: BrandData) => BrandData): SourceLoaders {
  return {
    ...DEFAULT_LOADERS,
    loadBrand: async (path) => withData(await DEFAULT_LOADERS.loadBrand(path), change),
  };
}

function snapshotKeys(text: string | undefined): string[] {
  const parsed = parseSnapshot(text ?? '');
  if (parsed.kind !== 'valid') {
    throw new Error(`expected a valid snapshot, got ${parsed.kind}`);
  }
  return [...parsed.fields.keys()];
}

describe('bun run linkedin:published, first time (W4, BR5.1, NFR11.16)', () => {
  it('writes the snapshot, then the checklist, and prints the Marked line', async () => {
    const run = await runPublished([], FULL, JAN_15);
    expect(run.code).toBe(0);
    expect(run.files.writes().map((event) => event.path)).toEqual([
      PATHS.snapshot,
      PATHS.checklist,
    ]);
    expect(run.lines).toEqual([
      'linkedin: marked published on 2027-01-15 (19 field(s)); commit out/linkedin-published.json and out/linkedin.md together',
    ]);
  });

  it('records the rendered keys and the clock date, byte for byte', async () => {
    const run = await runPublished([], FULL, JAN_15);
    const snapshot = run.files.text(PATHS.snapshot);
    expect(snapshot).toBe(golden('snapshot-full.json'));
    const rendered = render(await loadBrand('full'), await loadWritingFixture('full'), {
      kind: 'absent',
    }).fields.map((field) => field.fieldKey);
    expect(snapshotKeys(snapshot)).toEqual([...rendered].sort());
  });

  it('leaves a checklist that says Nothing changed with that date', async () => {
    const checklist = (await runPublished([], FULL, JAN_15)).files.text(PATHS.checklist) ?? '';
    expect(checklist).toContain('Last marked published: 2027-01-15\n');
    expect(checklist).toContain('## What changed since the last publish\n\nNothing changed\n');
    expect(checklist).not.toMatch(/ - (?:new|changed)$/m);
  });
});

describe('bun run linkedin:published refuses on any problem (BR5.2, NFR11.11)', () => {
  const cases: [string, Partial<RunState>, string][] = [
    [
      'a used draft',
      { loaders: changing((d) => ({ ...d, profile: { ...d.profile, atSmartly: 'TODO: x' } })) },
      'linkedin: brand data profile.atSmartly is a draft',
    ],
    [
      'a site address with a path',
      { brand: 'site-path' },
      "linkedin: brand data profile.links.site must be the site's address only, like https://example.test (found https://example.test/blog)",
    ],
    [
      'a featured draft piece',
      { writing: 'featured-draft' },
      'linkedin: tests/fixtures/linkedin/writing/featured-draft/src/content/guides/loops.md is marked featured but is a draft',
    ],
    [
      'an over-limit field',
      {
        loaders: changing((d) => ({
          ...d,
          profile: { ...d.profile, identityLine: 'x'.repeat(230) },
        })),
      },
      "linkedin: Headline is over LinkedIn's limit: 230 / 220 (OVER LIMIT by 10)",
    ],
    [
      'a role mismatch',
      {
        loaders: changing((d) => ({
          ...d,
          experience: d.experience.map((e) =>
            e.id === 'smartly' ? { ...e, role: 'Developer' } : e,
          ),
        })),
      },
      'linkedin: experience Smartly: title "Software Engineer" (profile.currentRole) differs from its role "Developer" on the About page',
    ],
    [
      'no current position',
      {
        loaders: changing((d) => ({
          ...d,
          experience: d.experience.map((e) => ({ ...e, end: e.end ?? '2026-12' })),
        })),
      },
      'linkedin: profile.currentRole has no current position: every experience entry has an end date',
    ],
  ];

  it.each(cases)('refuses %s and writes nothing', async (_name, change, line) => {
    const run = await runPublished([], { ...FULL, ...change }, JAN_15);
    expect(run.code).toBe(1);
    expect(run.lines).toEqual([
      'linkedin: refusing to mark published: 1 problem(s)',
      line,
      'Nothing written.',
    ]);
    expect(run.printed.every((printed) => printed.stream === 'error')).toBe(true);
    expect(run.files.writes()).toEqual([]);
  });

  it('refuses today brand data with 19 problems', async () => {
    const run = await runPublished([], { brand: 'today', writing: 'none-featured' }, JAN_15);
    expect(run.code).toBe(1);
    expect(run.lines[0]).toBe('linkedin: refusing to mark published: 19 problem(s)');
    expect(run.lines).toHaveLength(21);
    expect(run.lines.at(-1)).toBe('Nothing written.');
    expect(run.files.writes()).toEqual([]);
  });
});

describe('bun run linkedin:published when nothing changed (BR5.3, NFR11.13)', () => {
  it('keeps the snapshot and its date a day later, and writes nothing', async () => {
    const files = (await runPublished([], FULL, JAN_15)).files;
    const before = files.writes().length;
    const run = await runPublished([], { ...FULL, files }, JAN_16);
    expect(run.code).toBe(0);
    expect(run.lines).toEqual(['linkedin: nothing changed since 2027-01-15; snapshot kept']);
    expect(files.writes()).toHaveLength(before);
    expect(files.text(PATHS.snapshot)).toContain('"markedAt": "2027-01-15"');
  });

  it('writes nothing when the checklist on disk is a CR LF copy', async () => {
    const files = (await runPublished([], FULL, JAN_15)).files;
    files.set(PATHS.checklist, crlf(files.text(PATHS.checklist) ?? ''));
    const before = files.writes().length;
    expect((await runPublished([], { ...FULL, files }, JAN_16)).code).toBe(0);
    expect(files.writes()).toHaveLength(before);
  });

  it('rewrites only a stale checklist, keeping the snapshot', async () => {
    const files = (await runPublished([], FULL, JAN_15)).files;
    const snapshot = files.text(PATHS.snapshot);
    files.set(PATHS.checklist, 'hand edit\n');
    const before = files.writes().length;
    const run = await runPublished([], { ...FULL, files }, JAN_16);
    expect(run.code).toBe(0);
    expect(
      files
        .writes()
        .slice(before)
        .map((event) => event.path),
    ).toEqual([PATHS.checklist]);
    expect(files.text(PATHS.snapshot)).toBe(snapshot);
  });

  it('exits 1 when rewriting a stale checklist fails', async () => {
    const files = (await runPublished([], FULL, JAN_15)).files;
    files.set(PATHS.checklist, 'hand edit\n');
    files.failWrite(3, 'EBUSY');
    const run = await runPublished([], { ...FULL, files }, JAN_16);
    expect(run.code).toBe(1);
    expect(run.lines).toEqual(['linkedin: cannot write out/linkedin.md (EBUSY)']);
  });
});

describe('bun run linkedin:published write failures (BR5.4, NFR11.12)', () => {
  it('leaves both files unchanged when the first write fails', async () => {
    const files = new MemoryFiles({ [PATHS.checklist]: 'old checklist\n' }).failWrite(1, 'EPERM');
    const run = await runPublished([], { ...FULL, files }, JAN_15);
    expect(run.code).toBe(1);
    expect(run.lines).toEqual([
      'linkedin: cannot write out/linkedin-published.json (EPERM). Nothing written.',
    ]);
    expect(files.text(PATHS.snapshot)).toBeUndefined();
    expect(files.text(PATHS.checklist)).toBe('old checklist\n');
  });

  it('says the snapshot was written when the second write fails, and the check then fails', async () => {
    const files = new MemoryFiles().failWrite(2, 'EBUSY');
    const run = await runPublished([], { ...FULL, files }, JAN_15);
    expect(run.code).toBe(1);
    expect(run.lines).toEqual([
      'linkedin: snapshot written, but cannot write out/linkedin.md (EBUSY). Run bun run linkedin before you commit.',
    ]);
    expect(files.text(PATHS.snapshot)).toBe(golden('snapshot-full.json'));
    const check = await runRender(['--check'], { ...FULL, files });
    expect(check.code).toBe(1);
  });
});

describe('bun run linkedin:published after a removed entry (BR4.3)', () => {
  it('writes a snapshot with no key for the removed entry', async () => {
    const stored = JSON.parse(snapshotText('valid')) as { fields: Record<string, string> };
    stored.fields['experience/bonwal-oy/company'] = 'Bonwal Oy';
    stored.fields['experience/bonwal-oy/title'] = 'Developer';
    const files = new MemoryFiles({ [PATHS.snapshot]: `${JSON.stringify(stored, null, 2)}\n` });
    const run = await runPublished([], { ...FULL, files }, JAN_16);
    expect(run.code).toBe(0);
    const keys = snapshotKeys(files.text(PATHS.snapshot));
    expect(keys.some((key) => key.startsWith('experience/bonwal-oy/'))).toBe(false);
    expect(keys).toHaveLength(19);
    expect(files.text(PATHS.snapshot)).toContain('"markedAt": "2027-01-16"');
  });
});

describe('localDate (NFR10.29)', () => {
  it.each([
    [new Date(2027, 0, 15, 23, 30), '2027-01-15'],
    [new Date(2027, 0, 15, 0, 30), '2027-01-15'],
    [new Date(999, 11, 31, 12, 0), '0999-12-31'],
  ])('gives the local calendar date of %s', (date, text) => {
    expect(localDate(date)).toBe(text);
  });

  it('uses the local date for both late and early clocks in a real run', async () => {
    for (const clock of [() => new Date(2027, 0, 15, 23, 30), () => new Date(2027, 0, 15, 0, 30)]) {
      const run = await runPublished([], FULL, clock);
      expect(run.files.text(PATHS.snapshot)).toContain('"markedAt": "2027-01-15"');
    }
  });
});

describe('bun run linkedin:published options (BR7.5)', () => {
  it.each(['--force', '--check'])('refuses %s before any read', async (option) => {
    const run = await runPublished([option], FULL, JAN_15);
    expect(run.code).toBe(1);
    expect(run.lines).toEqual([`linkedin: unknown option ${option}`]);
    expect(run.files.events).toEqual([]);
  });
});
