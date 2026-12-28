/**
 * Scrub at the boundary (NFR6.4, security-design review fix "Local-path
 * scrub"): every string that enters the export from record text passes
 * through `scrubText`. Pure; it never throws.
 */

const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}/g;

/**
 * Windows drive paths (`C:\…`, `C:/…`) and Unix home paths (`/home/…`,
 * `/Users/…`, `/root/…`), up to the next whitespace. The look-behind keeps a
 * repo-relative path such as `src/Users/x` untouched.
 */
const LOCAL_PATH = /(?<![\w./\\-])(?:[A-Za-z]:[\\/]|\/(?:home|Users|root)\/)\S*/g;

/** Repo folders a local path is cut back to; the first one found wins. */
const REPO_FOLDERS = ['aidlc', 'src', 'scripts', 'tests'] as const;

const TRAILING_PUNCTUATION = /[).,;:!?'"`\]]+$/;

/**
 * The stored email form the brand data uses (u2 TS-5): `name(at)domain`. The
 * brand code has no shared function for it, so the rule lives here.
 */
export function toParenthesisEmail(address: string): string {
  return address.replace('@', '(at)');
}

function scrubPath(match: string): string {
  const trailing = TRAILING_PUNCTUATION.exec(match)?.[0] ?? '';
  const path = trailing === '' ? match : match.slice(0, -trailing.length);
  const slashed = path.replace(/\\/g, '/');
  let cut = -1;
  for (const folder of REPO_FOLDERS) {
    const at = slashed.indexOf(`/${folder}/`);
    if (at !== -1 && (cut === -1 || at < cut)) {
      cut = at;
    }
  }
  const replaced = cut === -1 ? '<local path>' : slashed.slice(cut + 1);
  return `${replaced}${trailing}`;
}

/** Rewrites email addresses to the `(at)` form, then local paths (emails first). */
export function scrubText(text: string): string {
  return text.replace(EMAIL, toParenthesisEmail).replace(LOCAL_PATH, scrubPath);
}
