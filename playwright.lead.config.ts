import { defineConfig } from "@playwright/test";

/**
 * Configurazione E2E isolata (verifica indipendente).
 *
 * - Build servita da `.artifacts/build-e2e`, prodotta con:
 *     npx vite build --outDir .artifacts/build-e2e --emptyOutDir
 * - Porta dedicata 8806 per non collidere con la suite principale (8791).
 * - `--bypass-lock`: Vite 8 blocca un secondo `vite preview` sulla stessa
 *   cartella di progetto; il lock viene bypassato perché la porta è unica.
 */
const PORT = 8806;
const BASE = `http://127.0.0.1:${PORT}`;

export default defineConfig({
  testDir: "tests/e2e-lead",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 90_000,
  expect: { timeout: 20_000 },
  reporter: [["list"]],
  use: {
    baseURL: BASE,
    browserName: "chromium",
    actionTimeout: 15_000,
    navigationTimeout: 45_000,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    {
      name: "desktop",
      testIgnore: /\.mobile\.spec\.ts$/,
      use: { viewport: { width: 1440, height: 900 } },
    },
    {
      name: "mobile",
      testMatch: /\.mobile\.spec\.ts$/,
      use: { viewport: { width: 375, height: 667 } },
    },
  ],
  webServer: {
    command: `npx vite preview --outDir .artifacts/build-e2e --port ${PORT} --host 127.0.0.1 --bypass-lock`,
    url: `${BASE}/`,
    reuseExistingServer: true,
    timeout: 120_000,
    stdout: "ignore",
    stderr: "pipe",
  },
});
