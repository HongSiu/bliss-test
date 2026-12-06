import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['**/*.e2e-spec.ts'],
    fileParallelism: false,
    hookTimeout: 60_000,
    testTimeout: 30_000,
    env: {
      NODE_ENV: 'test',
      DATABASE_URL: 'mysql://bliss:bliss@127.0.0.1:3306/bliss_test',
      JWT_SECRET: 'test-secret-must-be-at-least-32-bytes!!',
      JWT_TTL: '1h',
      PORT: '3001',
      CORS_ORIGIN: 'http://localhost:3000',
    },
  },
});
