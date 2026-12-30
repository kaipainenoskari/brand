import { describe, expect, it } from 'vitest';
import { pageId } from '../../src/lib/site/page-id.ts';

describe('pageId', () => {
  it.each([
    ['/work/', '/work'],
    ['/work', '/work'],
    ['work/index.html', '/work'],
    ['index.html', '/'],
    ['/', '/'],
    ['404.html', '/404'],
    ['guides/loops/index.html', '/guides/loops'],
    ['/guides/loops/', '/guides/loops'],
  ])('maps %s to %s', (input, expected) => {
    expect(pageId(input)).toBe(expected);
  });

  it('reads Windows separators as slashes', () => {
    expect(pageId('guides\\loops\\index.html')).toBe('/guides/loops');
  });

  it('gives / for an empty path', () => {
    expect(pageId('')).toBe('/');
  });
});
