import { describe, expect, it } from 'vitest';
import { rawProblems } from '../../scripts/verify/raw.ts';
import { context } from './helpers.ts';

const page = (html: string) => rawProblems({ page: '/x', html }, context);

describe('rawProblems', () => {
  it('passes a clean page', () => {
    expect(page('<p>test.person(at)example.com</p>')).toEqual([]);
  });

  it('gives each raw rule as a Problem with its check', () => {
    expect(
      page('<script>1</script><style>a{}</style><p style="x">a</p><a href="mailto:x">m</a>'),
    ).toEqual([
      { page: '/x', check: 'script', message: 'the page contains a <script> tag' },
      { page: '/x', check: 'style', message: 'the page contains a <style> element' },
      { page: '/x', check: 'style', message: 'the page contains a style= attribute' },
      { page: '/x', check: 'mailto', message: 'the page contains a mailto: link' },
    ]);
  });

  it('allows a drawing’s own script once, on the pages that have one', () => {
    const tag = '<script type="module" src="/_astro/thread.AbCd12.js"></script>';
    const found = (id: string, html: string) =>
      rawProblems({ page: id, html }, context).map((problem) => problem.check);
    expect(found('/', tag)).toEqual([]);
    expect(found('/work', tag)).toEqual([]);
    expect(found('/about', tag)).toEqual([]);
    expect(found('/guides', tag)).toEqual([]);
    expect(found('/guides/loops', tag)).toEqual([]);
    expect(found('/record', tag)).toEqual(['script']);
    expect(found('/404', tag)).toEqual(['script']);
    expect(found('/', tag + tag)).toEqual(['script']);
    expect(found('/', tag.replace('/_astro', 'https://example.com'))).toEqual(['script']);
    expect(found('/', tag.replace('></', '>alert(1)</'))).toEqual(['script']);
    expect(found('/', '<script type="module">1</script>')).toEqual(['script']);
  });

  it('finds the address with whitespace inside it, and entity-encoded', () => {
    expect(page('<p>test.person@\n      example.com</p>').map((p) => p.check)).toEqual(['email']);
    expect(page('<p>test.person &#64; example.com</p>').map((p) => p.check)).toEqual(['email']);
    expect(page('<p>mail\nto:someone</p>').map((p) => p.check)).toEqual(['mailto']);
  });

  // u6 NFR10.34: a U6 diagram never carries a style block or a style attribute.
  it('fails a <style> block inside an svg, with its page named', () => {
    expect(page('<svg><style>a{}</style></svg>')).toEqual([
      { page: '/x', check: 'style', message: 'the page contains a <style> element' },
    ]);
  });

  it('fails a style attribute on an svg part, with its page named', () => {
    expect(page('<svg><circle style="opacity:0"/></svg>')).toEqual([
      { page: '/x', check: 'style', message: 'the page contains a style= attribute' },
    ]);
  });

  it('fails when no plain address was given to check against', () => {
    expect(rawProblems({ page: '/x', html: '<p>a</p>' }, { ...context, plainEmail: ' ' })).toEqual([
      { page: '/x', check: 'email', message: 'no plain email address was given to check against' },
    ]);
  });
});
