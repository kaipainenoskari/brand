import { mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';

/**
 * The name scan (u7 NFR5.15, security-design "Masking and printed output").
 * It walks the project files with a fixed skip list rather than running
 * `git ls-files` (plan contradiction 6), so it sees the same files whether or
 * not they are committed and needs no git.
 */

const SKIP = new Set([
  'node_modules',
  'dist',
  '.astro',
  'coverage',
  'aidlc',
  '.claude',
  'tests/.tmp',
  '.git',
]);
const TOKEN = 'PROFILE_' + 'TOKEN';
const WORKFLOW_FILES = ['GITHUB_' + 'ENV', 'GITHUB_' + 'OUTPUT'];
const TMP = join('tests', '.tmp', `token-names-${process.pid}`);

export interface ScannedFile {
  path: string;
  text: string;
}

/** Every project file under `root`, as forward-slash paths relative to it. */
export function projectFiles(root = '.'): ScannedFile[] {
  const files: ScannedFile[] = [];
  const walk = (relative: string) => {
    for (const name of readdirSync(join(root, relative))) {
      const path = relative === '' ? name : `${relative}/${name}`;
      if (SKIP.has(path) || SKIP.has(name)) {
        continue;
      }
      const full = join(root, path);
      if (statSync(full).isDirectory()) {
        walk(path);
      } else {
        files.push({ path, text: readFileSync(full, 'latin1') });
      }
    }
  };
  walk('');
  return files;
}

/** Where the token's name and the workflow-file variables may appear. */
export function nameProblems(files: readonly ScannedFile[]): string[] {
  const problems: string[] = [];
  for (const { path, text } of files) {
    const inLibrary = path.startsWith('src/lib/github/');
    const inScripts = path.startsWith('scripts/github/');
    if (text.includes(TOKEN)) {
      if (inLibrary && path !== 'src/lib/github/copy.ts') {
        problems.push(`${path}: only copy.ts in src/lib/github names the token`);
      } else if (
        !inLibrary &&
        !inScripts &&
        path !== '.github/workflows/profile.yml' &&
        // The export quotes review findings word for word, and some are about the token's name.
        path !== 'src/data/receipts.json' &&
        !path.startsWith('tests/')
      ) {
        problems.push(`${path}: names the token outside the profile workflow, scripts and tests`);
      }
    }
    if ((inLibrary || inScripts) && WORKFLOW_FILES.some((name) => text.includes(name))) {
      problems.push(`${path}: the profile never writes the workflow env or output files`);
    }
  }
  return problems;
}

afterAll(() => {
  rmSync(TMP, { recursive: true, force: true });
});

describe('token names (NFR5.15)', () => {
  it("finds no problem in today's tree", () => {
    const files = projectFiles();
    const paths = files.map((file) => file.path);
    expect(paths).toContain('src/lib/github/copy.ts');
    expect(paths).toContain('.github/workflows/profile.yml');
    expect(paths.some((path) => path.startsWith('node_modules/'))).toBe(false);
    expect(paths.some((path) => path.startsWith('aidlc/'))).toBe(false);
    expect(nameProblems(files)).toEqual([]);
  });

  it('reports a library file other than copy.ts naming the token', () => {
    expect(nameProblems([{ path: 'src/lib/github/readme.ts', text: `// ${TOKEN}` }])).toEqual([
      'src/lib/github/readme.ts: only copy.ts in src/lib/github names the token',
    ]);
    expect(nameProblems([{ path: 'src/lib/github/copy.ts', text: TOKEN }])).toEqual([]);
  });

  it('reports the workflow env and output files in the profile folders', () => {
    for (const name of WORKFLOW_FILES) {
      expect(nameProblems([{ path: 'scripts/github/render.ts', text: name }])).toHaveLength(1);
      expect(nameProblems([{ path: 'src/lib/github/report.ts', text: name }])).toHaveLength(1);
    }
    expect(
      nameProblems([{ path: 'scripts/receipts/run.ts', text: WORKFLOW_FILES[0] ?? '' }]),
    ).toEqual([]);
  });

  it('reports a project file elsewhere naming the token, found by the walk', () => {
    mkdirSync(join(TMP, 'src'), { recursive: true });
    writeFileSync(join(TMP, 'src', 'leak.ts'), `const name = '${TOKEN}';\n`);
    mkdirSync(join(TMP, 'tests'), { recursive: true });
    writeFileSync(join(TMP, 'tests', 'ok.test.ts'), `// ${TOKEN}\n`);
    expect(nameProblems(projectFiles(TMP))).toEqual([
      'src/leak.ts: names the token outside the profile workflow, scripts and tests',
    ]);
  });
});
