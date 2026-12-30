import { describe, expect, it } from 'vitest';
import { formatNotice, RecordFormatError } from '../../src/lib/receipts/errors.ts';
import { scrubText, toParenthesisEmail } from '../../src/lib/receipts/scrub.ts';

const at = String.fromCharCode(64);

describe('scrubText: emails (NFR6.4)', () => {
  it('rewrites an email address to the (at) form', () => {
    expect(scrubText(`Write to someone${at}example.org today`)).toBe(
      'Write to someone(at)example.org today',
    );
  });

  it('rewrites every address in the text', () => {
    expect(scrubText(`a.b${at}x.io and c+d${at}mail.example.co.uk`)).toBe(
      'a.b(at)x.io and c+d(at)mail.example.co.uk',
    );
  });

  it('uses the brand data form name(at)domain', () => {
    expect(toParenthesisEmail(`name${at}domain.com`)).toBe('name(at)domain.com');
  });
});

describe('scrubText: local paths (NFR6.4)', () => {
  it.each([
    ['C:\\Users\\demo\\brand\\aidlc\\spaces\\x.md', 'aidlc/spaces/x.md'],
    ['C:/Users/demo/brand/aidlc/spaces/x.md', 'aidlc/spaces/x.md'],
    ['D:\\work\\brand\\src\\lib\\a.ts', 'src/lib/a.ts'],
    ['/home/demo/brand/scripts/run.ts', 'scripts/run.ts'],
    ['/Users/demo/brand/tests/x.test.ts', 'tests/x.test.ts'],
    ['/root/brand/src/index.ts', 'src/index.ts'],
  ])('cuts %s back to its repo-relative part', (path, expected) => {
    expect(scrubText(`see ${path} now`)).toBe(`see ${expected} now`);
  });

  it.each([
    ['/home/demo/notes.txt'],
    ['C:\\Users\\demo\\Desktop\\notes.txt'],
    ['/Users/demo/Downloads/x'],
  ])('turns %s, with no repo folder, into <local path>', (path) => {
    expect(scrubText(`see ${path}.`)).toBe('see <local path>.');
  });

  it('keeps trailing punctuation outside the path', () => {
    expect(scrubText('(at C:\\Users\\x\\brand\\src\\a.ts).')).toBe('(at src/a.ts).');
  });

  it('rewrites the email first, then the path', () => {
    expect(scrubText(`mail me${at}x.io from /home/me/brand/src/a.ts`)).toBe(
      'mail me(at)x.io from src/a.ts',
    );
  });

  it('leaves text with no email and no local path as it is', () => {
    const text = 'Repo paths such as src/Users/x.ts, aidlc/spaces/a.md and C# stay.';
    expect(scrubText(text)).toBe(text);
  });
});

describe('RecordFormatError and notices', () => {
  it('names the file and line in its message', () => {
    const error = new RecordFormatError('a/b.md', 12, 'row has 3 cells');
    expect(error.message).toBe('a/b.md:12: row has 3 cells');
    expect(error).toMatchObject({ path: 'a/b.md', line: 12, reason: 'row has 3 cells' });
    expect(error).toBeInstanceOf(Error);
  });

  it('prints a notice with the receipts prefix', () => {
    expect(formatNotice({ path: 'x.md', reason: 'no findings table' })).toBe(
      'receipts: notice: x.md: no findings table',
    );
  });
});
