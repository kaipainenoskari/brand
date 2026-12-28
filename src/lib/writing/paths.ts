/**
 * Where guides and notes live, shared by the Astro collections
 * (`src/content.config.ts`) and the writing loader, so the two can never read
 * different files or give a piece different slugs (u4 security-design review
 * fix 2; BR1.3, BR1.9).
 *
 * The folders are relative to the repo root; the loader always joins them to
 * the root it is given (`process.cwd()` in the build and the check script).
 */

export const GUIDES_DIR = 'src/content/guides';
export const NOTES_DIR = 'src/content/notes';
export const TERMS_PATH = 'src/data/aidlc-terms.yaml';

/** Only `.md` files directly in the folder, never `README.md` (BR1.9). */
export const WRITING_GLOB: readonly string[] = ['*.md', '!README.md'];

/** The file name the glob skips even though it ends in `.md`. */
export const README = 'README.md';

/** A slug is kebab-case: lower-case letters and digits in dash-separated runs (BR1.3). */
export const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/**
 * The slug of a piece: its file name without the folder and without `.md`.
 * Either path separator is accepted. The result is not checked here; use
 * `isSlug` for that, so a bad name is reported rather than silently renamed.
 */
export function slugOf(fileName: string): string {
  const base = fileName.split(/[\\/]/).pop() ?? fileName;
  return base.endsWith('.md') ? base.slice(0, -'.md'.length) : base;
}

/**
 * The site path of a guide or note page: `/guides/<slug>/`. Home's links and
 * the GitHub profile README both use it, so they can never point at
 * different pages (u7 BR1.6, BR1.12).
 */
export function pieceHref(slug: string): string {
  return `/guides/${slug}/`;
}

/** True when `slug` is kebab-case (BR1.3). */
export function isSlug(slug: string): boolean {
  return SLUG.test(slug);
}
