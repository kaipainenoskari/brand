import { describe, expect, it } from 'vitest';
import { MOVED_ON, NOT_CHECKED_AGAIN, REOPENED_LINE, WAITING } from '../../../src/lib/site/copy.ts';
import { collected } from '../../../src/lib/site/shown.ts';
import { agentsView } from '../../../src/lib/site/views/agents.ts';
import {
  agentGraphModel,
  loopChartModel,
  loopsNumbers,
  loopsView,
  phaseBands,
} from '../../../src/lib/site/views/diagrams.ts';
import { runningTotals } from '../../../src/lib/site/views/loop.ts';
import { fixtureSite, FIXTURE_COMMIT } from '../fixture.ts';

// u6 BR1.1, BR1.2, BR1.6, BR3.1 to BR3.5, NFR8.9, NFR13.6, NFR13.7, R-01.

const FD = 'construction/u1-demo/functional-design#1';

describe('loopsView', () => {
  it('gives 5 rings in timeline order with their decision lines', async () => {
    const view = loopsView(await fixtureSite(), '/');
    expect(view?.rings.map((ring) => ring.stepName)).toEqual([
      'Intent Capture',
      'Rough Mockups',
      'Requirements Analysis',
      'Functional Design',
      'Code Generation',
    ]);
    expect(view?.rings.map((ring) => ring.decision.text)).toEqual([
      'approved by a human (gate)',
      REOPENED_LINE,
      WAITING,
      MOVED_ON,
      NOT_CHECKED_AGAIN,
    ]);
    expect(view?.rings[0]?.decision.href).toMatch(
      new RegExp(`/blob/${FIXTURE_COMMIT}/tests/fixtures/record/aidlc-state\\.md$`),
    );
  });

  it('gives the six numbers minus fixedNotCheckedAgain when it is 0, and keeps it at 1', async () => {
    const withOne = loopsView(await fixtureSite(), '/');
    expect(withOne?.numbers.map((item) => [item.name, item.number.value])).toEqual([
      ['loops', 5],
      ['checks', 6],
      ['checksFailed', 3],
      ['fixedCheckedAgain', 1],
      ['fixedNotCheckedAgain', 1],
      ['approved', 1],
    ]);
    const data = await fixtureSite((input) => {
      const exported = structuredClone(input.exported);
      exported.loopTotals.fixedNotCheckedAgain = 0;
      return { ...input, exported };
    });
    expect(loopsView(data, '/')?.numbers.map((item) => item.name)).toEqual([
      'loops',
      'checks',
      'checksFailed',
      'fixedCheckedAgain',
      'approved',
    ]);
  });

  it('gives lap findings and passes as ShownNumbers with /blob/ and /tree/ links at the commit', async () => {
    const view = loopsView(await fixtureSite(), '/');
    const ring = view?.rings[3];
    expect(ring?.laps.map((lap) => lap.findings?.value)).toEqual([1, 0]);
    expect(ring?.laps[0]?.findings?.key).toBe(`lap:${FD}/lap-1.findings`);
    expect(ring?.laps[0]?.findings?.href).toContain(`/blob/${FIXTURE_COMMIT}/`);
    expect(ring?.passes?.value).toBe(2);
    expect(ring?.passes?.href).toContain(`/tree/${FIXTURE_COMMIT}/`);
    expect(ring?.laps[0]?.reviewer).not.toMatch(/^aidlc-|-agent$/);
    expect(ring?.laps[0]?.fix).toEqual({ href: expect.stringContaining(FIXTURE_COMMIT) as string });
    expect(ring?.laps[1]?.fix).toBeNull();
  });

  it('marks a NOT-READY lap with no later lap and no fix source as not recorded', async () => {
    const view = loopsView(await fixtureSite(), '/');
    expect(view?.rings[2]?.laps[0]?.fix).toBe('not-recorded');
  });

  it('returns undefined and records nothing when there are no loops', async () => {
    const data = await fixtureSite();
    const empty = {
      ...data,
      index: { ...data.index, loopByStep: new Map(), lapsByStep: new Map() },
    };
    expect(loopsView(empty, '/')).toBeUndefined();
    expect(collected().numbers).toEqual([]);
    expect(collected().unresolved).toEqual([]);
  });

  it('leaves out an unresolved lap and loopLaps, recorded once as unresolved', async () => {
    const data = await fixtureSite();
    // The model is built from the index; the proof context's export loses one lap afterwards.
    const context = collected().context;
    if (context === null) throw new Error('no proof context');
    const lap = `${FD}/lap-2`;
    context.exported = structuredClone(context.exported);
    context.exported.laps = context.exported.laps.filter((item) => item.lapRef !== lap);
    context.exported.loops = context.exported.loops.filter(
      (item) => item.stepKey !== 'ideation/intent-capture#1',
    );
    const view = loopsView(data, '/');
    expect(view?.rings[3]?.laps[1]?.findings).toBeUndefined();
    expect(view?.rings[0]?.passes).toBeUndefined();
    const keys = collected().unresolved.map((entry) => entry.key);
    expect(keys.filter((key) => key === `lap:${lap}.findings`)).toHaveLength(1);
    expect(keys.filter((key) => key === 'loop:ideation/intent-capture#1.laps')).toHaveLength(1);
    expect(loopsNumbers(view!).some((number) => number === undefined)).toBe(false);
  });

  it('lists every drawn number in loopsNumbers', async () => {
    const view = loopsView(await fixtureSite(), '/');
    const numbers = loopsNumbers(view!);
    // 6 totals, 6 laps' findings, 5 passes.
    expect(numbers).toHaveLength(17);
    expect(new Set(numbers.map((number) => number.key)).size).toBe(17);
  });
});

describe('the other diagram models', () => {
  it('keeps the agent view numbers by identity', async () => {
    const data = await fixtureSite();
    const view = agentsView(data, '/work');
    const model = agentGraphModel(view);
    const all = [...model.leads, ...model.agents, ...model.context];
    for (const agent of view.agents) {
      expect(all.find((node) => node.id === agent.name)?.num).toBe(agent.runs);
    }
    for (const entry of view.context) {
      expect(all.find((node) => node.id === entry.label)?.num).toBe(entry.files);
    }
    expect(model.lines).toHaveLength(view.lines.length);
    expect(model.leads.every((node) => node.kind === 'lead')).toBe(true);
  });

  it('covers every step once with the phase bands', async () => {
    const data = await fixtureSite();
    const bands = phaseBands(data);
    const covered = bands.flatMap((band) =>
      Array.from({ length: band.last - band.first + 1 }, (_, at) => band.first + at),
    );
    expect(covered).toEqual(data.exported.timeline.map((_, index) => index));
    expect(bands.map((band) => band.name)).toEqual(['Ideation', 'Inception', 'Construction']);
    expect(phaseBands(data, [])).toEqual([]);
  });

  it('builds the chart from the running totals, with the worked step marked', async () => {
    const data = await fixtureSite();
    const running = runningTotals(data, '/work');
    const keys = running.map((row) => row.stepKey);
    const model = loopChartModel(running, phaseBands(data, keys), { stepKey: FD });
    expect(model.steps).toBe(running.length);
    expect(model.series.map((series) => series.end)).toEqual([
      running.at(-1)?.decisions,
      running.at(-1)?.findings,
      running.at(-1)?.settled,
    ]);
    expect(model.marker?.index).toBe(keys.indexOf(FD));
    expect(loopChartModel(running, [], { stepKey: 'nope' }).marker).toBeUndefined();
    expect(loopChartModel([], []).series.every((series) => series.end === undefined)).toBe(true);
  });
});
