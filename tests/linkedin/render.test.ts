import { afterEach, describe, expect, it, vi } from 'vitest';
import { loadBrandData } from '../../src/lib/brand/load.ts';
import { MANUAL_ITEMS } from '../../src/lib/linkedin/copy.ts';
import { OUT_FILES, isStale, normaliseNewlines, render } from '../../src/lib/linkedin/render.ts';
import { loadWriting } from '../../src/lib/writing/load.ts';
import { crlf, golden, loadBrand, loadWritingFixture } from './fixtures.ts';

const full = await loadBrand('full');
const writing = await loadWritingFixture('full');

afterEach(() => {
  vi.useRealTimers();
});

describe('render (W1)', () => {
  it('gives the golden checklist for the full fixture', () => {
    expect(render(full, writing, { kind: 'absent' }).markdown).toBe(golden('linkedin-full.md'));
  });

  it('returns the fields with their change marks, the changes and the by-hand items', () => {
    const result = render(full, writing, { kind: 'absent' });
    expect(result.fields).toHaveLength(19);
    expect(result.fields.every((field) => field.changed === 'new')).toBe(true);
    expect(result.fields[0]).toMatchObject({ fieldKey: 'headline', changed: 'new', length: 55 });
    expect(result.changes).toHaveLength(7);
    expect(result.manual).toBe(MANUAL_ITEMS);
    expect(result.problems).toEqual([]);
  });

  it('marks the fields same against a snapshot of themselves', () => {
    const first = render(full, writing, { kind: 'absent' });
    const texts = new Map(first.fields.map((field) => [field.fieldKey, field.text]));
    const again = render(full, writing, { kind: 'valid', markedAt: '2027-01-15', fields: texts });
    expect(again.fields.every((field) => field.changed === 'same')).toBe(true);
    expect(again.changes).toEqual([]);
  });

  it('names the two output files', () => {
    expect(OUT_FILES).toEqual({
      checklist: 'out/linkedin.md',
      snapshot: 'out/linkedin-published.json',
    });
  });
});

describe('render: determinism (BR1.7, NFR10.24)', () => {
  it('gives byte-identical output under two fake system times', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2027-01-15T12:00:00Z'));
    const first = render(full, writing, { kind: 'absent' }).markdown;
    vi.setSystemTime(new Date('2031-07-01T03:30:00Z'));
    const second = render(full, writing, { kind: 'absent' }).markdown;
    expect(second).toBe(first);
  });

  it('writes the three header lines as fixed text with only markedAt filled in', () => {
    const header = (markedAt: string) =>
      [
        '<!-- Generated from brand data by bun run linkedin. Edits here are overwritten. -->',
        '',
        '# LinkedIn update',
        '',
        `Built from brand data by bun run linkedin. Last marked published: ${markedAt}`,
      ].join('\n');
    const never = render(full, writing, { kind: 'absent' }).markdown;
    expect(never.startsWith(`${header('never')}\n\n`)).toBe(true);
    const snapshot = { kind: 'valid', markedAt: '2031-07-01', fields: new Map() } as const;
    expect(render(full, writing, snapshot).markdown.startsWith(`${header('2031-07-01')}\n\n`)).toBe(
      true,
    );
  });

  it('writes LF only, no BOM, and exactly one final LF', () => {
    const markdown = render(full, writing, { kind: 'absent' }).markdown;
    expect(markdown).not.toContain('\r');
    expect(markdown.charCodeAt(0)).not.toBe(0xfeff);
    expect(new TextEncoder().encode(markdown).slice(0, 3)).not.toEqual(
      new Uint8Array([0xef, 0xbb, 0xbf]),
    );
    expect(markdown.endsWith('\n')).toBe(true);
    expect(markdown.endsWith('\n\n')).toBe(false);
  });
});

describe('isStale and normaliseNewlines (BR7.3, NFR10.25)', () => {
  const result = render(full, writing, { kind: 'absent' });

  it('is not stale on the same text or its CR LF copy', () => {
    expect(isStale(result, result.markdown)).toBe(false);
    expect(isStale(result, crlf(result.markdown))).toBe(false);
    expect(normaliseNewlines('a\r\nb\r\n')).toBe('a\nb\n');
  });

  it('is stale on a changed copy and on a missing file', () => {
    expect(isStale(result, `${result.markdown}x`)).toBe(true);
    expect(isStale(result, undefined)).toBe(true);
  });
});

describe('render: links only to the site itself (NFR6.17)', () => {
  it('writes no image or HTML and every URL on the fixture origin', () => {
    const markdown = render(full, writing, { kind: 'absent' }).markdown;
    expect(markdown).not.toContain('![');
    expect(markdown).not.toContain('<img');
    expect(markdown).not.toContain('<iframe');
    const urls = markdown.match(/https?:\/\/[^\s`]+/g) ?? [];
    expect(urls.length).toBe(3);
    for (const url of urls) {
      expect(new URL(url).origin).toBe('https://example.test');
    }
  });
});

describe('render: performance (NFR10.27)', () => {
  it('renders the real brand data and writing in under 1,000 ms', async () => {
    const brand = await loadBrandData();
    const real = await loadWriting(process.cwd());
    const start = performance.now();
    const result = render(brand, real, { kind: 'absent' });
    const elapsed = performance.now() - start;
    expect(result.markdown.length).toBeGreaterThan(0);
    expect(elapsed).toBeLessThan(1000);
  });
});
