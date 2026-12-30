import { describe, expect, it } from 'vitest';
import { stringify } from 'yaml';
import { loadResearch, parseResearch, textParts } from '../../src/lib/site/research.ts';

const VALID = {
  heading: 'Heading',
  intro: 'Intro.',
  topics: [{ title: 'One.', text: ['See [this](https://example.com/a) and more.'] }],
  questions: { heading: 'Questions', lead: 'Lead.', items: [{ question: 'Why?' }] },
  learning: {
    heading: 'Learning',
    items: [{ name: 'Tool', href: 'https://example.com/', about: 'About it.' }],
  },
};
const parse = (value: unknown) => parseResearch(stringify(value), 'research.yaml');

describe('research.yaml', () => {
  it('is valid as it stands, and never says Oskari tried something', async () => {
    const research = await loadResearch();
    expect(research.topics.length).toBeGreaterThan(0);
    // Oskari's own rule for this page: principles, not "I've tried".
    expect(JSON.stringify(research)).not.toMatch(/\btried\b/i);
  });

  it('accepts the shape and trims nothing away', () => {
    expect(parse(VALID)).toEqual(VALID);
  });

  it.each([
    ['an empty line', { ...VALID, heading: ' ' }, 'heading'],
    ['two lines', { ...VALID, intro: 'a\nb' }, 'intro'],
    [
      'a link that is not https',
      { ...VALID, topics: [{ title: 'T', text: ['[a](http://b.c)'] }] },
      'topics.0.text.0',
    ],
    [
      'a link with nowhere to go',
      { ...VALID, topics: [{ title: 'T', text: ['[a]()'] }] },
      'topics.0.text.0',
    ],
    ['an unknown key', { ...VALID, extra: 1 }, '(root)'],
    ['no topics', { ...VALID, topics: [] }, 'topics'],
  ])('fails on %s, naming the field', (_name, value, field) => {
    expect(() => parse(value)).toThrow(field);
  });

  it('fails on broken YAML and on a missing file', async () => {
    expect(() => parseResearch('a: [')).toThrow('not valid YAML');
    await expect(loadResearch('src/data/none.yaml')).rejects.toThrow('cannot read the file');
  });
});

describe('textParts', () => {
  it('cuts a sentence into text and links, in order', () => {
    expect(textParts('See [this](https://a.b) and [that](https://c.d).')).toEqual([
      { text: 'See ' },
      { text: 'this', href: 'https://a.b' },
      { text: ' and ' },
      { text: 'that', href: 'https://c.d' },
      { text: '.' },
    ]);
    expect(textParts('Plain.')).toEqual([{ text: 'Plain.' }]);
    expect(textParts('[all](https://a.b)')).toEqual([{ text: 'all', href: 'https://a.b' }]);
  });
});
