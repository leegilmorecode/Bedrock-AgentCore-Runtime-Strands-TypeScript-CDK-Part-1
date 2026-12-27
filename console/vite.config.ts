import { defineConfig } from 'vitest/config';

export default defineConfig({
  server: {
    // locally the bff runs on 3000; in aws cloudfront routes /v1/* to the web function
    proxy: { '/v1': 'http://127.0.0.1:3000' },
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
});
