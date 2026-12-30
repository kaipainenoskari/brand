import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { runItems } from '../../../src/lib/launch/items/index.ts';
import type { LaunchInputs } from '../../../src/lib/launch/types.ts';
import {
  change,
  changeBrand,
  changePage,
  changeReadme,
  failing,
  loadFixture,
  problemsOf,
  removeFixtures,
  renderAgain,
  value,
} from '../fixture.ts';

/** Item 1 (u9 BR2.2 to BR2.5; NFR13.10). */

const IDENTITY = 'Software engineer who ships whole things & shows the work.';
let inputs: LaunchInputs;

beforeAll(async () => {
  inputs = await loadFixture('identity');
});
afterAll(removeFixtures);

describe('the complete fixture', () => {
  it('passes', () => {
    expect(problemsOf(inputs, 1)).toEqual([]);
  });

  it('carries the line to confirm on LinkedIn, with the current role', () => {
    expect(runItems(inputs)[0]?.byHandLine).toBe(
      "Confirm on LinkedIn: the headline is the identity line, and the current position's title is 'Software Engineer'",
    );
  });

  it('passes with Markdown characters in brand data, through the real README', () => {
    const line = '1. Ships [whole] things & keeps_the *proof*.';
    const role = '1. Software_Engineer [R&D]';
    let changed = changeBrand(inputs, (data) => {
      data.profile.identityLine = line;
      data.profile.currentRole = role;
      const [current] = data.experience;
      if (current !== undefined) current.role = role;
    });
    changed = changePage(changed, '/', (page) => {
      page.h1 = line;
    });
    changed = changePage(changed, '/about', (page) => {
      const [row] = page.rows;
      if (row !== undefined) row.title = [role];
    });
    changed = renderAgain(changed);
    expect(value(changed.readme)).toContain('\\&');
    expect(failing(changed)).toEqual([]);
  });
});

describe('the identity line', () => {
  it('fails naming Home when Home shows another one', () => {
    const changed = changePage(inputs, '/', (page) => {
      page.h1 = 'Something else.';
    });
    expect(failing(changed)).toEqual([1]);
    expect(problemsOf(changed, 1)).toEqual([
      `index.html: identity line is 'Something else.', expected '${IDENTITY}'`,
    ]);
  });

  it('fails when Home has no h1', () => {
    const changed = changePage(inputs, '/', (page) => {
      page.h1 = null;
    });
    expect(problemsOf(changed, 1)).toEqual(['index.html: identity line not found']);
  });

  it('fails naming the README when the README shows another one', () => {
    const changed = changeReadme(inputs, (text) =>
      text.replace('Software engineer who', 'Software Engineer who'),
    );
    expect(failing(changed)).toEqual([1]);
    expect(problemsOf(changed, 1)).toEqual([
      `out/github/README.md: identity line is '${IDENTITY.replace('engineer', 'Engineer')}', expected '${IDENTITY}'`,
    ]);
  });

  it('takes brand data as written: a literal &amp; is not &', () => {
    const changed = changeBrand(inputs, (data) => {
      data.profile.identityLine = IDENTITY.replace('&', '&amp;');
    });
    expect(failing(changed)).toEqual([1]);
    expect(problemsOf(changed, 1)).toHaveLength(2);
  });
});

describe('the current role', () => {
  it('fails with one problem per mismatch; U8 reports the role too', () => {
    const changed = changeBrand(inputs, (data) => {
      data.profile.currentRole = 'Engineer';
    });
    expect(failing(changed)).toEqual([1, 7]);
    expect(problemsOf(changed, 1)).toEqual([
      "about/index.html: experience example-oy title is 'Software Engineer', expected 'Engineer'",
      "out/github/README.md: Now line is 'Software Engineer', expected 'Engineer'",
      "src/data/brand.yaml: experience example-oy role is 'Software Engineer', expected 'Engineer'",
    ]);
  });

  it('fails when only the README Now line differs, or is not there', () => {
    const other = changeReadme(inputs, (text) =>
      text.replace('## Now\n\nSoftware Engineer', '## Now\n\nEngineer'),
    );
    expect(failing(other)).toEqual([1]);
    expect(problemsOf(other, 1)).toEqual([
      "out/github/README.md: Now line is 'Engineer', expected 'Software Engineer'",
    ]);
    const none = changeReadme(inputs, (text) => text.replace('## Now', '## Then'));
    expect(problemsOf(none, 1)).toEqual(['out/github/README.md: Now line not found']);
  });

  it('fails when About has no row for the current position', () => {
    const changed = changePage(inputs, '/about', (page) => {
      page.rows = page.rows.filter((row) => row.id !== 'example-oy');
    });
    expect(failing(changed)).toEqual([1, 2]);
    expect(problemsOf(changed, 1)).toEqual(['about/index.html: experience example-oy is missing']);
  });

  it('fails without an ongoing entry; U8 reports it too', () => {
    let changed = changeBrand(inputs, (data) => {
      const [current] = data.experience;
      if (current !== undefined) current.end = '2025-01';
    });
    changed = changePage(changed, '/about', (page) => {
      const [row] = page.rows;
      if (row !== undefined) row.dates = ['2024-01 \u2013 2025-01'];
    });
    expect(failing(changed)).toEqual([1, 7]);
    expect(problemsOf(changed, 1)).toEqual([
      'src/data/brand.yaml: no current position: every experience entry has an end date',
    ]);
  });
});

it('fails for another name or bio in fields.json', () => {
  const changed = change(inputs, (copy) => {
    copy.fields = {
      ok: true,
      value: { ...value(copy.fields), name: 'Someone Else', bio: 'Another bio.' },
    };
  });
  expect(failing(changed)).toEqual([1]);
  expect(problemsOf(changed, 1)).toEqual([
    `out/github/fields.json: bio is 'Another bio.', expected '${IDENTITY}'`,
    "out/github/fields.json: name is 'Someone Else', expected 'Example Person'",
  ]);
});
