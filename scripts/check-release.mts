import { readFileSync } from "node:fs";
import { parseEnv } from "node:util";

// Offline only. Never pass configuration values to the output or to a child process.
const [target, file, ...extra] = process.argv.slice(2);
if (!["web", "worker", "android", "ios"].includes(target) || extra.length) {
  console.error("Usage: npm run release:check -- web|worker|android|ios [env-file]");
  process.exit(2);
}
const issues: string[] = [];
let env: NodeJS.ProcessEnv;
try {
  if (file) {
    const source = readFileSync(file, "utf8");
    if (/^\s*\$env:/im.test(source))
      issues.push("Remove PowerShell assignments from the dotenv file.");
    // Detect misplaced credentials even if the dotenv parser would ignore their prefix.
    env = parseEnv(source.replace(/^[ \t]*\$env:/gim, ""));
  } else env = process.env;
} catch {
  console.error("Cannot read the supplied environment file.");
  process.exit(2);
}

const mobile = target === "android" || target === "ios";
const adminKeys = ["SERVICEHUB_ADMIN_EMAIL", "SERVICEHUB_ADMIN_PASSWORD"];
const mail = ["RESEND_API_KEY", "AUTH_EMAIL_FROM"];
const images = ["CLOUDINARY_CLOUD_NAME", "CLOUDINARY_API_KEY", "CLOUDINARY_API_SECRET"];
const serverOnly = [...mail, ...images, "DATABASE_URL", "EXPO_ACCESS_TOKEN", "CRON_SECRET"];

if (
  Object.keys(env).some((key) =>
    /^(EXPO|NEXT)_PUBLIC_.*(SECRET|PASSWORD|TOKEN|API_KEY|DATABASE_URL|ADMIN_EMAIL)/i.test(key),
  )
) {
  issues.push("Remove credential-like variables from public configuration.");
}
if (adminKeys.some((key) => env[key])) {
  issues.push("Keep administrator credentials in the one-time provisioning process.");
}

function publicUrl(value: string | undefined, path: string) {
  const url = URL.parse(value ?? "");
  return (
    url?.protocol === "https:" &&
    value === url.origin + path &&
    !/(^|\.)(localhost|invalid|local)$|^127\.|^10\.|^192\.168\.|^172\.(1[6-9]|2\d|3[01])\.|^0\.0\.0\.0$|^\[::1\]$/i.test(
      url.hostname,
    )
  );
}

if (mobile) {
  if (serverOnly.some((key) => env[key]))
    issues.push("Remove server credentials from the mobile environment.");
  if (!publicUrl(env.EXPO_PUBLIC_API_URL?.replace(/\/$/, ""), "/api/v1")) {
    issues.push("EXPO_PUBLIC_API_URL must be a public HTTPS URL ending in /api/v1.");
  }
  const { expo } = JSON.parse(
    readFileSync(new URL("../apps/mobile/app.json", import.meta.url), "utf8"),
  );
  if (!expo.owner || !expo.extra?.eas?.projectId)
    issues.push("Verify the Expo owner and EAS project association.");
  if (target === "android" && !expo.android?.package)
    issues.push("Confirm and set expo.android.package.");
  if (target === "ios" && !expo.ios?.bundleIdentifier)
    issues.push("Confirm and set expo.ios.bundleIdentifier.");
} else {
  const database = URL.parse(env.DATABASE_URL ?? "");
  if (
    !database ||
    !["postgres:", "postgresql:"].includes(database.protocol) ||
    !database.hostname ||
    database.pathname.length <= 1 ||
    database.searchParams.get("sslmode") === "disable"
  ) {
    issues.push("Check DATABASE_URL for a PostgreSQL host, database name and transport settings.");
  }
  if (database?.username === "servicehub" && database.password === "servicehub") {
    issues.push("Replace the local Compose database credentials.");
  }
  for (const key of target === "web" ? [...mail, ...images] : mail) {
    if (!env[key]?.trim()) issues.push(key + " is missing.");
  }
  if (target === "web") {
    if (!publicUrl(env.APP_ORIGIN, ""))
      issues.push("APP_ORIGIN must be the exact public HTTPS origin without a trailing slash.");
    if (env.AUTH_CLIENT_IP_HEADER)
      console.warn("Verify that trusted ingress overwrites AUTH_CLIENT_IP_HEADER.");
    if (
      (env.NOTIFICATION_DELIVERY === "enabled" || env.CRON_SECRET) &&
      (env.CRON_SECRET?.trim().length ?? 0) < 32
    )
      issues.push("Set a random CRON_SECRET of at least 32 characters for scheduled web delivery.");
  } else {
    console.log(
      env.NOTIFICATION_DELIVERY === "enabled"
        ? "Worker flag is enabled. Starting it can send real messages."
        : "Worker delivery is disabled.",
    );
  }
}
for (const issue of issues) console.error(issue);
if (issues.length) process.exitCode = 1;
else
  console.log(
    "Offline configuration checks passed. Connectivity and credentials remain unverified.",
  );
