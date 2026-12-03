import { defineConfig, devices } from "@playwright/test";

// Browser tests run against the local dev server with the in-memory store, the fake
// meal recognizer and the dev auth bypass, so they never touch a real database or the AI.
// E2E_PORT picks another port when 3200 is taken on the machine.
const port = Number(process.env.E2E_PORT ?? 3200);
const baseURL = `http://localhost:${port}`;

// All spec files share that one server and its in-memory data, so they run one at a time.
export default defineConfig({
  testDir: "tests/e2e",
  workers: 1,
  use: { baseURL, ...devices["iPhone 13"], browserName: "chromium" },
  webServer: {
    command: `npx next dev -p ${port}`,
    url: baseURL,
    reuseExistingServer: false,
    timeout: 120_000,
    env: { DOMACA_STORE: "memory", AUTH_DEV_BYPASS: "1", NODE_ENV: "development" },
  },
});
