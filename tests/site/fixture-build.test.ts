import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, rmSync, statSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

/*
 * TS-17: a real two-page Astro build with the shownNumbers integration. Both
 * pages record numbers from inside a component; the one list written at
 * astro:build:done holds them all, which proves one collector per build
 * process.
 */

const ROOT = 'tests/fixtures/site-build';
const LIST = `${ROOT}/.astro/shown-numbers.json`;
const DIST = 'tests/.tmp/site-build';
const INDEX = `${DIST}/dist/index.html`;

interface Listed {
  builtAt: string;
  numbers: { page: string; key: string; value: number; href: string }[];
  unresolved: unknown[];
}

let status: number | null = null;
let output = '';

function cleanUp(): void {
  rmSync(`${ROOT}/.astro`, { recursive: true, force: true });
  rmSync(`${ROOT}/node_modules`, { recursive: true, force: true });
  rmSync(DIST, { recursive: true, force: true });
}

beforeAll(() => {
  cleanUp();
  const result = spawnSync('bunx', ['astro', 'build', '--root', ROOT], {
    encoding: 'utf8',
    shell: process.platform === 'win32',
    env: { ...process.env, ASTRO_TELEMETRY_DISABLED: '1' },
  });
  status = result.status;
  output = `${result.stdout}\n${result.stderr}`;
}, 120_000);

afterAll(cleanUp);

describe('the fixture build', { timeout: 60_000 }, () => {
  it('builds both pages', () => {
    expect(status, output).toBe(0);
    expect(existsSync(INDEX)).toBe(true);
    expect(existsSync(`${DIST}/dist/two/index.html`)).toBe(true);
  });

  it("writes one list holding both pages' numbers, the component's included", () => {
    const listed = JSON.parse(readFileSync(LIST, 'utf8')) as Listed;
    expect(listed.numbers.map((number) => [number.page, number.key])).toEqual([
      ['/', 'decisions'],
      ['/two', 'findings.total'],
    ]);
    expect(listed.unresolved).toEqual([]);
    const html = readFileSync(INDEX, 'utf8');
    expect(html).toContain(`data-shown="decisions"`);
    expect(html).toContain(`>${listed.numbers[0]?.value} decisions<`);
  });

  it('writes the list after the pages', () => {
    const listed = JSON.parse(readFileSync(LIST, 'utf8')) as Listed;
    expect(Date.parse(listed.builtAt)).toBeGreaterThanOrEqual(Math.floor(statSync(INDEX).mtimeMs));
  });

  it('ships no inline style on a built page', () => {
    expect(readFileSync(INDEX, 'utf8')).not.toMatch(/\sstyle=/);
  });
});
