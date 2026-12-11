import { defineConfig } from "@playwright/test"

/**
 * Browser tests. They use the Edge (or Chrome) already on the machine, and the
 * demo accounts from `npm run seed`. They only read pages: nothing is booked,
 * paid or changed.
 *
 *   npm run test:e2e                         against http://localhost:3000
 *   BASE_URL=http://localhost:3100 npm run test:e2e
 */
export default defineConfig({
  testDir: "tests/e2e",
  outputDir: ".test-output/results",
  timeout: 10 * 60_000,
  workers: 1,
  reporter: [["list"]],
  use: {
    baseURL: process.env.BASE_URL ?? "http://localhost:3000",
    channel: process.env.BROWSER_CHANNEL ?? "msedge",
    viewport: { width: 1366, height: 820 },
    navigationTimeout: 60_000,
    actionTimeout: 10_000,
  },
})
