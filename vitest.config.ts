import { resolve } from "node:path";
import { defineConfig } from "vitest/config";
export default defineConfig({
  resolve: { alias: { "@": resolve("apps/web/src") } },
  test: { include: ["tests/unit/**/*.test.ts"] },
});
