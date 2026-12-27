import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    tsconfigPaths: true,
  },
  test: {
    environment: 'node',
    env: {
      LOG_LEVEL: 'silent',
    },
    include: ['src/**/*.test.ts'],
  },
});
