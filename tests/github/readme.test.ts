import { describe, expect, it } from 'vitest';
import { renderReadme } from '../../src/lib/github/readme.ts';
import {
  golden,
  loadBrand,
  loadWritingFixture,
  withProfile,
  withoutLoopGuide,
} from './fixtures.ts';

async function full() {
  return { brand: await loadBrand('full'), writing: await loadWritingFixture('full') };
}

/** The lines of one h2 block, without its heading and blank lines. */
function block(readme: string, heading: string): string[] {
  const start = readme.indexOf(`## ${heading}\n`);
  const rest = readme.slice(start + heading.length + 4);
  const end = rest.indexOf('\n## ');
  return (end === -1 ? rest : rest.slice(0, end)).split('\n').filter((line) => line !== '');
}

describe('renderReadme: golden files (BR1.2, BR1.9)', () => {
  it('renders the full fixture exactly as README-full.md', async () => {
    const { brand, writing } = await full();
    expect(renderReadme(brand, writing)).toBe(golden('README-full.md'));
  });

  it("renders today's drafts exactly as README-today.md, with no link", async () => {
    const readme = renderReadme(await loadBrand('today'), await loadWritingFixture('today'));
    expect(readme).toBe(golden('README-today.md'));
    expect(readme).not.toContain('](');
  });
});

describe('renderReadme: content rules', () => {
  it('gives the same bytes on two renders (BR1.1)', async () => {
    const { brand, writing } = await full();
    expect(renderReadme(brand, writing)).toBe(renderReadme(brand, writing));
  });

  it('changes only the first Now paragraph when currentRole changes (BR1.5, FR1.2)', async () => {
    const { brand, writing } = await full();
    const before = renderReadme(brand, writing).split('\n');
    const after = renderReadme(
      withProfile(brand, { currentRole: 'Lead at New Oy' }),
      writing,
    ).split('\n');
    const changed = before.flatMap((line, index) => (line === after[index] ? [] : [index]));
    expect(changed).toHaveLength(1);
    expect(after[changed[0] ?? -1]).toBe('Lead at New Oy');
    expect(block(after.join('\n'), 'Now')[0]).toBe('Lead at New Oy');
  });

  it('changes only the second Now paragraph when nowLine changes (BR1.5)', async () => {
    const { brand, writing } = await full();
    const before = renderReadme(brand, writing).split('\n');
    const after = renderReadme(withProfile(brand, { nowLine: 'Writing guides.' }), writing).split(
      '\n',
    );
    const changed = before.flatMap((line, index) => (line === after[index] ? [] : [index]));
    expect(changed).toHaveLength(1);
    expect(block(after.join('\n'), 'Now')[1]).toBe('Writing guides.');
  });

  it('holds no digit in the visible proof text (BR1.4)', async () => {
    const { brand, writing } = await full();
    const proof = block(renderReadme(brand, writing), 'The proof');
    expect(proof).toHaveLength(4);
    for (const line of proof) {
      expect(line.replace(/\]\([^)]*\)/g, ']')).not.toMatch(/\d/);
    }
  });

  it('writes the email only in the (at) form, never a link (BR1.7)', async () => {
    const { brand, writing } = await full();
    const readme = renderReadme(brand, writing);
    expect(readme).not.toContain(brand.plainEmail);
    expect(readme).not.toContain(['mailto', ':'].join(''));
    expect(block(readme, 'Contact').join('\n')).not.toContain('@');
    expect(block(readme, 'Contact')[0]?.startsWith('someone(at)example.test · ')).toBe(true);
  });

  it('holds no image or HTML (NFR6.14)', async () => {
    const { brand, writing } = await full();
    const sneaky = withProfile(brand, { identityLine: '![x](y) <img src=x> <iframe>' });
    for (const readme of [renderReadme(brand, writing), renderReadme(sneaky, writing)]) {
      // A backslash-escaped character is literal text, so it is dropped before the search.
      const live = readme.replace(/\\./g, '');
      for (const marker of ['![', '<img', '<picture', '<iframe']) {
        expect(live).not.toContain(marker);
      }
    }
  });

  it('has no CR, no BOM, no trailing spaces and exactly one final LF (BR1.11)', async () => {
    const { brand, writing } = await full();
    const readme = renderReadme(brand, writing);
    expect(readme).not.toContain('\r');
    expect(readme.charCodeAt(0)).not.toBe(0xfeff);
    expect(readme.split('\n').some((line) => / $/.test(line))).toBe(false);
    expect(readme.endsWith('\n')).toBe(true);
    expect(readme.endsWith('\n\n')).toBe(false);
  });

  it('starts the method lines with the shared method titles (BR1.12)', async () => {
    const { brand, writing } = await full();
    const method = block(renderReadme(brand, writing), 'The method');
    expect(method[0]?.startsWith('- **Agent graph**: ')).toBe(true);
    expect(method[1]?.startsWith('- **Loop**: ')).toBe(true);
  });

  it('leaves out a missing method guide (BR1.3)', async () => {
    const { brand, writing } = await full();
    const method = block(renderReadme(brand, withoutLoopGuide(writing)), 'The method');
    expect(method).toEqual([
      '- **Agent graph**: [Agent graphs](https://example.test/guides/agent-graphs/) · How an orchestrator directs specialist helpers that share saved context.',
    ]);
  });

  it('says "No guides or notes yet." when there are none (BR1.6)', async () => {
    const readme = renderReadme(await loadBrand('full'), await loadWritingFixture('empty'));
    expect(block(readme, 'Latest guides and notes')).toEqual(['No guides or notes yet.']);
    expect(readme).toContain('## The method\n\n## The proof');
  });

  it('draws a LinkedIn draft as plain LinkedIn (BR1.9)', async () => {
    const { brand, writing } = await full();
    const draft = withProfile(brand, {
      links: { ...brand.data.profile.links, linkedin: 'TODO: LinkedIn' },
    });
    expect(block(renderReadme(draft, writing), 'Contact')).toEqual([
      'someone(at)example.test · LinkedIn · [Site](https://example.test/)',
    ]);
  });

  it('never gives a // path from a site with a trailing slash (BR1.8)', async () => {
    const { brand, writing } = await full();
    expect(brand.data.profile.links.site.endsWith('/')).toBe(true);
    const targets = [...renderReadme(brand, writing).matchAll(/\]\(https:\/\/([^)]*)\)/g)].map(
      (match) => match[1] ?? '',
    );
    expect(targets.length).toBeGreaterThan(5);
    expect(targets.some((target) => target.includes('//'))).toBe(false);
  });

  it('escapes Markdown in values and keeps the line count (BR1.10)', async () => {
    const { brand, writing } = await full();
    const plain = renderReadme(brand, writing);
    const tricky = renderReadme(
      withProfile(brand, { identityLine: '# Hi *there* [x](y) https://x.test\nnext' }),
      writing,
    );
    expect(tricky.split('\n')).toHaveLength(plain.split('\n').length);
    expect(tricky).toContain('\\# Hi \\*there\\* \\[x\\](y) https\\://x.test next');
  });
});
