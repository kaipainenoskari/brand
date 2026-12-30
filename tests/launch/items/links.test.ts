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
  withoutPage,
} from '../fixture.ts';

/** Item 4 (u9 BR5.1 to BR5.4). */

const GITHUB = 'https://github.com/example-person';
let inputs: LaunchInputs;

beforeAll(async () => {
  inputs = await loadFixture('links');
});
afterAll(removeFixtures);

it('passes on the complete fixture, with both addresses in its LinkedIn line', () => {
  expect(runItems(inputs)[3]).toMatchObject({
    status: 'PASS',
    problems: [],
    byHandLine: `Confirm on LinkedIn: contact info lists the site 'https://example.test/' and GitHub '${GITHUB}'`,
  });
});

describe('on the built pages', () => {
  it('one page with another GitHub link fails, naming that page', () => {
    const changed = changePage(inputs, '/guides/loops', (page) => {
      const link = page.links.find((one) => one.marker === 'contact-github');
      if (link !== undefined) link.href = 'https://github.com/someone-else';
    });
    expect(failing(changed)).toEqual([4]);
    expect(problemsOf(changed, 4)).toEqual([
      `guides/loops/index.html: GitHub link is 'https://github.com/someone-else', expected '${GITHUB}'`,
    ]);
  });

  it('the second of the two groups on About counts too', () => {
    const changed = changePage(inputs, '/about', (page) => {
      const groups = page.links.filter((one) => one.marker === 'contact-github');
      expect(groups).toHaveLength(2);
      const [, second] = groups;
      if (second !== undefined) second.href = 'https://github.com/someone-else';
    });
    expect(failing(changed)).toEqual([4]);
    expect(problemsOf(changed, 4)).toEqual([
      `about/index.html: GitHub link is 'https://github.com/someone-else', expected '${GITHUB}'`,
    ]);
  });

  it('a page without the link fails', () => {
    const changed = changePage(inputs, '/work', (page) => {
      page.links = page.links.filter((link) => link.marker !== 'contact-linkedin');
    });
    expect(problemsOf(changed, 4)).toEqual(['work/index.html: LinkedIn link not found']);
  });

  it('a draft is reported once, on every page; item 7 lists the draft', () => {
    const changed = renderAgain(
      changeBrand(inputs, (data) => {
        data.profile.links.linkedin = 'TODO: LinkedIn address';
      }),
    );
    expect(failing(changed)).toEqual([4, 7]);
    expect(problemsOf(changed, 4)).toEqual([
      'on every page: LinkedIn link is a draft (profile.links.linkedin)',
      'out/github/README.md: no LinkedIn link in Contact',
    ]);
  });

  it('a missing main page fails; item 3 links to it', () => {
    const changed = withoutPage(inputs, '/guides');
    expect(failing(changed)).toEqual([3, 4]);
    expect(problemsOf(changed, 4)).toEqual(['guides/index.html: page not built or not readable']);
  });

  it('another page that does not parse fails', () => {
    const changed = change(withoutPage(inputs, '/guides/lint-rules'), (copy) => {
      (value(copy.pages).unreadable as Set<string>).add('/guides/lint-rules');
    });
    expect(failing(changed)).toEqual([4]);
    expect(problemsOf(changed, 4)).toEqual([
      'guides/lint-rules/index.html: page not built or not readable',
    ]);
  });
});

describe('in the GitHub profile', () => {
  it('another website fails', () => {
    const changed = change(inputs, (copy) => {
      value(copy.fields).website = 'https://other.test/';
    });
    expect(failing(changed)).toEqual([4]);
    expect(problemsOf(changed, 4)).toEqual([
      "out/github/fields.json: website is 'https://other.test/', expected 'https://example.test/'",
    ]);
  });

  it('a missing or wrong Contact link in the README fails', () => {
    const missing = changeReadme(inputs, (text) =>
      text.replace(' \u00b7 [LinkedIn](https://www.linkedin.com/in/example-person)', ''),
    );
    expect(failing(missing)).toEqual([4]);
    expect(problemsOf(missing, 4)).toEqual(['out/github/README.md: no LinkedIn link in Contact']);
    const wrong = changeReadme(inputs, (text) =>
      text.replace('[Site](https://example.test/)', '[Site](https://other.test/)'),
    );
    expect(problemsOf(wrong, 4)).toEqual([
      "out/github/README.md: site link is 'https://other.test/', expected 'https://example.test'",
    ]);
  });

  it('a draft site address fails; the README claims lose their links, and it is a draft', () => {
    const changed = renderAgain(
      changeBrand(inputs, (data) => {
        data.profile.links.site = 'TODO: domain';
      }),
    );
    expect(failing(changed)).toEqual([3, 4, 7]);
    expect(problemsOf(changed, 3)).toEqual([
      'out/github/README.md: README claim applied-ai has no link',
      'out/github/README.md: README claim ownership has no link',
      'out/github/README.md: README claim scaling-to-team has no link',
      'out/github/README.md: README claim trust has no link',
    ]);
    expect(problemsOf(changed, 4)).toEqual([
      'out/github/README.md: no site link in Contact',
      'out/github/fields.json: website is a draft (profile.links.site)',
    ]);
  });

  it('a Site link left in the README while the address is a draft is named as a draft', () => {
    // Only brand data changes, so the README still links to the old address.
    const changed = changeBrand(inputs, (data) => {
      data.profile.links.site = 'TODO: domain';
    });
    expect(value(changed.readme)).toContain('[Site](https://example.test/)');
    expect(problemsOf(changed, 4)).toEqual([
      'out/github/README.md: site link is a draft (profile.links.site)',
      'out/github/fields.json: website is a draft (profile.links.site)',
    ]);
  });
});
