import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { RecordEvent } from '../../src/lib/receipts/schema.ts';
import {
  parseState,
  reopeningJumps,
  stageName,
  steps,
  type StateInfo,
  type StepFolder,
} from '../../src/lib/receipts/timeline.ts';

const stateText = readFileSync('tests/fixtures/record/aidlc-state.md', 'utf8');

function event(
  type: RecordEvent['type'],
  minute: number,
  stage: string,
  unit: string | null = null,
): RecordEvent {
  const at = `2026-12-14T10:${String(minute).padStart(2, '0')}:00Z`;
  return { type, at, stage, unit, stages: [stage], byOskari: false };
}

function folder(phase: StepFolder['phase'], stage: string, unit: string | null = null): StepFolder {
  const path = unit === null ? `r/${phase}/${stage}` : `r/construction/${unit}/${stage}`;
  return { phase, stage, unit, path };
}

describe('parseState', () => {
  it('reads every stage line with its phase and box, and the current stage', () => {
    const state = parseState(stateText);
    expect(state.currentStage).toBe('domain-design');
    expect(state.stages.map((line) => `${line.phase}:${line.stage}:${line.box}`)).toEqual([
      'initialization:workspace-scaffold:x',
      'ideation:intent-capture:x',
      'ideation:rough-mockups:x',
      'ideation:team-formation: ',
      'inception:requirements-analysis:x',
      'inception:refined-mockups:x',
      'inception:domain-design:?',
      'inception:units-generation:R',
      'construction:functional-design:-',
      'construction:nfr-requirements: ',
      'construction:nfr-design: ',
      'construction:code-generation: ',
      'operation:deployment-pipeline: ',
    ]);
  });

  it('reads CRLF the same way', () => {
    expect(parseState(stateText.replace(/\r?\n/g, '\r\n'))).toEqual(parseState(stateText));
  });
});

describe('stageName', () => {
  it('title-cases the slug and keeps known words', () => {
    expect(stageName('nfr-requirements')).toBe('NFR Requirements');
    expect(stageName('build-and-test')).toBe('Build and Test');
    expect(stageName('ci-pipeline')).toBe('CI Pipeline');
    expect(stageName('intent-capture')).toBe('Intent Capture');
  });
});

