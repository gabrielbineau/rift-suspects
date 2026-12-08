import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  // Each test drives 3 to 6 browsers: in parallel on a small CI runner,
  // Realtime updates arrive too late. One test at a time there.
  workers: process.env.CI ? 1 : undefined,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  // Several browsers per test share one dev server: Realtime updates can take
  // more than the defaults (5 s per check, 30 s per test) when tests run in
  // parallel.
  timeout: 60_000,
  expect: { timeout: 10_000 },
  use: {
    baseURL: "http://localhost:3000",
    trace: "on-first-retry",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    // CI tests the production build, as deployed; locally the dev server.
    command: process.env.CI ? "npm run build && npm run start" : "npm run dev",
    timeout: 300_000,
    url: "http://localhost:3000",
    reuseExistingServer: !process.env.CI,
  },
});
