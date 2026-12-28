import { describe, expect, it } from 'vitest';
import { findDrafts } from '../../src/lib/brand/drafts.ts';

describe('findDrafts', () => {
  it('finds drafts at nested object and array paths', () => {
    const value = {
      profile: { shortBio: 'TODO: bio', name: 'Real Name', links: { linkedin: 'TODO: url' } },
      claims: [
        { summary: 'Done.', receiptKeys: ['stages-done'] },
        { summary: 'TODO: summary', receiptKeys: [] },
      ],
      tags: ['TODO: first'],
    };
    expect(findDrafts(value)).toEqual([
      'profile.shortBio',
      'profile.links.linkedin',
      'claims.1.summary',
      'tags.0',
    ]);
  });

  it('ignores strings with TODO: in the middle or in another case', () => {
    expect(
      findDrafts({ a: 'Not a TODO: draft', b: 'todo: lower case', c: ' TODO: spaced' }),
    ).toEqual([]);
  });

  it('returns an empty list when there are no drafts', () => {
    expect(findDrafts({ a: 'x', b: [1, true, null], c: { d: undefined } })).toEqual([]);
  });

  it('uses the given base path and treats a bare draft string as one path', () => {
    expect(findDrafts('TODO: x', 'profile.nowLine')).toEqual(['profile.nowLine']);
    expect(findDrafts(['TODO: x'], 'list')).toEqual(['list.0']);
    expect(findDrafts(42)).toEqual([]);
  });

  it('counts the placeholder date 1900-01 as a draft, but not a real date', () => {
    expect(findDrafts({ start: '1900-01', end: '2024-05' })).toEqual(['start']);
  });
});
