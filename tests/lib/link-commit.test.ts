import { describe, expect, it } from 'vitest';
import { resolveBuildCommit } from '../../src/lib/receipts/commit.ts';
import {
  buildRecordTreeUrl,
  buildRecordUrl,
  receiptHref,
  REPO_URL,
} from '../../src/lib/receipts/link.ts';

const commit = '0123456789abcdef0123456789abcdef01234567';
const vercel = 'a'.repeat(40);
const github = 'b'.repeat(40);
const head = 'c'.repeat(40);

describe('buildRecordTreeUrl (R-22)', () => {
  it('builds the tree URL of a record folder at the commit', () => {
    expect(buildRecordTreeUrl(commit, 'aidlc/spaces/default/intents/x')).toBe(
      `${REPO_URL}/tree/${commit}/aidlc/spaces/default/intents/x`,
    );
  });

  it.each([
    ['dot-dot segment', 'aidlc/../secret'],
    ['absolute', '/etc'],
    ['backslash', 'aidlc\\x'],
    ['scheme', 'https://evil.example/x'],
  ])('refuses a %s path, as /blob/ does', (_kind, path) => {
    expect(() => buildRecordTreeUrl(commit, path)).toThrow(/is not a safe repo-relative path/);
  });

  it('refuses a bad commit', () => {
    expect(() => buildRecordTreeUrl('abc', 'aidlc/x')).toThrow(/is not 40 lowercase hex/);
  });
});

describe('receiptHref', () => {
  it('links stages-done to its file with /blob/ and the aggregate counts to the folder with /tree/', () => {
    expect(receiptHref(commit, { key: 'stages-done', sourcePath: 'r/aidlc-state.md' })).toBe(
      `${REPO_URL}/blob/${commit}/r/aidlc-state.md`,
    );
    for (const key of ['decisions', 'review-findings', 'findings-settled', 'reviews'] as const) {
      expect(receiptHref(commit, { key, sourcePath: 'r' })).toBe(`${REPO_URL}/tree/${commit}/r`);
    }
  });
});

describe('buildRecordUrl', () => {
  it('builds the blob URL of the record at the commit', () => {
    expect(buildRecordUrl(commit, 'aidlc/spaces/default/intents/x/aidlc-state.md')).toBe(
      `${REPO_URL}/blob/${commit}/aidlc/spaces/default/intents/x/aidlc-state.md`,
    );
    expect(REPO_URL).toBe('https://github.com/kaipainenoskari/brand');
  });

  it.each([
    ['absolute', '/etc/passwd'],
    ['backslash', 'aidlc\\state.md'],
    ['drive', 'C:/x/state.md'],
    ['question mark', 'aidlc/state.md?x=1'],
    ['hash', 'aidlc/state.md#top'],
    ['percent', 'aidlc/%2e%2e/state.md'],
    ['dot-dot segment', 'aidlc/../secret.md'],
  ])('refuses a %s path', (_kind, path) => {
    expect(() => buildRecordUrl(commit, path)).toThrow(/is not a safe repo-relative path/);
  });

  it('refuses a commit that is not 40 lowercase hex characters (blob)', () => {
    expect(() => buildRecordUrl('ABC', 'aidlc/state.md')).toThrow(/is not 40 lowercase hex/);
    expect(() => buildRecordUrl(commit.toUpperCase(), 'aidlc/state.md')).toThrow(
      /is not 40 lowercase hex/,
    );
  });
});

describe('resolveBuildCommit', () => {
  it('prefers VERCEL_GIT_COMMIT_SHA', () => {
    expect(
      resolveBuildCommit({ VERCEL_GIT_COMMIT_SHA: vercel, GITHUB_SHA: github }, () => head),
    ).toBe(vercel);
  });

  it('falls back to GITHUB_SHA', () => {
    expect(resolveBuildCommit({ VERCEL_GIT_COMMIT_SHA: '', GITHUB_SHA: github }, () => head)).toBe(
      github,
    );
  });

  it('falls back to git HEAD', () => {
    expect(resolveBuildCommit({}, () => `${head}\n`)).toBe(head);
  });

  it('stops when no source gives a commit', () => {
    expect(() => resolveBuildCommit({}, () => undefined)).toThrow(/Build commit unknown/);
  });
});
