import { z } from "zod";

export const roleSchema = z.enum(["CUSTOMER", "PROVIDER", "ADMIN"]);
export const accountStatusInput = z.object({
  userId: z.string().min(1).max(64),
  action: z.enum(["deactivate", "reactivate"]),
  reason: z.string().trim().min(1).max(500),
});
export const authUserSchema = z.object({
  id: z.string(),
  email: z.email(),
  name: z.string(),
  role: roleSchema,
});
export type AuthUser = z.infer<typeof authUserSchema>;

const email = z.string().trim().toLowerCase().max(254).pipe(z.email());
const password = z.string().min(8, "Use at least 8 characters.").max(128);
export const emailSchema = z.object({ email });
export const registerSchema = emailSchema.extend({
  name: z.string().trim().min(2).max(80),
  password,
  role: z.enum(["CUSTOMER", "PROVIDER"]),
});
export const loginSchema = emailSchema.extend({
  password: z.string().min(1).max(128),
});
export const tokenSchema = z.object({ token: z.string().regex(/^[a-f0-9]{64}$/) });
export const resetSchema = tokenSchema.extend({ password });
export const sessionSchema = z.object({ user: authUserSchema });
export const mobileSessionSchema = sessionSchema.extend({ token: tokenSchema.shape.token });

export const authRequestSchema = z.discriminatedUnion("action", [
  registerSchema.extend({ action: z.literal("register") }),
  loginSchema.extend({ action: z.literal("login") }),
  tokenSchema.extend({ action: z.literal("activate") }),
  emailSchema.extend({ action: z.literal("resend-activation") }),
  emailSchema.extend({ action: z.literal("forgot-password") }),
  resetSchema.extend({ action: z.literal("reset-password") }),
]);
