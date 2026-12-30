import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';
import { describe, expect, it } from 'vitest';

// Repo email test (security-design contract 3, R-04, NFR6.2). The plain
// address is built here at run time from the stored parenthesis form, so this
// file never holds it.

const SCANNED_DIRS = ['src', 'scripts', 'tests'];
const SKIPPED_DIRS = new Set(['node_modules', 'dist', 'coverage', '.astro']);
const SKIPPED_PATHS = new Set(['tests/.tmp']);

/** Lists every file under the given folders, failing closed on a missing folder. */
function collectFiles(root: string, dirs: readonly string[]): string[] {
  const files: string[] = [];
  const walk = (relativeDir: string): void => {
    for (const entry of readdirSync(join(root, relativeDir), { withFileTypes: true })) {
      const path = `${relativeDir}/${entry.name}`;
      if (entry.isDirectory()) {
        if (!SKIPPED_DIRS.has(entry.name) && !SKIPPED_PATHS.has(path)) {
          walk(path);
        }
      } else if (entry.isFile()) {
        files.push(path);
      }
    }
  };
  for (const dir of dirs) {
    let isDir: boolean;
    try {
      isDir = statSync(join(root, dir)).isDirectory();
    } catch {
      isDir = false;
    }
    if (!isDir) {
      throw new Error(`The repo email test needs the folder ${dir}/, which is missing`);
    }
    walk(dir);
  }
  return files;
}

/** The plain-form search string, `<user>@<domain>`, from the stored `user(at)domain`. */
function plainFormOf(stored: string): string {
  const [user, domain, ...rest] = stored.split('(at)');
  if (user === undefined || domain === undefined || rest.length > 0 || !user || !domain) {
    throw new Error('profile.email is not in the form user(at)domain');
  }
  return `${user}${String.fromCharCode(64)}${domain}`.toLowerCase();
}

function storedEmail(): string {
  const raw: unknown = parse(readFileSync('src/data/brand.yaml', 'utf8'));
  const email =
    typeof raw === 'object' && raw !== null && 'profile' in raw
      ? (raw.profile as { email?: unknown }).email
      : undefined;
  if (typeof email !== 'string') {
    throw new Error('src/data/brand.yaml has no profile.email');
  }
  return email;
}

describe('the plain email address is nowhere in the repo code and tests', () => {
  it('appears in no file under src/, scripts/, tests/ or the root config files', () => {
    const needle = plainFormOf(storedEmail());
    const rootFiles = readdirSync('.', { withFileTypes: true })
      .filter((entry) => entry.isFile())
      .map((entry) => entry.name);
    const files = [...collectFiles('.', SCANNED_DIRS), ...rootFiles];
    expect(files).toContain('src/data/brand.yaml');
    expect(files).toContain('package.json');

    const offending = files.filter((file) =>
      readFileSync(file, 'utf8').toLowerCase().includes(needle),
    );
    expect(offending, 'These files hold the plain email address').toEqual([]);
  });

  it('fails when a listed folder is missing', () => {
    expect(() => collectFiles('.', ['src', 'no-such-folder'])).toThrow(
      'The repo email test needs the folder no-such-folder/, which is missing',
    );
  });

  it('builds the search string from the stored form and refuses a malformed one', () => {
    expect(plainFormOf('Some.One(at)Example.org')).toBe(
      ['some.one', 'example.org'].join(String.fromCharCode(64)),
    );
    expect(() => plainFormOf('no-parenthesis-form')).toThrow('not in the form user(at)domain');
    expect(() => plainFormOf('a(at)b(at)c')).toThrow('not in the form user(at)domain');
  });

  it('would catch the address in a file, case-insensitively', () => {
    const needle = plainFormOf(storedEmail());
    const sample = `contact: ${needle.toUpperCase()}`;
    expect(sample.toLowerCase().includes(needle)).toBe(true);
  });
});
