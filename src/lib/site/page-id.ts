/**
 * One id per page, shared by the shown-number list and `verify:built`
 * (logical-components "Page id"): `/work/`, `/work` and `work/index.html`
 * all give `/work`; `index.html` and `/` give `/`; `404.html` gives `/404`.
 * Backslashes are read as slashes, so a Windows `dist/` path maps the same way.
 * Pure; it never throws.
 */
export function pageId(pathOrDistFile: string): string {
  let path = pathOrDistFile.replace(/\\/g, '/').trim();
  path = path.replace(/(^|\/)index\.html$/, '$1');
  path = path.replace(/\.html$/, '');
  const segments = path.split('/').filter((segment) => segment !== '' && segment !== '.');
  return `/${segments.join('/')}`;
}
