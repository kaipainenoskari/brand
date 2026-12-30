import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { runItems } from '../../../src/lib/launch/items/index.ts';
import type { LaunchInputs, LinkFacts } from '../../../src/lib/launch/types.ts';
import {
  changeBrand,
  changePage,
  changeReadme,
  failing,
  loadFixture,
  problemsOf,
  removeFixtures,
  withoutPage,
} from '../fixture.ts';

/** Item 3 (u9 BR4.1 to BR4.3). */

let inputs: LaunchInputs;

beforeAll(async () => {
  inputs = await loadFixture('claims');
});
afterAll(removeFixtures);

function changeClaimLink(id: string, edit: (link: LinkFacts) => void): LaunchInputs {
  return changePage(inputs, '/', (page) => {
    const link = page.links.find((one) => one.marker === `claim-link-${id}`);
    if (link === undefined) {
      throw new Error(`no claim link ${id}`);
    }
    edit(link);
  });
}

it('passes on the complete fixture, with its LinkedIn line', () => {
  expect(runItems(inputs)[2]).toMatchObject({
    status: 'PASS',
    problems: [],
    byHandLine:
      'Confirm on LinkedIn: About makes no claim the site does not back, and Featured links to the site',
  });
});

describe('on Home', () => {
  it('a missing claim link fails, naming the claim', () => {
    const changed = changePage(inputs, '/', (page) => {
      page.links = page.links.filter((link) => link.marker !== 'claim-link-trust');
    });
    expect(failing(changed)).toEqual([3]);
    expect(problemsOf(changed, 3)).toEqual(['index.html: claim trust link not found']);
  });

  it('a second link for the same claim fails', () => {
    const changed = changePage(inputs, '/', (page) => {
      page.links.push(...page.links.filter((link) => link.marker === 'claim-link-trust'));
    });
    expect(problemsOf(changed, 3)).toEqual(['index.html: more than one claim trust link']);
  });

  it('a link to /record#nowhere fails', () => {
    const changed = changeClaimLink('ownership', (link) => {
      link.href = '/record#nowhere';
      link.target = { page: '/record', anchor: 'nowhere' };
    });
    expect(failing(changed)).toEqual([3]);
    expect(problemsOf(changed, 3)).toEqual([
      "index.html: claim ownership link is '/record#nowhere', expected '/record#timeline'",
    ]);
  });

  it('another link text fails', () => {
    const changed = changeClaimLink('ownership', (link) => {
      link.text = 'Read more';
    });
    expect(problemsOf(changed, 3)).toEqual([
      "index.html: claim ownership link text is 'Read more', expected 'See the record'",
    ]);
  });

  it('a target anchor that the page does not have fails', () => {
    const changed = changePage(inputs, '/record', (page) => {
      page.ids.delete('timeline');
    });
    expect(failing(changed)).toEqual([3]);
    expect(problemsOf(changed, 3)).toEqual([
      'index.html: claim ownership links to /record#timeline, which has no such anchor',
    ]);
  });

  it('a target page that is not built fails; item 4 needs that page too', () => {
    const changed = withoutPage(inputs, '/guides');
    expect(failing(changed)).toEqual([3, 4]);
    expect(problemsOf(changed, 3)).toEqual([
      'index.html: claim applied-ai links to guides/index.html: page not built or not readable',
    ]);
  });
});

describe('in the README', () => {
  it('a claim without a link fails', () => {
    const changed = changeReadme(inputs, (text) =>
      text.replace('[See the record](https://example.test/record#timeline)', 'See the record'),
    );
    expect(failing(changed)).toEqual([3]);
    expect(problemsOf(changed, 3)).toEqual([
      'out/github/README.md: README claim ownership has no link',
    ]);
  });

  it('a link to another target, or with another text, fails', () => {
    const changed = changeReadme(inputs, (text) =>
      text.replace(
        '[See the record](https://example.test/record#timeline)',
        '[See it](https://example.test/record#findings)',
      ),
    );
    expect(problemsOf(changed, 3)).toEqual([
      "out/github/README.md: claim ownership link is 'https://example.test/record#findings', expected 'https://example.test/record#timeline'",
      "out/github/README.md: claim ownership link text is 'See it', expected 'See the record'",
    ]);
  });

  it('a claim that is not there fails', () => {
    const changed = changeReadme(inputs, (text) => text.replace('**Trust**', '**Faith**'));
    expect(problemsOf(changed, 3)).toEqual(['out/github/README.md: README claim trust not found']);
  });
});

it('fails with no claims; item 5 then has too few receipts', () => {
  const changed = changeBrand(inputs, (data) => {
    data.claims = [];
  });
  expect(failing(changed)).toEqual([3, 5]);
  expect(problemsOf(changed, 3)).toEqual(['src/data/brand.yaml: nothing to compare: no claims']);
});
