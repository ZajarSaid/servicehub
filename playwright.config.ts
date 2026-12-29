import { defineConfig } from "@playwright/test";

const baseURL = "http://127.0.0.1:3100";

export default defineConfig({
  testDir: "./tests/e2e",
  use: { baseURL, channel: process.env.PLAYWRIGHT_BROWSER_CHANNEL },
  webServer: {
    env: { APP_ORIGIN: baseURL },
    command: "npm run dev --workspace @servicehub/web -- --hostname 127.0.0.1 --port 3100",
    url: baseURL + "/api/v1/health",
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
