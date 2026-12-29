import { describe, expect, it } from 'vitest';
import {
  ancestors,
  attr,
  byName,
  decodeEntities,
  distPath,
  isProblem,
  loadSite,
  nextElementSibling,
  parsePage,
  textOf,
} from '../../scripts/verify/page.ts';
import { doc, FIXTURE_DIST } from './helpers.ts';

describe('loadSite', () => {
  it('lists every file with its size, parses every page and reads every stylesheet', async () => {
    const { site, problems } = await loadSite(FIXTURE_DIST);
    expect(problems).toEqual([]);
    expect(site.pages.map((page) => page.page)).toEqual(['/404', '/', '/record']);
    expect(site.files.map((file) => file.path)).toContain('_astro/site.AbCdEf12.css');
    expect(site.files.every((file) => file.size > 0)).toBe(true);
    expect([...site.css.keys()]).toEqual(['_astro/site.AbCdEf12.css']);
    expect(site.indexMtimeMs).toBeGreaterThan(0);
  });

  it('reports a page that does not parse and still checks the others', async () => {
    const { site, problems } = await loadSite(FIXTURE_DIST, (file, html) =>
      file === 'record/index.html'
        ? { page: '/record', check: 'parse', message: 'broken' }
        : parsePage(file, html),
    );
    expect(problems).toEqual([{ page: '/record', check: 'parse', message: 'broken' }]);
    expect(site.pages.map((page) => page.page)).toEqual(['/404', '/']);
  });
});

describe('parsePage', () => {
  it('gives a problem, not a throw, for input the parser rejects', () => {
    const parsed = parsePage('x.html', null as unknown as string);
    expect(isProblem(parsed)).toBe(true);
  });

  it('parses a page and maps its file to its page id', () => {
    const parsed = parsePage('guides/loops/index.html', '<p>x</p>');
    expect(isProblem(parsed) ? parsed.message : parsed.page).toBe('/guides/loops');
  });
});

describe('the tree helpers', () => {
  it('reads decoded attributes and collapsed text', () => {
    const home = doc('index.html');
    const h1 = byName(home.tree, 'h1')[0]!;
    expect(textOf(h1)).toBe('Builds things & ships them.');
    const shown = byName(home.tree, 'a').find((a) => attr(a, 'data-shown') !== undefined)!;
    expect(attr(shown, 'aria-label')).toBe('6 decisions, source record');
    expect(attr(shown, 'title')).toBeUndefined();
    expect(ancestors(shown).map((element) => element.name)).toEqual([
      'p',
      'article',
      'main',
      'body',
      'html',
    ]);
  });

  it('finds the next element sibling, stopping at text', () => {
    const work = doc('record/index.html');
    expect(nextElementSibling(byName(work.tree, 'figure')[0]!)?.name).toBe('table');
    const p = doc('x.html', '<div><span>a</span> words <b>b</b></div>');
    expect(nextElementSibling(byName(p.tree, 'span')[0]!)).toBeUndefined();
  });

  it('decodes numeric and named entities', () => {
    expect(decodeEntities('&#64;&#x40;&amp;&lt;&gt;&quot;&apos;&#xFFFFFFF;')).toBe('@@&<>"\'');
  });

  it('resolves a URL path to a dist path, and nothing for an off-site URL', () => {
    expect(distPath('record/index.html', '/_astro/a.css?v=1')).toBe('_astro/a.css');
    expect(distPath('_astro/site.css', '../fonts/f.woff2')).toBe('fonts/f.woff2');
    expect(distPath('index.html', 'https://example.com/a.css')).toBeUndefined();
    expect(distPath('index.html', '//cdn.example.com/a.css')).toBeUndefined();
  });
});
