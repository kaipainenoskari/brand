import { describe, expect, it } from 'vitest';
import { STALE_EXPORT_LINE } from '../../src/lib/receipts/proof.ts';
import { assembleSiteData, buildIndex, sectionWarnings } from '../../src/lib/site/assemble.ts';
import { SiteError } from '../../src/lib/site/types.ts';
import { copyExport, fixtureInput } from './fixture.ts';

function assembleError(run: () => unknown): SiteError {
  try {
    run();
  } catch (error) {
    if (error instanceof SiteError) {
      return error;
    }
    throw error;
  }
  throw new Error('assembleSiteData did not throw');
}

describe('assembleSiteData', () => {
  it('returns the data and the expected warnings on the fixture', async () => {
    const input = await fixtureInput();
    input.exported = copyExport(input.exported);
    input.exported.receipts = input.exported.receipts.filter(
      (receipt) => receipt.key !== 'review-findings',
    );
    const { data, warnings } = assembleSiteData(input);
    expect(data.commit).toBe(input.commit);
    expect(data.writing.guides).toHaveLength(2);
    expect(warnings).toContain('receipts: export is current');
    expect(warnings).toContain(
      'brand data: claim "trust" left off: receipt "review-findings" not in the export',
    );
    expect(warnings).toContain(
      'site: draft step line for construction/u1-demo/functional-design#1 in src/data/step-lines.yaml',
    );
    expect(warnings).toContain(
      'site: no step line for ideation/rough-mockups#2 in src/data/step-lines.yaml',
    );
    expect(warnings.filter((line) => line.startsWith('site: no guide'))).toEqual([]);
  });

  it('throws one SiteError for a bad worked step', async () => {
    const input = await fixtureInput();
    input.writing = {
      ...input.writing,
      guides: input.writing.guides.map((guide) =>
        guide.workAnchor === '#loop' ? { ...guide, workedStep: 'ideation/nowhere#1' } : guide,
      ),
    };
    const error = assembleError(() => assembleSiteData(input));
    expect(error.problems).toHaveLength(1);
    expect(error.message).toContain('workedStep (ideation/nowhere#1)');
  });

  it('throws for a refused slug', async () => {
    const input = await fixtureInput();
    input.writing = {
      ...input.writing,
      notes: input.writing.notes.map((note, index) =>
        index === 0 ? { ...note, slug: 'index' } : note,
      ),
    };
    expect(assembleError(() => assembleSiteData(input)).message).toContain("the slug 'index'");
  });

  it('throws for a lead-only export with an agent-graph guide', async () => {
    const input = await fixtureInput();
    input.exported = copyExport(input.exported);
    input.exported.agents = input.exported.agents.filter((run) => run.role === 'lead');
    expect(assembleError(() => assembleSiteData(input)).message).toContain('no agent data');
  });

  it('throws for a build commit that is not 40 hex characters', async () => {
    const input = await fixtureInput();
    input.commit = 'not-a-commit';
    expect(assembleError(() => assembleSiteData(input)).problems).toEqual([
      { file: 'build commit', message: '"not-a-commit" is not 40 lowercase hex characters' },
    ]);
  });

  it('lists several fatal problems in one message', async () => {
    const input = await fixtureInput();
    input.commit = 'bad';
    input.exported = copyExport(input.exported);
    input.exported.agents = [];
    const error = assembleError(() => assembleSiteData(input));
    expect(error.problems).toHaveLength(2);
    expect(error.message).toMatch(/^site: 2 fatal problem\(s\):\n {2}.+\n {2}.+$/);
  });

  it('builds the indexes', async () => {
    const input = await fixtureInput();
    const { index } = assembleSiteData(input).data;
    expect(index.stepByKey.size).toBe(6);
    expect(index.stepByKey.get('ideation/rough-mockups#2')?.attempt).toBe(2);
    expect(index.loopByStep.get('ideation/intent-capture#1')?.exit).toBe('approved');
    expect(index.loopByStep.has('ideation/rough-mockups#2')).toBe(false);
    expect(index.findingsByStep.get('ideation/intent-capture#1')).toHaveLength(2);
    expect(index.agentsByStep.get('construction/u1-demo/functional-design#1')).toHaveLength(3);
    expect(
      index.lapsByStep.get('construction/u1-demo/functional-design#1')?.map((lap) => lap.lap),
    ).toEqual([1, 2]);
    expect(index.findingsByStep.has('ideation/rough-mockups#1')).toBe(false);
  });

  it('gives one stale line for a stale export and changes nothing else', async () => {
    const current = assembleSiteData(await fixtureInput());
    const staleInput = await fixtureInput();
    staleInput.currentDigest = 'f'.repeat(64);
    const stale = assembleSiteData(staleInput);
    expect(stale.warnings[0]).toBe(STALE_EXPORT_LINE);
    expect(stale.warnings.slice(1)).toEqual(current.warnings.slice(1));
    expect(stale.data.exported).toEqual(current.data.exported);
  });
});

describe('sectionWarnings', () => {
  it('warns once per missing guide anchor, missing agent data, no laps and no story', async () => {
    const input = await fixtureInput();
    const exported = copyExport(input.exported);
    exported.agents = [];
    exported.laps = [];
    const warnings = sectionWarnings({
      writing: { guides: [], notes: [] },
      exported,
      stepLines: { story: [], units: {}, lines: {}, problems: {} },
    });
    expect(warnings).toEqual([
      'site: no guide has workAnchor #agent-graph; its Home method card and its back link on the full record are left out',
      'site: no guide has workAnchor #loop; its Home method card and its back link on the full record are left out',
      'site: no agent data; /record#agent-graph shows no graph',
      'site: no laps; /record#loop shows no loop table',
      'site: no story in src/data/step-lines.yaml; /record shows only the counted-on line',
    ]);
  });

  it('gives nothing on the full fixture', async () => {
    expect(sectionWarnings(await fixtureInput())).toEqual([]);
  });
});

describe('buildIndex', () => {
  it('gives empty maps for an empty export', async () => {
    const exported = copyExport((await fixtureInput()).exported);
    exported.timeline = [];
    exported.findings = [];
    exported.agents = [];
    exported.laps = [];
    exported.loops = [];
    const index = buildIndex(exported);
    expect([index.stepByKey.size, index.loopByStep.size, index.findingsByStep.size]).toEqual([
      0, 0, 0,
    ]);
  });
});
