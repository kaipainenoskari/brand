import type { LoadedBrandData } from '../brand/load.ts';
import { brandWarnings } from '../brand/warnings.ts';
import { formatProofWarning, proofWarnings, stalenessLine } from '../receipts/proof.ts';
import { COMMIT_PATTERN, type ReceiptsExport } from '../receipts/schema.ts';
import { receiptStates } from '../receipts/state.ts';
import type { LoadedWriting } from '../writing/load.ts';
import { WORK_ANCHORS } from '../writing/schema.ts';
import { guideProblems, hasAgentData } from './guide-check.ts';
import { problemLineWarnings, stepLineWarnings, STEP_LINES_PATH } from './step-lines.ts';
import {
  SiteError,
  type SiteData,
  type SiteIndex,
  type SiteProblem,
  type StepLines,
} from './types.ts';

/**
 * Builds the site data from the loaded parts (functional-spec W1;
 * logical-components "Site data (pure)"). It runs the guide and slug checks
 * and throws one `SiteError` listing every fatal problem. Without one, it
 * returns the data with its lookup indexes and every once-per-build warning:
 * the staleness line, the claim-level proof warnings (BR2.3), the brand
 * warnings, the step-line warnings (BR4.2) and the empty-section warnings
 * (BR3.4, BR4.7, BR5.2). Pure apart from reading its arguments.
 */

export interface AssembleInput {
  brand: LoadedBrandData;
  writing: Pick<LoadedWriting, 'guides' | 'notes'>;
  exported: ReceiptsExport;
  stepLines: StepLines;
  /** The record's current digest, or null when it cannot be worked out. */
  currentDigest: string | null;
  commit: string;
}

export interface Assembled {
  data: SiteData;
  warnings: string[];
}

function groupBy<T>(items: readonly T[], key: (item: T) => string): Map<string, T[]> {
  const groups = new Map<string, T[]>();
  for (const item of items) {
    const name = key(item);
    const group = groups.get(name);
    if (group === undefined) {
      groups.set(name, [item]);
    } else {
      group.push(item);
    }
  }
  return groups;
}

/** The lookups every view uses, built once (performance-design "Index once"). */
export function buildIndex(exported: ReceiptsExport): SiteIndex {
  const byStep = (item: { stepKey: string }) => item.stepKey;
  return {
    stepByKey: new Map(exported.timeline.map((step) => [step.stepKey, step])),
    loopByStep: new Map(exported.loops.map((loop) => [loop.stepKey, loop])),
    findingsByStep: groupBy(exported.findings, byStep),
    agentsByStep: groupBy(exported.agents, byStep),
    lapsByStep: groupBy(exported.laps, byStep),
  };
}

function fatalProblems(input: AssembleInput): SiteProblem[] {
  const problems = guideProblems(input.writing.guides, input.writing.notes, input.exported);
  if (!COMMIT_PATTERN.test(input.commit)) {
    problems.push({
      file: 'build commit',
      message: `${JSON.stringify(input.commit)} is not 40 lowercase hex characters`,
    });
  }
  return problems;
}

/** The empty-section warnings (BR3.4, BR4.7, BR5.2) and the empty-story warning. */
export function sectionWarnings(
  input: Pick<AssembleInput, 'writing' | 'exported' | 'stepLines'>,
): string[] {
  const warnings: string[] = [];
  for (const anchor of WORK_ANCHORS) {
    if (!input.writing.guides.some((guide) => guide.workAnchor === anchor)) {
      warnings.push(
        `site: no guide has workAnchor ${anchor}; its Home method card and its back link on the full record are left out`,
      );
    }
  }
  if (!hasAgentData(input.exported)) {
    warnings.push('site: no agent data; /record#agent-graph shows no graph');
  }
  if (input.exported.laps.length === 0) {
    warnings.push('site: no laps; /record#loop shows no loop table');
  }
  if (input.stepLines.story.length === 0) {
    warnings.push(`site: no story in ${STEP_LINES_PATH}; /record shows only the counted-on line`);
  }
  return warnings;
}

export function assembleSiteData(input: AssembleInput): Assembled {
  const problems = fatalProblems(input);
  if (problems.length > 0) {
    throw new SiteError(problems);
  }

  const { brand, exported } = input;
  const claims = brand.data.claims;
  const { missing } = receiptStates(claims, exported.receipts);
  const warnings = [
    stalenessLine(exported.recordsDigest, input.currentDigest),
    ...proofWarnings({ claims, receipts: exported.receipts, shown: [], commit: input.commit }).map(
      formatProofWarning,
    ),
    ...brandWarnings(brand.data, brand.drafts, missing),
    ...stepLineWarnings(input.stepLines, exported.timeline),
    ...problemLineWarnings(input.stepLines, exported.laps),
    ...sectionWarnings(input),
  ];

  return {
    data: {
      brand,
      writing: { guides: input.writing.guides, notes: input.writing.notes },
      exported,
      stepLines: input.stepLines,
      commit: input.commit,
      index: buildIndex(exported),
    },
    warnings,
  };
}
