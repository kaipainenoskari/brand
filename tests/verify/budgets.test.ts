import { describe, expect, it } from 'vitest';
import {
  budgetProblems,
  CSS_LIMIT,
  HTML_GZIP_LIMIT,
  LIMITS,
  PAGE_TOTAL_LIMIT,
  pageSummary,
  pictureBytes,
  SCRIPT_GZIP_LIMIT,
  scriptProblems,
} from '../../scripts/verify/budgets.ts';
import { gzipSize } from '../../scripts/verify/report.ts';
import type { PageDoc, SiteFiles } from '../../scripts/verify/types.ts';
import { checks, context, doc, variant } from './helpers.ts';

function site(files: Record<string, number>, pages: PageDoc[] = []): SiteFiles {
  return {
    distDir: 'dist',
    files: Object.entries(files).map(([path, size]) => ({ path, size })),
    pages,
    css: new Map(),
    indexMtimeMs: 0,
  };
}

const BASE = { '_astro/site.AbCdEf12.css': 1000, '_astro/font.AbCdEf12.woff2': 1000 };

describe('html-size', () => {
  const home = doc('index.html');
  const size = gzipSize(home.html);
  const limits = (htmlGzip: number) => ({ ...LIMITS, htmlGzip });

  it('passes at and under the limit and fails one byte over', () => {
    expect(checks(budgetProblems(home, site(BASE), limits(size)))).toEqual([]);
    expect(checks(budgetProblems(home, site(BASE), limits(size + 1)))).toEqual([]);
    expect(budgetProblems(home, site(BASE), limits(size - 1))).toEqual([
      {
        page: '/',
        check: 'html-size',
        message: `the HTML is ${size} bytes gzipped; the limit is ${size - 1}`,
      },
    ]);
  });

  it('uses 100 KB at gzip level 9 by default', () => {
    expect(HTML_GZIP_LIMIT).toBe(102400);
    expect(budgetProblems(home, site(BASE))).toEqual([]);
  });
});

describe('css-size', () => {
  it('passes at the limit and fails one byte over, summing two stylesheets', () => {
    const two = variant(
      'index.html',
      '<link rel="stylesheet" href="/_astro/site.AbCdEf12.css">',
      '<link rel="stylesheet" href="/_astro/site.AbCdEf12.css"><link rel="stylesheet" href="/_astro/page.AbCdEf12.css">',
    );
    const at = site({
      ...BASE,
      '_astro/site.AbCdEf12.css': CSS_LIMIT - 100,
      '_astro/page.AbCdEf12.css': 100,
    });
    expect(checks(budgetProblems(two, at))).not.toContain('css-size');
    const over = site({
      ...BASE,
      '_astro/site.AbCdEf12.css': CSS_LIMIT - 100,
      '_astro/page.AbCdEf12.css': 101,
    });
    expect(checks(budgetProblems(two, over))).toContain('css-size');
    expect(pageSummary(two, over).css).toBe(CSS_LIMIT + 1);
  });
});

describe('page-total', () => {
  const withPicture = () =>
    variant(
      'index.html',
      '<h2>The proof</h2>',
      '<h2>The proof</h2><picture><source srcset="/_astro/p.AbCdEf12.avif 1x, /_astro/p2.AbCdEf12.avif 2x" type="image/avif"><img src="/_astro/p.AbCdEf12.webp" alt="p" width="320" height="320"></picture>',
    );

  it('counts the largest file of each picture once', () => {
    const files = site({
      ...BASE,
      '_astro/p.AbCdEf12.avif': 10,
      '_astro/p2.AbCdEf12.avif': 30,
      '_astro/p.AbCdEf12.webp': 20,
    });
    expect(pictureBytes(withPicture(), files)).toBe(30);
  });

  it('passes under the limit and fails one byte over it', () => {
    const page = withPicture();
    const base = pageSummary(page, site({ ...BASE, '_astro/p2.AbCdEf12.avif': 0 })).total;
    const room = PAGE_TOTAL_LIMIT - base;
    expect(
      checks(budgetProblems(page, site({ ...BASE, '_astro/p2.AbCdEf12.avif': room }))),
    ).not.toContain('page-total');
    expect(
      checks(budgetProblems(page, site({ ...BASE, '_astro/p2.AbCdEf12.avif': room + 1 }))),
    ).toContain('page-total');
  });
});

describe('script-file', () => {
  const scripts = (js: Record<string, string>) =>
    scriptProblems(
      {
        ...site(Object.fromEntries(Object.keys(js).map((path) => [path, 1]))),
        js: new Map(Object.entries(js)),
      },
      context,
    ).map((problem) => problem.message);

  it('passes a site with none, and one small script in _astro/', () => {
    expect(scripts({})).toEqual([]);
    expect(scripts({ '_astro/a.AbCdEf12.js': 'let a=1' })).toEqual([]);
  });

  it('fails a script anywhere else', () => {
    expect(scripts({ 'b.mjs': '1', 'x/_astro/c.js': '1' })).toEqual([
      'dist/b.mjs is a JavaScript file outside _astro/',
      'dist/x/_astro/c.js is a JavaScript file outside _astro/',
    ]);
  });

  it.each([
    ['the email address', context.plainEmail, 'holds an email address'],
    ['another site', "fetch('https://example.com')", 'names another site'],
    ['code made from text', "eval('1')", 'makes code from text'],
  ])('fails %s in a script', (_name, text, message) => {
    expect(scripts({ '_astro/a.js': text })).toEqual([`dist/_astro/a.js ${message}`]);
  });

  it('fails a listed script nobody read', () => {
    expect(
      scriptProblems(site({ '_astro/a.js': 1 }), context).map((problem) => problem.message),
    ).toEqual(['dist/_astro/a.js was not read']);
  });

  it('fails one byte over 20 KB for all scripts together, gzipped', () => {
    // Random letters, which gzip can shrink only a little.
    let state = 7;
    let text = '';
    while (gzipSize(text) <= SCRIPT_GZIP_LIMIT) {
      for (let at = 0; at < 200; at += 1) {
        state = (Math.imul(state, 1103515245) + 12345) >>> 0;
        text += String.fromCharCode(97 + ((state >>> 16) % 26));
      }
    }
    let fits = text;
    while (gzipSize(fits) > SCRIPT_GZIP_LIMIT) fits = fits.slice(0, -1);
    expect(scripts({ '_astro/a.js': fits })).toEqual([]);
    expect(scripts({ '_astro/a.js': text })[0]).toContain('the limit is 20480');
  });

  it('counts a page’s script in its total', () => {
    const page = variant(
      'index.html',
      '</body>',
      '<script type="module" src="/_astro/a.js"></script></body>',
    );
    const empty = pageSummary(page, site(BASE)).total;
    const a = 'import{b}from"./b.js";import"./b.js";b()';
    const b = 'export const b = () => 1;';
    const js = new Map([
      ['_astro/a.js', a],
      ['_astro/b.js', b],
    ]);
    // The file it imports counts too, once.
    expect(pageSummary(page, { ...site(BASE), js }).total).toBe(empty + gzipSize(a) + gzipSize(b));
  });
});
