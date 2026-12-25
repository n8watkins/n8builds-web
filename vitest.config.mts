import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  resolve: {
    alias: { '@': fileURLToPath(new URL('./', import.meta.url)) },
  },
  test: {
    include: ['tests/unit/**/*.test.ts'],
    environment: 'node',
    // The default 5 seconds runs out on a busy machine (a day of announcement emails, one cron run at a time).
    testTimeout: 15_000,
    // So do the default 10 seconds for a beforeAll that starts a local D1 database (tests/unit/d1.ts).
    hookTimeout: 60_000,
    // Each test sets exactly the env it needs.
    unstubEnvs: true,
    unstubGlobals: true,
    restoreMocks: true,
  },
})
