import { describe, expect, it } from 'vitest';
import * as github from '../../src/lib/github/markdown.ts';
import { escapeText, oneLine, siteBase } from '../../src/lib/text/markdown.ts';

// Moved from tests/github/markdown.test.ts with the helpers (u8 TS-U8-4, NFR10.32).

const lineCount = (text: string) => text.split('\n').length;

describe('oneLine', () => {
  it('passes plain text unchanged', () => {
    expect(oneLine('Software Engineer')).toBe('Software Engineer');
  });

  it('turns LF and CR LF into one space and trims the ends', () => {
    expect(oneLine('  first\nsecond\r\nthird  ')).toBe('first second third');
    expect(oneLine('a\rb')).toBe('a b');
  });
});

describe('escapeText (BR1.10)', () => {
  it('passes plain text unchanged', () => {
    expect(escapeText('Takes ownership, builds trust.')).toBe('Takes ownership, builds trust.');
  });

  it.each([
    ['\\', '\\\\'],
    ['`', '\\`'],
    ['*', '\\*'],
    ['_', '\\_'],
    ['[', '\\['],
    [']', '\\]'],
    ['<', '\\<'],
    ['>', '\\>'],
    ['&', '\\&'],
    ['~', '\\~'],
    ['|', '\\|'],
  ])('escapes %s', (raw, escaped) => {
    expect(escapeText(`a${raw}b`)).toBe(`a${escaped}b`);
  });

  it('shows link, HTML, entity and strike-through text literally', () => {
    expect(escapeText('*bold* [x](y) <b> &amp; ~~x~~')).toBe(
      '\\*bold\\* \\[x\\](y) \\<b\\> \\&amp; \\~\\~x\\~\\~',
    );
  });

  it('keeps bare URLs from becoming links', () => {
    expect(escapeText('see https://x.test now')).toBe('see https\\://x.test now');
    expect(escapeText('see www.x.test now')).toBe('see www\\.x.test now');
    expect(escapeText('HTTP://x.test')).toBe('HTTP\\://x.test');
  });

  it('keeps the number of lines of its input', () => {
    const input = 'one *a*\ntwo <b>\nthree https://x.test';
    expect(lineCount(escapeText(input))).toBe(lineCount(input));
  });
});

describe('siteBase (BR1.8)', () => {
  it('gives the origin without a trailing slash', () => {
    expect(siteBase('https://example.test/')).toEqual({
      kind: 'origin',
      origin: 'https://example.test',
    });
    expect(siteBase('https://example.test')).toEqual({
      kind: 'origin',
      origin: 'https://example.test',
    });
  });

  it('treats a TODO: value as a draft', () => {
    expect(siteBase('TODO: site URL once the domain is chosen')).toEqual({ kind: 'draft' });
  });

  it.each([
    'https://example.test/blog',
    'https://example.test/?q',
    'https://example.test/#frag',
    'http://example.test',
    'not a url',
  ])('refuses %s as an origin', (value) => {
    expect(siteBase(value)).toEqual({ kind: 'not-origin', value });
  });
});

describe('the GitHub re-exports (NFR10.32)', () => {
  it('are the same functions as the shared helpers', () => {
    expect(github.oneLine).toBe(oneLine);
    expect(github.escapeText).toBe(escapeText);
    expect(github.siteBase).toBe(siteBase);
  });
});
