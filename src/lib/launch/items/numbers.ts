import { unresolvedWarnings } from '../../../integrations/shown-numbers.ts';
import { formatProofWarning, proofWarnings } from '../../receipts/proof.ts';
import { nothingToCompare, SHOWN_NOT_FRESH, WHAT } from '../copy.ts';
import type { ItemCheck } from '../types.ts';
import { need } from './need.ts';

/**
 * Item 5: U3's proof rules on this run's shown numbers, and every number the
 * build could not draw (u9 BR6.1, BR6.2). It never reads the build's log
 * (ADR-003): the warnings come from the same functions the build ran.
 */
export const numbersItem: ItemCheck = (inputs) => {
  const { shown, startedAtMs } = inputs;
  const lines = (messages: readonly string[]) => ({
    problems: messages.map((message) => ({ place: '', message })),
    notes: [],
  });
  if (!shown.ok || shown.value.builtAtMs < startedAtMs) {
    return lines([SHOWN_NOT_FRESH]);
  }
  const { data } = need(inputs.brand);
  const exported = need(inputs.exported);
  const { numbers, unresolved, commit } = shown.value;
  const warnings = [
    ...proofWarnings({
      claims: data.claims,
      receipts: exported.receipts,
      shown: numbers,
      commit,
      exported,
    }),
    ...unresolvedWarnings(unresolved),
  ].map(formatProofWarning);
  return lines(
    numbers.length + unresolved.length === 0
      ? [nothingToCompare(WHAT.numbers), ...warnings]
      : warnings,
  );
};
