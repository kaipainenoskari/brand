import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { join, relative } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { canonicalJson, recordsDigest } from '../../scripts/receipts/digest.ts';
import { digest } from '../../src/lib/receipts/digest.ts';
import {
  readDigestSet,
  selectDigestFile,
  selectDigestFiles,
} from '../../src/lib/receipts/digest-set.ts';
import { currentDigest, readFacts, type RecordFacts } from '../../src/lib/receipts/facts/index.ts';

const FIXTURE = 'tests/fixtures/record';
const MEMORY = 'tests/fixtures/memory';
/** The fixture record's digest, written here by hand from a reviewed run (FR2.6). */
const FIXTURE_DIGEST = '1add5db1f1a6bbb022e4523181ac173c74bec67cb20a56a847bc361ee18b0061';

const a = { path: 'aidlc/a/aidlc-state.md', content: '## Stage Progress\n- [x] one — EXECUTE\n' };
const b = { path: 'aidlc/b/notes.md', content: 'second file\n' };

let tmp: string | undefined;

afterEach(() => {
  if (tmp !== undefined) {
    rmSync(tmp, { recursive: true, force: true });
    tmp = undefined;
  }
});

/** Copies the fixture record into tests/.tmp and returns its repo-relative path. */
function copyRecord(): string {
  mkdirSync('tests/.tmp', { recursive: true });
  tmp = mkdtempSync(join('tests/.tmp', 'digest-'));
  const record = join(tmp, 'record');
  cpSync(FIXTURE, record, { recursive: true });
  return relative(process.cwd(), record).replace(/\\/g, '/');
}

function factsOf(recordPath: string): RecordFacts {
  const facts = readFacts({ root: '.', recordPath, memoryPath: MEMORY });
  if (facts.auditMissing) {
    throw new Error('audit folder missing');
  }
  return facts;
}

function edit(path: string, change: (text: string) => string): void {
  writeFileSync(path, change(readFileSync(path, 'utf8')), 'utf8');
}

describe('recordsDigest (the file half)', () => {
  it('is stable for the same input and is 64 hex characters', () => {
    const first = recordsDigest([a, b]);
    expect(first).toMatch(/^[0-9a-f]{64}$/);
    expect(recordsDigest([b, a])).toBe(first);
  });

  it('is the same for CRLF and LF content and for backslash paths', () => {
    const crlf = { path: 'aidlc\\a\\aidlc-state.md', content: a.content.replace(/\n/g, '\r\n') };
    expect(recordsDigest([crlf, b])).toBe(recordsDigest([a, b]));
  });

  it('changes when the content or the path changes', () => {
    expect(recordsDigest([{ ...a, content: 'x' }, b])).not.toBe(recordsDigest([a, b]));
    expect(recordsDigest([{ ...a, path: 'aidlc/c/aidlc-state.md' }, b])).not.toBe(
      recordsDigest([a, b]),
    );
  });
});

describe('digest and canonical JSON (R-38a)', () => {
  const facts = { events: [], agents: [], context: [], fixSources: [] };

  it('sorts keys at every depth', () => {
    expect(canonicalJson({ b: 1, a: { d: [{ z: 1, y: 2 }], c: null } })).toBe(
      '{"a":{"c":null,"d":[{"y":2,"z":1}]},"b":1}',
    );
  });

  it('does not depend on key order, but does on every fact part', () => {
    const base = digest([a], { ...facts, events: [{ type: 'x', at: 't' }] });
    expect(digest([a], { ...facts, events: [{ at: 't', type: 'x' }] })).toBe(base);
    expect(digest([a], { ...facts, agents: [{}] })).not.toBe(digest([a], facts));
    expect(digest([a], { ...facts, context: [{}] })).not.toBe(digest([a], facts));
    expect(digest([a], { ...facts, fixSources: [{}] })).not.toBe(digest([a], facts));
    expect(digest([a], facts)).not.toBe(recordsDigest([a]));
  });
});