describe('steps (R-12 to R-16, R-31a)', () => {
  const state = parseState(stateText);
  const folders: StepFolder[] = [
    folder('construction', 'code-generation', 'u10-late'),
    folder('construction', 'nfr-design', 'u2-b'),
    folder('construction', 'functional-design', 'u2-b'),
    folder('construction', 'functional-design', 'u1-a'),
    folder('inception', 'units-generation'),
    folder('inception', 'domain-design'),
    folder('ideation', 'rough-mockups'),
    folder('ideation', 'intent-capture'),
    folder('ideation', 'team-formation'),
    folder('initialization', 'workspace-scaffold'),
  ];

  it('orders the steps by phase, stage and Unit number, with no initialization or unticked step', () => {
    expect(steps(state, folders, []).map((step) => step.stepKey)).toEqual([
      'ideation/intent-capture#1',
      'ideation/rough-mockups#1',
      'inception/domain-design#1',
      'inception/units-generation#1',
      'construction/u1-a/functional-design#1',
      'construction/u2-b/functional-design#1',
      'construction/u2-b/nfr-design#1',
      'construction/u10-late/code-generation#1',
    ]);
  });

  it('fills every step field', () => {
    const [first] = steps(state, folders, []);
    expect(first).toEqual({
      stepKey: 'ideation/intent-capture#1',
      phase: 'ideation',
      stage: 'intent-capture',
      stageName: 'Intent Capture',
      unit: null,
      attempt: 1,
      order: 0,
      done: true,
      waiting: false,
      reopened: false,
      recordPath: 'r/ideation/intent-capture',
    });
  });

  it('takes the ? and R boxes as steps that are not done; ? is waiting as the current stage', () => {
    const byKey = new Map(steps(state, folders, []).map((step) => [step.stepKey, step]));
    expect(byKey.get('inception/domain-design#1')).toMatchObject({ done: false, waiting: true });
    expect(byKey.get('inception/units-generation#1')).toMatchObject({
      done: false,
      waiting: false,
      reopened: false,
    });
  });

  it('marks a Construction step done, waiting with an open start, and reopened by a jump', () => {
    const events = [
      event('unit-started', 1, 'functional-design', 'u1-a'),
      event('unit-completed', 2, 'functional-design', 'u1-a'),
      event('unit-started', 3, 'functional-design', 'u2-b'),
      event('unit-completed', 4, 'functional-design', 'u2-b'),
      event('stage-jumped', 5, 'functional-design'),
      event('unit-started', 6, 'functional-design', 'u1-a'),
      event('unit-completed', 7, 'functional-design', 'u1-a'),
      event('unit-started', 8, 'nfr-design', 'u2-b'),
    ];
    const byKey = new Map(steps(state, folders, events).map((step) => [step.stepKey, step]));
    expect(byKey.get('construction/u1-a/functional-design#1')).toMatchObject({
      done: true,
      waiting: false,
      reopened: false,
    });
    expect(byKey.get('construction/u2-b/functional-design#1')).toMatchObject({
      done: false,
      waiting: false,
      reopened: true,
    });
    expect(byKey.get('construction/u2-b/nfr-design#1')).toMatchObject({
      done: false,
      waiting: true,
    });
    expect(byKey.get('construction/u10-late/code-generation#1')).toMatchObject({
      done: false,
      waiting: false,
      reopened: false,
    });
  });

  it('counts a unit-completed with the same time as its unit-started as done', () => {
    const events = [
      event('unit-started', 1, 'functional-design', 'u1-a'),
      event('unit-completed', 1, 'functional-design', 'u1-a'),
    ];
    const step = steps(state, folders, events).find((entry) => entry.unit === 'u1-a');
    expect(step).toMatchObject({ done: true, waiting: false });
  });

  it('makes the first Construction step not done wait when the current stage is its stage', () => {
    const current: StateInfo = { ...state, currentStage: 'functional-design' };
    const events = [
      event('unit-started', 1, 'functional-design', 'u1-a'),
      event('unit-completed', 2, 'functional-design', 'u1-a'),
    ];
    const waiting = steps(current, folders, events).filter((step) => step.waiting);
    expect(waiting.map((step) => step.stepKey)).toEqual(['construction/u2-b/functional-design#1']);
  });

  it('does not count a completion from before a reopening jump', () => {
    const events = [
      event('unit-started', 1, 'functional-design', 'u1-a'),
      event('unit-completed', 2, 'functional-design', 'u1-a'),
      event('stage-jumped', 3, 'requirements-analysis'),
    ];
    const step = steps(state, folders, events).find((entry) => entry.unit === 'u1-a');
    expect(step).toMatchObject({ done: false, reopened: true });
  });
});

describe('reopeningJumps', () => {
  const state = parseState(stateText);
  const ordered = [
    { stage: 'intent-capture', order: 0 },
    { stage: 'refined-mockups', order: 1 },
    { stage: 'functional-design', order: 2 },
    { stage: 'code-generation', order: 3 },
  ];

  it('reopens the target step and every step after it', () => {
    const jumps = [event('stage-jumped', 5, 'functional-design')];
    expect(ordered.map((step) => reopeningJumps(step, ordered, state, jumps).length)).toEqual([
      0, 0, 1, 1,
    ]);
  });

  it('reopens from the next step in stage order when the target has no step', () => {
    const jumps = [event('stage-jumped', 5, 'requirements-analysis')];
    expect(ordered.map((step) => reopeningJumps(step, ordered, state, jumps).length)).toEqual([
      0, 1, 1, 1,
    ]);
  });

  it('reopens nothing for an unknown target and ignores other events', () => {
    const jumps = [
      event('stage-jumped', 5, 'no-such-stage'),
      event('gate-approved', 6, 'intent-capture'),
    ];
    expect(ordered.map((step) => reopeningJumps(step, ordered, state, jumps).length)).toEqual([
      0, 0, 0, 0,
    ]);
  });
});
