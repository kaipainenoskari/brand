import { describe, expect, it, vi } from 'vitest';

// The three tests run in order: the stub of the second must not reach the third.
describe('no-network setup (NFR10.19)', () => {
  it('makes an unstubbed fetch throw', () => {
    expect(() => fetch('https://example.test/')).toThrow(
      'fetch called in a test: the network is off in tests',
    );
  });

  it('lets a stubbed fetch answer inside its own test', async () => {
    vi.stubGlobal('fetch', () => Promise.resolve(new Response('stubbed')));
    expect(await (await fetch('https://example.test/')).text()).toBe('stubbed');
  });

  it('gives the next test the throwing fetch again', () => {
    expect(() => fetch('https://example.test/')).toThrow('the network is off in tests');
  });
});
