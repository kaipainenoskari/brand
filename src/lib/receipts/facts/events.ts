import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { RecordFormatError } from '../errors.ts';
import { isSlug, type EventType, type RecordEvent } from '../schema.ts';

/**
 * The audit event reader (R-26, R-26a; NFR6.5, NFR10.10; TS-10). One pass
 * over a shard: it splits at `## ` headings, takes the type from the
 * `**Event**:` line and keeps only the seven kept types. From each kept
 * entry it builds a RecordEvent field by field: type, time, stage, Unit,
 * gate stages and `byOskari`. No free-text value (User Input, Person Reply,
 * Feedback, Details, ...) is ever copied into the result.
 */

const KEPT_TYPES = new Set([
  'GATE_APPROVED',
  'GATE_REJECTED',
  'PLAN_APPROVAL_RECORDED',
  'STAGE_JUMPED',
  'REVIEW_COMPLETED',
  'UNIT_STARTED',
  'UNIT_COMPLETED',
]);

/** The only fields whose values are read. */
const READ_FIELDS = new Set([
  'Event',
  'Timestamp',
  'Stage',
  'Unit',
  'Gate Stages',
  'Target',
  'Direction',
  'Plan Target',
  'Details',
  'Autonomous',
]);

/** Fields whose presence alone is read (for `byOskari`); their values never are. */
const PRESENCE_FIELDS = new Set(['User Input', 'Person Reply']);

const FIELD_LINE = /^\*\*([^*]+)\*\*:(.*)$/;
const ISO_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z$/;
const PLAN_TARGET_UNIT = /^unit:(.+)$/;

interface Entry {
  line: number;
  fields: Map<string, string>;
  present: Set<string>;
}

function slugOrFail(value: string, what: string, path: string, line: number): string {
  if (!isSlug(value)) {
    throw new RecordFormatError(
      path,
      line,
      `${what} ${JSON.stringify(value)} is not a lower-case slug`,
    );
  }
  return value;
}

function toEvent(entry: Entry, path: string): RecordEvent | undefined {
  const kind = entry.fields.get('Event');
  if (kind === undefined || !KEPT_TYPES.has(kind)) {
    return undefined;
  }
  const field = (name: string): string | undefined => {
    const value = entry.fields.get(name);
    return value === undefined || value === '' ? undefined : value;
  };
  const fail = (reason: string): never => {
    throw new RecordFormatError(path, entry.line, `${kind} entry ${reason}`);
  };

  const at = field('Timestamp');
  if (at === undefined || !ISO_TIME.test(at)) {
    return fail('has no valid Timestamp');
  }

  let type: EventType;
  let stage: string;
  let unit: string | null = null;
  let stages: string[] | undefined;

  if (kind === 'STAGE_JUMPED') {
    if (field('Direction')?.toUpperCase() !== 'BACKWARD') {
      return undefined;
    }
    stage = field('Target') ?? fail('has no Target');
    type = 'stage-jumped';
  } else {
    stage = field('Stage') ?? fail('has no Stage');
    switch (kind) {
      case 'GATE_APPROVED': {
        type = 'gate-approved';
        unit = field('Unit') ?? null;
        const gateStages = field('Gate Stages');
        if (gateStages !== undefined) {
          stages = gateStages
            .split(',')
            .map((value) => value.trim())
            .filter((value) => value !== '');
        }
        break;
      }
      case 'GATE_REJECTED':
        // A gate rejection carries no Unit (R-26a).
        type = 'gate-rejected';
        break;
      case 'PLAN_APPROVAL_RECORDED': {
        type = (field('Details') ?? '').startsWith('Approve') ? 'plan-approved' : 'plan-changes';
        const target = PLAN_TARGET_UNIT.exec(field('Plan Target') ?? '')?.[1];
        unit = target ?? field('Unit') ?? null;
        break;
      }
      case 'REVIEW_COMPLETED':
        type = 'review-completed';
        unit = field('Unit') ?? null;
        break;
      default:
        type = kind === 'UNIT_STARTED' ? 'unit-started' : 'unit-completed';
        unit = field('Unit') ?? fail('has no Unit');
        break;
    }
  }

  const checkedStage = slugOrFail(stage, 'Stage', path, entry.line);
  const checkedUnit = unit === null ? null : slugOrFail(unit, 'Unit', path, entry.line);
  const checkedStages = (stages ?? [checkedStage]).map((value) =>
    slugOrFail(value, 'Gate stage', path, entry.line),
  );
  const replied = entry.present.has('User Input') || entry.present.has('Person Reply');
  const automatic = field('Autonomous')?.toLowerCase() === 'true';

  return {
    type,
    at,
    stage: checkedStage,
    unit: checkedUnit,
    stages: checkedStages,
    byOskari: replied && !automatic,
  };
}

/**
 * Reads one audit shard's text into RecordEvents, in file order. Pure; it
 * throws `RecordFormatError` naming the shard and the entry's line for a kept
 * type that lacks a needed field or has a non-slug identifier.
 */
export function readEvents(text: string, path: string): RecordEvent[] {
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  const events: RecordEvent[] = [];
  let entry: Entry | undefined;

  const finish = (): void => {
    if (entry !== undefined) {
      const event = toEvent(entry, path);
      if (event !== undefined) {
        events.push(event);
      }
    }
  };

  lines.forEach((line, index) => {
    if (line.startsWith('## ')) {
      finish();
      entry = { line: index + 1, fields: new Map(), present: new Set() };
      return;
    }
    if (entry === undefined) {
      return;
    }
    const match = FIELD_LINE.exec(line);
    if (match === null) {
      return;
    }
    const name = (match[1] ?? '').trim();
    if (PRESENCE_FIELDS.has(name)) {
      entry.present.add(name);
    } else if (READ_FIELDS.has(name) && !entry.fields.has(name)) {
      entry.fields.set(name, (match[2] ?? '').trim());
    }
  });
  finish();
  return events;
}

/** Sorts events by time; events with the same time keep their order. */
export function sortEvents(events: readonly RecordEvent[]): RecordEvent[] {
  return events
    .map((event, index) => ({ event, index, at: Date.parse(event.at) }))
    .sort((a, b) => a.at - b.at || a.index - b.index)
    .map(({ event }) => event);
}

export type AuditRead =
  { missing: true; folder: string } | { missing: false; events: RecordEvent[] };

/**
 * Reads every `audit/*.md` shard of the record (R-26) with `node:fs`, in
 * name order, and returns the events in time order. A missing `audit/`
 * folder is reported, not thrown (R-39); the caller decides.
 */
export function readAuditFolder(repoRoot: string, recordPath: string): AuditRead {
  const folder = `${recordPath}/audit`;
  const absolute = join(repoRoot, folder);
  if (!existsSync(absolute)) {
    return { missing: true, folder };
  }
  const shards = readdirSync(absolute, { withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith('.md'))
    .map((entry) => entry.name)
    .sort();
  const events: RecordEvent[] = [];
  for (const name of shards) {
    const path = `${folder}/${name}`;
    let text: string;
    try {
      text = readFileSync(join(repoRoot, path), 'utf8');
    } catch {
      throw new RecordFormatError(path, 0, 'cannot be read');
    }
    events.push(...readEvents(text, path));
  }
  return { missing: false, events: sortEvents(events) };
}
