import { defineConfig, devices } from "@playwright/test";

const PORT = 8791;
const BASE = `http://127.0.0.1:${PORT}`;

export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 45_000,
  expect: { timeout: 12_000 },
  reporter: [["list"]],
  use: {
    baseURL: BASE,
    actionTimeout: 12_000,
    navigationTimeout: 30_000,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    {
      name: "mobile",
      testIgnore: /api\.spec\.ts/,
      use: { ...devices["iPhone SE"], browserName: "chromium" },
    },
    {
      name: "desktop",
      testIgnore: /api\.spec\.ts/,
      use: { browserName: "chromium", viewport: { width: 1440, height: 900 } },
    },
    {
      name: "api",
      testMatch: /api\.spec\.ts/,
      use: { browserName: "chromium" },
    },
  ],
  webServer: {
    command: "npx tsx server/index.ts",
    url: `${BASE}/api/health`,
    reuseExistingServer: false,
    timeout: 60_000,
    stdout: "ignore",
    stderr: "pipe",
    env: {
      PORT: String(PORT),
      DATA_DIR: ".tmp/e2e-data",
      ADMIN_TOKEN: "e2e-admin-token-1234567890",
    },
  },
});
