import { healthResponseSchema } from "@servicehub/shared";

export async function fetchApiHealth(signal: AbortSignal) {
  const baseUrl = process.env.EXPO_PUBLIC_API_URL;
  if (!baseUrl) {
    throw new Error("Set EXPO_PUBLIC_API_URL in apps/mobile/.env to connect.");
  }

  const response = await fetch(`${baseUrl.replace(/\/$/, "")}/health`, { signal });
  if (!response.ok) {
    throw new Error("ServiceHub API is unavailable. Check its address and retry.");
  }

  return healthResponseSchema.parse(await response.json());
}
