/**
 * The publish snapshot, `out/linkedin-published.json` (u8 BR3.1, BR3.3, BR3.4,
 * NFR10.25, NFR11.14, NFR11.15, NFR11.17, TS-U8-3): reading it with checks in
 * a fixed order, and writing it with the same bytes every time. Only version 1
 * is read. Pure.
 */

import { KEBAB_CASE } from '../brand/schema.ts';
import {
  FIELDS_NOT_OBJECT,
  FOUND_NOTHING,
  MARKED_AT_NOT_DATE,
  NOT_JSON,
  fieldNotText,
  unknownFieldKey,
  unknownKey,
  versionMustBe1,
} from './copy.ts';
import type { ChecklistField } from './fields.ts';

export const SNAPSHOT_VERSION = 1;

const TOP_LEVEL_KEYS: readonly string[] = ['version', 'markedAt', 'fields'];

/** An experience id is brand data's kebab-case id, without its anchors. */
const ENTRY_ID = KEBAB_CASE.source.replace(/^\^/, '').replace(/\$$/, '');

/** `headline`, `about`, `featured`, and `experience/<id>/<part>`; none can be integer-like. */
export const FIELD_KEY_PATTERNS: readonly RegExp[] = [
  /^headline$/,
  /^about$/,
  /^featured$/,
  new RegExp(`^experience/${ENTRY_ID}/(?:title|company|dates|description)$`),
];

export function isFieldKey(key: string): boolean {
  return FIELD_KEY_PATTERNS.some((pattern) => pattern.test(key));
}

function daysInMonth(year: number, month: number): number {
  if (month === 2) {
    const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
    return leap ? 29 : 28;
  }
  return [4, 6, 9, 11].includes(month) ? 30 : 31;
}

/** `YYYY-MM-DD` naming a day that exists, worked out by arithmetic (no `Date`). */
export function isCalendarDate(text: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
  if (match === null) {
    return false;
  }
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  return month >= 1 && month <= 12 && day >= 1 && day <= daysInMonth(year, month);
}

export interface Snapshot {
  kind: 'valid';
  markedAt: string;
  fields: ReadonlyMap<string, string>;
}

export interface BrokenSnapshot {
  kind: 'broken';
  reason: string;
}

export type SnapshotState = { kind: 'absent' } | Snapshot;

type JsonObject = Record<string, unknown>;

function isPlainObject(value: unknown): value is JsonObject {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function broken(reason: string): BrokenSnapshot {
  return { kind: 'broken', reason };
}

/** Checks 6 and 7: every value is text, then every key is a field key. */
function readFields(fields: JsonObject): Map<string, string> | BrokenSnapshot {
  const keys = Object.keys(fields);
  const entries = new Map<string, string>();
  for (const key of keys) {
    const value = fields[key];
    if (typeof value !== 'string') {
      return broken(fieldNotText(key));
    }
    entries.set(key, value);
  }
  const unknown = keys.find((key) => !isFieldKey(key));
  return unknown === undefined ? entries : broken(unknownFieldKey(unknown));
}

/**
 * BR3.3: a valid snapshot, or the first reason it is broken, checked in the
 * order of security-design "Reading and validation". CR LF between JSON
 * tokens reads like LF.
 */
export function parseSnapshot(text: string): Snapshot | BrokenSnapshot {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    return broken(NOT_JSON);
  }
  if (!isPlainObject(value) || !Object.hasOwn(value, 'version')) {
    return broken(versionMustBe1(FOUND_NOTHING));
  }
  if (value['version'] !== SNAPSHOT_VERSION) {
    return broken(versionMustBe1(JSON.stringify(value['version'])));
  }
  const markedAt = value['markedAt'];
  if (typeof markedAt !== 'string' || !isCalendarDate(markedAt)) {
    return broken(MARKED_AT_NOT_DATE);
  }
  const extra = Object.keys(value).find((key) => !TOP_LEVEL_KEYS.includes(key));
  if (extra !== undefined) {
    return broken(unknownKey(extra));
  }
  const fields = value['fields'];
  if (!isPlainObject(fields)) {
    return broken(FIELDS_NOT_OBJECT);
  }
  const read = readFields(fields);
  return read instanceof Map ? { kind: 'valid', markedAt, fields: read } : read;
}

/**
 * BR3.4: `version`, `markedAt`, then the field texts sorted by key in UTF-16
 * code-unit order; two-space JSON, LF, one final newline. Non-ASCII stays
 * literal and a lone surrogate is written as its `\u` escape.
 */
export function snapshotJson(fields: readonly ChecklistField[], markedAt: string): string {
  const texts = new Map(fields.map((field) => [field.fieldKey, field.text]));
  const sorted: Record<string, string> = {};
  for (const key of [...texts.keys()].sort()) {
    sorted[key] = texts.get(key) ?? '';
  }
  const snapshot = { version: SNAPSHOT_VERSION, markedAt, fields: sorted };
  return `${JSON.stringify(snapshot, null, 2)}\n`;
}
