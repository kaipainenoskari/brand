/**
 * Turns the network off in every test (u7 NFR10.19, TS-U7-9). Any test that
 * reaches the real `fetch` fails at once. A test that needs `fetch` stubs it
 * with `vi.stubGlobal`, and `unstubGlobals: true` in vitest.config.ts puts
 * this throwing one back after that test.
 */
globalThis.fetch = () => {
  throw new Error('fetch called in a test: the network is off in tests');
};
