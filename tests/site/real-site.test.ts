import { beforeAll, describe, expect, it } from 'vitest';
import { loadBrandData } from '../../src/lib/brand/load.ts';
import { loadReceiptsExport } from '../../src/lib/receipts/load.ts';
import { assembleSiteData, type Assembled } from '../../src/lib/site/assemble.ts';
import { OUTCOMES } from '../../src/lib/site/copy.ts';
import { collected, resetCollector, setProofContext } from '../../src/lib/site/shown.ts';
import { loadStepLines } from '../../src/lib/site/step-lines.ts';
import { agentsView } from '../../src/lib/site/views/agents.ts';
import { countedOn } from '../../src/lib/site/views/counted-on.ts';
import { findingGroups, findingTotals } from '../../src/lib/site/views/findings.ts';
import { guideListView } from '../../src/lib/site/views/guides.ts';
import { loopsView } from '../../src/lib/site/views/diagrams.ts';
import { cardViews, latestItems, methodCards } from '../../src/lib/site/views/home.ts';
import { approvalsView, loopRows, runningTotals } from '../../src/lib/site/views/loop.ts';
import {
  contactView,
  educationRows,
  experienceRows,
  photoView,
} from '../../src/lib/site/views/profile.ts';
import { sceneSteps } from '../../src/lib/site/views/scene.ts';
import { threadTimeline } from '../../src/lib/site/views/thread.ts';
import { timelineGroups } from '../../src/lib/site/views/timeline.ts';
import { workedStepView } from '../../src/lib/site/views/worked-step.ts';
import { loadWriting } from '../../src/lib/writing/load.ts';

/** The real site data from `src/data/` and `src/content/`, with a stand-in build commit. */
let assembled: Assembled;

beforeAll(async () => {
  const [brand, writing, exported, stepLines] = await Promise.all([
    loadBrandData(),
    loadWriting(process.cwd()),
    loadReceiptsExport(),
    loadStepLines(),
  ]);
  assembled = assembleSiteData({
    brand,
    writing,
    exported,
    stepLines,
    currentDigest: null,
    commit: exported.commit,
  });
  resetCollector();
  const { data } = assembled;
  setProofContext({ exported: data.exported, commit: data.commit, claims: data.brand.data.claims });
});

describe('the real site data', () => {
  it('assembles with no fatal problem and no step-line warning', () => {
    expect(assembled.warnings.filter((line) => line.includes('step line'))).toEqual([]);
    expect(assembled.warnings.filter((line) => line.startsWith('site: no guide'))).toEqual([]);
  });

  it("has the Loops guide's worked step ending at Oskari's approval", () => {
    const loop = assembled.data.writing.guides.find((guide) => guide.workAnchor === '#loop');
    expect(loop?.workedStep).toBe('inception/units-generation#1');
    expect(assembled.data.index.loopByStep.get('inception/units-generation#1')?.exit).toBe(
      'approved',
    );
  });

  it('says of every loop on Work only what the record says', () => {
    const { data } = assembled;
    const steps = sceneSteps(data);
    const names = steps.map((step) => `${step.part}: ${step.name}`);
    expect(new Set(names).size).toBe(names.length);
    threadTimeline(data).forEach(({ stepKey }, index) => {
      const step = steps[index]!;
      const loop = data.index.loopByStep.get(stepKey);
      const laps = data.exported.laps
        .filter((lap) => lap.stepKey === stepKey)
        .sort((a, b) => a.lap - b.lap);
      expect(step.checks.map((check) => [check.passed, check.findings])).toEqual(
        laps.map((lap) => [lap.verdict === 'READY', lap.findings]),
      );
      expect(step.checks.every((check, at) => check.review.endsWith(laps[at]!.reviewHref))).toBe(
        true,
      );
      const fixed = loop?.exit === 'not-checked-again' && laps.at(-1)?.fixSource !== null;
      expect(step.outcome.includes(OUTCOMES.notCheckedAgain)).toBe(fixed);
      // The list on Work and the full record follow the same rule.
      expect(loopsView(data, '/work')!.rings[index]!.decision.text.includes('fixed')).toBe(fixed);
      if (step.outcome.includes(OUTCOMES.approved)) expect(loop?.approval?.kind).not.toBe('plan');
    });
  });

  it('resolves every number of every view', () => {
    const { data } = assembled;
    cardViews(data);
    methodCards(data);
    latestItems(data);
    guideListView(data);
    countedOn(data.exported);
    for (const guide of data.writing.guides) {
      const page = `/guides/${guide.slug}`;
      if (guide.workAnchor === '#loop') {
        workedStepView(data, guide, page);
      } else {
        agentsView(data, page);
      }
    }
    agentsView(data, '/work');
    loopRows(data);
    runningTotals(data);
    approvalsView();
    timelineGroups(data);
    findingGroups(data);
    findingTotals();
    contactView(data.brand);
    experienceRows(data.brand.data);
    educationRows(data.brand.data);
    photoView(data.brand.data);
    expect(collected().unresolved).toEqual([]);
    expect(collected().numbers.length).toBeGreaterThan(100);
  });
});
