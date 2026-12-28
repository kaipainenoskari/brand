import { beforeAll, describe, expect, it } from 'vitest';
import { loadReceiptsExport } from '../../src/lib/receipts/load.ts';
import {
  proofWarnings,
  shownNumberWarnings,
  type ShownNumber,
} from '../../src/lib/receipts/proof.ts';
import type { ReceiptsExport } from '../../src/lib/receipts/schema.ts';
import {
  resolvedHref,
  resolveShownSource,
  sourceKey,
  type ShownSource,
} from '../../src/lib/receipts/shown.ts';

const COMMIT = 'b'.repeat(40);
let exported: ReceiptsExport;

beforeAll(async () => {
  exported = await loadReceiptsExport('tests/fixtures/site/receipts.json');
});

/** The number a correct view would draw for this source. */
function drawn(source: ShownSource, page = '/work'): ShownNumber {
  const resolved = resolveShownSource(exported, source);
  if (resolved === undefined) {
    throw new Error(`${sourceKey(source)} does not resolve in the fixture`);
  }
  return {
    page,
    key: sourceKey(source),
    value: resolved.value,
    href: resolvedHref(COMMIT, resolved),
    source,
  };
}

function check(shown: ShownNumber[], withExport = true): string[] {
  return shownNumberWarnings({
    shown,
    receipts: exported.receipts,
    commit: COMMIT,
    exported: withExport ? exported : undefined,
  }).map((warning) => `${warning.code}: ${warning.message}`);
}

const SOURCES: [string, ShownSource][] = [
  ['receipt', { kind: 'receipt', key: 'reviews' }],
  ['loopTotals', { kind: 'loopTotals', name: 'loops' }],
  ['step', { kind: 'step', stepKey: 'ideation/intent-capture#1', measure: 'findings' }],
  ['group', { kind: 'group', phase: 'construction', unit: 'u1-demo', measure: 'steps' }],
  ['findings', { kind: 'findings', measure: 'settled' }],
  ['loopExits', { kind: 'loopExits', exit: 'approved' }],
  ['agent', { kind: 'agent', role: 'developer', agent: 'aidlc-developer-agent' }],
  ['context', { kind: 'context', label: 'rules' }],
  ['running', { kind: 'running', stepKey: 'ideation/rough-mockups#1', measure: 'reviews' }],
];

const UNRESOLVABLE: Record<string, ShownSource> = {
  receipt: { kind: 'receipt', key: 'stages-done' },
  loopTotals: { kind: 'loopTotals', name: 'nothing' as 'loops' },
  step: { kind: 'step', stepKey: 'gone#1', measure: 'findings' },
  group: { kind: 'group', phase: 'operation', measure: 'steps' },
  findings: { kind: 'findings', measure: 'total' },
  loopExits: { kind: 'loopExits', exit: 'approved' },
  agent: { kind: 'agent', role: 'developer', agent: 'aidlc-gone-agent' },
  context: { kind: 'context', label: 'step outputs' },
  running: { kind: 'running', stepKey: 'gone#1', measure: 'reviews' },
};

describe('shownNumberWarnings with a source', () => {
  describe.each(SOURCES)('%s', (name, source) => {
    it('passes a matching number', () => {
      expect(check([drawn(source)])).toEqual([]);
    });

    it('warns on a wrong value', () => {
      const number = { ...drawn(source), value: drawn(source).value + 7 };
      expect(check([number])).toEqual([
        `untraceable-number: page /work: ${number.key} shows ${number.value} but the export has ${drawn(source).value}`,
      ]);
    });

    it('warns on a wrong link', () => {
      const number = { ...drawn(source), href: 'https://example.com/elsewhere' };
      expect(check([number])).toEqual([
        `untraceable-number: page /work: ${number.key} links to https://example.com/elsewhere, not its record`,
      ]);
    });

    it('warns when the source does not resolve', () => {
      const other = UNRESOLVABLE[name]!;
      const changed = structuredClone(exported);
      if (name === 'receipt')
        changed.receipts = changed.receipts.filter((r) => r.key !== 'stages-done');
      if (name === 'context')
        changed.context = changed.context.filter((c) => c.label !== 'step outputs');
      if (name === 'findings') {
        changed.receipts = [];
        changed.timeline = [];
      }
      if (name === 'loopExits') {
        changed.receipts = [];
        changed.timeline = [];
      }
      const number: ShownNumber = {
        page: '/work',
        key: sourceKey(other),
        value: 1,
        href: 'x',
        source: other,
      };
      const warnings = shownNumberWarnings({
        shown: [number],
        receipts: changed.receipts,
        commit: COMMIT,
        exported: changed,
      });
      expect(warnings.map((warning) => warning.message)).toEqual([
        `page /work: ${number.key} is not in the export`,
      ]);
    });
  });

  it('warns once when a sourced number has no export', () => {
    const number = drawn({ kind: 'loopTotals', name: 'checks' }, '/guides/loops');
    expect(check([number], false)).toEqual([
      'untraceable-number: page /guides/loops: loopTotals.checks has a source but no export was given',
    ]);
  });

  it('warns on a link that cannot be built for a bad commit', () => {
    const number = drawn({ kind: 'findings', measure: 'total' });
    const warnings = shownNumberWarnings({
      shown: [number],
      receipts: exported.receipts,
      commit: 'bad',
      exported,
    });
    expect(warnings.map((warning) => warning.message)).toEqual([
      `page /work: findings.total links to ${number.href}, not its record`,
    ]);
  });
});

describe('shownNumberWarnings without a source keeps the receipt checks', () => {
  const href = (path: string, folder: boolean) =>
    `https://github.com/kaipainenoskari/brand/${folder ? 'tree' : 'blob'}/${COMMIT}/${path}`;

  it('passes a matching receipt number', () => {
    expect(
      check([{ page: '/', key: 'decisions', value: 6, href: href('tests/fixtures/record', true) }]),
    ).toEqual([]);
  });

  it('gives the three existing messages word for word', () => {
    const warnings = check([
      { page: '/', key: 'nothing', value: 1, href: 'x' },
      { page: '/', key: 'decisions', value: 9, href: href('tests/fixtures/record', true) },
      { page: '/', key: 'stages-done', value: 4, href: 'x' },
    ]);
    expect(warnings).toEqual([
      'untraceable-number: page /: "nothing" is not in the export',
      'untraceable-number: page /: "decisions" shows 9 but the export counts 6',
      'untraceable-number: page /: "stages-done" links to x, not its record',
    ]);
  });
});

describe('proofWarnings delegates its number loop', () => {
  it('keeps the claim checks first and the order of number warnings', () => {
    const warnings = proofWarnings({
      claims: [
        {
          id: 'trust',
          label: 'One',
          statement: 'S.',
          summary: 'S.',
          receiptKeys: ['reviews'],
          link: { text: 'See', href: '/work' },
        },
      ],
      receipts: [],
      shown: [{ ...drawn({ kind: 'loopTotals', name: 'loops' }), value: 99 }],
      commit: COMMIT,
      exported,
    });
    expect(warnings.map((warning) => warning.code)).toEqual([
      'missing-receipt',
      'untraceable-number',
      'too-few-receipts',
    ]);
  });
});
