import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { join, relative } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  compareShown,
  drawnNumbers,
  shownProblems,
  type ListedNumber,
} from '../../scripts/verify/shown.ts';
import { doc, FIXTURE_SHOWN } from './helpers.ts';

let dir: string;
let listed: ListedNumber[];
const pages = () => [doc('index.html'), doc('record/index.html')];
const site = (indexMtimeMs: number | null = 0) => ({ pages: pages(), indexMtimeMs });

beforeAll(async () => {
  await mkdir('tests/.tmp', { recursive: true });
  dir = relative(process.cwd(), await mkdtemp(join('tests/.tmp', 'shown-list-')));
  listed = (JSON.parse(await readFile(FIXTURE_SHOWN, 'utf8')) as { numbers: ListedNumber[] })
    .numbers;
});

afterAll(async () => {
  await rm(dir, { recursive: true, force: true });
});

async function listFile(name: string, body: string): Promise<string> {
  const path = join(dir, name);
  await writeFile(path, body);
  return path;
}

describe('shownProblems', () => {
  it('passes when the pages and the list agree', async () => {
    expect(await shownProblems(site(), { shownNumbersPath: FIXTURE_SHOWN })).toEqual([]);
  });

  it('is skipped without a list path', async () => {
    expect(await shownProblems(site(), {})).toEqual([]);
  });

  it('fails a missing, unreadable or wrongly shaped list', async () => {
    const missing = await shownProblems(site(), { shownNumbersPath: join(dir, 'none.json') });
    expect(missing[0]?.message).toMatch(/is missing; run `bun run build` first$/);
    const bad = await shownProblems(site(), { shownNumbersPath: await listFile('bad.json', '{') });
    expect(bad[0]?.message).toMatch(/is not valid JSON$/);
    const shape = await shownProblems(site(), {
      shownNumbersPath: await listFile('shape.json', '{"numbers":[]}'),
    });
    expect(shape[0]?.message).toMatch(/does not hold/);
    const time = await shownProblems(site(), {
      shownNumbersPath: await listFile('time.json', '{"builtAt":"soon","numbers":[]}'),
    });
    expect(time[0]?.message).toMatch(/not a time/);
  });

  it('fails a list older than dist/index.html', async () => {
    const path = await listFile(
      'stale.json',
      JSON.stringify({ builtAt: '2020-01-01T00:00:00.000Z', numbers: listed }),
    );
    const problems = await shownProblems(site(Date.parse('2026-01-01T00:00:00Z')), {
      shownNumbersPath: path,
    });
    expect(problems[0]?.message).toMatch(/older than dist\/index\.html/);
  });
});

describe('compareShown', () => {
  it('reads each drawn number from its data-shown element', () => {
    expect(drawnNumbers(doc('index.html'))).toEqual([listed[0]]);
  });

  it('fails a number only on the page', () => {
    expect(compareShown(pages(), listed.slice(1)).map((p) => [p.page, p.check])).toEqual([
      ['/', 'shown-list'],
    ]);
  });

  it('fails a number only in the list', () => {
    const extra = { page: '/record', key: 'findings.total', value: 5, href: 'x' };
    expect(compareShown(pages(), [...listed, extra])[0]?.message).toBe(
      'the list holds findings.total = 5, which the page does not show',
    );
  });

  it('fails a different value or href', () => {
    const changed = listed.map((number, index) =>
      index === 0 ? { ...number, value: 7 } : { ...number, href: `${number.href}/x` },
    );
    expect(compareShown(pages(), changed)).toHaveLength(4);
  });
});
