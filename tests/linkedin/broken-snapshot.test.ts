import { describe, expect, it } from 'vitest';
import { snapshotText } from './fixtures.ts';
import { pathsFor, runPublished, runRender, type RunResult } from './harness.ts';
import { MemoryFiles } from './memory-files.ts';

const FULL = { brand: 'full', writing: 'full' } as const;
const PATHS = pathsFor(FULL);
const CLOCK = () => new Date(2027, 0, 20, 12, 0);

type Command = 'linkedin' | 'linkedin:check' | 'linkedin:published';
const COMMANDS: Command[] = ['linkedin', 'linkedin:check', 'linkedin:published'];

function run(command: Command, files: MemoryFiles): Promise<RunResult> {
  switch (command) {
    case 'linkedin':
      return runRender([], { ...FULL, files });
    case 'linkedin:check':
      return runRender(['--check'], { ...FULL, files });
    case 'linkedin:published':
      return runPublished([], { ...FULL, files }, CLOCK);
  }
}

const BROKEN: [string, string][] = [
  ['not-json', 'not valid JSON'],
  ['version-missing', 'version must be 1 (found nothing)'],
  ['version-text', 'version must be 1 (found "1")'],
  ['version-2', 'version must be 1 (found 2)'],
  ['top-array', 'version must be 1 (found nothing)'],
  ['top-null', 'version must be 1 (found nothing)'],
  ['marked-at-feb-30', 'markedAt must be a date YYYY-MM-DD'],
  ['marked-at-month-13', 'markedAt must be a date YYYY-MM-DD'],
  ['unknown-key', 'unknown key commit'],
  ['fields-missing', 'fields must be an object of texts'],
  ['fields-not-text', 'fields.headline must be text'],
  ['unknown-field-key', 'unknown field key experience/Smartly/title'],
  ['proto-key', 'unknown field key __proto__'],
];

const cases = COMMANDS.flatMap((command) =>
  BROKEN.map(([name, reason]) => [command, name, reason] as const),
);

describe('a valid snapshot (BR3.1)', () => {
  it.each(COMMANDS)('lets %s proceed', async (command) => {
    const files = new MemoryFiles({ [PATHS.snapshot]: snapshotText('valid') });
    if (command === 'linkedin:check') {
      await runRender([], { ...FULL, files });
    }
    const result = await run(command, files);
    expect(result.code).toBe(0);
    expect(result.lines.join('\n')).not.toContain('cannot be used');
  });
});

describe('a broken snapshot stops every command (BR3.3, NFR11.14)', () => {
  it.each(cases)('%s on broken-%s exits 1 with "%s"', async (command, name, reason) => {
    const files = new MemoryFiles({
      [PATHS.snapshot]: snapshotText(`broken-${name}`),
      [PATHS.checklist]: 'committed checklist\n',
    });
    const result = await run(command, files);
    expect(result.code).toBe(1);
    expect(result.lines).toEqual([
      `linkedin: out/linkedin-published.json cannot be used: ${reason}. Restore it from git; nothing was written.`,
    ]);
    expect(files.writes()).toEqual([]);
    expect(files.text(PATHS.checklist)).toBe('committed checklist\n');
  });

  it.each(COMMANDS)('%s exits 1 on a snapshot that cannot be read', async (command) => {
    const files = new MemoryFiles().failRead(PATHS.snapshot, 'EACCES');
    const result = await run(command, files);
    expect(result.code).toBe(1);
    expect(result.lines).toEqual([
      'linkedin: out/linkedin-published.json cannot be used: cannot read (EACCES). Restore it from git; nothing was written.',
    ]);
    expect(files.writes()).toEqual([]);
  });
});
