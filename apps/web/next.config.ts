import type { NextConfig } from "next";

const appOrigin = process.env.APP_ORIGIN;

const config: NextConfig = {
  allowedDevOrigins: appOrigin ? [new URL(appOrigin).hostname] : undefined,
  transpilePackages: ["@servicehub/shared"],
};

export default config;
