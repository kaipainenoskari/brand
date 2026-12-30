import { describe, expect, it } from 'vitest';
import {
  buildThread,
  threadInParts,
  CURL_POINTS,
  curlRadius,
  packSteps,
  staysOpen,
  unpackSteps,
} from '../../src/lib/diagrams/thread.ts';
import { STEPS } from './thread-steps.ts';

const thread = buildThread(STEPS);

describe('threadInParts', () => {
  it('gives the same thread, in many short parts', () => {
    const parts = threadInParts(STEPS);
    let pauses = 0;
    let part = parts.next();
    for (; part.done !== true; part = parts.next()) pauses += 1;
    expect(part.value).toEqual(thread);
    expect(pauses).toBeGreaterThan(STEPS.length);
  });
});

describe('buildThread', () => {
  it('throws one curl for every check, in the order the steps ran', () => {
    expect(thread.curls.map((curl) => [curl.step, curl.check])).toEqual(
      STEPS.flatMap((step, at) => step.checks.map((_, place) => [at, place])),
    );
    for (const curl of thread.curls) {
      expect(curl.to - curl.from).toBe(CURL_POINTS);
      expect(curl.at).toBe(curl.from + CURL_POINTS / 2);
    }
  });

  it('is one closed line of real numbers', () => {
    expect(thread.points.at(-1)).toEqual(thread.points[0]);
    expect(thread.points.flat().every(Number.isFinite)).toBe(true);
  });

  it('draws a bigger curl for a check with more findings', () => {
    expect(curlRadius(12)).toBeGreaterThan(curlRadius(9));
    expect(thread.curls[1]?.radius).toBe(curlRadius(12));
  });

  it('resolves a problem at the later check of its own step that passed, and only there', () => {
    const [, first, second, third, , open] = thread.curls;
    expect(first?.resolvedAt).toBe(third?.at);
    expect(second?.resolvedAt).toBe(third?.at);
    expect(third?.resolvedAt).toBeNull();
    expect(open?.resolvedAt).toBeNull();
    expect(thread.curls.filter(staysOpen)).toEqual([open]);
  });

  it('leaves two problems in a row open when no later check passed', () => {
    const failed = { passed: false, findings: 2, review: 'x' };
    const checks = [{ ...failed, passed: true }, failed, failed];
    const { curls } = buildThread([{ part: 'A', name: 'B', approved: false, checks }]);
    expect(curls.map(staysOpen)).toEqual([false, true, true]);
  });

  it('marks gold only where the record has an approval', () => {
    expect(thread.approvals).toHaveLength(2);
    expect(thread.approvals[0]).toBeGreaterThanOrEqual(thread.curls[0]!.to);
    expect(thread.approvals[0]).toBeLessThan(thread.curls[1]!.from);
  });

  it('names each part once, outside the ring', () => {
    expect(thread.parts.map((part) => part.name)).toEqual(['Planning', 'Receipts', 'Pages']);
    for (const part of thread.parts) {
      expect(Math.hypot(part.at[0], part.at[2])).toBeGreaterThan(thread.ring);
    }
  });

  it('gives an empty thread for no steps', () => {
    expect(buildThread([])).toMatchObject({ points: [], curls: [], approvals: [], parts: [] });
  });
});

describe('packSteps', () => {
  it('comes back the same from the page data', () => {
    expect(unpackSteps(JSON.parse(JSON.stringify(packSteps(STEPS))) as never)).toEqual(STEPS);
  });
});
