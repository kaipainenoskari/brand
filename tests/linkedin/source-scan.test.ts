import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/**
 * Text scans over the U8 files for what lint cannot see (u8 NFR5.25,
 * NFR5.26, NFR6.16, NFR10.24, NFR10.29, NFR10.31). Each scan takes the text
 * and the file name and returns what it found. This file is never scanned,
 * since it has to spell the banned strings.
 */

const SELF = 'tests/linkedin/source-scan.test.ts';
const FOLDERS = ['src/lib/linkedin', 'scripts/linkedin', 'src/lib/text', 'tests/linkedin'];

// Built from parts so that no scanned file needs to hold them whole.
const AT_FORM = ['(', 'at', ')'].join('');
const SECRET_OR_ENV: RegExp[] = [/hotmail/i, /\(at\)/, /process\.env/, /\.env\b/, /_TOKEN/];
const LOCALE: RegExp[] = [/toLocale/, /\bIntl\./, /localeCompare/];
const DISK_ALLOWED = new Set(['tests/linkedin/harness.ts', 'tests/linkedin/disk-files.test.ts']);

function inFolder(file: string, ...folders: string[]): boolean {
  return folders.some((folder) => file.startsWith(`${folder}/`));
}

function hits(text: string, patterns: readonly RegExp[]): string[] {
  return patterns.filter((pattern) => pattern.test(text)).map((pattern) => pattern.source);
}

/** Every finding in one file. */
function scan(text: string, file: string): string[] {
  if (file === SELF) {
    return [];
  }
  const found: string[] = [];
  if (inFolder(file, 'src/lib/linkedin', 'scripts/linkedin')) {
    found.push(...hits(text, SECRET_OR_ENV));
  }
  if (inFolder(file, 'src/lib/linkedin', 'src/lib/text')) {
    found.push(...hits(text, LOCALE));
  }
  if (inFolder(file, 'tests/linkedin')) {
    if (/\bstubGlobal\b/.test(text)) {
      found.push('stubGlobal');
    }
    if (!DISK_ALLOWED.has(file)) {
      if (/import[^;]*\bdiskFiles\b/.test(text)) {
        found.push('diskFiles import');
      }
      found.push(...hits(text, [/\b(?:writeFile|rename|rm|mkdir)\s*\(/]));
    }
  }
  return found;
}

/** The scripts folder may call `new Date(` once in all, in published.ts. */
function clockProblems(files: readonly { file: string; text: string }[]): string[] {
  const calls = files
    .filter(({ file }) => inFolder(file, 'scripts/linkedin'))
    .flatMap(({ file, text }) => (text.match(/new Date\(/g) ?? []).map(() => file));
  return calls.length === 1 && calls[0] === 'scripts/linkedin/published.ts'
    ? []
    : [`new Date( in ${calls.length === 0 ? 'no file' : calls.join(', ')}`];
}

function u8Files(): { file: string; text: string }[] {
  return FOLDERS.flatMap((folder) =>
    readdirSync(folder)
      .filter((name) => name.endsWith('.ts'))
      .map((name) => {
        const file = `${folder}/${name}`;
        return { file, text: readFileSync(file, 'utf8') };
      }),
  );
}

describe('source scan: today U8 files', () => {
  const files = u8Files();

  it('finds the U8 files', () => {
    expect(files.length).toBeGreaterThanOrEqual(30);
  });

  it.each(files.map(({ file }) => file))('%s passes every scan', (file) => {
    expect(scan(readFileSync(file, 'utf8'), file)).toEqual([]);
  });

  it('has exactly one new Date( in the scripts, in published.ts', () => {
    expect(clockProblems(files)).toEqual([]);
  });
});

describe('source scan: banned strings are reported', () => {
  it.each(['src/lib/linkedin/x.ts', 'scripts/linkedin/x.ts'])(
    'reports secrets, the email and the environment in %s',
    (file) => {
      for (const text of ['hotmail', `a${AT_FORM}b`, 'process.env', 'a .env file', 'GH_TOKEN']) {
        expect(scan(text, file), text).not.toEqual([]);
      }
    },
  );

  it.each(['src/lib/linkedin/x.ts', 'src/lib/text/x.ts'])('reports locale calls in %s', (file) => {
    for (const text of ['n.toLocaleString()', 'Intl.NumberFormat', 'a.localeCompare(b)']) {
      expect(scan(text, file), text).not.toEqual([]);
    }
  });

  it('reports a second new Date( in the scripts', () => {
    expect(
      clockProblems([
        { file: 'scripts/linkedin/published.ts', text: 'new Date()' },
        { file: 'scripts/linkedin/render.ts', text: 'new Date()' },
      ]),
    ).not.toEqual([]);
    expect(clockProblems([])).not.toEqual([]);
  });

  it('reports stubGlobal in a U8 test', () => {
    expect(scan("vi.stubGlobal('fetch', f)", 'tests/linkedin/other.test.ts')).toEqual([
      'stubGlobal',
    ]);
  });

  it('reports disk access in a U8 test other than the two allowed files', () => {
    const other = 'tests/linkedin/other.test.ts';
    expect(scan("import { diskFiles } from '../../scripts/linkedin/files.ts';", other)).toEqual([
      'diskFiles import',
    ]);
    for (const call of ["writeFile('a', 'b')", "rename('a', 'b')", "rm('a')", "mkdir('a')"]) {
      expect(scan(call, other), call).not.toEqual([]);
    }
    expect(scan("mkdir('a')", 'tests/linkedin/disk-files.test.ts')).toEqual([]);
  });

  it('reports a banned string under another test name, and skips only itself', () => {
    expect(scan('GH_TOKEN stubGlobal', 'tests/linkedin/other.test.ts')).toEqual(['stubGlobal']);
    expect(scan('vi.stubGlobal()', SELF)).toEqual([]);
  });
});
