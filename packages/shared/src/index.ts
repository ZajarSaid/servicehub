import { z } from "zod";

export const healthResponseSchema = z.object({ status: z.literal("ok") });

export const palette = {
  primary: "#4F46E5",
  secondary: "#818CF8",
  background: "#F8FAFC",
  text: "#0F172A",
  success: "#16A34A",
  error: "#DC2626",
  muted: "#475569",
  border: "#CBD5E1",
  surface: "#FFFFFF",
} as const;
