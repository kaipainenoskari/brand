import { beforeAll, describe, expect, it } from 'vitest';
import type { LoadedBrandData } from '../../src/lib/brand/load.ts';
import { render } from '../../src/lib/github/render.ts';
import { readReadme } from '../../src/lib/launch/text.ts';
import type { LoadedWriting } from '../../src/lib/writing/load.ts';
import { loadBrand, loadWritingFixture, withProfile } from '../github/fixtures.ts';

// The README reader against U7's real render (NFR13.10, BR2.1).

let brand: LoadedBrandData;
let writing: LoadedWriting;

beforeAll(async () => {
  brand = await loadBrand('full');
  writing = await loadWritingFixture('full');
});

function withFirstClaim(link: { text: string; href: string }): LoadedBrandData {
  const [first, ...rest] = brand.data.claims;
  if (first === undefined) {
    throw new Error('the fixture has no claim');
  }
  const claim = { ...first, label: 'Own_[it] *all*', statement: 'See [this](that) & more', link };
  return { ...brand, data: { ...brand.data, claims: [claim, ...rest] } };
}

describe('readReadme', () => {
  it('reads back values that hold Markdown characters', () => {
    const changed = withProfile(brand, {
      identityLine: '1. Builds A&B, snake_case and [brackets] with `care`',
      currentRole: '# Engineer & <maker> | www.example.test',
    });
    const facts = readReadme(render(changed, writing).readme);
    expect(facts.identity).toBe('1. Builds A&B, snake_case and [brackets] with `care`');
    expect(facts.now).toBe('# Engineer & <maker> | www.example.test');
  });

  it('decodes no entities', () => {
    const changed = withProfile(brand, { identityLine: 'A&amp;B' });
    expect(readReadme(render(changed, writing).readme).identity).toBe('A&amp;B');
  });

  it('reads each claim with the link that ends its line', () => {
    const changed = withFirstClaim({ text: 'See [the] record', href: '/work#timeline' });
    expect(readReadme(render(changed, writing).readme).claims).toEqual([
      {
        label: 'Own_[it] *all*',
        link: { text: 'See [the] record', href: 'https://example.test/work#timeline' },
      },
      {
        label: 'Trust',
        link: { text: 'See the record', href: 'https://example.test/work#findings' },
      },
      {
        label: 'Applied AI',
        link: { text: 'See the notes', href: 'https://example.test/guides#notes' },
      },
      {
        label: 'Scaling to team',
        link: { text: "See 'At Smartly'", href: 'https://example.test/about#at-smartly' },
      },
    ]);
  });

  it('reads the Contact links, one with brackets in its address', () => {
    const changed = withProfile(brand, {
      links: { ...brand.data.profile.links, linkedin: 'https://www.linkedin.com/in/a_(b)' },
    });
    expect(readReadme(render(changed, writing).readme).contact).toEqual([
      { text: 'LinkedIn', href: 'https://www.linkedin.com/in/a_%28b%29' },
      { text: 'Site', href: 'https://example.test/' },
    ]);
  });

  it('gives a claim shown as plain text no link', () => {
    const draft = withProfile(brand, {
      links: { ...brand.data.profile.links, site: 'TODO: site' },
    });
    const facts = readReadme(render(draft, writing).readme);
    expect(facts.claims).toHaveLength(4);
    expect(facts.claims.every((claim) => claim.link === null)).toBe(true);
    expect(facts.contact.map((link) => link.text)).toEqual(['LinkedIn']);
  });

  it('does not take a link in the middle of a line for the claim link', () => {
    const text = '## The proof\n\n- **Trust**: see [a](https://example.test/) for more\n';
    expect(readReadme(text).claims).toEqual([{ label: 'Trust', link: null }]);
  });

  it('reads CRLF like LF', () => {
    const text = render(brand, writing).readme;
    expect(readReadme(text.replace(/\n/g, '\r\n'))).toEqual(readReadme(text));
  });

  it('gives nothing for a part that is not there', () => {
    expect(readReadme('')).toEqual({ identity: null, now: null, claims: [], contact: [] });
    const facts = readReadme('# Name\n\n## Now\n\n## Contact\n');
    expect(facts.identity).toBeNull();
    expect(facts.now).toBeNull();
  });
});
