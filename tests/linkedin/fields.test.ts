import { describe, expect, it } from 'vitest';
import type { LoadedBrandData } from '../../src/lib/brand/load.ts';
import {
  buildFields,
  currentEntryIndex,
  normaliseFieldText,
  type ChecklistField,
} from '../../src/lib/linkedin/fields.ts';
import { loadBrand, loadWritingFixture, withData } from './fixtures.ts';

const brand = await loadBrand('full');
const today = await loadBrand('today');
const writing = await loadWritingFixture('full');
const noneFeatured = await loadWritingFixture('none-featured');

function textOf(fields: readonly ChecklistField[], key: string): string | undefined {
  return fields.find((field) => field.fieldKey === key)?.text;
}

describe('buildFields: keys and order (BR1.1)', () => {
  it('gives headline, about, four fields per entry in file order, then featured', () => {
    const keys = buildFields(brand, writing).map((field) => field.fieldKey);
    const entry = (id: string) =>
      ['title', 'company', 'dates', 'description'].map((part) => `experience/${id}/${part}`);
    expect(keys).toEqual([
      'headline',
      'about',
      ...entry('smartly'),
      ...entry('example-oy'),
      ...entry('course-assistant'),
      ...entry('team-project'),
      'featured',
    ]);
  });

  it('follows the entries when they are reordered', () => {
    const reordered = withData(brand, (data) => ({
      ...data,
      experience: [...data.experience].reverse(),
    }));
    const ids = buildFields(reordered, writing)
      .filter((field) => field.fieldKey.endsWith('/title'))
      .map((field) => field.fieldKey);
    expect(ids).toEqual([
      'experience/team-project/title',
      'experience/course-assistant/title',
      'experience/example-oy/title',
      'experience/smartly/title',
    ]);
  });
});

describe('buildFields: texts (BR1.2 to BR1.4)', () => {
  const fields = buildFields(brand, writing);

  it('takes the headline from the identity line and About from the bio and At Smartly', () => {
    expect(textOf(fields, 'headline')).toBe(
      'Software Engineer who takes ownership and builds trust.',
    );
    expect(textOf(fields, 'about')).toBe(
      'First paragraph, with a café – and a rocket 🚀.\n\nSecond paragraph.\n\nOwn practice and lessons.',
    );
  });

  it('takes each experience part from its entry', () => {
    expect(textOf(fields, 'experience/example-oy/title')).toBe('Junior Developer');
    expect(textOf(fields, 'experience/example-oy/company')).toBe('Example Oy');
    expect(textOf(fields, 'experience/example-oy/dates')).toBe('2023-01 – 2024-06');
    expect(textOf(fields, 'experience/example-oy/description')).toBe('Built web features.');
    expect(textOf(fields, 'experience/smartly/dates')).toBe('2025-02 – present');
  });

  it('gives sections and measures only headline, about, title and description', () => {
    const measured = fields.filter((field) => field.length !== undefined).map((f) => f.fieldKey);
    expect(measured).toEqual([
      'headline',
      'about',
      'experience/smartly/title',
      'experience/smartly/description',
      'experience/example-oy/title',
      'experience/example-oy/description',
      'experience/course-assistant/title',
      'experience/course-assistant/description',
      'experience/team-project/title',
      'experience/team-project/description',
    ]);
    expect(fields[0]).toMatchObject({ section: 'Headline', length: 55, limit: 220 });
    expect(fields[1]).toMatchObject({ section: 'About', length: 92, limit: 2600 });
    expect(fields[2]).toMatchObject({
      section: 'Experience: Smartly',
      limitKind: 'experienceTitle',
    });
    expect(fields.at(-1)).toMatchObject({ section: 'Featured' });
    expect(fields.some((field) => field.overLimit !== undefined)).toBe(false);
  });

  it('turns CR LF in a two-paragraph long bio into LF only (BR1.3)', () => {
    const windows = withData(brand, (data) => ({
      ...data,
      profile: { ...data.profile, longBio: '  One.\r\n\r\nTwo.  ', atSmartly: 'Three.\r\n' },
    }));
    expect(textOf(buildFields(windows, writing), 'about')).toBe('One.\n\nTwo.\n\nThree.');
  });
});

