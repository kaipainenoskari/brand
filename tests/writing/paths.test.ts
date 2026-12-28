import { describe, expect, it } from 'vitest';
import * as home from '../../src/lib/site/views/home.ts';
import { pieceHref } from '../../src/lib/writing/paths.ts';

describe('pieceHref (u7 BR1.6, BR1.12)', () => {
  it('builds the guide page path from a slug', () => {
    expect(pieceHref('loops')).toBe('/guides/loops/');
  });

  it('keeps a slug with digits and dashes as it is', () => {
    expect(pieceHref('agent-graphs-2')).toBe('/guides/agent-graphs-2/');
    expect(pieceHref('a1-b2-c3')).toBe('/guides/a1-b2-c3/');
  });

  it("is the same function Home's view re-exports", () => {
    expect(home.pieceHref).toBe(pieceHref);
  });
});
