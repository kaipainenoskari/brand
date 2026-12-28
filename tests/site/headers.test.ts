import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/*
 * vercel.json's headers (security-design "CSP enforcement"; NFR10.14): the
 * CSP is exactly the security requirements' string, the other protective
 * headers are present, and the hashed assets are cached for a year.
 */

interface HeaderBlock {
  source: string;
  headers: { key: string; value: string }[];
}

const config = JSON.parse(readFileSync('vercel.json', 'utf8')) as { headers: HeaderBlock[] };
const block = (source: string) => config.headers.find((candidate) => candidate.source === source);
const value = (source: string, key: string) =>
  block(source)?.headers.find((header) => header.key === key)?.value;

const CSP =
  "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self'; font-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'; upgrade-insecure-requests";

describe('vercel.json headers', () => {
  it('sends the CSP character for character on every path', () => {
    expect(value('/(.*)', 'Content-Security-Policy')).toBe(CSP);
  });

  it('sends the other protective headers', () => {
    expect(value('/(.*)', 'X-Content-Type-Options')).toBe('nosniff');
    expect(value('/(.*)', 'Referrer-Policy')).toBe('strict-origin-when-cross-origin');
    expect(value('/(.*)', 'X-Frame-Options')).toBe('DENY');
    expect(value('/(.*)', 'Permissions-Policy')).toContain('camera=()');
  });

  it('caches the hashed assets for a year, after the site-wide block', () => {
    expect(block('/_astro/(.*)')?.headers).toEqual([
      { key: 'Cache-Control', value: 'public, max-age=31536000, immutable' },
    ]);
    expect(config.headers.map((candidate) => candidate.source)).toEqual(['/(.*)', '/_astro/(.*)']);
  });

  it('has no Cache-Control on the site-wide block, so pages stay fresh', () => {
    expect(value('/(.*)', 'Cache-Control')).toBeUndefined();
  });

  const matches = (source: string, path: string) => new RegExp(`^${source}$`).test(path);
  // Oskari's decision of 2026-12-28: the site serves one script of its own, and nothing else.
  it('allows no inline script, no eval and no other origin', () => {
    const rule = /script-src ([^;]*)/.exec(CSP)?.[1];
    expect(rule).toBe("'self'");
  });

  it('reads a source as an anchored pattern that does match a hashed asset', () => {
    expect(matches('/_astro/(.*)', '/_astro/x.css')).toBe(true);
  });
});
