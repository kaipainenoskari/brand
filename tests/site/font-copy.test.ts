import { readFileSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// The committed font copy must stay byte-equal to the pinned package (TS-14,
// infrastructure "font package"), so a version bump without a fresh copy fails.
const PACKAGE_DIR = 'node_modules/@fontsource-variable/source-sans-3';
const FONT = 'source-sans-3-latin-wght-normal.woff2';
const COMMITTED_FONT = `src/assets/fonts/${FONT}`;
const COMMITTED_LICENSE = 'src/assets/fonts/source-sans-3-LICENSE.txt';
const FONT_MAX_BYTES = 60 * 1024;

interface PackageJson {
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
}

function readPackage(): PackageJson {
  return JSON.parse(readFileSync('package.json', 'utf8')) as PackageJson;
}

/** True when a version range is an exact version with no `^`, `~` or range operator. */
function isExactPin(range: string | undefined): boolean {
  return range !== undefined && /^\d+\.\d+\.\d+$/.test(range);
}

describe('the committed font copy', () => {
  it('has the same bytes as the pinned package file', () => {
    const committed = readFileSync(COMMITTED_FONT);
    const packaged = readFileSync(`${PACKAGE_DIR}/files/${FONT}`);
    expect(committed.equals(packaged)).toBe(true);
  });

  it('is at most 60 KB', () => {
    expect(statSync(COMMITTED_FONT).size).toBeLessThanOrEqual(FONT_MAX_BYTES);
  });

  it('carries the package licence unchanged, naming the SIL Open Font License', () => {
    const committed = readFileSync(COMMITTED_LICENSE, 'utf8');
    expect(committed).toBe(readFileSync(`${PACKAGE_DIR}/LICENSE`, 'utf8'));
    expect(committed).toContain('SIL Open Font License');
  });
});

describe('the package pins', () => {
  it('pins both new packages exactly, as devDependencies', () => {
    const pkg = readPackage();
    for (const name of ['@fontsource-variable/source-sans-3', 'ultrahtml']) {
      expect(isExactPin(pkg.devDependencies?.[name])).toBe(true);
      expect(pkg.dependencies?.[name]).toBeUndefined();
    }
  });

  it('treats a caret or tilde range as not exact', () => {
    expect(isExactPin('^5.3.2')).toBe(false);
    expect(isExactPin('~1.7.0')).toBe(false);
    expect(isExactPin(undefined)).toBe(false);
    expect(isExactPin('5.3.2')).toBe(true);
  });
});
