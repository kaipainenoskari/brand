import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { join, relative } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { checkSite, main, verifyBuiltProblems } from '../../scripts/verify-built.ts';
import { loadSite } from '../../scripts/verify/page.ts';
import { context, doc, FIXTURE_COMMIT, FIXTURE_DIST, FIXTURE_SHOWN } from './helpers.ts';

let dir: string;

function capture() {
  const lines: { log: string[]; error: string[] } = { log: [], error: [] };
  return {
    lines,
    out: {
      log: (line: string) => lines.log.push(line),
      error: (line: string) => lines.error.push(line),
    },
  };
}

beforeAll(async () => {
  await mkdir('tests/.tmp', { recursive: true });
  dir = relative(process.cwd(), await mkdtemp(join('tests/.tmp', 'main-')));
  await cp(FIXTURE_DIST, join(dir, 'pass'), { recursive: true });
  await cp(FIXTURE_DIST, join(dir, 'broken'), { recursive: true });
  const home = join(dir, 'broken', 'index.html');
  await writeFile(home, (await readFile(home, 'utf8')).replace('lang="en"', 'lang="fi"'));
});

afterAll(async () => {
  await rm(dir, { recursive: true, force: true });
});

const full = { ...context, shownNumbersPath: FIXTURE_SHOWN, exportCommit: FIXTURE_COMMIT };

describe('main', () => {
  it('prints one summary line per page and passes a clean dist', async () => {
    const { lines, out } = capture();
    expect(await main(join(dir, 'pass'), full, out)).toBe(0);
    expect(lines.log).toHaveLength(4);
    expect(lines.log.at(-1)).toBe('verify:built: every page in dist/ passed');
    expect(lines.error).toEqual([]);
  });

  it('prints every problem and exits 1', async () => {
    const { lines, out } = capture();
    expect(await main(join(dir, 'broken'), full, out)).toBe(1);
    expect(lines.error).toEqual([
      'verify:built found 1 problem(s):\n  /: A17: the html element has no lang="en"',
    ]);
  });

  it('says to build first when dist/index.html is missing', async () => {
    const { lines, out } = capture();
    expect(await main(join(dir, 'nothing'), full, out)).toBe(1);
    expect(lines.error[0]).toMatch(/run `bun run build` first$/);
  });

  it('fails when the shown-numbers list is missing', async () => {
    const { lines, out } = capture();
    expect(
      await main(join(dir, 'pass'), { ...full, shownNumbersPath: join(dir, 'none.json') }, out),
    ).toBe(1);
    expect(lines.error[0]).toContain('shown-list');
  });
});

describe('verifyBuiltProblems and checkSite', () => {
  it('throws without dist/index.html', async () => {
    await expect(verifyBuiltProblems(join(dir, 'nothing'), full)).rejects.toThrow(
      /run `bun run build` first/,
    );
  });

  it('reads stylesheets through the context lookup when one is given', async () => {
    const { site } = await loadSite(join(dir, 'pass'));
    const problems = await checkSite(site, {
      ...full,
      stylesheets: () => 'a{transition:color 1s}',
    });
    expect(problems.map((problem) => problem.check)).toEqual(
      expect.arrayContaining(['css-motion', 'touch-target', 'font']),
    );
  });

  // u6 W7: checkSite runs U6's diagram checks.
  it('includes the diagram checks for a broken diagram page', async () => {
    const { site } = await loadSite(join(dir, 'pass'));
    const pages = site.pages.map((page) =>
      page.page === '/'
        ? doc(
            page.file,
            page.html.replace(
              '<div class="dg" data-slot="home-hero" aria-hidden="true"><svg aria-hidden="true"',
              '<div class="dg" data-slot="home-hero"><svg',
            ),
          )
        : page,
    );
    const problems = await checkSite({ ...site, pages }, full);
    expect(problems.map((problem) => problem.check)).toEqual(
      expect.arrayContaining(['diagram-shape']),
    );
  });
});
