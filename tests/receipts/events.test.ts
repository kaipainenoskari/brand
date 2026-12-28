import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { RecordFormatError } from '../../src/lib/receipts/errors.ts';
import { readAuditFolder, readEvents, sortEvents } from '../../src/lib/receipts/facts/events.ts';

const SHARD = 'tests/fixtures/record/audit/demo.md';
const text = readFileSync(SHARD, 'utf8').replace(/\r\n/g, '\n');
const events = readEvents(text, SHARD);

function entry(...lines: string[]): string {
  return ['# Log', '', '## Entry', ...lines, '', '---', ''].join('\n');
}

describe('readEvents over the fixture shard (R-26, R-26a)', () => {
  it('keeps every kept type and maps it', () => {
    const counts = new Map<string, number>();
    for (const event of events) {
      counts.set(event.type, (counts.get(event.type) ?? 0) + 1);
    }
    expect(Object.fromEntries(counts)).toEqual({
      'review-completed': 14,
      'gate-approved': 6,
      'gate-rejected': 1,
      'unit-started': 7,
      'unit-completed': 6,
      'stage-jumped': 1,
      'plan-changes': 1,
      'plan-approved': 1,
    });
    expect(events).toHaveLength(37);
  });

  it('skips the unknown type and the workflow start', () => {
    expect(
      events.some((event) => event.stage === 'rough-mockups' && event.at.endsWith('09:16:00Z')),
    ).toBe(false);
  });

  it('reads a gate approval with User Input as Oskari, and an automatic checkpoint as not his', () => {
    expect(events.find((event) => event.at === '2026-12-14T09:15:00Z')).toEqual({
      type: 'gate-approved',
      at: '2026-12-14T09:15:00Z',
      stage: 'intent-capture',
      unit: null,
      stages: ['intent-capture'],
      byOskari: true,
    });
    expect(events.find((event) => event.at === '2026-12-14T11:32:00Z')).toEqual({
      type: 'gate-approved',
      at: '2026-12-14T11:32:00Z',
      stage: 'code-generation',
      unit: 'u2-demo',
      stages: ['code-generation'],
      byOskari: false,
    });
  });

  it('takes a checkpoint gate stages list, and a Person Reply alone as Oskari', () => {
    expect(events.find((event) => event.at === '2026-12-14T11:15:00Z')).toMatchObject({
      unit: 'u1-demo',
      stages: ['functional-design', 'nfr-requirements'],
      byOskari: true,
    });
    expect(events.find((event) => event.at === '2026-12-14T09:35:00Z')?.byOskari).toBe(true);
  });

  it('tells a plan approval from a plan change, with the Unit from Plan Target', () => {
    expect(events.filter((event) => event.type.startsWith('plan-'))).toEqual([
      {
        type: 'plan-changes',
        at: '2026-12-14T11:00:00Z',
        stage: 'code-generation',
        unit: 'u1-demo',
        stages: ['code-generation'],
        byOskari: true,
      },
      {
        type: 'plan-approved',
        at: '2026-12-14T11:05:00Z',
        stage: 'code-generation',
        unit: 'u1-demo',
        stages: ['code-generation'],
        byOskari: true,
      },
    ]);
  });

  it('keeps a backward jump with its target as the stage and ignores a forward one', () => {
    expect(events.filter((event) => event.type === 'stage-jumped')).toEqual([
      {
        type: 'stage-jumped',
        at: '2026-12-14T10:20:00Z',
        stage: 'functional-design',
        unit: null,
        stages: ['functional-design'],
        byOskari: false,
      },
    ]);
  });

  it('gives a gate rejection no Unit', () => {
    expect(events.find((event) => event.type === 'gate-rejected')).toMatchObject({
      stage: 'rough-mockups',
      unit: null,
    });
  });

  it('copies no free text: the marker strings are nowhere in the output (NFR6.5)', () => {
    expect(text).toContain('MARKER-AUDIT');
    const output = JSON.stringify(events);
    expect(output).not.toContain('MARKER');
    expect(output).not.toContain('Approve');
    expect(output).not.toContain('menu');
  });

  it('gives the same events for CRLF line endings (NFR10.9)', () => {
    expect(readEvents(text.replace(/\n/g, '\r\n'), SHARD)).toEqual(events);
  });
});

