import { describe, expect, it } from 'vitest';
import type { LoadedBrandData } from '../../src/lib/brand/load.ts';
import { compare } from '../../src/lib/linkedin/changes.ts';
import { buildFields } from '../../src/lib/linkedin/fields.ts';
import { fence, renderChecklist } from '../../src/lib/linkedin/markdown.ts';
import type { SnapshotState } from '../../src/lib/linkedin/snapshot.ts';
import type { LoadedWriting } from '../../src/lib/writing/load.ts';
import { featured } from '../../src/lib/writing/order.ts';
import { golden, loadBrand, loadWritingFixture, withData } from './fixtures.ts';

const full = await loadBrand('full');
const today = await loadBrand('today');
const writing = await loadWritingFixture('full');
const noneFeatured = await loadWritingFixture('none-featured');

function checklist(
  brand: LoadedBrandData,
  pieces: LoadedWriting,
  snapshot: SnapshotState = { kind: 'absent' },
): string {
  const fields = buildFields(brand, pieces);
  const { marks, changes } = compare(fields, snapshot);
  return renderChecklist({
    fields,
    marks,
    changes,
    markedAt: snapshot.kind === 'valid' ? snapshot.markedAt : undefined,
    featuredLabels: featured([...pieces.guides, ...pieces.notes]).map((piece) => piece.title),
  });
}

function snapshotOf(brand: LoadedBrandData, pieces: LoadedWriting): SnapshotState {
  const texts = new Map(buildFields(brand, pieces).map((field) => [field.fieldKey, field.text]));
  return { kind: 'valid', markedAt: '2027-01-15', fields: texts };
}

describe('renderChecklist: golden files (BR7.2, BR7.4)', () => {
  it('writes the full fixture exactly as linkedin-full.md', () => {
    expect(checklist(full, writing)).toBe(golden('linkedin-full.md'));
  });

  it('writes today brand data exactly as linkedin-today.md', () => {
    expect(checklist(today, noneFeatured)).toBe(golden('linkedin-today.md'));
  });
});

describe('fence (BR7.4)', () => {
  it('uses three backticks for plain text', () => {
    expect(fence('plain')).toBe('```\nplain\n```');
  });

  it('uses one more backtick than the longest run in the text', () => {
    expect(fence('a ```` b')).toBe('`````\na ```` b\n`````');
    expect(fence('one ` tick')).toBe('```\none ` tick\n```');
  });

  it('gives About with a line of three backticks a four-backtick fence, text unchanged', () => {
    const ticks = withData(full, (data) => ({
      ...data,
      profile: { ...data.profile, longBio: 'Before.\n```\nAfter.' },
    }));
    expect(checklist(ticks, writing)).toContain(
      '````\nBefore.\n```\nAfter.\n\nOwn practice and lessons.\n````',
    );
  });
});

describe('renderChecklist: escaping (BR7.4, BR4.3)', () => {
  const acme = withData(full, (data) => ({
    ...data,
    experience: data.experience.map((entry) =>
      entry.id === 'example-oy' ? { ...entry, organisation: 'Acme [x]*\nCo' } : entry,
    ),
  }));
  const text = checklist(acme, writing);

  it('writes the organisation as one escaped line in its heading and changes line', () => {
    expect(text).toContain(
      '### [ ] Experience: Acme \\[x\\]\\* Co   description 19 / 2,000 · title 16 / 100 - new\n',
    );
    expect(text).toContain('- Experience: Acme \\[x\\]\\* Co: new\n');
  });

  it('keeps the raw organisation inside the company fence', () => {
    expect(text).toContain('Company:\n\n```\nAcme [x]*\nCo\n```');
  });

  it('writes a removed company from the snapshot as one escaped line', () => {
    const snapshot = snapshotOf(full, writing);
    if (snapshot.kind !== 'valid') {
      throw new Error('valid snapshot expected');
    }
    const fields = new Map(snapshot.fields);
    fields.set('experience/old-job/company', 'Acme [x]*\nCo');
    const removed = checklist(full, writing, { ...snapshot, fields });
    expect(removed).toContain(
      '## What changed since the last publish\n\n- Experience: Acme \\[x\\]\\* Co: removed - delete it on LinkedIn by hand\n\n## Fields',
    );
  });

  it('escapes a Featured label', () => {
    const titled: LoadedWriting = {
      ...writing,
      notes: writing.notes.map((note) =>
        note.featured ? { ...note, title: 'Review *with* <AI>' } : note,
      ),
    };
    expect(checklist(full, titled)).toContain('2. Review \\*with\\* \\<AI\\>\n');
  });
});

describe('renderChecklist: marks (BR4.5)', () => {
  it('marks only the changed sections, with the word the changes list uses', () => {
    const changed = withData(full, (data) => ({
      ...data,
      profile: { ...data.profile, identityLine: 'Software Engineer.' },
    }));
    const text = checklist(changed, writing, snapshotOf(full, writing));
    expect(text).toContain('- Headline: changed\n');
    expect(text).toContain('### [ ] Headline   18 / 220 - changed\n');
    expect(text).toContain('### [ ] About   92 / 2,600\n');
    expect(text).toContain('### [ ] Featured\n');
    expect(text.match(/^### .* - (?:new|changed)$/gm)).toEqual([
      '### [ ] Headline   18 / 220 - changed',
    ]);
    expect(text).toContain('Last marked published: 2027-01-15\n');
  });

  it('says Nothing changed when the snapshot equals the render (BR4.4)', () => {
    const text = checklist(full, writing, snapshotOf(full, writing));
    expect(text).toContain(
      '## What changed since the last publish\n\nNothing changed\n\n## Fields',
    );
    expect(text).not.toMatch(/ - (?:new|changed)$/m);
  });

  it('shows an over-limit figure in the heading (BR2.4)', () => {
    const long = withData(full, (data) => ({
      ...data,
      profile: { ...data.profile, identityLine: 'a'.repeat(230) },
    }));
    const text = checklist(long, writing);
    expect(text).toContain('### [ ] Headline   230 / 220 OVER LIMIT by 10 - new\n');
    expect(text).toContain(`\`\`\`\n${'a'.repeat(230)}\n\`\`\``);
  });
});

describe('renderChecklist: the By hand block (BR6.2, NFR6.16)', () => {
  it('ends with exactly the four lines', () => {
    expect(
      checklist(full, writing).endsWith(
        [
          '## By hand',
          '',
          '- [ ] Photo',
          '- [ ] Banner',
          '- [ ] GitHub pinned repositories',
          "- [ ] Contact info: email in LinkedIn's own field, never in About",
          '',
        ].join('\n'),
      ),
    ).toBe(true);
  });
});
