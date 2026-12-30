import {
  BOX,
  BY_HAND_HEADING,
  INDENT,
  NOTE_LABEL,
  READY,
  REPORT_HEADING,
  STATUS,
  summary,
} from './copy.ts';
import { safeLine } from './text.ts';
import type { ByHandGroup, CheckItem } from './types.ts';

/**
 * The report and the exit code (u9 BR10.1, BR10.2, BR1.6). Status words start
 * the line and there is no colour (NFR2.11). Every line passes `safeLine`. Pure.
 */

/** Room for the status word and the space after it. */
const STATUS_WIDTH = 7;

function itemLines(item: CheckItem): string[] {
  const status = (item.status === 'PASS' ? STATUS.pass : STATUS.fail).padEnd(STATUS_WIDTH);
  return [
    `${status}${item.number}. ${item.name}`,
    ...item.problems.map(
      ({ place, message }) => `${INDENT.problem}${place === '' ? '' : `${place}: `}${message}`,
    ),
    ...item.notes.map((text) => `${INDENT.problem}${NOTE_LABEL}${text}`),
    ...(item.byHandLine === undefined
      ? []
      : [`${INDENT.byHand}${STATUS.byHand}  ${item.byHandLine}`]),
  ];
}

export function reportLines(
  items: readonly CheckItem[],
  groups: readonly ByHandGroup[],
  root: string,
): string[] {
  const passed = items.filter((item) => item.status === 'PASS').length;
  const boxes = groups.flatMap((group) => group.lines).filter((line) => line.box).length;
  const lines = [
    '',
    REPORT_HEADING,
    ...items.flatMap(itemLines),
    '',
    BY_HAND_HEADING,
    ...groups.flatMap((group) => [
      group.title,
      ...group.lines.map((line) => `${INDENT.byHand}${line.box ? `${BOX} ` : ''}${line.text}`),
    ]),
    '',
    `${summary(passed, boxes)}${exitCode(items) === 0 ? READY : ''}`,
  ];
  return lines.map((line) => safeLine(line, root));
}

/** 0 only when all eight items pass; by-hand lines never change it. */
export function exitCode(items: readonly CheckItem[]): 0 | 1 {
  return items.length === 8 && items.every((item) => item.status === 'PASS') ? 0 : 1;
}