describe('readEvents: format drift is loud (NFR10.10)', () => {
  it('stops on a kept type with no Timestamp, naming the shard and line', () => {
    const bad = entry('**Event**: GATE_APPROVED', '**Stage**: intent-capture');
    expect(() => readEvents(bad, 'audit/x.md')).toThrow(
      new RecordFormatError('audit/x.md', 3, 'GATE_APPROVED entry has no valid Timestamp'),
    );
  });

  it('stops on a kept type with no Stage', () => {
    const bad = entry('**Timestamp**: 2026-12-14T09:00:00Z', '**Event**: REVIEW_COMPLETED');
    expect(() => readEvents(bad, 'audit/x.md')).toThrow(
      'audit/x.md:3: REVIEW_COMPLETED entry has no Stage',
    );
  });

  it('stops on a backward jump with no Target', () => {
    const bad = entry(
      '**Timestamp**: 2026-12-14T09:00:00Z',
      '**Event**: STAGE_JUMPED',
      '**Direction**: BACKWARD',
    );
    expect(() => readEvents(bad, 'audit/x.md')).toThrow(/STAGE_JUMPED entry has no Target/);
  });

  it.each(['UNIT_STARTED', 'UNIT_COMPLETED'])('stops on %s without a Unit', (kind) => {
    const bad = entry(
      '**Timestamp**: 2026-12-14T09:00:00Z',
      `**Event**: ${kind}`,
      '**Stage**: nfr-design',
    );
    expect(() => readEvents(bad, 'audit/x.md')).toThrow(`audit/x.md:3: ${kind} entry has no Unit`);
  });

  it('stops on a stage that is not a slug (NFR8.4)', () => {
    const bad = entry(
      '**Timestamp**: 2026-12-14T09:00:00Z',
      '**Event**: GATE_REJECTED',
      '**Stage**: Rough Mockups',
    );
    expect(() => readEvents(bad, 'audit/x.md')).toThrow(
      /Stage "Rough Mockups" is not a lower-case slug/,
    );
  });

  it('skips an unknown type with missing fields silently', () => {
    expect(readEvents(entry('**Event**: SOMETHING_NEW'), 'audit/x.md')).toEqual([]);
  });

  it('reads the type from the Event line, never the heading', () => {
    const text = [
      '## Gate Approved',
      '**Timestamp**: 2026-12-14T09:00:00Z',
      '**Event**: HUMAN_TURN',
      '**Stage**: intent-capture',
      '**User Input**: x',
    ].join('\n');
    expect(readEvents(text, 'audit/x.md')).toEqual([]);
  });
});

describe('readAuditFolder and sortEvents', () => {
  it('reads the fixture folder in time order', () => {
    const read = readAuditFolder('.', 'tests/fixtures/record');
    expect(read.missing).toBe(false);
    if (!read.missing) {
      const times = read.events.map((event) => Date.parse(event.at));
      expect(times).toEqual([...times].sort((a, b) => a - b));
      expect(read.events).toHaveLength(37);
    }
  });

  it('reports a missing audit folder without throwing (R-39)', () => {
    expect(readAuditFolder('.', 'tests/fixtures/memory')).toEqual({
      missing: true,
      folder: 'tests/fixtures/memory/audit',
    });
  });

  it('keeps the file order of events with the same time', () => {
    const [a, b] = events.filter((event) => event.at === '2026-12-14T11:31:00Z');
    expect(sortEvents([b!, a!]).map((event) => event.type)).toEqual([b!.type, a!.type]);
  });
});
