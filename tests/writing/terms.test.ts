import { describe, expect, it } from 'vitest';
import { TERMS_PATH } from '../../src/lib/writing/paths.ts';
import { scanLines } from '../../src/lib/writing/scan.ts';
import { findTerms, loadTerms, maskUrls, parseTerms } from '../../src/lib/writing/terms.ts';
import { WritingError } from '../../src/lib/writing/types.ts';

const FIXTURE_TERMS = 'tests/fixtures/writing/terms.yaml';
const TERMS = ['AI-DLC', 'Inception', 'Construction phase', 'Unit of work', 'Bolt', 'Bolts'];

const find = (text: string, terms: readonly string[] = TERMS) => findTerms(scanLines(text), terms);

describe('findTerms (BR2.3)', () => {
  it('finds a listed term and names its line', () => {
    expect(find('Plain words.\nThis started at Inception.')).toEqual([
      { term: 'Inception', line: 2 },
    ]);
  });

  it('matches case-sensitively: "Inception" matches, "inception" does not', () => {
    expect(find('the inception of the idea')).toEqual([]);
    expect(find('INCEPTION, bolt, ai-dlc')).toEqual([]);
  });

  it('matches at punctuation, but not inside a longer word', () => {
    expect(find("AI-DLC's way (AI-DLC), a Bolt.")).toEqual([
      { term: 'AI-DLC', line: 1 },
      { term: 'AI-DLC', line: 1 },
      { term: 'Bolt', line: 1 },
    ]);
    expect(find('Bolton and Bolt2 and xBolt')).toEqual([]);
    expect(find('Two Bolts')).toEqual([{ term: 'Bolts', line: 1 }]);
  });

  it('matches a phrase broken across a line, at the line it starts on', () => {
    expect(find('the first\nConstruction\n   phase here')).toEqual([
      { term: 'Construction phase', line: 2 },
    ]);
    expect(find('Unit  of\twork')).toEqual([{ term: 'Unit of work', line: 1 }]);
  });

  it('ignores fenced code, inline code, link URLs and HTML comments', () => {
    const text = [
      '```',
      'Bolt in a fence',
      '```',
      'Inline `Inception` code.',
      'A [page](https://example.com/AI-DLC) and <https://example.com/Bolt>.',
      'A bare https://example.com/Inception/x link.',
      'A <!-- Bolt --> comment.',
    ].join('\n');
    expect(find(text)).toEqual([]);
  });

  it('matches a term in link text', () => {
    expect(find('See [the AI-DLC notes](https://example.com/x).')).toEqual([
      { term: 'AI-DLC', line: 1 },
    ]);
  });

  it('does not join a phrase across a fence', () => {
    expect(find('Construction\n```\nx\n```\nphase')).toEqual([]);
  });

  it('blanks link targets but keeps the text width', () => {
    const text = '[a](https://x.y/z) <mailto:q> www.example.com';
    expect(maskUrls(text)).toHaveLength(text.length);
    expect(maskUrls(text).trim()).toBe('[a]');
  });
});

describe('the term list (BR2.6; TS-13)', () => {
  it('loads the fixture list', async () => {
    expect(await loadTerms(FIXTURE_TERMS)).toEqual(TERMS);
  });

  it('loads the real list, which keeps the starting terms and has no conductor', async () => {
    const terms = await loadTerms(TERMS_PATH);
    expect(terms).toEqual(
      expect.arrayContaining(['AI-DLC', 'Inception', 'Bolt', 'Bolts', 'Unit of work']),
    );
    expect(terms.map((term) => term.toLowerCase())).not.toContain('conductor');
  });

  it('is fatal on a duplicate, also in another case, naming the term', async () => {
    const error = await loadTerms('tests/fixtures/writing/terms-duplicate.yaml').catch(
      (caught: unknown) => caught,
    );
    expect(error).toBeInstanceOf(WritingError);
    expect((error as WritingError).issues).toEqual([
      {
        severity: 'fatal',
        file: 'tests/fixtures/writing/terms-duplicate.yaml',
        field: 'terms.3',
        message: "duplicate term 'bolt' (already listed as 'Bolt')",
      },
    ]);
  });

  it('is fatal on an empty list, a blank term, an unknown key and bad YAML', () => {
    expect(parseTerms('t.yaml', 'terms: []\n').issues).toEqual([
      { severity: 'fatal', file: 't.yaml', field: 'terms', message: 'must list at least one term' },
    ]);
    expect(parseTerms('t.yaml', "terms: ['  ']\n").issues[0]?.message).toBe(
      'a term must not be empty',
    );
    expect(parseTerms('t.yaml', 'terms: [a]\nextra: 1\n').issues[0]?.field).toBe('(root)');
    const bad = parseTerms('t.yaml', 'terms: [a\nb: c: d\n').issues;
    expect(bad.length).toBeGreaterThan(0);
    expect(bad[0]?.message).toMatch(/^not valid YAML: /);
  });

  it('is fatal when the file cannot be read', async () => {
    await expect(loadTerms('tests/fixtures/writing/no-such-terms.yaml')).rejects.toThrow(
      /no-such-terms\.yaml: cannot read the term list/,
    );
  });
});
