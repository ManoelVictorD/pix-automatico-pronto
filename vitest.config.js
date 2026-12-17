import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    testTimeout: 60_000,
    coverage: {
      provider: "v8",
      reporter: ["text", "json-summary"],
      include: ["src/lib/**/*.js"],
      thresholds: { lines: 95, functions: 95, branches: 75, statements: 90 },
    },
    
    include: ['tests/**/*.test.js'],
    environment: 'node',
  },
});
