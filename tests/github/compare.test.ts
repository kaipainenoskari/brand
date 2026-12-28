import { describe, expect, it } from 'vitest';
import type { StoredFields } from '../../src/lib/github/client.ts';
import {
  planFields,
  planPublish,
  planReadme,
  storedMismatches,
} from '../../src/lib/github/compare.ts';

const TEXT = '# Hi · there — now\n';
const bytes = (text: string) => new TextEncoder().encode(text);
const SHA = 'a'.repeat(40);
const FIELDS = { name: 'Example Person', bio: 'A bio.', website: 'https://example.test/' };

describe('planReadme (BR5.1, NFR11.10)', () => {
  it('gives same for equal bytes', () => {
    expect(planReadme(TEXT, { sha: SHA, bytes: bytes(TEXT) })).toBe('same');
  });

  it('gives create for no remote file', () => {
    expect(planReadme(TEXT, undefined)).toBe('create');
  });

  it('gives update when one character differs', () => {
    expect(planReadme(TEXT, { sha: SHA, bytes: bytes(TEXT.replace('Hi', 'Ho')) })).toBe('update');
  });

  it('gives update for a trailing CR LF', () => {
    expect(planReadme(TEXT, { sha: SHA, bytes: bytes(TEXT.replace(/\n$/, '\r\n')) })).toBe(
      'update',
    );
  });

  it('gives update when the content is unknown', () => {
    expect(planReadme(TEXT, { sha: SHA, bytes: undefined })).toBe('update');
  });
});

describe('planFields and storedMismatches (BR5.3, BR2.3)', () => {
  it('gives only the differing bio', () => {
    expect(planFields(FIELDS, { ...FIELDS, bio: 'Old bio.' })).toEqual(['bio']);
  });

  it('reads null as empty text', () => {
    const remote: StoredFields = { name: 'Example Person', bio: null, website: null };
    expect(planFields({ ...FIELDS, bio: '', website: '' }, remote)).toEqual([]);
    expect(planFields(FIELDS, remote)).toEqual(['bio', 'website']);
  });

  it('keeps the order name, bio, website', () => {
    expect(planFields(FIELDS, { name: 'x', bio: 'y', website: 'z' })).toEqual([
      'name',
      'bio',
      'website',
    ]);
  });

  it('finds a bio GitHub trimmed', () => {
    expect(storedMismatches({ bio: 'A bio. ' }, { ...FIELDS, bio: 'A bio.' })).toEqual(['bio']);
    expect(storedMismatches({ bio: 'A bio.' }, FIELDS)).toEqual([]);
  });

  it('checks only the fields that were sent', () => {
    expect(storedMismatches({ name: 'Example Person' }, { ...FIELDS, bio: 'other' })).toEqual([]);
  });
});

describe('planPublish', () => {
  it('combines the README and field plans', () => {
    const plan = planPublish(
      { readme: TEXT, fields: FIELDS, problems: [] },
      { readme: undefined, fields: { ...FIELDS, website: null } },
    );
    expect(plan).toEqual({ readme: 'create', fieldChanges: ['website'] });
  });
});
