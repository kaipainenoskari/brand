import type { ThreadStep } from '../../src/lib/diagrams/thread.ts';

/** Four steps in two parts: approved, the story's three checks, left open, and approved. */
export const STEPS: readonly ThreadStep[] = [
  {
    part: 'Planning',
    name: 'Intent',
    approved: true,
    checks: [{ passed: true, findings: 0, review: 'a/1' }],
  },
  {
    part: 'Receipts',
    name: 'Design',
    approved: false,
    checks: [
      { passed: false, findings: 12, review: 'b/1' },
      { passed: false, findings: 9, review: 'b/2' },
      { passed: true, findings: 3, review: 'b/3' },
    ],
  },
  {
    part: 'Receipts',
    name: 'Mockups',
    approved: false,
    checks: [
      { passed: true, findings: 1, review: 'c/1' },
      { passed: false, findings: 4, review: 'c/2' },
    ],
  },
  ...Array.from({ length: 8 }, (_, at) => ({
    part: 'Pages',
    name: `Step ${at}`,
    approved: at === 7,
    checks: [{ passed: true, findings: at, review: `d/${at}` }],
  })),
];
/** The step with three checks. */
export const FOCUS = 1;
