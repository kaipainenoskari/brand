import { existsSync, readdirSync } from 'node:fs';
import { rm } from 'node:fs/promises';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createSources, defaultPaths } from '../../scripts/launch/sources.ts';
import { byHandGroups } from '../../src/lib/launch/by-hand.ts';
import { CONTENT_REVIEW } from '../../src/lib/launch/copy.ts';
import type { LaunchInputs } from '../../src/lib/launch/types.ts';
import {
  buildFixture,
  changeBrand,
  loadFixture,
  put,
  removeFixtures,
  STARTED_AT,
} from './fixture.ts';

/** The by-hand list (u9 BR11.1, BR11.2; NFR7.9). */

let inputs: LaunchInputs;

beforeAll(async () => {
  inputs = await loadFixture('by-hand');
});
afterAll(removeFixtures);

function linesOf(from: LaunchInputs, title: string): string[] {
  const group = byHandGroups(from).find((one) => one.title === title);
  return (group?.lines ?? []).map((line) => `${line.box ? '[ ] ' : ''}${line.text}`);
}

describe('the groups', () => {
  it('come in their fixed order', () => {
    expect(byHandGroups(inputs).map((group) => group.title)).toEqual([
      'LinkedIn',
      'Before announcing',
      'Content review',
      'Housekeeping',
    ]);
  });

  it('list one line per section of the LinkedIn checklist, then the fixed items', () => {
    expect(linesOf(inputs, 'LinkedIn')).toEqual([
      '[ ] Headline matches out/linkedin.md',
      '[ ] About matches out/linkedin.md',
      '[ ] Experience: Example Oy matches out/linkedin.md',
      '[ ] Experience: First Oy matches out/linkedin.md',
      '[ ] Featured matches out/linkedin.md',
      '[ ] Photo',
      '[ ] Banner',
      '[ ] GitHub pinned repositories',
      "[ ] Contact info: email in LinkedIn's own field, never in About",
      '[ ] LinkedIn links to the site and to GitHub.',
    ]);
  });

  it('give two entries at one organisation a line each', () => {
    const changed = changeBrand(inputs, (data) => {
      for (const entry of data.experience) entry.organisation = 'Same Oy';
    });
    expect(linesOf(changed, 'LinkedIn').filter((line) => line.includes('Same Oy'))).toHaveLength(2);
  });
});

describe('the content review', () => {
  const paths = CONTENT_REVIEW.flatMap((entry) => entry.paths);

  it('names only files and folders that exist', () => {
    expect(paths.filter((path) => !existsSync(path))).toEqual([]);
  });

  it('covers every copy.ts in src/lib/ but launch’s own, which is never public', () => {
    const copies = readdirSync('src/lib', { withFileTypes: true })
      .filter((entry) => entry.isDirectory() && entry.name !== 'launch')
      .map((entry) => `src/lib/${entry.name}/copy.ts`)
      .filter((path) => existsSync(path));
    expect(copies.length).toBeGreaterThan(2);
    expect(copies.filter((path) => !paths.includes(path))).toEqual([]);
  });

  it('says that the job title is Software Engineer', () => {
    expect(linesOf(inputs, 'Content review').join('\n')).toContain(
      'the job title is "Software Engineer"',
    );
  });
});

describe('when something did not load', () => {
  it('one line replaces the sections, and the rest still prints', () => {
    const changed: LaunchInputs = { ...inputs, writing: { ok: false, error: new Error('broken') } };
    const lines = linesOf(changed, 'LinkedIn');
    expect(lines[0]).toBe('LinkedIn sections could not be listed: broken');
    expect(lines.slice(1)).toEqual(linesOf(inputs, 'LinkedIn').slice(5));
    expect(linesOf(changed, 'Before announcing')).toHaveLength(4);
  });

  it('a line says that out/ could not be listed, instead of claiming it is clean', () => {
    const changed: LaunchInputs = {
      ...inputs,
      leftovers: { ok: false, error: new Error('EACCES') },
    };
    expect(linesOf(changed, 'Housekeeping')[0]).toBe(
      'Leftover temporary files in out/ could not be listed: EACCES',
    );
  });
});

describe('leftover files', () => {
  it('are named, never deleted', async () => {
    const { root } = await buildFixture('by-hand-leftover');
    await put(root, 'out/.linkedin.md.tmp', 'half a file');
    const loaded = await createSources(defaultPaths(root)).load(STARTED_AT);
    expect(linesOf(loaded, 'Housekeeping')[0]).toBe(
      '[ ] Delete leftover temporary files: out/.linkedin.md.tmp',
    );
    expect(existsSync(join(root, 'out/.linkedin.md.tmp'))).toBe(true);
  });

  it('are none without out/, with no box', async () => {
    const { root } = await buildFixture('by-hand-no-out');
    await rm(join(root, 'out'), { recursive: true });
    const loaded = await createSources(defaultPaths(root)).load(STARTED_AT);
    expect(linesOf(loaded, 'Housekeeping')[0]).toBe('No leftover temporary files in out/');
  });
});
