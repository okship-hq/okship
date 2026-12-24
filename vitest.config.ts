import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: [
      'packages/**/*.test.ts',
      'apps/**/*.test.ts',
      'e2e/**/*.test.ts'
    ],
    testTimeout: 30000,
    hookTimeout: 15000,
    globals: false
  }
});
