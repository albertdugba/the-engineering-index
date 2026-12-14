import { defineConfig } from 'vitest/config';

// Unit tests for the parts that must not quietly break: feed parsing, classification, search
// keywords and highlighting. Kept separate from Astro's config so tests start in a blink.
export default defineConfig({
  test: {
    include: ['scripts/**/*.test.ts', 'src/**/*.test.ts', 'workers/**/*.test.ts'],
    environment: 'node',
  },
});
