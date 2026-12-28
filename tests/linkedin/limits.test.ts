import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { normaliseFieldText } from '../../src/lib/linkedin/fields.ts';
import { LIMITS, figure, groupDigits, measure } from '../../src/lib/linkedin/limits.ts';

describe('LIMITS (BR2.1)', () => {
  it('has exactly the four kinds with their limits', () => {
    expect(Object.keys(LIMITS).sort()).toEqual([
      'about',
      'experienceDescription',
      'experienceTitle',
      'headline',
    ]);
    expect(LIMITS.headline.limit).toBe(220);
    expect(LIMITS.about.limit).toBe(2600);
    expect(LIMITS.experienceTitle.limit).toBe(100);
    expect(LIMITS.experienceDescription.limit).toBe(2000);
  });

  it('gives each limit its own kind and a non-empty one-line note', () => {
    for (const [kind, entry] of Object.entries(LIMITS)) {
      expect(entry.kind).toBe(kind);
      expect(Number.isInteger(entry.limit) && entry.limit > 0).toBe(true);
      expect(entry.checked.trim()).not.toBe('');
      expect(entry.checked).not.toMatch(/[\r\n]/);
    }
    expect(LIMITS.headline.checked).toBe(
      "third-party list, late 2025; not yet confirmed in LinkedIn's editor",
    );
  });

  it('keeps the four numbers out of every other file in src/lib/linkedin', () => {
    const folder = 'src/lib/linkedin';
    const others = readdirSync(folder).filter((name) => name !== 'limits.ts');
    expect(others.length).toBeGreaterThan(0);
    for (const name of others) {
      const text = readFileSync(`${folder}/${name}`, 'utf8');
      expect(text, name).not.toMatch(/\b(?:220|2600|2000)\b/);
    }
  });
});

describe('measure (BR2.2)', () => {
  it('counts plain letters', () => {
    expect(measure('abc')).toBe(3);
  });

  it('counts code points, not UTF-16 units', () => {
    expect(measure('aé')).toBe(2);
    expect(measure('🚀')).toBe(1);
    expect('🚀'.length).toBe(2);
  });

  it('counts each line break as one, after CR LF becomes LF', () => {
    expect(measure(normaliseFieldText('a\r\nb'))).toBe(3);
    expect(measure('a\n\nb')).toBe(4);
  });
});

describe('groupDigits (BR2.3)', () => {
  it.each([
    [87, '87'],
    [1240, '1,240'],
    [2600, '2,600'],
    [12345, '12,345'],
    [1000000, '1,000,000'],
    [0, '0'],
  ])('writes %d as %s', (value, text) => {
    expect(groupDigits(value)).toBe(text);
  });
});

describe('figure (BR2.3, BR2.4)', () => {
  it('shows length and limit', () => {
    expect(figure(105, 220)).toBe('105 / 220');
    expect(figure(114, 2600)).toBe('114 / 2,600');
  });

  it('does not flag a field exactly at its limit', () => {
    expect(figure(220, 220)).toBe('220 / 220');
  });

  it('flags a field over its limit with the amount', () => {
    expect(figure(230, 220)).toBe('230 / 220 OVER LIMIT by 10');
    expect(figure(221, 220)).toBe('221 / 220 OVER LIMIT by 1');
    expect(figure(3700, 2600)).toBe('3,700 / 2,600 OVER LIMIT by 1,100');
  });
});
