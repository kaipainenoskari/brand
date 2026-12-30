import { describe, expect, it } from 'vitest';
import {
  contactView,
  dateRange,
  educationRows,
  experienceRows,
  photoView,
} from '../../../src/lib/site/views/profile.ts';
import { fixtureSite } from '../fixture.ts';

describe('contactView', () => {
  it('draws the email as stored and the links as links', async () => {
    const { brand } = await fixtureSite();
    expect(contactView(brand)).toEqual({
      email: 'test.person(at)example.com',
      links: [
        { label: 'GitHub', href: 'https://github.com/test-person' },
        { label: 'LinkedIn', href: 'https://www.linkedin.com/in/test-person' },
      ],
    });
  });

  it('draws a draft link as text', async () => {
    const { brand } = await fixtureSite();
    const links = { ...brand.data.profile.links, linkedin: 'TODO: add the profile' };
    const draft = { ...brand, data: { ...brand.data, profile: { ...brand.data.profile, links } } };
    expect(contactView(draft).links[1]).toEqual({ label: 'LinkedIn', href: null });
    expect(JSON.stringify(contactView(draft))).not.toContain('@');
  });
});

describe('dated rows', () => {
  it('gives "now" for an entry that has not ended', async () => {
    const { brand } = await fixtureSite();
    const rows = experienceRows(brand.data);
    expect(rows.map((row) => [row.title, row.subtitle, row.dates, row.end])).toEqual([
      ['Engineer', 'Example Oy', '2024-01 \u2013 now', null],
      ['Assistant', 'Earlier Oy', '2022-05 \u2013 2023-12', '2023-12'],
    ]);
  });

  it('gives education rows with no summary', async () => {
    const { brand } = await fixtureSite();
    expect(educationRows(brand.data)).toEqual([
      {
        id: 'msc',
        title: 'MSc',
        subtitle: 'Example University',
        summary: null,
        dates: '2022-09 \u2013 2024-06',
        start: '2022-09',
        end: '2024-06',
      },
    ]);
    const withMinor = brand.data.education.map((entry) => ({ ...entry, minor: 'Statistics' }));
    expect(educationRows({ ...brand.data, education: withMinor })[0]?.summary).toBe(
      'Minor: Statistics',
    );
    expect(dateRange('2020-01', undefined)).toBe('2020-01 \u2013 now');
  });
});

describe('photoView', () => {
  it('gives the photo, or null when there is none', async () => {
    const { brand } = await fixtureSite();
    expect(photoView(brand.data)).toEqual({ src: 'src/assets/photo.webp', alt: 'A test person' });
    const profile = { ...brand.data.profile };
    delete profile.photo;
    expect(photoView({ ...brand.data, profile })).toBeNull();
  });
});
