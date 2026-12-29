import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { LaunchInputs } from '../../../src/lib/launch/types.ts';
import type { LoadedWriting } from '../../../src/lib/writing/load.ts';
import {
  change,
  changeBrand,
  failing,
  loadFixture,
  problemsOf,
  removeFixtures,
  value,
} from '../fixture.ts';

/** Item 7 (u9 BR8.1 to BR8.4). */

let inputs: LaunchInputs;

beforeAll(async () => {
  inputs = await loadFixture('drafts');
});
afterAll(removeFixtures);

function changeWriting(edit: (writing: LoadedWriting) => void): LaunchInputs {
  return change(inputs, (copy) => {
    edit(value(copy.writing));
  });
}

function expectOnly(changed: LaunchInputs, lines: string[]): void {
  expect(failing(changed)).toEqual([7]);
  expect(problemsOf(changed, 7)).toEqual(lines);
}

it('passes on the complete fixture', () => {
  expect(problemsOf(inputs, 7)).toEqual([]);
});

describe('brand data', () => {
  it('fails once per draft path, though both renders report the draft too', () => {
    expectOnly(
      changeBrand(inputs, (data) => {
        data.profile.longBio = 'TODO: long bio';
        const [project] = data.projects;
        if (project !== undefined) project.oneLine = 'TODO: one line';
      }),
      [
        'src/data/brand.yaml: draft at profile.longBio',
        'src/data/brand.yaml: draft at projects.0.oneLine',
      ],
    );
  });

  it('fails without a photo', () => {
    expectOnly(
      changeBrand(inputs, (data) => {
        delete data.profile.photo;
      }),
      ['src/data/brand.yaml: photo missing'],
    );
  });
});

describe('the writing', () => {
  it('fails for a draft note, even when enough notes are published', () => {
    expectOnly(
      changeWriting(({ notes }) => {
        const note = notes.find((one) => one.slug === 'lint-rules');
        if (note !== undefined) note.draft = true;
      }),
      [
        'src/content/notes/lint-rules.md: draft: true',
        // The README's latest pieces show it, so U7's render reports it as well.
        'src/content/notes/lint-rules.md: src/content/notes/lint-rules.md is a draft',
      ],
    );
  });

  it('fails for a guide without sources', () => {
    expectOnly(
      changeWriting(({ guides }) => {
        const [guide] = guides;
        if (guide !== undefined) guide.sources = [];
      }),
      ['src/content/guides/agent-graphs.md: no sources'],
    );
  });

  it('fails with one published guide, and reports a draft that both profiles show', () => {
    const changed = changeWriting(({ guides }) => {
      const [guide] = guides;
      if (guide !== undefined) guide.draft = true;
    });
    expectOnly(changed, [
      '1 guides published; launch needs 2',
      'src/content/guides/agent-graphs.md: draft: true',
      'src/content/guides/agent-graphs.md: src/content/guides/agent-graphs.md is a draft',
      'src/content/guides/agent-graphs.md: src/content/guides/agent-graphs.md is marked featured but is a draft',
    ]);
  });

  it('fails with one note, not counting a draft, and passes with two and with four', () => {
    expectOnly(
      changeWriting(({ notes }) => {
        notes.splice(1);
      }),
      ['1 notes published; launch needs 2'],
    );
    const drafted = changeWriting(({ notes }) => {
      notes.splice(2);
      const [note] = notes;
      if (note !== undefined) note.draft = true;
    });
    expect(problemsOf(drafted, 7)).toContain('1 notes published; launch needs 2');
    const two = changeWriting(({ notes }) => {
      notes.splice(2);
    });
    expect(problemsOf(two, 7)).toEqual([]);
    const four = changeWriting(({ notes }) => {
      const [note] = notes;
      if (note !== undefined) notes.push({ ...note, slug: 'four' });
    });
    expect(failing(four)).toEqual([]);
  });
});

describe('the two renders', () => {
  it('fail for a LinkedIn text over its limit', () => {
    const changed = changeBrand(inputs, (data) => {
      data.profile.longBio = 'x'.repeat(2700);
    });
    expect(failing(changed)).toEqual([7]);
    expect(problemsOf(changed, 7)).toHaveLength(1);
    expect(problemsOf(changed, 7)[0]).toMatch(/^about: .*OVER LIMIT/);
  });

  it('list the same place and message once', () => {
    // GitHub's and LinkedIn's render both refuse an address with a path, in the same words.
    const lines = problemsOf(
      changeBrand(inputs, (data) => {
        data.profile.links.site = 'https://example.test/me';
      }),
      7,
    );
    expect(lines).toHaveLength(1);
    expect(lines[0]).toMatch(/^profile\.links\.site: /);
  });
});
