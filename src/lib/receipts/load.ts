import { readFile } from 'node:fs/promises';
import { formatIssues } from '../format-issues.ts';
import { loopTotals } from './loop.ts';
import {
  COUNTING_RULE_VERSION,
  EXPORT_FORMAT_VERSION,
  receiptsExportSchema,
  type LoopTotals,
  type ReceiptKey,
  type ReceiptsExport,
  type TotalsPoint,
} from './schema.ts';

export const RECEIPTS_EXPORT_PATH = 'src/data/receipts.json';

const RUN_LINE = 'Run bun run receipts.';

/**
 * Refuses an export of a version this build does not know, before the full
 * parse (NFR11.2, NFR11.3), naming the found and expected versions.
 */
function checkVersions(path: string, raw: unknown): void {
  if (typeof raw !== 'object' || raw === null) {
    return;
  }
  if ('formatVersion' in raw && raw.formatVersion !== EXPORT_FORMAT_VERSION) {
    throw new Error(
      `${path} has formatVersion ${JSON.stringify(raw.formatVersion)}; this build expects ${EXPORT_FORMAT_VERSION}. ${RUN_LINE}`,
    );
  }
  if ('countingRuleVersion' in raw && raw.countingRuleVersion !== COUNTING_RULE_VERSION) {
    throw new Error(
      `${path} has countingRuleVersion ${JSON.stringify(raw.countingRuleVersion)}; this build expects ${COUNTING_RULE_VERSION}. ${RUN_LINE}`,
    );
  }
}

const TOTALS_TO_KEYS: readonly [keyof Omit<TotalsPoint, 'stepKey'>, ReceiptKey][] = [
  ['decisions', 'decisions'],
  ['findingsRaised', 'review-findings'],
  ['findingsSettled', 'findings-settled'],
  ['reviews', 'reviews'],
];

/**
 * The export's own consistency (functional-spec revision 2, W2): every lap's
 * step has a loop, `loopTotals` equals a recount, and the last `totals` point
 * equals the receipts (an absent receipt counts as 0). Returns one line per
 * problem, each naming the field; empty means consistent.
 */
export function exportConsistencyProblems(exported: ReceiptsExport): string[] {
  const problems: string[] = [];

  const loopSteps = new Set(exported.loops.map((loop) => loop.stepKey));
  exported.laps.forEach((lap, index) => {
    if (!loopSteps.has(lap.stepKey)) {
      problems.push(`laps.${index}.stepKey: step ${lap.stepKey} has no entry in loops`);
    }
  });

  const recount = loopTotals(exported.loops, exported.laps);
  for (const name of Object.keys(recount) as (keyof LoopTotals)[]) {
    if (recount[name] !== exported.loopTotals[name]) {
      problems.push(
        `loopTotals.${name}: ${exported.loopTotals[name]} does not equal the recount ${recount[name]}`,
      );
    }
  }

  const last = exported.totals.at(-1);
  for (const [field, key] of TOTALS_TO_KEYS) {
    const total = last?.[field] ?? 0;
    const receipt = exported.receipts.find((entry) => entry.key === key)?.count ?? 0;
    if (total !== receipt) {
      problems.push(
        `totals.${field}: the last point is ${total}, but the "${key}" receipt counts ${receipt}`,
      );
    }
  }

  return problems;
}

/**
 * Loads and checks the committed receipts export (functional-spec W2): the
 * version check first, then the full strict parse, then the consistency
 * checks. The build reads the export from this file only (ADR-002).
 */
export async function loadReceiptsExport(
  path: string = RECEIPTS_EXPORT_PATH,
): Promise<ReceiptsExport> {
  let text: string;
  try {
    text = await readFile(path, 'utf8');
  } catch (cause) {
    throw new Error(`Cannot read receipts export ${path}`, { cause });
  }

  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch (cause) {
    throw new Error(`${path} is not valid JSON`, { cause });
  }

  checkVersions(path, raw);

  const result = receiptsExportSchema.safeParse(raw);
  if (!result.success) {
    throw new Error(formatIssues(path, result.error));
  }

  const problems = exportConsistencyProblems(result.data);
  if (problems.length > 0) {
    throw new Error(`${path} is inconsistent:\n  ${problems.join('\n  ')}`);
  }
  return result.data;
}
