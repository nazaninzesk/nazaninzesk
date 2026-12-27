import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/e2e",
  testMatch: /fixture\.spec\.ts/,
  fullyParallel: false,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  workers: 1,
  reporter: [["list"], ["html", { outputFolder: "playwright-report/fixture", open: "never" }]],
  outputDir: "test-results/fixture",
  timeout: 60_000,
  expect: { timeout: 7_000 },
  use: {
    baseURL: "http://127.0.0.1:4176",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    ...devices["Desktop Chrome"],
    viewport: { width: 1440, height: 1000 },
  },
  webServer: {
    command: "pnpm preview:fixture",
    url: "http://127.0.0.1:4176",
    reuseExistingServer: false,
    timeout: 30_000,
  },
});
