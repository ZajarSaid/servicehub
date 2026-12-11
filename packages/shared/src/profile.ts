import { z } from "zod";

export const profileStatus = z.enum(["DRAFT", "PENDING", "APPROVED", "REJECTED"]);
export const profileStatusLabel = {
  DRAFT: "Draft",
  PENDING: "In review",
  APPROVED: "Approved",
  REJECTED: "Changes requested",
} as const;

const phone = z
  .string()
  .trim()
  .regex(/^(?:|\+?[0-9][0-9 ()-]{6,24})$/, "Enter a valid phone number.");
const image = z
  .string()
  .max(2_800_000)
  .regex(/^[A-Za-z0-9+/]+={0,2}$/, "Choose a JPG photo.")
  .optional();
export const customerProfileInput = z.object({
  name: z.string().trim().min(2, "Enter your full name.").max(80),
  phone,
  image,
});
const providerDraft = z.object({
  businessName: z.string().trim().max(100),
  location: z.string().trim().max(120),
  phone: z.string().trim().max(25),
  description: z.string().trim().max(800),
  image,
});
export const providerProfileInput = z.discriminatedUnion("submit", [
  providerDraft.extend({ submit: z.literal(false) }),
  providerDraft.extend({
    submit: z.literal(true),
    businessName: providerDraft.shape.businessName.min(2, "Enter your business name."),
    location: providerDraft.shape.location.min(2, "Enter your service area."),
    phone: phone.min(7, "Enter a business phone number."),
    description: providerDraft.shape.description.min(
      20,
      "Describe your business in at least 20 characters.",
    ),
  }),
]);

export const profileReviewInput = z.discriminatedUnion("decision", [
  z.object({ decision: z.literal("APPROVED") }),
  z.object({ decision: z.literal("REJECTED"), reason: z.string().trim().min(3).max(500) }),
]);

export const customerProfileSchema = z.object({
  name: z.string(),
  email: z.string(),
  phone: z.string(),
  imageUrl: z.string().nullable(),
});
export const providerProfileSchema = z.object({
  businessName: z.string(),
  location: z.string(),
  phone: z.string(),
  description: z.string(),
  imageUrl: z.string().nullable(),
  status: profileStatus,
  reviewReason: z.string().nullable(),
});
export type CustomerProfile = z.infer<typeof customerProfileSchema>;
export type ProviderProfile = z.infer<typeof providerProfileSchema>;
