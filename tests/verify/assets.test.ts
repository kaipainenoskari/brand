import { describe, expect, it } from 'vitest';
import {
  assetHashProblems,
  assetProblems,
  fontFaceUrls,
  fontProblems,
  photoProblems,
} from '../../scripts/verify/assets.ts';
import type { PageDoc, SiteFiles } from '../../scripts/verify/types.ts';
import { checks, doc, variant } from './helpers.ts';

const CSS = '@font-face{src:url(/_astro/font.AbCdEf12.woff2) format("woff2")}';

function site(
  files: Record<string, number>,
  pages: PageDoc[] = [doc('index.html')],
  css = CSS,
): SiteFiles {
  return {
    distDir: 'dist',
    files: Object.entries(files).map(([path, size]) => ({ path, size })),
    pages,
    css: new Map([['_astro/site.AbCdEf12.css', css]]),
    indexMtimeMs: 0,
  };
}

const FONT = { '_astro/font.AbCdEf12.woff2': 30_000, '_astro/site.AbCdEf12.css': 500 };

describe('font', () => {
  it('passes one font, preloaded once, at its @font-face url', () => {
    expect(fontProblems(site(FONT))).toEqual([]);
    expect(fontFaceUrls(new Map([['_astro/site.css', CSS]]))).toEqual([
      '_astro/font.AbCdEf12.woff2',
    ]);
  });

  it('fails two fonts, an oversize font and another format', () => {
    const problems = fontProblems(site({ ...FONT, '_astro/b.AbCdEf12.woff2': 61_441, 'f.ttf': 1 }));
    expect(problems.map((problem) => problem.message)).toEqual([
      'dist/ holds 2 .woff2 files; expected exactly 1',
      'dist/_astro/b.AbCdEf12.woff2 is 61441 bytes; the limit is 61440',
      'dist/f.ttf is a font format other than WOFF2',
    ]);
  });

  it('fails a page without its preload', () => {
    const page = variant('index.html', /<link rel="preload"[^>]*>/, '');
    expect(fontProblems(site(FONT, [page]))[0]?.message).toBe(
      'the page has 0 font preloads; expected exactly 1',
    );
  });

  it('fails a preload that differs from the @font-face url', () => {
    const css = '@font-face{src:url(../fonts/other.woff2)}';
    expect(fontProblems(site(FONT, [doc('index.html')], css))[0]?.message).toMatch(
      /is not the @font-face url$/,
    );
  });
});

describe('photo', () => {
  const about = () =>
    variant(
      'index.html',
      '<h2>The proof</h2>',
      '<h2>The proof</h2><picture><source srcset="/_astro/p.AbCdEf12.avif" type="image/avif"><img src="/_astro/p.AbCdEf12.webp" alt="p" width="160" height="160"></picture>',
    );
  const asAbout = (page: PageDoc): PageDoc => ({
    ...page,
    page: '/about',
    file: 'about/index.html',
  });
  const PHOTOS = { '_astro/p.AbCdEf12.avif': 20_000, '_astro/p.AbCdEf12.webp': 30_000 };

  it('passes photos within 40 KB with the right size attributes', () => {
    expect(photoProblems(site(PHOTOS, [asAbout(about())]))).toEqual([]);
  });

  it('fails an oversize photo and a JPEG', () => {
    const problems = photoProblems(
      site({ ...PHOTOS, '_astro/p.AbCdEf12.webp': 40_961, '_astro/q.AbCdEf12.jpg': 1 }, []),
    );
    expect(checks(problems)).toEqual(['photo', 'photo']);
  });

  it("fails About's img without width, and a srcset file not in dist/", () => {
    const page = asAbout(
      variant(
        'index.html',
        '<h2>The proof</h2>',
        '<h2>The proof</h2><picture><img src="/_astro/gone.AbCdEf12.webp" alt="p" height="160"></picture>',
      ),
    );
    expect(photoProblems(site(PHOTOS, [page])).map((problem) => problem.message)).toEqual([
      'the picture names _astro/gone.AbCdEf12.webp, which is not in dist/',
      'the photo\'s img needs width="160" and height="160"',
    ]);
  });
});

describe('asset-hash', () => {
  it('passes hashed names and fails an unhashed one', () => {
    expect(assetHashProblems(site({ '_astro/site.B1x2Y3z4.css': 1, 'favicon.svg': 1 }))).toEqual(
      [],
    );
    expect(checks(assetHashProblems(site({ '_astro/photo.webp': 1 })))).toEqual(['asset-hash']);
  });

  it('collects all three asset checks', () => {
    expect(checks(assetProblems(site({ '_astro/photo.webp': 1 })))).toEqual(['font', 'asset-hash']);
  });
});
