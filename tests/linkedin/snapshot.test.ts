import { describe, expect, it } from 'vitest';
import { buildFields, type ChecklistField } from '../../src/lib/linkedin/fields.ts';
import {
  SNAPSHOT_VERSION,
  isCalendarDate,
  isFieldKey,
  parseSnapshot,
  snapshotJson,
  type Snapshot,
} from '../../src/lib/linkedin/snapshot.ts';
import { crlf, golden, loadBrand, loadWritingFixture, snapshotText } from './fixtures.ts';

const fields = buildFields(await loadBrand('full'), await loadWritingFixture('full'));

function valid(text: string): Snapshot {
  const parsed = parseSnapshot(text);
  if (parsed.kind !== 'valid') {
    throw new Error(`expected a valid snapshot, got: ${parsed.reason}`);
  }
  return parsed;
}

function field(fieldKey: string, text: string): ChecklistField {
  return { fieldKey, section: 'Headline', text };
}

describe('parseSnapshot: a valid file (BR3.1)', () => {
  it('reads valid.json with every field as text', () => {
    const snapshot = valid(snapshotText('valid'));
    expect(snapshot.markedAt).toBe('2027-01-15');
    expect(snapshot.fields.size).toBe(19);
    expect(snapshot.fields.get('experience/smartly/title')).toBe('Software Engineer');
  });

  it('reads a CR LF copy to the same fields (NFR10.25)', () => {
    const lf = valid(snapshotText('valid'));
    const windows = valid(crlf(snapshotText('valid')));
    expect([...windows.fields]).toEqual([...lf.fields]);
    expect(windows.markedAt).toBe(lf.markedAt);
  });

  it('reads only version 1 (NFR11.17)', () => {
    expect(SNAPSHOT_VERSION).toBe(1);
  });
});

describe('parseSnapshot: broken files (BR3.3, NFR11.14)', () => {
  it.each([
    ['not-json', 'not valid JSON'],
    ['version-missing', 'version must be 1 (found nothing)'],
    ['version-text', 'version must be 1 (found "1")'],
    ['version-2', 'version must be 1 (found 2)'],
    ['top-array', 'version must be 1 (found nothing)'],
    ['top-null', 'version must be 1 (found nothing)'],
    ['marked-at-feb-30', 'markedAt must be a date YYYY-MM-DD'],
    ['marked-at-month-13', 'markedAt must be a date YYYY-MM-DD'],
    ['unknown-key', 'unknown key commit'],
    ['fields-missing', 'fields must be an object of texts'],
    ['fields-not-text', 'fields.headline must be text'],
    ['unknown-field-key', 'unknown field key experience/Smartly/title'],
    ['proto-key', 'unknown field key __proto__'],
  ])('refuses broken-%s with "%s"', (name, reason) => {
    expect(parseSnapshot(snapshotText(`broken-${name}`))).toEqual({ kind: 'broken', reason });
  });

  it.each(['"text"', '7', 'true', ''])('refuses the top-level value %s', (text) => {
    const expected = text === '' ? 'not valid JSON' : 'version must be 1 (found nothing)';
    expect(parseSnapshot(text)).toEqual({ kind: 'broken', reason: expected });
  });

  it('refuses a markedAt that is not text, and fields that are an array', () => {
    expect(parseSnapshot('{"version":1,"markedAt":20270115,"fields":{}}')).toEqual({
      kind: 'broken',
      reason: 'markedAt must be a date YYYY-MM-DD',
    });
    expect(parseSnapshot('{"version":1,"markedAt":"2027-01-15","fields":[]}')).toEqual({
      kind: 'broken',
      reason: 'fields must be an object of texts',
    });
  });

  it('reports a value that is not text before a key that matches no pattern', () => {
    const text = '{"version":1,"markedAt":"2027-01-15","fields":{"nope":"x","about":null}}';
    expect(parseSnapshot(text)).toEqual({ kind: 'broken', reason: 'fields.about must be text' });
  });

  it('keeps __proto__ as an ordinary unknown key at the top level', () => {
    const text = '{"version":1,"markedAt":"2027-01-15","__proto__":{},"fields":{}}';
    expect(parseSnapshot(text)).toEqual({ kind: 'broken', reason: 'unknown key __proto__' });
  });
});

describe('isCalendarDate (NFR11.14)', () => {
  it.each(['2027-01-15', '2028-02-29', '2000-02-29', '2027-12-31', '2027-04-30'])(
    'accepts %s',
    (date) => {
      expect(isCalendarDate(date)).toBe(true);
    },
  );

  it.each([
    '2027-02-30',
    '2027-02-29',
    '1900-02-29',
    '2027-13-01',
    '2027-00-10',
    '2027-04-31',
    '2027-01-00',
    '27-01-15',
    '2027-1-15',
  ])('refuses %s', (date) => {
    expect(isCalendarDate(date)).toBe(false);
  });
});

describe('snapshotJson: stable bytes (BR3.4, NFR11.15)', () => {
  it('writes the full fixture exactly as the golden file', () => {
    expect(snapshotJson(fields, '2027-01-15')).toBe(golden('snapshot-full.json'));
  });

  it('gives the same bytes for two insertion orders', () => {
    const one = [field('headline', 'H'), field('about', 'A'), field('featured', 'F')];
    expect(snapshotJson(one, '2027-01-15')).toBe(snapshotJson([...one].reverse(), '2027-01-15'));
  });

  it('stores non-ASCII literally', () => {
    const json = snapshotJson([field('about', 'café – 🚀')], '2027-01-15');
    expect(json).toContain('"about": "café – 🚀"');
    expect(json.endsWith('}\n')).toBe(true);
    expect(json).not.toContain('\r');
  });

  it('writes a lone surrogate as its \\u escape and reads it back the same', () => {
    const broken = 'a\ud800b';
    const json = snapshotJson([field('headline', broken)], '2027-01-15');
    expect(json).toContain('a\\ud800b');
    expect(valid(json).fields.get('headline')).toBe(broken);
  });

  it('builds only keys that match a pattern and none that is integer-like', () => {
    for (const { fieldKey } of fields) {
      expect(isFieldKey(fieldKey), fieldKey).toBe(true);
      expect(fieldKey).not.toMatch(/^\d+$/);
    }
    expect(isFieldKey('experience/Smartly/title')).toBe(false);
    expect(isFieldKey('experience/smartly/summary')).toBe(false);
    expect(isFieldKey('0')).toBe(false);
  });

  it('round-trips through parseSnapshot', () => {
    const snapshot = valid(snapshotJson(fields, '2027-01-15'));
    expect([...snapshot.fields.keys()]).toEqual(fields.map((f) => f.fieldKey).sort());
  });
});