describe('the digest set (R-23)', () => {
  it('selects the state file, questions files and numbered review files only', () => {
    expect(
      selectDigestFiles([
        'reviews/review-01.md',
        'aidlc-state.md',
        'ideation/x/x-questions.md',
        'ideation/x/reviews/review-10.md',
        'ideation/x/reviews/notes.md',
        'ideation/x/memory.md',
        'ideation/x/aidlc-state.md',
        'audit/demo.md',
        '.aidlc-engine/reviews/x/reviews/review-01.md',
      ]),
    ).toEqual([
      'aidlc-state.md',
      'ideation/x/reviews/review-10.md',
      'ideation/x/x-questions.md',
      'reviews/review-01.md',
    ]);
    expect(selectDigestFile('audit/x-questions.md')).toBe(false);
  });

  it('reads the fixture set and gives a notice for a stray file in reviews/', () => {
    const set = readDigestSet('.', FIXTURE);
    expect(set.files).toHaveLength(21);
    expect(set.files.every((file) => !file.path.includes('.aidlc-'))).toBe(true);
    expect(set.notices).toEqual([
      {
        path: `${FIXTURE}/construction/u1-demo/nfr-requirements/reviews/notes.md`,
        reason: 'not a review-N.md file; not read as a review',
      },
    ]);
  });
});

describe('the record digest (R-38a; TS-9)', () => {
  it('is the hash written here for the fixture record', () => {
    expect(currentDigest({ root: '.', recordPath: FIXTURE, memoryPath: MEMORY })).toBe(
      FIXTURE_DIGEST,
    );
  });

  it('changes when a selected file changes', () => {
    const record = copyRecord();
    const before = factsOf(record).digest;
    edit(
      `${record}/inception/units-generation/units-generation-questions.md`,
      (text) => `${text}\n`,
    );
    expect(factsOf(record).digest).not.toBe(before);
  });

  it('stays the same when an engine file or a skipped audit event changes', () => {
    const record = copyRecord();
    const before = factsOf(record).digest;
    writeFileSync(
      `${record}/.aidlc-engine/reviews/intent-capture/reviews/review-02.md`,
      '**Verdict:** READY\n',
    );
    edit(`${record}/audit/demo.md`, (text) => text.replace('MARKER-AUDIT-SKIPPED-71c2', 'changed'));
    edit(`${record}/audit/demo.md`, (text) =>
      text.replace('MARKER-AUDIT-INPUT-9a41', 'other words'),
    );
    expect(factsOf(record).digest).toBe(before);
  });

  it('is the same with every file in CRLF', () => {
    const record = copyRecord();
    const before = factsOf(record).digest;
    const walk = (folder: string): void => {
      for (const entry of readdirSync(folder, { withFileTypes: true })) {
        const path = join(folder, entry.name);
        if (entry.isDirectory()) {
          walk(path);
        } else {
          edit(path, (text) => text.replace(/\r?\n/g, '\r\n'));
        }
      }
    };
    walk(record);
    expect(factsOf(record).digest).toBe(before);
  });

  it.each([
    [
      'a Developer line',
      'construction/u1-demo/code-generation/code-summary.md',
      (t: string) => t.replace('aidlc-developer-agent', 'aidlc-other-agent'),
    ],
    [
      'a Builds on path',
      'ideation/rough-mockups/wireframes.md',
      (t: string) =>
        t.replace('`ideation/intent-capture/intent-capture-questions.md`', '`ideation/none/x.md`'),
    ],
    [
      'a kept audit event',
      'audit/demo.md',
      (t: string) => t.replace('2026-12-14T10:20:00Z', '2026-12-14T10:19:00Z'),
    ],
    [
      'the diary fix line',
      'inception/refined-mockups/memory.md',
      (t: string) => t.replace('legend added', 'legend moved'),
    ],
  ])('changes when %s changes', (_what, file, change) => {
    const record = copyRecord();
    const before = factsOf(record).digest;
    edit(`${record}/${file}`, change);
    expect(factsOf(record).digest).not.toBe(before);
  });

  it('reports a missing audit folder instead of a digest (R-39)', () => {
    const record = copyRecord();
    rmSync(`${record}/audit`, { recursive: true });
    expect(readFacts({ root: '.', recordPath: record, memoryPath: MEMORY })).toEqual({
      auditMissing: true,
      folder: `${record}/audit`,
    });
    expect(currentDigest({ root: '.', recordPath: record, memoryPath: MEMORY })).toBeNull();
  });
});