describe('buildFields: the current role (BR1.5)', () => {
  it('titles the first ongoing entry with currentRole', () => {
    const changed = withData(brand, (data) => ({
      ...data,
      profile: { ...data.profile, currentRole: 'Senior Software Engineer' },
    }));
    expect(textOf(buildFields(changed, writing), 'experience/smartly/title')).toBe(
      'Senior Software Engineer',
    );
    expect(textOf(buildFields(brand, writing), 'experience/smartly/title')).toBe(
      'Software Engineer',
    );
  });

  it('gives currentRole only to the first of several ongoing entries', () => {
    const two = withData(brand, (data) => {
      const [first, second, ...rest] = data.experience;
      if (first === undefined || second === undefined) {
        throw new Error('the full fixture has four entries');
      }
      const ongoing = { ...second };
      delete ongoing.end;
      return {
        ...data,
        profile: { ...data.profile, currentRole: 'Lead' },
        experience: [first, ongoing, ...rest],
      };
    });
    const fields = buildFields(two, writing);
    expect(textOf(fields, 'experience/smartly/title')).toBe('Lead');
    expect(textOf(fields, 'experience/example-oy/title')).toBe('Junior Developer');
    expect(textOf(fields, 'experience/example-oy/dates')).toBe('2023-01 – present');
  });

  it('uses every role as its title when no entry is ongoing', () => {
    const ended = withData(brand, (data) => ({
      ...data,
      experience: data.experience.map((entry) => ({ ...entry, end: entry.end ?? '2026-12' })),
    }));
    expect(currentEntryIndex(ended.data.experience)).toBeUndefined();
    const fields = buildFields(ended, writing);
    expect(textOf(fields, 'experience/smartly/title')).toBe('Software Engineer');
    expect(textOf(fields, 'experience/smartly/dates')).toBe('2025-02 – 2026-12');
  });
});

describe('buildFields: featured (BR1.6)', () => {
  it('lists the origin, then each featured piece in featured() order', () => {
    expect(textOf(buildFields(brand, writing), 'featured')).toBe(
      'https://example.test\nhttps://example.test/guides/code-review/\nhttps://example.test/guides/agent-graphs/',
    );
  });

  it('is the site line only when no piece is featured', () => {
    expect(textOf(buildFields(brand, noneFeatured), 'featured')).toBe('https://example.test');
  });

  it('shows a draft site as stored and each piece as its path', () => {
    const draftSite = withData(brand, (data) => ({
      ...data,
      profile: { ...data.profile, links: { ...data.profile.links, site: 'TODO: site URL' } },
    }));
    expect(textOf(buildFields(draftSite, writing), 'featured')).toBe(
      'TODO: site URL\n/guides/code-review/\n/guides/agent-graphs/',
    );
    expect(textOf(buildFields(today, noneFeatured), 'featured')).toBe(
      'TODO: site URL once the domain is chosen',
    );
  });
});

describe('buildFields: privacy (BR6.3)', () => {
  it('builds without ever reading the email', () => {
    const profile = { ...brand.data.profile };
    Object.defineProperty(profile, 'email', {
      get() {
        throw new Error('profile.email was read');
      },
    });
    const guarded: LoadedBrandData = {
      data: { ...brand.data, profile },
      get displayEmail(): string {
        throw new Error('displayEmail was read');
      },
      get plainEmail(): string {
        throw new Error('plainEmail was read');
      },
      drafts: [],
    };
    expect(buildFields(guarded, writing)).toHaveLength(19);
  });
});

describe('normaliseFieldText', () => {
  it('turns CR LF into LF and trims', () => {
    expect(normaliseFieldText('  a\r\nb \n')).toBe('a\nb');
  });
});
