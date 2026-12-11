import js from "@eslint/js";
import tseslint from "typescript-eslint";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTypescript from "eslint-config-next/typescript";

export default [
  { ignores: ["**/.next/**", "**/.expo/**", "**/dist/**", "**/coverage/**", "**/generated/**", "**/next-env.d.ts", "**/expo-env.d.ts", "**/playwright-report/**", "**/test-results/**"] },
  { ...js.configs.recommended, files: ["packages/**/*.ts", "apps/mobile/**/*.{ts,tsx}", "tests/**/*.ts", "playwright.config.ts", "vitest.config.ts"] },
  ...tseslint.configs.recommended.map((config) => ({ ...config, files: ["packages/**/*.ts", "apps/mobile/**/*.{ts,tsx}", "tests/**/*.ts", "playwright.config.ts", "vitest.config.ts"] })),
  ...[...nextVitals, ...nextTypescript].filter((config) => !config.ignores || config.files).map((config) => ({ ...config, files: ["apps/web/**/*.{ts,tsx,js,mjs}"], settings: { ...config.settings, next: { rootDir: "apps/web" } } })),
];
