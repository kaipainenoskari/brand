import { describe, expect, it } from 'vitest';
import { compare } from '../../src/lib/linkedin/changes.ts';
import { buildFields, type ChecklistField } from '../../src/lib/linkedin/fields.ts';
import type { Snapshot } from '../../src/lib/linkedin/snapshot.ts';
import { loadBrand, loadWritingFixture, withData } from './fixtures.ts';

const brand = await loadBrand('full');
const writing = await loadWritingFixture('full');
const fields = buildFields(brand, writing);

function snapshotOf(from: readonly ChecklistField[], extra: Record<string, string> = {}): Snapshot {
  const texts = new Map(from.map((field) => [field.fieldKey, field.text]));
  for (const [key, text] of Object.entries(extra)) {
    texts.set(key, text);
  }
  return { kind: 'valid', markedAt: '2027-01-15', fields: texts };
}

describe('compare: no snapshot (BR3.2)', () => {
  it('marks every field new and lists one new line per section', () => {
    const { marks, changes } = compare(fields, { kind: 'absent' });
    expect([...marks.values()].every((mark) => mark === 'new')).toBe(true);
    expect(marks.size).toBe(fields.length);
    expect(changes).toEqual([
      { section: 'Headline', kind: 'new' },
      { section: 'About', kind: 'new' },
      { section: 'Experience: Smartly', kind: 'new' },
      { section: 'Experience: Example Oy', kind: 'new' },
      { section: 'Experience: Example University', kind: 'new' },
      { section: 'Experience: Team Project 3', kind: 'new' },
      { section: 'Featured', kind: 'new' },
    ]);
  });
});

describe('compare: against a snapshot (BR4.1 to BR4.4)', () => {
  it('lists nothing for an equal snapshot (BR4.4)', () => {
    const { marks, changes } = compare(fields, snapshotOf(fields));
    expect(changes).toEqual([]);
    expect([...marks.values()].every((mark) => mark === 'same')).toBe(true);
  });

  it('names only the title after currentRole changes (BR1.5, FR1.2, FR8.3)', () => {
    const changed = withData(brand, (data) => ({
      ...data,
      profile: { ...data.profile, currentRole: 'Senior Software Engineer' },
    }));
    const { changes } = compare(buildFields(changed, writing), snapshotOf(fields));
    expect(changes).toEqual([
      { section: 'Experience: Smartly', kind: 'changed', parts: ['title'] },
    ]);
  });

  it('names title and description when one entry changes both (BR4.2)', () => {
    const changed = withData(brand, (data) => ({
      ...data,
      experience: data.experience.map((entry) =>
        entry.id === 'example-oy' ? { ...entry, role: 'Developer', summary: 'Built more.' } : entry,
      ),
    }));
    const { changes } = compare(buildFields(changed, writing), snapshotOf(fields));
    expect(changes).toEqual([
      { section: 'Experience: Example Oy', kind: 'changed', parts: ['title', 'description'] },
    ]);
  });

  it('puts a headline change before any experience line (BR4.2)', () => {
    const changed = withData(brand, (data) => ({
      ...data,
      profile: { ...data.profile, identityLine: 'Software Engineer.' },
      experience: data.experience.map((entry) =>
        entry.id === 'team-project' ? { ...entry, summary: 'Ran sprints.' } : entry,
      ),
    }));
    const { changes } = compare(buildFields(changed, writing), snapshotOf(fields));
    expect(changes.map((change) => change.section)).toEqual([
      'Headline',
      'Experience: Team Project 3',
    ]);
    expect(changes[0]).toEqual({ section: 'Headline', kind: 'changed' });
  });

  it('marks a one-character edit changed, the same text same and a missing key new', () => {
    const before = snapshotOf(fields);
    const texts = new Map(before.fields);
    texts.set('headline', `${texts.get('headline') ?? ''}!`);
    texts.delete('experience/smartly/dates');
    const { marks, changes } = compare(fields, { ...before, fields: texts });
    expect(marks.get('headline')).toBe('changed');
    expect(marks.get('about')).toBe('same');
    expect(marks.get('experience/smartly/dates')).toBe('new');
    expect(changes).toContainEqual({
      section: 'Experience: Smartly',
      kind: 'changed',
      parts: ['dates'],
    });
  });

  it('does not fold case or whitespace', () => {
    const before = snapshotOf(fields);
    const texts = new Map(before.fields);
    texts.set('about', (texts.get('about') ?? '').toUpperCase());
    texts.set('headline', `${texts.get('headline') ?? ''} `);
    const { marks } = compare(fields, { ...before, fields: texts });
    expect(marks.get('about')).toBe('changed');
    expect(marks.get('headline')).toBe('changed');
  });
});

describe('compare: removed entries (BR4.3)', () => {
  it('lists an entry the brand data no longer has once, before Featured', () => {
    const snapshot = snapshotOf(fields, {
      'experience/bonwal-oy/company': 'Bonwal Oy',
      'experience/bonwal-oy/dates': '2020-01 – 2020-12',
      'experience/bonwal-oy/description': 'Old work.',
      'experience/bonwal-oy/title': 'Developer',
    });
    const changed = withData(brand, (data) => ({
      ...data,
      profile: { ...data.profile, links: { ...data.profile.links, site: 'https://example.test/' } },
      experience: data.experience.map((entry) =>
        entry.id === 'team-project' ? { ...entry, summary: 'Ran sprints.' } : entry,
      ),
    }));
    const changes = compare(buildFields(changed, writing), snapshot).changes;
    expect(changes).toEqual([
      { section: 'Experience: Team Project 3', kind: 'changed', parts: ['description'] },
      { section: 'Bonwal Oy', kind: 'removed' },
    ]);
    const withFeatured = compare(
      buildFields(
        withData(brand, (data) => ({
          ...data,
          profile: {
            ...data.profile,
            links: { ...data.profile.links, site: 'https://other.test' },
          },
        })),
        writing,
      ),
      snapshot,
    ).changes;
    expect(withFeatured).toEqual([
      { section: 'Bonwal Oy', kind: 'removed' },
      { section: 'Featured', kind: 'changed' },
    ]);
  });

  it('names a removed entry by its id when the company key is missing', () => {
    const snapshot = snapshotOf(fields, { 'experience/old-job/title': 'Developer' });
    expect(compare(fields, snapshot).changes).toEqual([{ section: 'old-job', kind: 'removed' }]);
  });

  it('shows a renamed id as one removed entry and one new one', () => {
    const renamed = withData(brand, (data) => ({
      ...data,
      experience: data.experience.map((entry) =>
        entry.id === 'smartly' ? { ...entry, id: 'smartly-oy' } : entry,
      ),
    }));
    expect(compare(buildFields(renamed, writing), snapshotOf(fields)).changes).toEqual([
      { section: 'Experience: Smartly', kind: 'new' },
      { section: 'Smartly', kind: 'removed' },
    ]);
  });
});
