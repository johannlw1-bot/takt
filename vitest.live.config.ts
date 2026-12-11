import { defineConfig } from 'vitest/config'

/** Live coverage test against the real services (not part of `npm test`): `npm run test:live`. */
export default defineConfig({
  test: { include: ['src/**/*.live.ts'], testTimeout: 120_000, fileParallelism: false },
})
