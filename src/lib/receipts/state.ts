import type { Claim, ClaimId } from '../brand/schema.ts';
import type { Receipt } from './schema.ts';

/** A claim's receipt state (R-20). */
export interface ReceiptState {
  claimId: ClaimId;
  state: 'counted' | 'summary-only' | 'missing';
  /** The receipts for the claim's keys that are in the export, in key order. */
  receipts: Receipt[];
  missingKeys: string[];
}

/**
 * R-20: `summary-only` for a claim with no keys, `counted` when every key is
 * in the export (a count of 0 included), otherwise `missing` with the keys
 * that are not. Pure; it never throws.
 */
export function receiptState(claim: Claim, receipts: readonly Receipt[]): ReceiptState {
  if (claim.receiptKeys.length === 0) {
    return { claimId: claim.id, state: 'summary-only', receipts: [], missingKeys: [] };
  }
  const found: Receipt[] = [];
  const missingKeys: string[] = [];
  for (const key of claim.receiptKeys) {
    const receipt = receipts.find((candidate) => candidate.key === key);
    if (receipt === undefined) {
      missingKeys.push(key);
    } else {
      found.push(receipt);
    }
  }
  return {
    claimId: claim.id,
    state: missingKeys.length === 0 ? 'counted' : 'missing',
    receipts: found,
    missingKeys,
  };
}

export interface DrawnClaim {
  claim: Claim;
  /** The receipts for the claim's keys, in key order; never empty. */
  receipts: Receipt[];
}

export interface MissingReceipt {
  claimId: ClaimId;
  /** One key that is not in the export. */
  key: string;
  /** Every key of this claim that is not in the export. */
  missingKeys: string[];
}

export interface ClaimStates {
  drawn: DrawnClaim[];
  /** One entry per missing key, so each gets its own warning line. */
  missing: MissingReceipt[];
  /** Ids of claims with no receipt keys: summary-only by design, drawn by U5. */
  summaryOnly: ClaimId[];
}

/**
 * Sorts claims into drawn, missing and summary-only with `receiptState`
 * (security-design review fix "Replacing the matcher"), in claim order.
 */
export function receiptStates(claims: readonly Claim[], receipts: readonly Receipt[]): ClaimStates {
  const result: ClaimStates = { drawn: [], missing: [], summaryOnly: [] };
  for (const claim of claims) {
    const state = receiptState(claim, receipts);
    if (state.state === 'summary-only') {
      result.summaryOnly.push(claim.id);
    } else if (state.state === 'counted') {
      result.drawn.push({ claim, receipts: state.receipts });
    } else {
      result.missing.push(
        ...state.missingKeys.map((key) => ({
          claimId: claim.id,
          key,
          missingKeys: state.missingKeys,
        })),
      );
    }
  }
  return result;
}
