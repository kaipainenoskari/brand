import { describe, expect, it } from 'vitest';
import { linkProblems } from '../../scripts/verify/links.ts';
import { checks, doc, variant } from './helpers.ts';

describe('linkProblems', () => {
  it('passes the fixture pages, which hold an allowed off-site https anchor', () => {
    expect(linkProblems(doc('index.html'))).toEqual([]);
    expect(linkProblems(doc('record/index.html'))).toEqual([]);
  });

  it.each<[string, string]>([
    ['img src', '<img src="https://cdn.example.com/a.webp" alt="a">'],
    [
      'srcset entry',
      '<img src="/a.webp" srcset="/a.webp 1x, https://cdn.example.com/b.webp 2x" alt="a">',
    ],
    ['video poster', '<video poster="https://cdn.example.com/p.webp"></video>'],
    ['object data', '<object data="https://cdn.example.com/x.pdf"></object>'],
    ['stylesheet link', '<link rel="stylesheet" href="https://cdn.example.com/a.css">'],
    ['icon link', '<link rel="icon" href="//cdn.example.com/favicon.ico">'],
    ['protocol-relative src', '<img src="//cdn.example.com/a.webp" alt="a">'],
  ])('fails an off-site %s', (_name, markup) => {
    expect(
      checks(
        linkProblems(variant('index.html', '<h2>The proof</h2>', `<h2>The proof</h2>${markup}`)),
      ),
    ).toEqual(['offsite']);
  });

  it('allows an off-site canonical link, which loads nothing', () => {
    expect(
      linkProblems(
        variant(
          'index.html',
          '<title>',
          '<link rel="canonical" href="https://example.com/"><title>',
        ),
      ),
    ).toEqual([]);
  });

  it('fails a data: URL in a resource attribute', () => {
    expect(
      checks(
        linkProblems(
          variant(
            'index.html',
            '<h2>The proof</h2>',
            '<img src="data:image/png;base64,AAAA" alt="a">',
          ),
        ),
      ),
    ).toEqual(['data-url']);
  });

  it('fails any target attribute and an http: link', () => {
    const page = variant(
      'index.html',
      '<a href="https://example.com/talk">',
      '<a href="http://example.com/talk" target="_blank">',
    );
    expect(checks(linkProblems(page))).toEqual(['target', 'http-link']);
  });
});
