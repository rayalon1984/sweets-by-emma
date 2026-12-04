import { defineConfig } from 'vitest/config';

// Only this checkout's tests. Session worktrees under .claude/ carry their own tests and run separately.
export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    exclude: ['.claude/**', 'node_modules/**', 'dist/**'],
  },
});
