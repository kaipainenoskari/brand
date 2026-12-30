import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { runItems } from '../../../src/lib/launch/items/index.ts';
import type { LaunchInputs, LinkFacts } from '../../../src/lib/launch/types.ts';
import {
  change,
  changePage,
  failing,
  loadFixture,
  problemsOf,
  removeFixtures,
  value,
  withoutPage,
} from '../fixture.ts';

/** Item 6 (u9 BR7.1 to BR7.4). */

const LOOPS = 'guides/loops/index.html';
let inputs: LaunchInputs;

beforeAll(async () => {
  inputs = await loadFixture('guides');
});
afterAll(removeFixtures);

/** The Loops page with one more link in its "In this build" section. */
function withLink(link: Pick<LinkFacts, 'href' | 'target'>): LaunchInputs {
  return changePage(inputs, '/guides/loops', (page) => {
    page.links.push({
      marker: null,
      text: 'x',
      section: { id: 'in-this-build', text: 'In this build' },
      ...link,
    });
  });
}

function changeBody(edit: (body: string) => string): LaunchInputs {
  return change(inputs, (copy) => {
    const guide = value(copy.writing).guides.find((one) => one.slug === 'loops');
    if (guide !== undefined) guide.body = edit(guide.body);
  });
}

it('passes on the complete fixture, with the worked-steps note', () => {
  expect(runItems(inputs)[5]).toMatchObject({
    status: 'PASS',
    problems: [],
    notes: ['worked steps: proved by bun run check'],
  });
});

describe('the links between guides and the full record', () => {
  it('fail when a guide does not link to its section', () => {
    const changed = changePage(inputs, '/guides/loops', (page) => {
      page.links = page.links.filter((link) => link.marker !== 'see-work-link');
    });
    expect(failing(changed)).toEqual([6]);
    expect(problemsOf(changed, 6)).toEqual([`${LOOPS}: no link to /record/#loop`]);
  });

  it('fail when a section links back to another guide', () => {
    const changed = changePage(inputs, '/record', (page) => {
      const link = page.links.find(
        (one) => one.marker === 'guide-back-link' && one.section?.id === 'loop',
      );
      if (link !== undefined) link.target = { page: '/guides/agent-graphs', anchor: null };
    });
    expect(failing(changed)).toEqual([6]);
    expect(problemsOf(changed, 6)).toEqual([
      'record/index.html: section #loop has no link back to /guides/loops/',
    ]);
  });

  it('fail when a section has no link back', () => {
    const changed = changePage(inputs, '/record', (page) => {
      page.links = page.links.filter((link) => link.marker !== 'guide-back-link');
    });
    expect(problemsOf(changed, 6)).toHaveLength(2);
  });

  it('fail when a guide page is not built', () => {
    const changed = withoutPage(inputs, '/guides/loops');
    expect(failing(changed)).toEqual([6]);
    expect(problemsOf(changed, 6)).toEqual([`${LOOPS}: page not built or not readable`]);
  });
});

describe('an AI-DLC term', () => {
  it('in the general part fails with its line in the file', () => {
    const changed = changeBody((body) => body.replace('Every step', 'Every Bolt'));
    expect(failing(changed)).toEqual([6]);
    expect(problemsOf(changed, 6)).toEqual([
      "src/content/guides/loops.md: line 12: AI-DLC term 'Bolt' in the general part",
    ]);
  });

  it('in a code fence or in "In this build" passes, as the fixture shows', () => {
    const guide = value(inputs.writing).guides.find((one) => one.slug === 'loops');
    expect(guide?.general).toContain('Bolt');
    expect(guide?.inThisBuild).toContain('Bolt');
    expect(failing(inputs)).toEqual([]);
  });
});

describe('the "In this build" section', () => {
  const inSection = (link: LinkFacts) => link.section?.text === 'In this build';

  it.each([
    ['is missing', [] as string[]],
    ['has another text', ['In this project']],
  ])('fails when its heading %s, because no link would be checked', (_name, instead) => {
    const changed = changePage(inputs, '/guides/loops', (page) => {
      page.h2s = page.h2s.flatMap((text) => (text === 'In this build' ? instead : [text]));
      for (const link of page.links.filter(inSection)) link.section = null;
    });
    expect(failing(changed)).toEqual([6]);
    expect(problemsOf(changed, 6)).toEqual([`${LOOPS}: "In this build" heading not found`]);
  });

  // BR7.3 asks that every link resolves, and BR1.8's lists that may not be empty do not name links.
  it('passes with its heading and no links', () => {
    const changed = changePage(inputs, '/guides/loops', (page) => {
      // The link to Work is a rule of its own (BR7.1), so it moves out of the section.
      for (const link of page.links) {
        if (link.marker === 'see-work-link') link.section = null;
      }
      const kept = page.links.filter((link) => !inSection(link));
      expect(kept.length).toBeLessThan(page.links.length);
      page.links = kept;
    });
    expect(failing(changed)).toEqual([]);
  });
});

describe('a link in "In this build"', () => {
  it.each([
    ['a missing anchor', '/record/#nowhere', { page: '/record', anchor: 'nowhere' }],
    ['a page that is not built', '/nowhere/', { page: '/nowhere', anchor: null }],
    ['a broken % code', '/%E0%A4%A/', null],
  ])('to %s fails', (_name, href, target) => {
    const changed = withLink({ href, target });
    expect(failing(changed)).toEqual([6]);
    expect(problemsOf(changed, 6)).toEqual([
      `${LOOPS}: link '${href}' in "In this build" does not lead to a built page or anchor`,
    ]);
  });

  it.each(['http://example.test/', '//example.test/', 'ftp://example.test/'])(
    'to %s is not https and fails',
    (href) => {
      expect(problemsOf(withLink({ href, target: null }), 6)).toEqual([
        `${LOOPS}: link '${href}' in "In this build" is not https`,
      ]);
    },
  );

  it('to a missing record file fails with the words of the page check', () => {
    const changed = changePage(inputs, '/guides/loops', (page) => {
      page.recordProblems = { ok: true, value: ['x points at y, which does not exist'] };
    });
    expect(failing(changed)).toEqual([6]);
    expect(problemsOf(changed, 6)).toEqual([`${LOOPS}: x points at y, which does not exist`]);
  });

  it('that the record rule cannot read fails that page', () => {
    const changed = changePage(inputs, '/guides/loops', (page) => {
      page.recordProblems = { ok: false, error: new Error('URI malformed') };
    });
    expect(problemsOf(changed, 6)).toEqual([`${LOOPS}: could not check: URI malformed`]);
  });
});

it('fails without guides; item 7 counts them', () => {
  const changed = change(inputs, (copy) => {
    value(copy.writing).guides = [];
  });
  expect(failing(changed)).toEqual([6, 7]);
  expect(problemsOf(changed, 6)).toEqual(['src/content/guides: nothing to compare: no guides']);
});
