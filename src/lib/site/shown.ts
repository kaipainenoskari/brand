import type { Claim } from '../brand/schema.ts';
import type { ShownNumber } from '../receipts/proof.ts';
import type { ReceiptsExport } from '../receipts/schema.ts';
import {
  resolvedHref,
  resolveShownSource,
  sourceKey,
  type ShownSource,
} from '../receipts/shown.ts';

/**
 * The shown-numbers collector (BR2.1; TS-17; logical-components "Shown
 * numbers"). Views ask for every count with `shown()`, which resolves the
 * source, builds its record link and records the number for the end-of-build
 * proof check. The collector lives on `globalThis` under a registered symbol,
 * so every copy of this module that Vite loads (pages, the integration, a
 * cache-busted import) shares one list.
 */

export interface ProofContext {
  exported: ReceiptsExport;
  commit: string;
  claims: readonly Claim[];
}

/** A source that could not be drawn: it is reported, never shown (FR2.3). */
export interface UnresolvedNumber {
  page: string;
  key: string;
  label: string;
  source: ShownSource;
  reason: string;
}

export interface Collector {
  numbers: ShownNumber[];
  unresolved: UnresolvedNumber[];
  context: ProofContext | null;
}

const COLLECTOR = Symbol.for('brand.shownNumbers');

type CollectorHost = typeof globalThis & { [COLLECTOR]?: Collector };

function collector(): Collector {
  const host = globalThis as CollectorHost;
  host[COLLECTOR] ??= { numbers: [], unresolved: [], context: null };
  return host[COLLECTOR];
}

/** Sets the export, build commit and claims every later `shown()` resolves against. */
export function setProofContext(context: ProofContext): void {
  collector().context = context;
}

/**
 * Resolves `source` for `page`, records it and returns the number to draw;
 * returns undefined (and records the source as unresolved) when it cannot be
 * resolved or linked, so the number is never drawn.
 */
export function shown(page: string, source: ShownSource, label: string): ShownNumber | undefined {
  const state = collector();
  const key = sourceKey(source);
  const fail = (reason: string): undefined => {
    state.unresolved.push({ page, key, label, source, reason });
    return undefined;
  };
  if (state.context === null) {
    return fail('no proof context was set');
  }
  const resolved = resolveShownSource(state.context.exported, source);
  if (resolved === undefined) {
    return fail('not in the export');
  }
  let href: string;
  try {
    href = resolvedHref(state.context.commit, resolved);
  } catch (error) {
    return fail(error instanceof Error ? error.message : String(error));
  }
  const number: ShownNumber = { page, key, value: resolved.value, href, source, label };
  state.numbers.push(number);
  return number;
}

/** Clears one page's numbers and unresolved entries, so a re-rendered page is counted once. */
export function beginPage(page: string): void {
  const state = collector();
  state.numbers = state.numbers.filter((number) => number.page !== page);
  state.unresolved = state.unresolved.filter((entry) => entry.page !== page);
}

/** The collector as it stands. */
export function collected(): Readonly<Collector> {
  return collector();
}

/** Empties the collector and forgets the proof context (start of a build, and tests). */
export function resetCollector(): void {
  const state = collector();
  state.numbers = [];
  state.unresolved = [];
  state.context = null;
}
