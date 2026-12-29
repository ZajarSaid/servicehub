import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";
export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL("../../apps/web/src", import.meta.url)) } },
  test: {
    include: ["tests/integration/phase8.test.ts", "tests/integration/admin-audit.test.ts"],
    testTimeout: 60000,
  },
});
