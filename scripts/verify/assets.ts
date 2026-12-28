import { attr, byName, distPath } from './page.ts';
import { preloadedFonts } from './budgets.ts';
import { stripComments } from './css.ts';
import type { PageDoc, Problem, SiteFiles } from './types.ts';
import { SITE } from './types.ts';

/**
 * The font, the photo and the asset names (NFR1.4, NFR1.5; infrastructure
 * review fix `asset-hash`).
 */

export const FONT_LIMIT = 60 * 1024;
export const PHOTO_LIMIT = 40 * 1024;
export const PHOTO_SIZE = '160';

/** The `dist/` paths every `@font-face` `url()` points at, resolved against its stylesheet. */
export function fontFaceUrls(css: ReadonlyMap<string, string>): string[] {
  const urls: string[] = [];
  for (const [path, text] of css) {
    for (const block of stripComments(text).matchAll(/@font-face\s*\{([^}]*)\}/gi)) {
      for (const match of (block[1] ?? '').matchAll(/url\(\s*(['"]?)([^'")]*)\1\s*\)/gi)) {
        const resolved = distPath(path, (match[2] ?? '').trim());
        if (resolved !== undefined) urls.push(resolved);
      }
    }
  }
  return urls;
}

export function fontProblems(site: SiteFiles): Problem[] {
  const problems: Problem[] = [];
  const add = (page: string, message: string) => problems.push({ page, check: 'font', message });
  const fonts = site.files.filter((file) => /\.woff2$/i.test(file.path));
  if (fonts.length !== 1) {
    add(SITE, `dist/ holds ${fonts.length} .woff2 files; expected exactly 1`);
  }
  for (const font of fonts) {
    if (font.size > FONT_LIMIT)
      add(SITE, `dist/${font.path} is ${font.size} bytes; the limit is ${FONT_LIMIT}`);
  }
  for (const file of site.files.filter((candidate) =>
    /\.(?:woff|ttf|otf|eot)$/i.test(candidate.path),
  )) {
    add(SITE, `dist/${file.path} is a font format other than WOFF2`);
  }
  const faces = new Set(fontFaceUrls(site.css));
  for (const doc of site.pages) {
    const preloads = preloadedFonts(doc);
    if (preloads.length !== 1) {
      add(doc.page, `the page has ${preloads.length} font preloads; expected exactly 1`);
      continue;
    }
    if (!faces.has(preloads[0]!)) {
      add(doc.page, `the preload ${preloads[0]!} is not the @font-face url`);
    }
  }
  return problems;
}

function srcsetFiles(doc: PageDoc, element: Parameters<typeof attr>[0]): string[] {
  return [
    ...(attr(element, 'srcset') ?? '')
      .split(',')
      .map((entry) => entry.trim().split(/\s+/)[0] ?? ''),
    attr(element, 'src') ?? '',
  ]
    .filter((url) => url !== '')
    .map((url) => distPath(doc.file, url))
    .filter((path): path is string => path !== undefined);
}

export function photoProblems(site: SiteFiles): Problem[] {
  const problems: Problem[] = [];
  const add = (page: string, message: string) => problems.push({ page, check: 'photo', message });
  const sizes = new Map(site.files.map((file) => [file.path, file.size]));
  for (const file of site.files) {
    if (/\.(?:avif|webp)$/i.test(file.path) && file.size > PHOTO_LIMIT) {
      add(SITE, `dist/${file.path} is ${file.size} bytes; the limit is ${PHOTO_LIMIT}`);
    }
    if (/^_astro\/.*\.(?:jpe?g|png)$/i.test(file.path)) {
      add(SITE, `dist/${file.path} is a JPEG or PNG; photos are AVIF and WebP only`);
    }
  }
  for (const doc of site.pages) {
    for (const picture of byName(doc.tree, 'picture')) {
      for (const element of [...byName(picture, 'source'), ...byName(picture, 'img')]) {
        for (const path of srcsetFiles(doc, element)) {
          if (!sizes.has(path)) add(doc.page, `the picture names ${path}, which is not in dist/`);
        }
      }
    }
    if (doc.page === '/about') {
      for (const image of byName(doc.tree, 'img')) {
        if (attr(image, 'width') !== PHOTO_SIZE || attr(image, 'height') !== PHOTO_SIZE) {
          add(doc.page, `the photo's img needs width="${PHOTO_SIZE}" and height="${PHOTO_SIZE}"`);
        }
      }
    }
  }
  return problems;
}

/** A content hash in a built file name, as Astro writes them (`site.B1x2Y3z4.css`). */
const HASHED = /[._-][A-Za-z0-9_-]{8,}\.[A-Za-z0-9]+$/;

export function assetHashProblems(site: Pick<SiteFiles, 'files'>): Problem[] {
  return site.files
    .filter((file) => file.path.startsWith('_astro/') && !HASHED.test(file.path))
    .map((file) => ({
      page: SITE,
      check: 'asset-hash',
      message: `dist/${file.path} has no content hash in its name`,
    }));
}

export function assetProblems(site: SiteFiles): Problem[] {
  return [...fontProblems(site), ...photoProblems(site), ...assetHashProblems(site)];
}
