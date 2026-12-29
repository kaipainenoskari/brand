import { describe, expect, it } from 'vitest';
import { a11yProblems } from '../../scripts/verify/a11y.ts';
import { checks, context, doc, variant } from './helpers.ts';

const run = (page: ReturnType<typeof doc>) => a11yProblems(page, context);

describe('a11yProblems: passing pages', () => {
  it.each(['index.html', 'record/index.html', '404.html'])('passes %s', (file) => {
    expect(run(doc(file))).toEqual([]);
  });
});

describe('a11yProblems: each item fails on at least two fixtures', () => {
  it.each<[string, string, string | RegExp, string]>([
    ['A1', 'index.html', '<h1>Builds things &amp; ships them.</h1>', ''],
    ['A1', 'record/index.html', '<h1>Work</h1>', '<h1>Work</h1><h1>More</h1>'],
    ['A2', 'index.html', '<h3>Ownership</h3>', '<h4>Ownership</h4>'],
    ['A2', 'record/index.html', '<h3>Findings</h3>', '<h5>Findings</h5>'],
    ['A3', 'index.html', '<nav aria-label="Main">', '<nav>'],
    ['A3', '404.html', '<footer>', '<footer></footer><footer>'],
    ['A3', 'record/index.html', '<main id="main"', '<main id="content"'],
    ['A7', 'index.html', '<a href="/guides/">', '<a href="/guides/" aria-current="page">'],
    ['A7', 'record/index.html', '<h1>Work</h1>', '<h1 aria-current="page">Work</h1>'],
    ['A11', 'index.html', '<h3>Ownership</h3>', '<h3>Ownership</h3><img src="/a.webp">'],
    ['A11', '404.html', '<h1>', '<img src="/a.webp" alt=" "><h1>'],
    ['A13', 'index.html', 'aria-label="6 decisions, source record"', 'aria-label="6 decisions"'],
    [
      'A13',
      'record/index.html',
      'aria-label="2 decisions, source record"',
      'aria-label="3 decisions, source record"',
    ],
    ['A17', 'index.html', 'lang="en"', 'lang="fi"'],
    ['A17', '404.html', ' lang="en"', ''],
    ['A18', 'index.html', '<time datetime="2026-12-15">', '<time>'],
    ['A18', '404.html', 'There is nothing at this address.', 'Last checked 2026-12-15.'],
    [
      'A20',
      'record/index.html',
      '<div role="region" tabindex="0" aria-label="Code example (ts)">',
      '<div>',
    ],
    [
      'A20',
      'record/index.html',
      '<pre role="region" tabindex="0" aria-label="Code example">',
      '<pre role="region" aria-label="Code example">',
    ],
    ['A21', 'record/index.html', 'id="findings"', 'id="other"'],
    ['A21', 'record/index.html', '<h3>Findings</h3>', '<h3 id="findings">Findings</h3>'],
    ['A22', 'record/index.html', '<table>', '<p>a</p><table>'],
    ['A22', 'record/index.html', /<table>[\s\S]*<\/table>/, ''],
    ['A23', 'record/index.html', '<svg aria-hidden="true"', '<svg'],
    ['A23', 'record/index.html', '<circle cx="5" cy="5" r="4"></circle>', '<a href="/">x</a>'],
    ['viewport', 'index.html', /<meta name="viewport"[^>]*>/, ''],
    ['viewport', '404.html', 'width=device-width, ', ''],
    ['home-h1', 'index.html', 'Builds things &amp; ships them.', 'Something else'],
    [
      'home-h1',
      'index.html',
      '<h1>Builds things &amp; ships them.</h1>',
      '<h1>Builds things &amp;   ships</h1>',
    ],
  ])('%s fails on %s', (check, file, from, to) => {
    expect(checks(run(variant(file, from, to)))).toContain(check);
  });
});

describe('a11yProblems: edges', () => {
  it('reads dates inside code and time elements as fine', () => {
    expect(
      run(variant('404.html', 'There is nothing at this address.', '<code>2026-12-15</code>')),
    ).toEqual([]);
  });

  // A22 takes U5's div.table-wrap around a table as the text version.
  const FIGURE = /<figure>[\s\S]*?<\/figure>\s*<table>[\s\S]*?<\/table>/;
  const A22_FIGURE =
    '<figure><svg aria-hidden="true" viewBox="0 0 10 10"></svg><figcaption>The loop</figcaption></figure>';
  const A22_TABLE = '<table><caption>Each step</caption><tr><th>a</th><td>1</td></tr></table>';
  const a22 = (between: string) =>
    checks(run(variant('record/index.html', FIGURE, `${A22_FIGURE}${between}`))).filter(
      (check) => check === 'A22',
    );

  it.each([
    ['a div.table-wrap holding a table', `<div class="table-wrap">${A22_TABLE}</div>`],
    ['a folded table', `<details><summary>a</summary>${A22_TABLE}</details>`],
  ])('A22 passes a figure followed by %s', (_name, between) => {
    expect(a22(between)).toEqual([]);
  });

  it.each([
    ['a p', '<p>a</p>'],
    ['a folded p', '<details><summary>a</summary><p>a</p></details>'],
    ['a div.table-wrap holding a p', '<div class="table-wrap"><p>a</p></div>'],
  ])('A22 fails a figure followed by %s', (_name, between) => {
    expect(a22(between)).toEqual(['A22']);
  });

  // The thread: its still picture has its text beside it, not right after it.
  const thread = (inside: string, after: string) =>
    checks(
      run(
        variant(
          'record/index.html',
          FIGURE,
          `<section data-thread="{}">${A22_FIGURE}${inside}</section>${after}`,
        ),
      ),
    ).filter((check) => check === 'A22');

  it('A22 passes a thread with its story, or with the list of every loop', () => {
    expect(thread('<div data-chapter="whole"><p>All</p></div>', '')).toEqual([]);
    expect(thread('<details class="every-loop"><ul><li>a</li></ul></details>', '')).toEqual([]);
    expect(thread('<details class="every-loop"></details>', '')).toEqual(['A22']);
  });

  it('A22 fails a thread with no text at all', () => {
    expect(thread('', '<p>a</p>')).toEqual(['A22']);
  });

  it('A18 leaves a date inside a quoted finding alone, and no other', () => {
    const list = (name: string) =>
      checks(
        run(
          variant(
            '404.html',
            'There is nothing at this address.',
            `</p><ol class="${name}"><li><span>since 2026-12-15</span></li></ol><p>`,
          ),
        ),
      );
    expect(list('finding-list')).toEqual([]);
    expect(list('other')).toEqual(['A18']);
  });

  it('counts an svg holding a link and missing aria-hidden as two problems', () => {
    const problems = run(
      variant(
        'record/index.html',
        '<svg aria-hidden="true" viewBox="0 0 10 10"><circle cx="5" cy="5" r="4"></circle>',
        '<svg><a href="/">x</a>',
      ),
    );
    expect(checks(problems)).toEqual(['A23', 'A23']);
  });
});
