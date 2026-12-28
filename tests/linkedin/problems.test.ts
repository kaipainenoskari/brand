import { describe, expect, it } from 'vitest';
import type { LoadedBrandData } from '../../src/lib/brand/load.ts';
import { buildFields } from '../../src/lib/linkedin/fields.ts';
import { findProblems } from '../../src/lib/linkedin/problems.ts';
import type { LoadedWriting } from '../../src/lib/writing/load.ts';
import { loadBrand, loadWritingFixture, withData } from './fixtures.ts';

const full = await loadBrand('full');
const today = await loadBrand('today');
const writing = await loadWritingFixture('full');
const noneFeatured = await loadWritingFixture('none-featured');

function problemsOf(brand: LoadedBrandData, pieces: LoadedWriting = writing) {
  return findProblems(brand, pieces, buildFields(brand, pieces));
}

describe('findProblems: today brand data (BR6.1)', () => {
  it('gives the 19 problems of the functional spec, in order', () => {
    const messages = problemsOf(today, noneFeatured).map((problem) => problem.message);
    const draft = (path: string) => `brand data ${path} is a draft`;
    expect(messages).toEqual([
      draft('profile.identityLine'),
      draft('profile.currentRole'),
      draft('profile.longBio'),
      draft('profile.atSmartly'),
      draft('profile.links.site'),
      draft('experience.0.role'),
      draft('experience.0.start'),
      draft('experience.0.summary'),
      draft('experience.1.role'),
      draft('experience.1.start'),
      draft('experience.1.end'),
      draft('experience.1.summary'),
      draft('experience.2.start'),
      draft('experience.2.end'),
      draft('experience.2.summary'),
      draft('experience.3.start'),
      draft('experience.3.end'),
      draft('experience.3.summary'),
      'experience Smartly: title "TODO: current role" (profile.currentRole) differs from its role "TODO: role title" on the About page',
    ]);
  });

  it('starts with the identity line and ends with the role mismatch', () => {
    const problems = problemsOf(today, noneFeatured);
    expect(problems[0]).toMatchObject({ kind: 'brand-draft', where: 'profile.identityLine' });
    expect(problems.at(-1)).toMatchObject({
      kind: 'role-mismatch',
      where: 'experience/smartly/title',
    });
  });
});

describe('findProblems: each kind on its own', () => {
  it('finds nothing in the full fixture', () => {
    expect(problemsOf(full)).toEqual([]);
  });

  it('ignores a draft the checklist does not use', () => {
    const nowDraft = withData(full, (data) => ({
      ...data,
      profile: { ...data.profile, nowLine: 'TODO: now line', shortBio: 'TODO: bio' },
    }));
    expect(nowDraft.drafts).toEqual(['profile.nowLine', 'profile.shortBio']);
    expect(problemsOf(nowDraft)).toEqual([]);
  });

  it('flags a site address with a path', async () => {
    const problems = problemsOf(await loadBrand('site-path'));
    expect(problems).toEqual([
      {
        kind: 'site-address',
        where: 'profile.links.site',
        message:
          "brand data profile.links.site must be the site's address only, like https://example.test (found https://example.test/blog)",
      },
    ]);
  });

  it('flags a featured piece that is a draft, by its cwd-relative file', async () => {
    const draftPiece = await loadWritingFixture('featured-draft');
    const file = 'tests/fixtures/linkedin/writing/featured-draft/src/content/guides/loops.md';
    expect(problemsOf(full, draftPiece)).toEqual([
      { kind: 'piece-draft', where: file, message: `${file} is marked featured but is a draft` },
    ]);
  });

  it('flags a 230-code-point headline once (BR2.4)', () => {
    const long = withData(full, (data) => ({
      ...data,
      profile: { ...data.profile, identityLine: 'é'.repeat(230) },
    }));
    expect(problemsOf(long)).toEqual([
      {
        kind: 'over-limit',
        where: 'headline',
        message: "Headline is over LinkedIn's limit: 230 / 220 (OVER LIMIT by 10)",
      },
    ]);
  });

  it('names the section and part of an over-limit experience field', () => {
    const long = withData(full, (data) => ({
      ...data,
      experience: data.experience.map((entry) =>
        entry.id === 'example-oy'
          ? { ...entry, summary: 'x'.repeat(3100), organisation: 'Acme\nOy' }
          : entry,
      ),
    }));
    expect(problemsOf(long).map((problem) => problem.message)).toEqual([
      "Experience: Acme Oy description is over LinkedIn's limit: 3,100 / 2,000 (OVER LIMIT by 1,100)",
    ]);
  });

  it('flags a role that differs from currentRole, and not two equal ones (BR1.5)', () => {
    const developer = withData(full, (data) => ({
      ...data,
      experience: data.experience.map((entry) =>
        entry.id === 'smartly' ? { ...entry, role: 'Developer' } : entry,
      ),
    }));
    expect(problemsOf(developer)).toEqual([
      {
        kind: 'role-mismatch',
        where: 'experience/smartly/title',
        message:
          'experience Smartly: title "Software Engineer" (profile.currentRole) differs from its role "Developer" on the About page',
      },
    ]);
    expect(full.data.profile.currentRole).toBe('Software Engineer');
    expect(problemsOf(full).filter((problem) => problem.kind === 'role-mismatch')).toEqual([]);
  });

  it('flags a current role with no ongoing entry', () => {
    const ended = withData(full, (data) => ({
      ...data,
      experience: data.experience.map((entry) => ({ ...entry, end: entry.end ?? '2026-12' })),
    }));
    expect(problemsOf(ended)).toEqual([
      {
        kind: 'role-mismatch',
        where: 'profile.currentRole',
        message:
          'profile.currentRole has no current position: every experience entry has an end date',
      },
    ]);
  });

  it('keeps the BR6.1 order across kinds', () => {
    const mixed = withData(full, (data) => ({
      ...data,
      profile: {
        ...data.profile,
        identityLine: 'h'.repeat(221),
        atSmartly: 'TODO: at Smartly',
        links: { ...data.profile.links, site: 'https://example.test/x' },
      },
      experience: data.experience.map((entry) =>
        entry.id === 'smartly' ? { ...entry, role: 'Developer' } : entry,
      ),
    }));
    expect(problemsOf(mixed).map((problem) => problem.kind)).toEqual([
      'brand-draft',
      'site-address',
      'over-limit',
      'role-mismatch',
    ]);
  });
});
