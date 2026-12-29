import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it } from "vitest";

const server = {
  DATABASE_URL: "postgresql://db.example.org/servicehub",
  RESEND_API_KEY: "fixture-only",
  AUTH_EMAIL_FROM: "mail@example.org",
};
const web = {
  ...server,
  APP_ORIGIN: "https://admin.example.org",
  CLOUDINARY_CLOUD_NAME: "sample",
  CLOUDINARY_API_KEY: "fixture-only",
  CLOUDINARY_API_SECRET: "fixture-only",
};

function check(target: string, env: Record<string, string>, file?: string) {
  const result = spawnSync(
    process.execPath,
    ["--experimental-strip-types", "scripts/check-release.mts", target, ...(file ? [file] : [])],
    {
      encoding: "utf8",
      env: { SystemRoot: process.env.SystemRoot, ...env },
    },
  );
  if (result.error) throw result.error;
  return { code: result.status, output: result.stdout + result.stderr };
}

it("checks web and worker independently without contacting providers", () => {
  expect(check("web", web).code).toBe(0);
  const scheduled = { ...web, NOTIFICATION_DELIVERY: "enabled" };
  expect(check("web", scheduled).code).toBe(1);
  expect(check("web", { ...scheduled, CRON_SECRET: "fixture-only".repeat(4) }).code).toBe(0);
  const worker = check("worker", server);
  expect(worker.code).toBe(0);
  expect(worker.output).toContain("disabled");
  expect(check("worker", { ...server, NOTIFICATION_DELIVERY: "enabled" }).output).toContain(
    "can send real messages",
  );
});

it("rejects noncanonical origins, misplaced secrets and invalid database URLs without echoing values", () => {
  const bad = check("web", {
    ...web,
    APP_ORIGIN: "https://admin.example.org/",
    DATABASE_URL: "bad-fixture-only",
    NEXT_PUBLIC_API_SECRET: "fixture-only",
  });
  expect(bad.code).toBe(1);
  expect(bad.output).toContain("APP_ORIGIN");
  expect(bad.output).toContain("DATABASE_URL");
  expect(bad.output).toContain("public configuration");
  expect(bad.output).not.toContain("fixture-only");
});

it.each(["android", "ios"])(
  "checks the %s mobile API path and rejects server credentials",
  (target) => {
    const result = check(target, {
      EXPO_PUBLIC_API_URL: "https://api.example.org/api/v1?token=fixture-only",
      RESEND_API_KEY: "fixture-only",
    });
    expect(result.code).toBe(1);
    expect(result.output).toContain("EXPO_PUBLIC_API_URL");
    expect(result.output).toContain("server credentials");
    expect(result.output).not.toContain("fixture-only");
  },
);

it("detects PowerShell credentials in a supplied file without using ambient values", () => {
  const dir = mkdtempSync(join(tmpdir(), "servicehub-env-"));
  try {
    const file = join(dir, ".env");
    writeFileSync(
      file,
      "EXPO_PUBLIC_API_URL=https://api.example.org/api/v1\n\n$env:SERVICEHUB_ADMIN_PASSWORD=fixture-only\n",
    );
    const result = check("android", { EXPO_PUBLIC_API_URL: "http://10.0.2.2:3000/api/v1" }, file);
    expect(result.code).toBe(1);
    expect(result.output).toContain("PowerShell");
    expect(result.output).toContain("administrator credentials");
    expect(result.output).not.toContain("EXPO_PUBLIC_API_URL");
    expect(result.output).not.toContain("fixture-only");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
