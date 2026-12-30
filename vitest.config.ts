import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
    // U7: the network is off in every test; a stubbed fetch lasts one test only.
    setupFiles: ['tests/setup/no-network.ts'],
    unstubGlobals: true,
    // Some tests read the whole real record; a busy computer needs more than the default 5 s.
    testTimeout: 20_000,
    coverage: {
      provider: 'v8',
      include: ['src/**/*.ts', 'scripts/**/*.ts'],
      exclude: ['**/*.config.ts', '**/*.d.ts', '**/types.ts'],
      thresholds: {
        lines: 80,
        // Each new U5 folder and file holds the floor on its own.
        'src/lib/site/**': { lines: 80 },
        'scripts/verify/**': { lines: 80 },
        'src/integrations/**': { lines: 80 },
        'src/lib/receipts/shown.ts': { lines: 80 },
        'src/lib/receipts/proof.ts': { lines: 80 },
        // The two U7 folders hold the floor on their own.
        'src/lib/github/**': { lines: 80 },
        'scripts/github/**': { lines: 80 },
        // The three U8 folders hold the floor on their own.
        'src/lib/linkedin/**': { lines: 80 },
        'scripts/linkedin/**': { lines: 80 },
        'src/lib/text/**': { lines: 80 },
        // The U6 folder holds the floor on its own.
        'src/lib/diagrams/**': { lines: 80 },
        // The two U9 folders hold the floor on their own.
        'src/lib/launch/**': { lines: 80 },
        'scripts/launch/**': { lines: 80 },
      },
    },
  },
});
