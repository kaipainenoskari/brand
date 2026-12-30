import { join } from 'node:path';
import { rm, writeFile } from 'node:fs/promises';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { loadPages, pageFacts } from '../../scripts/launch/pages.ts';
import { isProblem, parsePage } from '../../scripts/verify/page.ts';
import type { Loaded, PageFacts, PagesFacts } from '../../src/lib/launch/types.ts';
import { buildFixture, COMMIT, removeFixtures, rewrite, UNPARSABLE } from './fixture.ts';

/** Built pages to plain facts (u9 BR1.8, BR3.1, BR7.3; NFR13.10). */

const commit: Loaded<string> = { ok: true, value: COMMIT };

/** One page's facts from its HTML. */
function facts(html: string, file = 'x/index.html'): PageFacts {
  const doc = parsePage(file, html);
  if (isProblem(doc)) {
    throw new Error(doc.message);
  }
  return pageFacts(doc);
}

let site: PagesFacts;

beforeAll(async () => {
  const { root } = await buildFixture('pages');
  site = await loadPages(root, commit);
});
afterAll(removeFixtures);

describe('the fixture pages', () => {
  it('are all read, by page id', () => {
    expect([...site.pages.keys()].sort()).toEqual([
      '/',
      '/about',
      '/guides',
      '/guides/agent-graphs',
      '/guides/code-review',
      '/guides/lint-rules',
      '/guides/loops',
      '/guides/workflows-tried',
      '/record',
      '/work',
    ]);
    expect(site.unreadable.size).toBe(0);
  });

  it('give the h1 as a reader sees it, entities decoded once', () => {
    expect(site.pages.get('/')?.h1).toBe(
      'Software engineer who ships whole things & shows the work.',
    );
  });

  it('give every h2 in page order', () => {
    const [last, before] = [...(site.pages.get('/guides/loops')?.h2s ?? [])].reverse();
    expect([before, last]).toEqual(['In this build', 'Sources and credits']);
    expect(facts('<h1>No h2</h1>').h2s).toEqual([]);
  });

  it('give the About rows in order, each with its parts', () => {
    const rows = site.pages.get('/about')?.rows ?? [];
    expect(rows.map((row) => `${row.kind} ${row.id}`)).toEqual([
      'experience example-oy',
      'experience first-job',
      'education msc',
    ]);
    expect(rows[0]).toEqual({
      kind: 'experience',
      id: 'example-oy',
      title: ['Software Engineer'],
      subtitle: ['Example Oy'],
      dates: ['2024-01 \u2013 now'],
      summary: ['Builds & runs things.'],
    });
    expect(rows[2]?.summary).toEqual([]);
  });

  it('give each link its marker, target and section', () => {
    const back = site.pages.get('/record')?.links.find((link) => link.marker === 'guide-back-link');
    expect(back).toEqual({
      marker: 'guide-back-link',
      text: 'How this works in general: Agent graphs guide',
      href: '/guides/agent-graphs/',
      target: { page: '/guides/agent-graphs', anchor: null },
      section: { id: 'agent-graph', text: 'Agent graph' },
    });
    const claim = site.pages
      .get('/')
      ?.links.find((link) => link.marker === 'claim-link-scaling-to-team');
    expect(claim?.text).toBe("See 'At work'");
    expect(claim?.target).toEqual({ page: '/about', anchor: 'at-work' });
  });

  it('have no record problem', () => {
    for (const page of site.pages.values()) {
      expect(page.recordProblems).toEqual({ ok: true, value: [] });
    }
  });
});

describe('links', () => {
  it('have no section before the first h2', () => {
    const page = facts('<body><a href="/a/">a</a><h2>Two</h2><a href="/b/">b</a></body>');
    expect(page.links.map((link) => link.section)).toEqual([null, { id: null, text: 'Two' }]);
  });

  it('have no target off the site, or with a broken % code', () => {
    const page = facts(
      '<body><a href="https://example.test/x">a</a><a href="/%E0%A4%A/">b</a><a href="/a/#%zz">c</a></body>',
    );
    expect(page.links.map((link) => link.target)).toEqual([null, null, null]);
  });

  it('to an anchor on the same page keep that page', () => {
    expect(facts('<body><a href="#main">a</a></body>', '404.html').links[0]?.target).toEqual({
      page: '/404',
      anchor: 'main',
    });
  });
});

it('keeps every match of a row part, so a double marker shows', () => {
  const page = facts(
    '<body><li data-testid="experience-a"><b data-testid="row-title">One</b><b data-testid="row-title">Two</b></li></body>',
  );
  expect(page.rows[0]?.title).toEqual(['One', 'Two']);
  expect(page.rows[0]?.dates).toEqual([]);
});

it('gives no h1 for a page without one', () => {
  expect(facts('<body><p>x</p></body>').h1).toBeNull();
});

describe('a broken build', () => {
  it('throws, naming the folder, without dist/', async () => {
    const { root } = await buildFixture('pages-no-dist');
    await rm(join(root, 'dist'), { recursive: true });
    await expect(loadPages(root, commit)).rejects.toThrow(/dist/);
  });

  it('lists a page that does not parse and still reads the others', async () => {
    const { root } = await buildFixture('pages-broken');
    await writeFile(join(root, 'dist/record/index.html'), UNPARSABLE, 'utf8');
    const { pages, unreadable } = await loadPages(root, commit);
    expect([...unreadable]).toEqual(['/record']);
    expect(pages.has('/record')).toBe(false);
    expect(pages.has('/about')).toBe(true);
  });

  it('keeps a record link to a missing file with its guide page', async () => {
    const { root } = await buildFixture('pages-record');
    await rewrite(root, 'dist/guides/loops/index.html', (html) =>
      html.replace('aidlc-state.md', 'nowhere.md'),
    );
    const { pages } = await loadPages(root, commit);
    const problems = pages.get('/guides/loops')?.recordProblems;
    expect(problems?.ok === true && problems.value).toHaveLength(1);
    expect(problems?.ok === true && problems.value[0]).toContain('does not exist in the repo');
    expect(pages.get('/guides/agent-graphs')?.recordProblems).toEqual({ ok: true, value: [] });
  });

  it('keeps a broken % code in a record link as that page error', async () => {
    const { root } = await buildFixture('pages-percent');
    await rewrite(root, 'dist/guides/loops/index.html', (html) =>
      html.replace('aidlc-state.md', '%E0%A4%A.md'),
    );
    const { pages } = await loadPages(root, commit);
    expect(pages.get('/guides/loops')?.recordProblems.ok).toBe(false);
    expect(pages.get('/guides/agent-graphs')?.recordProblems.ok).toBe(true);
  });

  it('gives every guide page the export error when the export did not load', async () => {
    const { root } = await buildFixture('pages-export');
    const error = new Error('no export');
    const { pages } = await loadPages(root, { ok: false, error });
    expect(pages.get('/guides/loops')?.recordProblems).toEqual({ ok: false, error });
    expect(pages.get('/record')?.recordProblems).toEqual({ ok: true, value: [] });
  });
});
