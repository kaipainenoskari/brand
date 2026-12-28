import type { Claim } from '../brand/schema.ts';
import { receiptHref } from './link.ts';
import type { Receipt, ReceiptsExport } from './schema.ts';
import { resolvedHref, resolveShownSource, type ShownSource } from './shown.ts';
import { receiptState } from './state.ts';

/**
 * A number a page shows, passed in by its caller (entities "ShownNumber").
 * `source` and `label` are U5's additive fields: without a `source`, `key`
 * is a receipt key exactly as before.
 */
export interface ShownNumber {
  page: string;
  key: string;
  value: number;
  href: string;
  source?: ShownSource;
  label?: string;
}

export type ProofWarningCode =
  'untraceable-number' | 'missing-receipt' | 'too-few-receipts' | 'stale-export';

export interface ProofWarning {
  code: ProofWarningCode;
  message: string;
  page?: string;
  subject: string;
}

export interface ProofInput {
  claims: readonly Claim[];
  receipts: readonly Receipt[];
  shown: readonly ShownNumber[];
  /** The build commit the record links point at. */
  commit: string;
  /** The export, needed to check numbers that carry a `source` (U5). */
  exported?: ReceiptsExport | undefined;
}

export type ShownNumberInput = Pick<ProofInput, 'shown' | 'receipts' | 'commit' | 'exported'>;

/** FR3.4: fewer than this many counted or summary-only claims is a warning. */
export const MIN_BACKED_CLAIMS = 3;

export const STALE_EXPORT_LINE = 'receipts: export is stale; run bun run receipts';

function expectedHref(commit: string, receipt: Receipt): string | undefined {
  try {
    return receiptHref(commit, receipt);
  } catch {
    return undefined;
  }
}

function receiptNumberProblem(
  number: ShownNumber,
  receipts: readonly Receipt[],
  commit: string,
): string | undefined {
  const receipt = receipts.find((candidate) => candidate.key === number.key);
  if (receipt === undefined) {
    return `"${number.key}" is not in the export`;
  }
  if (receipt.count !== number.value) {
    return `"${number.key}" shows ${number.value} but the export counts ${receipt.count}`;
  }
  if (expectedHref(commit, receipt) !== number.href) {
    return `"${number.key}" links to ${number.href}, not its record`;
  }
  return undefined;
}

function sourcedNumberProblem(
  number: ShownNumber & { source: ShownSource },
  commit: string,
  exported: ReceiptsExport | undefined,
): string | undefined {
  if (exported === undefined) {
    return `${number.key} has a source but no export was given`;
  }
  const resolved = resolveShownSource(exported, number.source);
  if (resolved === undefined) {
    return `${number.key} is not in the export`;
  }
  if (resolved.value !== number.value) {
    return `${number.key} shows ${number.value} but the export has ${resolved.value}`;
  }
  let href: string | undefined;
  try {
    href = resolvedHref(commit, resolved);
  } catch {
    href = undefined;
  }
  if (href !== number.href) {
    return `${number.key} links to ${number.href}, not its record`;
  }
  return undefined;
}

/**
 * The per-number proof checks (u5 functional-spec "Change to U3's proof
 * code"): a number without a `source` gets today's three receipt checks with
 * the same messages; a sourced number is resolved in the export and checked
 * for a resolvable source, its value and its link. Every problem is an
 * `untraceable-number`. Pure; it never throws.
 */
export function shownNumberWarnings({
  shown,
  receipts,
  commit,
  exported,
}: ShownNumberInput): ProofWarning[] {
  const warnings: ProofWarning[] = [];
  for (const number of shown) {
    const problem =
      number.source === undefined
        ? receiptNumberProblem(number, receipts, commit)
        : sourcedNumberProblem({ ...number, source: number.source }, commit, exported);
    if (problem !== undefined) {
      warnings.push({
        code: 'untraceable-number',
        page: number.page,
        subject: number.key,
        message: `page ${number.page}: ${problem}`,
      });
    }
  }
  return warnings;
}

/**
 * The proof rules (R-21): one `missing-receipt` per missing claim, one
 * `untraceable-number` per shown number that has no receipt, a different
 * value or a link that is not its receipt's record link, and
 * `too-few-receipts` when fewer than three claims are counted or
 * summary-only. Pure; it never throws.
 */
export function proofWarnings({
  claims,
  receipts,
  shown,
  commit,
  exported,
}: ProofInput): ProofWarning[] {
  const warnings: ProofWarning[] = [];
  let backed = 0;

  for (const claim of claims) {
    const state = receiptState(claim, receipts);
    if (state.state === 'missing') {
      warnings.push({
        code: 'missing-receipt',
        subject: claim.id,
        message: `claim "${claim.id}" has no receipt for ${state.missingKeys.map((key) => `"${key}"`).join(', ')}`,
      });
    } else {
      backed += 1;
    }
  }

  warnings.push(...shownNumberWarnings({ shown, receipts, commit, exported }));

  if (backed < MIN_BACKED_CLAIMS) {
    warnings.push({
      code: 'too-few-receipts',
      subject: 'claims',
      message: `only ${backed} claims are counted or summary-only; at least ${MIN_BACKED_CLAIMS} are needed`,
    });
  }

  return warnings;
}

/** R-24: the export is stale when its digest differs from the record's current digest. */
export function isStale(exportedDigest: string, currentDigest: string): boolean {
  return exportedDigest !== currentDigest;
}

export const FRESH_EXPORT_LINE = 'receipts: export is current';
export const AUDIT_MISSING_LINE = 'receipts: audit log not found; staleness not checked';

/**
 * The build's one staleness line (R-24, R-39): current, stale, or not checked
 * when the record's digest cannot be recomputed (`currentDigest` is null).
 */
export function stalenessLine(exportedDigest: string, currentDigest: string | null): string {
  if (currentDigest === null) {
    return AUDIT_MISSING_LINE;
  }
  return isStale(exportedDigest, currentDigest) ? STALE_EXPORT_LINE : FRESH_EXPORT_LINE;
}

/** The build's line for each warning (functional-spec W2 step 4). */
export function formatProofWarning(warning: ProofWarning): string {
  return `receipts: ${warning.code}: ${warning.message}`;
}
