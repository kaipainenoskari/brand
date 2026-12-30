import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { diagramProblems, SLOT_NAMES_LOCAL } from '../../scripts/verify/diagrams.ts';
import { rawProblems } from '../../scripts/verify/raw.ts';
import type { PageDoc } from '../../scripts/verify/types.ts';
import { SLOT_NAMES } from '../../src/components/slots/registry.ts';
import { checks, context, doc } from './helpers.ts';

// u6 W7, BR5.1 to BR5.3, NFR1.11, NFR2.6, NFR2.8, NFR6.18, NFR6.19, NFR12.2, and the thread.

const DIR = 'tests/fixtures/diagrams';
const read = (name: string) => readFileSync(`${DIR}/${name}`, 'utf8');
const page = (name: string, file = 'index.html') => doc(file, read(name));

/** A page holding every slot name, so a bad fixture fails only its own check. */
const SLOTS_PAGE = doc(
  'guides/index.html',
  `<!doctype html><html lang="en"><body><main>${SLOT_NAMES_LOCAL.map(
    (name) =>
      `<div class="dg" data-slot="${name}" aria-hidden="true"><svg aria-hidden="true" viewBox="0 0 10 10" width="10" height="10"></svg></div>`,
  ).join('')}</main></body></html>`,
);

const site = (pages: PageDoc[]) => ({ pages });

const OK = () => [page('home-ok.html'), page('work-ok.html', 'work/index.html')];

describe('diagramProblems, happy path', () => {
  it('passes home-ok and work-ok', () => {
    expect(diagramProblems(site(OK()))).toEqual([]);
  });
});

describe('diagramProblems, one bad page each', () => {
  it.each([
    [
      'svg-href-offsite.html',
      'svg-ref',
      'links outside the figure: https://example.com/ring.svg#ring',
    ],
    ['svg-style.html', 'svg-ref', 'an svg holds <style>'],
    ['svg-inline-style.html', 'svg-ref', 'has a style attribute'],
    ['svg-not-hidden.html', 'diagram-shape', 'an svg has no aria-hidden="true"'],
    ['no-figcaption.html', 'diagram-shape', 'a figure.dg has 0 figcaptions'],
    ['duplicate-id.html', 'diagram-shape', 'the id lg-wide-ring is used twice'],
    ['pair-missing.html', 'diagram-pairs', 'lap:a#1/lap-1.findings = 2'],
    ['pair-wrong-value.html', 'diagram-pairs', 'lap:a#1/lap-1.findings = 2'],
  ])('%s fails %s only, naming the page and the item', (name, check, message) => {
    const problems = diagramProblems(site([page(name), SLOTS_PAGE]));
    expect([...new Set(checks(problems))]).toEqual([check]);
    expect(problems[0]?.page).toBe('/');
    expect(problems.some((problem) => problem.message.includes(message))).toBe(true);
  });

  it('lists all three faults on a page with three', () => {
    const html = read('no-figcaption.html')
      .replace('<svg aria-hidden="true"', '<svg')
      .replace('<circle r="4">', '<circle r="4" onclick="x">');
    const problems = diagramProblems(site([doc('index.html', html), SLOTS_PAGE]));
    expect(checks(problems).sort()).toEqual(['diagram-shape', 'diagram-shape', 'svg-ref']);
  });

  it('keeps an escaped step name escaped: no check fails and the page holds no <script', () => {
    const escaped = page('escaped-name.html');
    expect(diagramProblems(site([escaped, SLOTS_PAGE]))).toEqual([]);
    expect(checks(rawProblems(escaped, context))).toEqual([]);
    expect(escaped.html).toContain('&lt;script&gt;');
  });

  it('fails a focusable element inside an aria-hidden subtree', () => {
    const html = read('svg-not-hidden.html').replace(
      '<ul><li>A ring</li></ul>',
      '<ul><li>A ring</li></ul><div class="dg" aria-hidden="true"><a href="/x">x</a></div>',
    );
    const problems = diagramProblems(site([doc('index.html', html), SLOTS_PAGE]));
    expect(problems.map((problem) => problem.message)).toContain(
      'a focusable <a> is inside an aria-hidden subtree',
    );
  });
});

