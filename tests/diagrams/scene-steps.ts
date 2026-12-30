import type { SceneStep } from '../../src/lib/diagrams/scene.ts';
import { STEPS } from './thread-steps.ts';

/** The thread's test steps with what the scene adds: who worked, who checked and how it ended. */
export const SCENE_STEPS: readonly SceneStep[] = STEPS.map((step, index) => ({
  ...step,
  line: index === 1 ? 'Wrote the counting rule.' : '',
  writer: index === 2 ? null : 'orchestrator',
  outcome: step.approved ? 'A human approved the result.' : 'Moved on by itself.',
  checks: step.checks.map((check, at) => ({
    ...check,
    by: index === 0 ? ('product-lead' as const) : ('architecture-reviewer' as const),
    who: index === 0 ? 'Product reviewer' : 'Architecture reviewer',
    problem: index === 1 && at === 0 ? 'Unsolved problems were counted as solved.' : '',
  })),
}));
