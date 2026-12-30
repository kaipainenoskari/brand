import { afterEach, describe, expect, it, vi } from 'vitest';
import * as script from '../../scripts/linkedin/render.ts';
import type { SourceLoaders } from '../../scripts/linkedin/sources.ts';
import { DEFAULT_LOADERS } from '../../scripts/linkedin/sources.ts';
import { crlf, golden, withData } from './fixtures.ts';
import { pathsFor, runRender } from './harness.ts';
import { MemoryFiles } from './memory-files.ts';

const TODAY = { brand: 'today', writing: 'none-featured' } as const;
const FULL = { brand: 'full', writing: 'full' } as const;

afterEach(() => {
  vi.useRealTimers();
});

describe('bun run linkedin (W2, BR7.1)', () => {
  it('writes the checklist, warns once per problem and exits 0 on today brand data', async () => {
    const run = await runRender([], TODAY);
    expect(run.code).toBe(0);
    const warnings = run.printed.filter((line) => line.stream === 'warn');
    expect(warnings).toHaveLength(19);
    expect(warnings.every((line) => line.text.startsWith('linkedin: warning: '))).toBe(true);
    expect(warnings[0]?.text).toBe('linkedin: warning: brand data profile.identityLine is a draft');
    expect(run.lines.at(-1)).toBe('linkedin: wrote out/linkedin.md (19 warning(s))');
    expect(run.files.text(pathsFor(TODAY).checklist)).toBe(golden('linkedin-today.md'));
    expect(run.files.writes()).toHaveLength(1);
  });

  it('never writes the snapshot', async () => {
    const run = await runRender([], FULL);
    expect(run.files.writes().map((event) => event.path)).toEqual([pathsFor(FULL).checklist]);
    expect(run.lines).toEqual(['linkedin: wrote out/linkedin.md (0 warning(s))']);
  });

  it('writes identical bytes under two fake system times (BR1.7)', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2027-01-15T12:00:00Z'));
    const first = await runRender([], FULL);
    vi.setSystemTime(new Date('2031-07-01T12:00:00Z'));
    const second = await runRender([], FULL);
    const path = pathsFor(FULL).checklist;
    expect(second.files.text(path)).toBe(first.files.text(path));
  });

  it('exits 1 with the reason when the write fails', async () => {
    const run = await runRender([], { ...FULL, files: new MemoryFiles().failWrite(1, 'EPERM') });
    expect(run.code).toBe(1);
    expect(run.lines).toEqual(['linkedin: cannot write out/linkedin.md (EPERM)']);
    expect(run.files.writes()).toEqual([]);
  });

  it('writes nothing and exits 1 on a loader failure', async () => {
    const run = await runRender([], { brand: 'invalid', writing: 'full' });
    expect(run.code).toBe(1);
    expect(run.printed.every((line) => line.stream === 'error')).toBe(true);
    expect(run.lines.join('\n')).toContain('profile.shortBio');
    expect(run.files.events).toEqual([]);
  });

  it('refuses an unknown option before any read (BR7.5)', async () => {
    let loaded = false;
    const loaders: SourceLoaders = {
      ...DEFAULT_LOADERS,
      loadBrand: (path) => {
        loaded = true;
        return DEFAULT_LOADERS.loadBrand(path);
      },
    };
    const run = await runRender(['--force'], { ...FULL, loaders });
    expect(run.code).toBe(1);
    expect(run.lines).toEqual(['linkedin: unknown option --force']);
    expect(run.files.events).toEqual([]);
    expect(loaded).toBe(false);
  });
});

describe('bun run linkedin:check (W3, BR7.3)', () => {
  async function fresh(state: typeof TODAY | typeof FULL): Promise<MemoryFiles> {
    return (await runRender([], state)).files;
  }

  it('passes on a fresh file and never writes', async () => {
    const files = await fresh(FULL);
    const before = files.writes().length;
    const run = await runRender(['--check'], { ...FULL, files });
    expect(run.code).toBe(0);
    expect(run.lines).toEqual(['linkedin:check: out/linkedin.md is up to date (0 warning(s))']);
    expect(files.writes()).toHaveLength(before);
  });

  it('passes on a CR LF copy of a fresh file (NFR10.25)', async () => {
    const files = await fresh(FULL);
    const path = pathsFor(FULL).checklist;
    files.set(path, crlf(files.text(path) ?? ''));
    expect((await runRender(['--check'], { ...FULL, files })).code).toBe(0);
  });

  it('fails on a stale file', async () => {
    const files = await fresh(FULL);
    files.set(pathsFor(FULL).checklist, 'old text\n');
    const run = await runRender(['--check'], { ...FULL, files });
    expect(run.code).toBe(1);
    expect(run.lines).toEqual([
      'linkedin: out/linkedin.md is out of date; run bun run linkedin and commit it',
    ]);
  });

  it('fails on a missing file and on one that cannot be read', async () => {
    expect((await runRender(['--check'], FULL)).code).toBe(1);
    const unreadable = new MemoryFiles().failRead(pathsFor(FULL).checklist, 'EACCES');
    const run = await runRender(['--check'], { ...FULL, files: unreadable });
    expect(run.code).toBe(1);
    expect(run.lines).toEqual([
      'linkedin: out/linkedin.md is out of date; run bun run linkedin and commit it',
    ]);
  });

  it('exits 0 on an up-to-date file with warnings, and prints them (BR2.4)', async () => {
    const files = await fresh(TODAY);
    const run = await runRender(['--check'], { ...TODAY, files });
    expect(run.code).toBe(0);
    expect(run.printed.filter((line) => line.stream === 'warn')).toHaveLength(19);
    expect(run.lines.at(-1)).toBe('linkedin:check: out/linkedin.md is up to date (19 warning(s))');
  });

  it('exits 0 on an up-to-date file with an over-limit field', async () => {
    const loaders: SourceLoaders = {
      ...DEFAULT_LOADERS,
      loadBrand: async (path) =>
        withData(await DEFAULT_LOADERS.loadBrand(path), (data) => ({
          ...data,
          profile: { ...data.profile, identityLine: 'x'.repeat(230) },
        })),
    };
    const files = (await runRender([], { ...FULL, loaders })).files;
    const run = await runRender(['--check'], { ...FULL, files, loaders });
    expect(run.code).toBe(0);
    expect(run.lines).toEqual([
      "linkedin: warning: Headline is over LinkedIn's limit: 230 / 220 (OVER LIMIT by 10)",
      'linkedin:check: out/linkedin.md is up to date (1 warning(s))',
    ]);
    expect(files.text(pathsFor(FULL).checklist)).toContain('230 / 220 OVER LIMIT by 10');
  });
});

describe('the entry script module (NFR10.28)', () => {
  it('exports main and the shared steps without running anything on import', () => {
    expect(typeof script.main).toBe('function');
    expect(typeof script.prepare).toBe('function');
    expect(typeof script.defaultDeps).toBe('function');
  });

  it('builds real default ports without touching disk', () => {
    const deps = script.defaultDeps();
    expect(deps.inputs.root).toBe(process.cwd());
    expect(deps.out).toBe(console);
    expect(deps.loaders).toBe(DEFAULT_LOADERS);
    expect(typeof deps.files.write).toBe('function');
  });
});
