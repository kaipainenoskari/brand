import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { join, relative } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { verifyBuiltProblems } from '../../scripts/verify-built.ts';
import { formatProblems, summaryLine } from '../../scripts/verify/report.ts';
import { context, FIXTURE_COMMIT, FIXTURE_DIST } from './helpers.ts';

let dir: string;

beforeAll(async () => {
  await mkdir('tests/.tmp', { recursive: true });
  dir = relative(process.cwd(), await mkdtemp(join('tests/.tmp', 'report-')));
  await cp(FIXTURE_DIST, dir, { recursive: true });
  const work = join(dir, 'record', 'index.html');
  const html = await readFile(work, 'utf8');
  await writeFile(
    work,
    html
      .replace('<h1>Work</h1>', '<h1>Work</h1><h1>Again</h1>')
      .replace('id="findings"', 'id="other"'),
  );
  const missing = join(dir, '404.html');
  await writeFile(
    missing,
    (await readFile(missing, 'utf8')).replace('<a href="/">Go to Home</a>', '<script>x</script>'),
  );
});

afterAll(async () => {
  await rm(dir, { recursive: true, force: true });
});

describe('the report', () => {
  it('lists every problem of several broken pages, sorted by page then check', async () => {
    const { problems } = await verifyBuiltProblems(dir, {
      ...context,
      exportCommit: FIXTURE_COMMIT,
    });
    expect(formatProblems(problems)).toEqual([
      '/404: 404: the page has no link to Home (/)',
      '/404: script: the page contains a <script> tag',
      '/record: A1: the page has 2 h1 elements; expected exactly 1',
      '/record: A21: /record has no #findings',
    ]);
  });

  it('formats the summary line in KB', () => {
    expect(summaryLine({ page: '/record', htmlGzip: 2048, css: 512, total: 4096 })).toBe(
      '/record: html 2.0 KB gzip, css 0.5 KB, total 4.0 KB',
    );
  });

  it('sorts problems on the same page and check by message', () => {
    expect(
      formatProblems([
        { page: '/', check: 'A2', message: 'b' },
        { page: '/', check: 'A2', message: 'a' },
      ]),
    ).toEqual(['/: A2: a', '/: A2: b']);
  });
});
