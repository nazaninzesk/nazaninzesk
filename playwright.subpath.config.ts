import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/e2e",
  testMatch: /subpath\.spec\.ts/,
  fullyParallel: false,
  forbidOnly: Boolean(process.env.CI),
  retries: 0,
  workers: 1,
  reporter: [["list"], ["html", { outputFolder: "playwright-report/subpath", open: "never" }]],
  outputDir: "test-results/subpath",
  timeout: 45_000,
  use: {
    baseURL: "http://127.0.0.1:4180/zahra-portfolio/",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    ...devices["Desktop Chrome"],
    viewport: { width: 1440, height: 1000 },
  },
  webServer: {
    command: "pnpm preview:subpath",
    url: "http://127.0.0.1:4180/zahra-portfolio/",
    reuseExistingServer: false,
    timeout: 30_000,
  },
});
