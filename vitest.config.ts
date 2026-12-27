import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  test: {
    css: {
      modules: {
        classNameStrategy: 'non-scoped',
      },
    },
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/test-setup.ts'],
    include: ['src/**/*.test.{ts,tsx}', 'scripts/**/*.test.mjs'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'lcov', 'html'],
      thresholds: {
        lines: 100,
        functions: 100,
        branches: 100,
        statements: 100,
      },
      include: ['src/**/*.{ts,tsx}'],
      exclude: [
        'src/**/*.stories.{ts,tsx}', // Stories are examples. CI builds them
        'src/**/*.config.{ts,tsx}', // Configuration, not behaviour
        'src/test-setup.ts', // Runs before the tests, not part of the package
        'src/index.ts', // Re-exports only
        'src/tokens/**', // CSS, checked by tokens.test.ts
        'src/**/index.ts', // Re-exports only
      ],
    },
  },
})
