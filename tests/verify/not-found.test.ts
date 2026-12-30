import { describe, expect, it } from 'vitest';
import { notFoundProblems } from '../../scripts/verify/not-found.ts';
import { doc, variant } from './helpers.ts';

describe('notFoundProblems', () => {
  it('passes a 404 page with both links', () => {
    expect(notFoundProblems([doc('index.html'), doc('404.html')])).toEqual([]);
  });

  it('fails when dist/404.html is missing', () => {
    expect(notFoundProblems([doc('index.html')])).toEqual([
      { page: '/404', check: '404', message: 'dist/404.html is missing' },
    ]);
  });

  it('fails when either link is missing from the page itself', () => {
    expect(
      notFoundProblems([variant('404.html', '<a href="/">Go to Home</a>', '')])[0]?.message,
    ).toBe('the page has no link to Home (/)');
    expect(
      notFoundProblems([variant('404.html', '<a href="/guides/">Read the guides</a>', '')])[0]
        ?.message,
    ).toBe('the page has no link to the guides (/guides/)');
  });
});