describe('the thread', () => {
  const bad = (from: string, to: string) => {
    const html = read('home-ok.html');
    expect(html).toContain(from);
    return diagramProblems(
      site([doc('index.html', html.replace(from, to)), page('work-ok.html', 'work/index.html')]),
    );
  };

  it.each([
    ['loops', '>1 loops<', '>2 loops<', 'the thread draws 1 loops; the page lists 2'],
    ['checks', '>1 checks<', '>12 checks<', 'the thread draws 1 checks; the page lists 12'],
    [
      'approvals',
      '&quot;, 1, [[',
      '&quot;, 0, [[',
      'the thread draws 0 approvals; the page lists 1',
    ],
    ['no total', 'loopTotals.loops', 'x', 'the thread draws 1 loops; the page lists none'],
    [
      'no still',
      'dg still',
      'dg',
      'the thread has no still picture for readers without the script',
    ],
    ['no data', '[[1, 0, &quot;review&quot;]]', '[]', 'the thread data cannot be read'],
    ['broken data', 'data-thread="{', 'data-thread="', 'the thread data cannot be read'],
  ])('fails when the drawing and the page disagree: %s', (_name, from, to, message) => {
    expect(bad(from, to)).toEqual([{ page: '/', check: 'thread', message }]);
  });

  it('reads Work’s scene the same way', () => {
    const checks = [{ passed: true, findings: 2, review: '1.md' }];
    const steps = [{ part: 'Planning', name: 'Scope', approved: true, checks }];
    const LIST =
      '<details class="every-loop"><ul><li><strong>Planning: Scope</strong><ul><li><a href="https://x.example/1.md">pass 1</a> · architect · 2 findings · ready</li></ul></li></ul></details>';
    const work = (scene: unknown, list: string) =>
      doc(
        'work/index.html',
        read('home-ok.html')
          .replace(
            /data-thread="[^"]*"/,
            `data-scene="${JSON.stringify(scene).replaceAll('"', '&quot;')}"`,
          )
          .replace('</section>', `${list}</section>`),
      );
    const messages = (scene: object, list = LIST) =>
      diagramProblems(site([SLOTS_PAGE, work({ base: 'https://x.example/', ...scene }, list)])).map(
        (problem) => problem.message,
      );
    expect(messages({ steps })).toEqual([]);
    // A wrong name, review, number of findings or verdict in the list is found.
    for (const [from, to] of [
      ['Planning: ', ''],
      ['1.md', '2.md'],
      ['2 findings', '3 findings'],
      ['· ready', '· not ready'],
    ] as const) {
      expect(messages({ steps }, LIST.replace(from, to))).toEqual([
        'the scene and the list differ on loop 1, Planning: Scope',
      ]);
    }
    expect(messages({ steps }, '')).toEqual(['the scene has 1 loops; the list has 0']);
    const twice = LIST.replace(/<li><strong>.*<\/ul><\/li>/, '$&$&');
    expect(messages({ steps: [...steps, ...steps] }, twice)).toContain(
      'two loops have the same name',
    );
    expect(messages({ steps: [...steps, ...steps] })).toEqual([
      'the thread draws 2 loops; the page lists 1',
      'the thread draws 2 checks; the page lists 1',
      'the thread draws 2 approvals; the page lists 1',
      'the scene has 2 loops; the list has 1',
    ]);
    expect(messages({ steps: [{ approved: true, checks: [] }] })).toEqual([
      'the thread data cannot be read',
    ]);
    expect(messages({})).toEqual(['the thread data cannot be read']);
  });

  it('fails a thread on another page, and two on one page', () => {
    const about = doc('about/index.html', read('home-ok.html'));
    expect(diagramProblems(site([about, ...OK()])).map((problem) => problem.message)).toEqual([
      'a thread is on /about',
    ]);
    const section = /<section[\s\S]*<\/section>/.exec(read('home-ok.html'))![0];
    expect(bad('</main>', `${section}</main>`).map((problem) => problem.message)).toEqual([
      'the page has 2 threads',
    ]);
  });
});

describe('slots and the element budget', () => {
  it('fails a slot name no page fills', () => {
    const home = doc('index.html', read('home-ok.html').replace('data-slot="method-overview"', ''));
    expect(diagramProblems(site([home, page('work-ok.html', 'work/index.html')]))).toEqual([
      { page: 'dist', check: 'slots-filled', message: 'no page fills the slot method-overview' },
    ]);
  });

  it('keeps its local slot list equal to SLOT_NAMES', () => {
    expect([...SLOT_NAMES_LOCAL]).toEqual([...SLOT_NAMES]);
  });

  it.each([
    ['index.html', 1400, '/'],
    ['work/index.html', 200, '/work'],
    ['record/index.html', 2000, '/record'],
  ])('fails %s over its element limit and passes at it', (file, limit, id) => {
    const make = (count: number) =>
      doc(
        file,
        `<html><body><div class="dg" aria-hidden="true">${'<i></i>'.repeat(count - 1)}</div></body></html>`,
      );
    const over = diagramProblems(site([make(limit + 1), SLOTS_PAGE]));
    expect(over).toEqual([
      {
        page: id,
        check: 'diagram-elements',
        message: `${limit + 1} diagram elements, over ${limit}`,
      },
    ]);
    expect(diagramProblems(site([make(limit), SLOTS_PAGE]))).toEqual([]);
  });
});
