import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['**/*.test.ts'],
    exclude: ['node_modules', 'cdk.out'],
    // the synth tests bundle the agent and the bff with esbuild
    testTimeout: 60_000,
  },
});
