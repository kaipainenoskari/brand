/**
 * The records digest lives in `src/lib/receipts/digest.ts`, so the build and
 * the receipts command share one implementation (R-38a). Re-exported here
 * for the receipts command's own imports.
 */
export {
  canonicalJson,
  digest,
  recordsDigest,
  type DigestFacts,
  type RecordFile,
} from '../../src/lib/receipts/digest.ts';
