import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/e2e",
  use: { baseURL: "http://127.0.0.1:3100", channel: process.env.PLAYWRIGHT_BROWSER_CHANNEL },
  webServer: {
    command: "npm run dev --workspace @servicehub/web -- --hostname 127.0.0.1 --port 3100",
    url: "http://127.0.0.1:3100/api/v1/health",
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
