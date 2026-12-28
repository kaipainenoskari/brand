import { describe, expect, it } from 'vitest';
import { findProblems } from '../../src/lib/github/problems.ts';
import { FIXTURES, loadBrand, loadWritingFixture, withoutLoopGuide } from './fixtures.ts';

const TODAY = `${FIXTURES}/writing/today/src/content`;

describe('findProblems (BR3.1)', () => {
  it("gives exactly the functional spec's 13 problems for today's data, in order", async () => {
    const problems = findProblems(await loadBrand('today'), await loadWritingFixture('today'));
    expect(problems.map((problem) => `profile: ${problem.message}`)).toEqual([
      'profile: brand data profile.identityLine is a draft',
      'profile: brand data profile.currentRole is a draft',
      'profile: brand data profile.nowLine is a draft',
      'profile: brand data profile.shortBio is a draft',
      'profile: brand data profile.links.linkedin is a draft',
      'profile: brand data profile.links.site is a draft',
      'profile: brand data claims.0.statement is a draft',
      'profile: brand data claims.1.statement is a draft',
      'profile: brand data claims.2.statement is a draft',
      'profile: brand data claims.3.statement is a draft',
      `profile: ${TODAY}/guides/agent-graphs.md is a draft`,
      `profile: ${TODAY}/guides/loops.md is a draft`,
      `profile: ${TODAY}/notes/agent-workflows-tried.md is a draft`,
    ]);
    expect(problems.map((problem) => problem.kind)).toEqual([
      ...Array<string>(10).fill('brand-draft'),
      'piece-draft',
      'piece-draft',
      'piece-draft',
    ]);
  });

  it('gives none for complete brand data and writing', async () => {
    expect(findProblems(await loadBrand('full'), await loadWritingFixture('full'))).toEqual([]);
  });

  it('raises nothing for drafts the profile does not use', async () => {
    const brand = await loadBrand('today');
    const unused = brand.drafts.filter((path) =>
      /^(?:profile\.(?:longBio|atSmartly)|claims\.\d+\.summary|experience|education|projects)/.test(
        path,
      ),
    );
    expect(unused.length).toBeGreaterThan(5);
    const wheres = findProblems(brand, await loadWritingFixture('full')).map((p) => p.where);
    for (const path of unused) {
      expect(wheres).not.toContain(path);
    }
    expect(wheres).not.toContain('profile.links.github');
  });

  it('gives one site-address problem for a site with a path', async () => {
    const problems = findProblems(await loadBrand('site-path'), await loadWritingFixture('full'));
    expect(problems).toEqual([
      {
        kind: 'site-address',
        where: 'profile.links.site',
        message:
          "brand data profile.links.site must be the site's address only, like https://example.test (found https://example.test/blog)",
      },
    ]);
  });

  it('gives one missing-guide problem naming #loop', async () => {
    const writing = withoutLoopGuide(await loadWritingFixture('full'));
    const problems = findProblems(await loadBrand('full'), writing);
    expect(problems).toHaveLength(1);
    expect(problems[0]?.kind).toBe('missing-guide');
    expect(problems[0]?.message).toBe(
      "no guide has workAnchor '#loop', so the README has no loops line",
    );
  });

  it('names a draft that is both a method guide and in the latest three once', async () => {
    const problems = findProblems(
      await loadBrand('full'),
      await loadWritingFixture('draft-latest'),
    );
    expect(problems).toEqual([
      {
        kind: 'piece-draft',
        where: `${FIXTURES}/writing/draft-latest/src/content/guides/loops.md`,
        message: `${FIXTURES}/writing/draft-latest/src/content/guides/loops.md is a draft`,
      },
    ]);
  });
});
