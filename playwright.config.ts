import { defineConfig } from "@playwright/test";
import { APP_PORT } from "./e2e/env.mjs";

export default defineConfig({
  testDir: "e2e",
  testMatch: "*.spec.ts",
  outputDir: "e2e/results",
  // The in-memory database takes one connection at a time.
  workers: 2,
  timeout: 30_000,
  forbidOnly: Boolean(process.env.CI),
  reporter: "line",
  globalSetup: "./e2e/seed.ts",
  use: {
    // Already on this machine and on the CI runner, so nothing is downloaded.
    channel: "chrome",
    baseURL: `http://127.0.0.1:${APP_PORT}`,
    storageState: "e2e/results-session.json",
    trace: "retain-on-failure",
  },
  webServer: {
    command: "node e2e/server.mjs",
    url: `http://127.0.0.1:${APP_PORT}/login`,
    reuseExistingServer: false,
    timeout: 60_000,
  },
});
